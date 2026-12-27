# Studio

A private, single-owner app for our Shorts: a **Library** of final renders (player, buckets — one per channel a video is posted to, listed in the sidebar — posting records, Show in Finder, Export essentials) and **Previews** of drafts from the workspace's `channel-shorts/` folder, **Uploads** (what is scheduled on YouTube and every upload record) and **Content styles** (the formats we render in, each named after the channel it came from, read from `channel-shorts/styles/styles.json`) (see the [workspace README](../README.md)), plus the YouTube channels: which channels exist, what is
scheduled or published on each, whether each has a video lined up for its posting rhythm, and
which planned videos still need an upload. Build rules are in [AGENTS.md](AGENTS.md); the phases
are in [docs/PLAN.md](docs/PLAN.md).

## Setup

Use pnpm. Copy `.env.example` to `.env.local` and fill it in: a `TOKEN_ENCRYPTION_KEY`
(`openssl rand -base64 32`). The Google credentials are files in the workspace's `.secrets/`
folder (`STUDIO_SECRETS_DIR` to move it): the Google client Moments uses, as downloaded from
Google Cloud Console, in `.secrets/client_secret.json`, and each connected channel's token in
`.secrets/channels/<channel id>.json`, which Studio writes when a channel is connected or
imported. The database is the local SQLite file `data/tracker.db`, made on first run.

```sh
pnpm install --frozen-lockfile
pnpm owner:set   # create your account
pnpm dev         # http://localhost:5174
```

Use `localhost`, not `127.0.0.1`: writes must come from the app's own origin.

## Sign-in

There is one owner account and no sign-up page. `pnpm owner:set` creates it or resets its username
and password (at least 12 characters, not shown while typing); a reset signs out every session.

## Uploading from the terminal

`pnpm upload` uploads delivered Library files through the same service as the Library's Upload
button (same checks, upload record, channel bucket and schedule). Title, description, tags and the
channel come from each file's plan entry; file paths are relative to where you run it.

```sh
pnpm upload --dry-run --at 2026-12-12T12:00 --every 2h ../channel-shorts/reviews/2026-12-12/*.mp4
pnpm upload --channel "Example Channel" ../channel-shorts/reviews/2026-12-12/03-thing.mp4
```

`--at` schedules the first file (local time) and `--every` spaces the rest (2h by default); a
scheduled video stays private until then. `--privacy` sets visibility for files not scheduled.
Every file is checked before any is sent, and it stops at the first failure.

## Channels

Connect a channel from the app (Channels → Connect channel): it shows a code to enter at
google.com/device and asks for full YouTube access, so the channel can take uploads. Or import a channel one of the video
pipelines already uploads to, from its token file:

```sh
pnpm channels:import                       # reads .secrets/token.json
pnpm channels:import /path/to/token.json   # or any pipeline's token file
```

A channel connected in the app has **full access** (shown on its page). An imported token keeps
the access it was granted: the full `youtube` scope gives full access, `youtube.readonly` alone
gives read-only. A read-only channel (one connected before Studio asked for full access) gets full
access by connecting it again. Only full-access channels can take uploads: in the Library, a video's "…" menu has **Upload to YouTube…** (title, description, tags,
visibility and an optional schedule). Studio uploads only when you click that, never edits or
deletes a video already on YouTube, never changes the token file, and never revokes a token
(Moments and the pipelines share them).

Each Library row shows the video's length on its poster and, under the title, the link to where the
footage came from: the `source` of its entry in the folder's `plan.json` (a link or a list), or the
links under `## Source` in its `publish.md`. A video with neither shows its file name.

## Analytics

Each channel has an Analytics tab (views, Shorts views, watch time, average view duration, likes
and net subscribers per day, for 7, 28 or 90 days), read live from the YouTube Analytics API. Turn
that API on in the Google Cloud project of each client the channels use: Moments' client for
channels connected in the app, the pipeline's client for imported ones. Until then the tab links to
the switch. YouTube adds each day's figures 2–3 days late.

## Checks

```sh
pnpm format
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

There is no CI: run them locally before merging into `main`.

## Deployment

`pnpm build` produces `.next/standalone` with `container.mjs`, which checks its settings, applies
migrations and starts the server; the `Dockerfile` builds that image. Production needs an https
`PUBLIC_ORIGIN`, `TOKEN_ENCRYPTION_KEY`, the Google client, and a persistent volume for the SQLite
file (`DATABASE_URL=file:/data/tracker.db`).
