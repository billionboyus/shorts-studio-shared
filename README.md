# moboclaudeyt: Shorts studio workspace

Everything for making, reviewing and tracking our YouTube Shorts, in one place.

| Folder            | What it is                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `studio/`         | The Studio dashboard (Next.js): **Library**, **Previews**, Channels, Analytics, Overview, Settings |
| `channel-shorts/` | The render kit: tools, fonts, styles, work folders, reviews and final renders                      |
| `analysis/`       | Channel and Shorts analyses (frames, cuts, reports) and research scans                             |
| `tools/`          | Shared helpers for analysis (`frames.sh`, `sheets.py`)                                             |

Moments (the hosted app) lives in its own folder, `~/Downloads/moments-auto-content-creator`. The classic (dark) Studio from the reference repo lives in `~/Downloads/shortscontentcreator-codex`; run `node ~/Downloads/shortscontentcreator-codex/youtube_uploader/server.mjs` and use "Classic Studio" at the bottom of Studio's sidebar to compare the designs.

## Start the dashboard

Needs Node 22.13+ and pnpm. The first time, copy `studio/.env.example` to `studio/.env.local`, fill it in, put the Google OAuth client in `.secrets/client_secret.json`, and run `pnpm --dir studio owner:set`. Channel tokens live in `.secrets/channels/<channel id>.json` (see `.secrets/README.txt`).

```sh
pnpm --dir studio dev
```

Open http://localhost:5174 (use `localhost`, not `127.0.0.1`).

- **Library**: finals from `channel-shorts/out/` and `channel-shorts/reviews/`, in a paginated list (10, 20 or 50 a page) with a player docked beside it. Click a row to play it there. Previous and next buttons move through the list. **Buckets** sort videos, for example one per channel: drag rows onto a bucket, or pick one in the player or the selection bar. Filters cover posted or not, format, archived, sort order and search. Tick several videos to move, archive, mark as posted, show in Finder, export essentials or delete them together. **Show in Finder** with several videos ticked gathers them as hard links in `studio/data/Selected videos/`. **Export essentials** gives `TITLE:` and `DESCRIPTION:` text ready to paste. **Delete** moves files to the macOS Trash.
- **Previews**: drafts, work files and sources from `channel-shorts/videos/`, grouped by folder. **Quick select** picks files older than a week or folders that already have a final. Then delete them or move them to the Library.
- **Channels / Analytics / Overview**: the connected YouTube channels, read-only.

Titles and descriptions come from a `publish.md` next to the video or in `channel-shorts/videos/<slug>/`, or from a review folder's `plan.json` or `upload_now.json` (matched by file name). A `video_id` in a plan file marks the video as uploaded.

## Render a Short

See [channel-shorts/README.md](channel-shorts/README.md).
