# AGENTS.md: how to build Studio

Instructions for AI coding agents (and humans) working in this repository. Read this before changing code. If an instruction here conflicts with a request, ask.

## What the app is

Studio is a private, single-owner app for the owner's Shorts: a **Library** of final renders, **Previews** of drafts, **Uploads** (scheduled videos and upload records) and **Content styles** (from `channel-shorts/styles/styles.json`), read from the workspace's `channel-shorts/` folder, plus the YouTube channels: which channels exist, which videos are scheduled or uploaded on each, and which planned videos still need an upload. See [README.md](README.md) and [docs/PLAN.md](docs/PLAN.md) for the phases. It is built with the same stack and rules as Moments, except that it has its own sign-in instead of Clerk and only ever reads from YouTube.

## Git

- **Never push to `main`.** `main` is the production branch. Work on `dev` (or a branch off it) and merge into `main` only through a pull request. The repository has no CI, so run the checks under "Before you finish" locally before asking to merge.
- Never commit secrets: `.env*` files (except `.env.example`), keys, tokens.
- Don't commit or push unless asked.

## How to build this

Build this with the stack and rules below. If something I said above conflicts with these rules, ask me before going ahead. Otherwise follow them exactly.

### Tech stack (use these unless I say otherwise)

| Concern          | Use                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Framework        | **Next.js (latest, App Router) + TypeScript + React**                                                |
| Auth             | **The app's own owner sign-in** (see "Sign-in rules"). No Clerk or other auth provider.              |
| Passwords        | **Argon2id** via `@node-rs/argon2` (OWASP parameters, `src/lib/shared/passwords.mjs`)                |
| Database         | **SQLite** (local file `data/tracker.db`) through `@libsql/client` + **Drizzle ORM**                 |
| Migrations       | `pnpm db:generate` writes reviewed SQL to `drizzle/`; `pnpm dev` and the container apply it at start |
| Icons            | `lucide-react`                                                                                       |
| Fonts            | `next/font/local`: font files kept in `src/app/fonts/`                                               |
| Formatting       | **Prettier** for every file, ESLint, `tsc --noEmit`                                                  |
| Third-party APIs | Official SDKs or plain `fetch`, wrapped in their own service files                                   |
| Package manager  | **pnpm** (never npm or yarn); run commands from the repository root                                  |

Scripts in package.json: `dev`, `build`, `start`, `lint`, `format`, `format:check`, `typecheck`, `test`, `db:push`, `db:studio`, `db:generate`, `db:migrate`, `owner:set`, `channels:import`, `upload`, `reschedule`, `delete-upload`.

**Check the docs for the versions installed. Don't rely on memory.** Read the guides in `node_modules/next/dist/docs/` before using an API. Known changes:

- Next.js middleware is now `src/proxy.ts`. It only sets the per-request CSP nonce and security headers; auth is checked inside each page and route.
- `cookies()` and `headers()` are async. Cookies can only be set or deleted in route handlers or server functions, never while a page renders.
- A server component can't pass a function to a client component. Pass serializable props instead (e.g. an API path, method and body).
- A `loading.tsx` only shows if it sits inside the URL segment that changes.
- Don't enable experimental flags (such as `cacheComponents`) unless they're needed.

### Sign-in rules

- **One owner, no public sign-up.** The owner account is created and its password reset only by `pnpm owner:set` on the machine that holds the database. There is no sign-up page, no reset email and no API that creates users.
- **Passwords** are 12–128 characters, hashed with Argon2id. The rules and hashing live once in `src/lib/shared/passwords.mjs`, used by both the app and the owner script. A hash made with older parameters is upgraded at the next sign-in.
- **Sign-in failures are generic** ("Wrong username or password") whether the username exists or not, and an unknown username still runs a password check so the timing is the same.
- **Throttling:** every attempt is counted before the password is checked (one atomic statement, so parallel requests can't slip past), from the fifth failure the account locks for 1, 2, 4, … minutes (at most 15), and a success clears it. Throttle keys are stored hashed.
- **Sessions:** a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie (`__Host-` prefixed and `Secure` when `PUBLIC_ORIGIN` is https). The database stores only the token's SHA-256. Sessions end after 7 days without use or 30 days at most. Signing in always makes a new session. Changing the password ends every other session; the owner can also end every other session from Settings, and `pnpm owner:set` ends all of them.
- **Cross-site requests:** every non-GET API request (sign-in included) must carry an `Origin` equal to the app's origin (`PUBLIC_ORIGIN` in production).
- **Headers:** `src/proxy.ts` sets a nonce-based Content-Security-Policy on pages; `next.config.ts` sets HSTS (production), `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a permissions policy on everything.

### Data rules

- **The database stores only small text records:** the owner, sessions, sign-in throttles, connection records, encrypted device sign-ins, and the owner's own tracking records (titles, statuses, ids, dates).
- **Never store files, images, videos or other blobs in the database.**
- **Don't cache third-party data in the database** (YouTube channel details, video lists, stats). Fetch it live when it's needed; a channel's read may be kept in memory (`rememberRead` in `channels.service.ts`): it counts as fresh for a minute, after which it is still shown (for up to half an hour) while a new read loads in the background, so pages don't wait on YouTube (the owner's call, 2026-12-09). It is cleared when the channel is reconnected, disconnected or gets an upload.
- **Google credentials live in the secrets folder, not the database or env** (`src/lib/secrets.ts`; the workspace's `.secrets/`, gitignored, or `STUDIO_SECRETS_DIR`): the app's OAuth client in `client_secret.json` and each channel's token in `channels/<YouTube channel id>.json` (google-auth "authorized user" format, like the pipelines' token.json), written owner-only (0600) and read only on the server. Pending device codes are still encrypted with AES-256-GCM under `TOKEN_ENCRYPTION_KEY`.
- **Never send secrets to the browser.** Services turn database records into safe `*Summary` types before returning them. Password hashes and session ids never leave the services.
- **Studio reads from YouTube, and writes only three things: a new upload the owner starts from the Library, a new go-live time for a video Studio uploaded that is still scheduled, and deleting such a still-scheduled video** (`services/youtube-upload.service.ts`, to a "full" channel only; `pnpm upload`, `pnpm reschedule`, `pnpm delete-upload --yes`, or the Library's Upload, Reschedule and Delete from YouTube, the last also on the Uploads page). Rescheduling sends the video's status back unchanged apart from `publishAt`. Rescheduling and deleting both read the video's status from YouTube first and refuse a video that is already live (the owner's call, 2026-12-14). Studio never deletes or changes a live video, and never edits a video's details. Channels are connected with Moments' Google OAuth client (device sign-in) and the full `youtube` scope (access "full", so they can take uploads), or imported locally from a pipeline's existing token file (`pnpm channels:import`), which keeps that token's own client and its grant: a grant with the `youtube` scope gives "full", `youtube.readonly` alone gives "read". A "read" channel gets full access by being connected again. Every access token is requested for exactly the channel's scope and refused if Google returns anything else. The UI shows each channel's access. Each channel is its own connection with its own token file.
- **Library files stay on disk.** The Library reads videos only from the workspace's `channel-shorts/out`, `channel-shorts/reviews` and `channel-shorts/videos` (`STUDIO_WORKSPACE`). It stores their paths, ffprobe facts and the owner's flags (bucket, archived, posted). A video uploaded or marked posted to a channel is filed in a bucket named after that channel, made the first time (buckets are Studio labels, not folders on disk); the Buckets page lists them, each opening its videos. Every read or move checks that the path is inside those folders. Delete moves a file to the Trash (`STUDIO_TRASH_DIR`) and never removes it for good. Posters and the "Selected videos" hard links live in `data/`.
- **Never revoke Google tokens.** The grants are shared with Moments and the video pipelines; disconnecting a channel only deletes Studio's copy (its row and its token file).

### Folder structure and separation of concerns

```
src/
  app/                     Routing ONLY: pages, layouts, loading.tsx, API routes
    (auth)/sign-in/        Sign-in page (the only public page)
    (app)/                 Signed-in app shell
    api/                   JSON API routes
  components/<feature>/    UI grouped by feature; generic pieces in components/ui/
  services/                Business logic + DB access, one file per domain (users.service.ts, …)
    <provider>/            Thin wrappers around third-party APIs (no DB, no business rules)
  lib/                     Shared helpers (auth guards, route wrapper, session cookie, validation, format, paths, api client, errors)
    shared/                Plain JS modules shared with scripts/ (password rules and hashing)
  hooks/                   Shared client hooks
  db/                      Drizzle schema + client
  config/                  env.ts (typed env getters) + brand.ts (name, colors)
  types/                   Shared TypeScript types
scripts/                   dev, migrations, owner:set, container packaging, test runner
tests/                     Standalone test scripts (pnpm test)
```

**Who may call whom:**
`page / API route → lib/auth-guard → services → db | services/<provider>`
`client component → lib/api-client or hooks → API route`

- **Pages:** check access, call services, render components. No SQL and no third-party calls.
- **API routes:** wrapped in one shared `withRoute(options, handler)` wrapper. It checks the session (unless the route is public), checks the request's origin on writes, parses the JSON body, and turns thrown errors into `{ error }` responses. The handler validates input, calls one service, and returns the result.
- **Services:** own all business rules and queries. They receive the signed-in owner (or the input they need) and throw `AppError(message, status)` for expected failures. Use React `cache()` for lookups that run several times in one request.
- **Integrations** (`services/<provider>/`): only talk to the provider.
- **Components:** server components by default. Use `"use client"` only when needed, and only call the backend through the shared API client.
- Read env vars only through `config/env.ts` (and `scripts/` for the scripts). Never use `process.env` anywhere else.
- The app name and colors come from `config/brand.ts`. Never hard-code them.
- Every server-only file starts with `import 'server-only';`.

### Code rules

1. **Group by kind:** services together, components together.
2. **No duplicated functions or logic.** Search before writing a helper, and extract shared logic once. Reuse: the route wrapper; the auth guards (`requirePageUser`, `requireApiUser`); `AppError`; the validation module; the format module; the paths module; `apiRequest`; the `useAction` hook; `ApiButton`; the `useDismiss` hook.
3. **A comment at the top of every file** saying what it does. API routes say the method, the path and who may call it.
4. **Comments inside complex functions** explaining why.
5. **Readable code:** small single-purpose functions; clear names; early returns; strict TypeScript, no `any`; shared types in `types/index.ts`.
6. **Prettier** on every file.

### Logging

- Log meaningful operations with `[TAG] Operation requested|succeeded|failed - safe reason | file: <relative-path>`.
- Never log usernames, passwords, tokens, session ids, cookies, request bodies or raw error messages from the database.

### UI rules

- Design like a modern SaaS product: clean, consistent, and polished on every screen, including sign-in.
- **Shared CSS classes** in `globals.css` for anything that looks the same: buttons, cards, inputs, tables, badges, layout and spacing utilities. No inline styles (the CSP blocks them).
- Theme colors live in CSS variables that match `brand.ts`.
- The logo is an SVG component, also used for the favicon.
- Use **skeleton loading** for every data page, with `loading.tsx` in the segment that changes. Never show a blank screen.
- The signed-in area has an account card that opens a menu (settings, sign out).
- Respect `prefers-reduced-motion`.

### Security

- Check auth on **every** page and API route. If something isn't the owner's, return a 404 so it isn't revealed.
- Validate all input on the server.
- Never commit `.env*` files; keep `.env.example` up to date.
- Never log tokens or passwords. Never ask for or enter passwords or verification codes on the owner's behalf.

### Before you finish

- Run `pnpm format`, `pnpm lint`, `pnpm typecheck` and `pnpm test` (and `pnpm build` when build or runtime code changed), and fix anything they report.
- Add or update a test in `tests/` for every behaviour change. Integration tests run the real services against a fresh SQLite file with the real migrations (`tests/_harness.mjs`), with Google and YouTube simulated. Never call real Google or YouTube from tests.
- Don't commit or push unless I ask.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
