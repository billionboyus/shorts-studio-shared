#!/usr/bin/env python3
"""Per-channel record of the content each channel has already had, so a moment is never made twice
for the same channel. Another channel may reuse it: a check only looks at the channel it is asked about.

One file per channel: channel-shorts/used/<handle>.json (handle without the @). Each item is one
delivered Short: its file, title, the source links, the Shorts it was recreated from
(`inspired_by`), the moment used, and whether it is posted (with the YouTube id).

The files are rebuilt from what already exists, never typed by hand:
  - every plan.json entry under channel-shorts/reviews and channel-shorts/out that names a `channel`
    (optional extra fields read here: `inspired_by` (link or list) and `moment` ("1:37-1:53"));
  - Studio's uploads (studio/data/tracker.db, read only): a file uploaded to a channel counts for
    that channel even when its plan entry names none, and is marked posted.

  python3 channel-shorts/tools/used_content.py sync
  python3 channel-shorts/tools/used_content.py check --channel "Example Channel" <link or id> ...
  python3 channel-shorts/tools/used_content.py list --channel @examplechannel
  python3 channel-shorts/tools/used_content.py pick --channel "Example Channel" --count 6 analysis/*/recreate-queue.md

`pick` chooses rows at random (the owner, 2026-12-14: not top-down from the most popular) from
recreate queues, among the rows that channel hasn't had: not in its record (as the recreated Short or
a source link in the row), and not skipped for it (a Status "skipped" that names no channel counts
for every channel). It prints each pick's queue, rank, link and moment.

`check` exits 1 when any link or id was already used on that channel (as a source or as the Short
it was recreated from) and prints the match, with its moment, so a second moment from a long
source can still be judged.
"""
import argparse
import random
import glob
import json
import os
import re
import sqlite3
import sys
from datetime import date

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(KIT)
USED = os.path.join(KIT, "used")
DB = os.path.join(ROOT, "studio", "data", "tracker.db")


def channels():
    with open(os.path.join(KIT, "channels.json")) as f:
        return json.load(f)["channels"]


def find_channel(ref):
    """The channels.json entry a name, @handle or YouTube channel id names."""
    want = (ref or "").strip().lower()
    for ch in channels():
        names = {ch["youtubeChannelId"].lower(), ch["handle"].lower(), ch["handle"].lower().lstrip("@"),
                 ch["name"].lower(), ch["title"].lower()}
        if want in names:
            return ch
    return None


def key(value):
    """A stable key for a link or bare id: yt:<id>, tiktok:<id>, x:<id>, ig:<id>, else the link."""
    v = value.strip()
    for pat, kind in [
        (r"(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|live/|embed/)|youtu\.be/)([\w-]{11})", "yt"),
        (r"tiktok\.com/.*/video/(\d+)", "tiktok"),
        (r"(?:twitter|x)\.com/[^/]+/status/(\d+)", "x"),
        (r"instagram\.com/(?:reel|reels|p|tv)/([\w-]+)", "ig"),
    ]:
        m = re.search(pat, v)
        if m:
            return f"{kind}:{m.group(1)}"
    if re.fullmatch(r"[\w-]{11}", v):
        return f"yt:{v}"
    if re.fullmatch(r"\d{15,20}", v):
        return f"num:{v}"
    return v.split("?")[0].rstrip("/").lower()


def links(value):
    vals = value if isinstance(value, list) else [value]
    return [v for v in vals if isinstance(v, str) and v.strip()]


def keys_of(item):
    out = {key(v) for v in item.get("sources", []) + item.get("inspired_by", [])}
    # a bare numeric id matches a TikTok or X id of the same number
    return out | {"num:" + k.split(":", 1)[1] for k in out if k.split(":")[0] in ("tiktok", "x")}


def uploads():
    """{absolute file path: (youtube channel id, youtube video id)} from Studio, read only."""
    if not os.path.exists(DB):
        return {}
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        rows = con.execute(
            "select v.path, c.youtube_channel_id, v.youtube_video_id from library_videos v "
            "join channels c on c.id = v.uploaded_channel_id where v.youtube_video_id is not null").fetchall()
    finally:
        con.close()
    return {os.path.realpath(p): (ch, vid) for p, ch, vid in rows}


def sync(quiet=False):
    up = uploads()
    per = {}  # youtube channel id -> {relative file: item}
    seen = set()
    plans = sorted(glob.glob(os.path.join(KIT, "reviews", "**", "plan.json"), recursive=True)
                   + glob.glob(os.path.join(KIT, "out", "**", "plan.json"), recursive=True))
    for plan in plans:
        try:
            with open(plan) as f:
                entries = json.load(f)
        except (OSError, ValueError) as e:
            print(f"skipped {os.path.relpath(plan, ROOT)}: {e}", file=sys.stderr)
            continue
        for e in entries if isinstance(entries, list) else []:
            if not isinstance(e, dict) or not e.get("file"):
                continue
            path = e["file"] if os.path.isabs(e["file"]) else os.path.join(os.path.dirname(plan), e["file"])
            real = os.path.realpath(path)
            uploaded = up.get(real)
            ch = find_channel(e.get("channel")) if e.get("channel") else None
            ch_id = ch["youtubeChannelId"] if ch else (uploaded[0] if uploaded else None)
            if not ch_id:
                continue
            seen.add(real)
            video_id = (uploaded[1] if uploaded and uploaded[0] == ch_id else None) or e.get("video_id")
            per.setdefault(ch_id, {})[os.path.relpath(real, KIT)] = {
                "file": os.path.relpath(real, KIT),
                "title": e.get("title", ""),
                "sources": links(e.get("source")),
                "inspired_by": links(e.get("inspired_by")),
                "moment": e.get("moment", ""),
                "status": "posted" if video_id else "delivered",
                "youtubeVideoId": video_id,
            }
    for real, (ch_id, vid) in up.items():  # uploads with no plan entry
        if real not in seen:
            rel = os.path.relpath(real, KIT)
            per.setdefault(ch_id, {})[rel] = {"file": rel, "title": "", "sources": [], "inspired_by": [],
                                              "moment": "", "status": "posted", "youtubeVideoId": vid}
    os.makedirs(USED, exist_ok=True)
    for ch in channels():
        items = sorted(per.get(ch["youtubeChannelId"], {}).values(), key=lambda i: i["file"])
        body = {
            "about": "What this channel has already had (delivered or posted). Rebuilt by "
                     "channel-shorts/tools/used_content.py sync from plan.json entries and Studio uploads; "
                     "don't edit by hand. Only this channel counts: other channels may reuse the same content.",
            "channel": ch["name"], "handle": ch["handle"], "youtubeChannelId": ch["youtubeChannelId"],
            "updated": date.today().isoformat(), "items": items,
        }
        name = (ch["handle"].lstrip("@") or ch["youtubeChannelId"]) + ".json"
        tmp = os.path.join(USED, name + ".tmp")
        with open(tmp, "w") as f:
            json.dump(body, f, indent=2, ensure_ascii=False)
            f.write("\n")
        os.replace(tmp, os.path.join(USED, name))
        posted = sum(i["status"] == "posted" for i in items)
        if not quiet:
            print(f"{ch['name']}: {len(items)} items ({posted} posted) -> used/{name}")


def load(ref):
    ch = find_channel(ref)
    if not ch:
        sys.exit(f"no channel {ref!r} in channels.json")
    path = os.path.join(USED, ch["handle"].lstrip("@") + ".json")
    if not os.path.exists(path):
        sync(quiet=True)
    with open(path) as f:
        return ch, json.load(f)["items"]


def check(ref, values):
    ch, items = load(ref)
    hit = False
    for v in values:
        k = key(v)
        matches = [i for i in items if k in keys_of(i)]
        if matches:
            hit = True
            for i in matches:
                print(f"USED on {ch['name']}: {v} -> {i['file']} [{i['status']}] "
                      f"moment {i['moment'] or '?'} \"{i['title']}\"")
        else:
            print(f"new for {ch['name']}: {v}")
    sys.exit(1 if hit else 0)


def queue_rows(path):
    """The ranked rows of a recreate-queue.md table: rank, every cell, and the row's links."""
    rows = []
    with open(path) as f:
        for line in f:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 5 and cells[0].isdigit():
                found = re.findall(r"https?://[^\s)\]]+", line)
                found += [f"https://www.youtube.com/shorts/{v}" for v in re.findall(r"\[([\w-]{11})\]", cells[1])]
                rows.append({"rank": int(cells[0]), "cells": cells, "links": found})
    return rows


def pick(ref, count, queues, seed=None):
    ch, items = load(ref)
    used = set().union(*(keys_of(i) for i in items)) if items else set()
    name = ch["name"].lower()
    names = {c["name"].lower() for c in channels()}
    pool = []
    for q in queues:
        for row in queue_rows(q):
            status = row["cells"][-1].lower()
            skipped = "skipped" in status and (name in status or not any(n in status for n in names))
            if skipped or any(key(l) in used for l in row["links"]):
                continue
            pool.append((q, row))
    chosen = random.Random(seed).sample(pool, min(count, len(pool)))
    print(f"{len(pool)} rows left for {ch['name']}; picked {len(chosen)} at random:")
    for q, row in chosen:
        c = row["cells"]
        print(f"- {os.path.relpath(q, ROOT)} #{row['rank']} {c[1]} ({c[2]}): {c[3][:140]}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("sync")
    c = sub.add_parser("check")
    c.add_argument("--channel", required=True)
    c.add_argument("values", nargs="+")
    l = sub.add_parser("list")
    l.add_argument("--channel", required=True)
    k = sub.add_parser("pick")
    k.add_argument("--channel", required=True)
    k.add_argument("--count", type=int, default=6)
    k.add_argument("--seed", type=int, help="repeat a draw (testing)")
    k.add_argument("queues", nargs="+")
    a = p.parse_args()
    if a.cmd == "sync":
        sync()
    elif a.cmd == "pick":
        sync(quiet=True)
        pick(a.channel, a.count, a.queues, a.seed)
    elif a.cmd == "check":
        sync(quiet=True)
        check(a.channel, a.values)
    else:
        sync(quiet=True)
        ch, items = load(a.channel)
        for i in items:
            print(f"{i['status']:9} {i['file']}  {i['title'][:60]}  {' '.join(i['sources'])}")


if __name__ == "__main__":
    main()
