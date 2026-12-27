# Studio build plan (started as Channel Tracker)

Each phase is reviewed and merged on its own.

## Phase 1: foundation and owner sign-in (done)

- Next.js App Router + TypeScript, Drizzle, pnpm, the Moments folder structure and shared modules.
- Owner sign-in without Clerk: `pnpm owner:set`, Argon2id, throttled sign-in, hashed sessions,
  same-origin writes, CSP and security headers, change password, sign out other sessions.

## Phase 2: local SQLite and channels (done)

- SQLite (`data/tracker.db`) through libsql instead of Neon.
- Connect a channel with Moments' Google client (device sign-in, full `youtube` scope so it can take uploads), or
  import a pipeline's token file locally (it keeps its own access: read-only or full). Each access
  token is requested for exactly the channel's scope; tokens are never revoked.
- Per channel: scheduled, published and private uploads live from YouTube, and whether a video is
  lined up for its posting rhythm (nickname and rhythm are editable).

## Phase 3: planned videos (done)

- Planned videos per channel (title, day). Each stays "needs upload" (or overdue) until linked to
  its YouTube upload; a same-title upload is suggested. The overview lists everything waiting.

## Later

- Decide hosting (and where the SQLite file lives, or a move back to a hosted database).
