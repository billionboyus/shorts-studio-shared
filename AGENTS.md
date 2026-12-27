# moboclaudeyt workspace

This workspace holds the Studio dashboard, the render kit and the analyses. These rules replace the architect/builder-wrapper rules in `~/Downloads/AGENTS.md` for everything under this folder: build directly, following each app's own AGENTS.md.

- `studio/`: the dashboard. Follow [studio/AGENTS.md](studio/AGENTS.md) (Next.js, pnpm, SQLite, its checks before finishing).
- **Skills** (`.claude/skills/`, linked as `.agents/skills/` for Codex): `shorts` for sourcing, cutting, reviewing and delivering a Short; `channel-analyzer` for studying a channel's style. Adapted from the reference repo `shortscontentcreator-codex`; our own analyses in `analysis/` stay the source of truth for each style.
- **Per-channel rules live in Studio, not in the repository:** each channel's Settings hold its content style, its own template (highlight colour, headline font, clip position, gap) and notes (where its content comes from, wording). Studio writes them to `channel-shorts/channels.json` (`notes`, `template`); follow them, and don't write one owner's channel rules into repository files.
- `channel-shorts/`: renders. Follow [channel-shorts/README.md](channel-shorts/README.md) for where files go. Each Short works in `videos/<slug>/`. Finals go to `reviews/<date>/` with a `plan.json` entry (title, description, tags), or to `out/<collection>/`. The Studio Library picks them up from there.
- `analysis/`: one folder per analysed channel. See [analysis/README.md](analysis/README.md).
- `tools/`: shared analysis scripts.
- Moments is a separate repository at `~/Downloads/moments-auto-content-creator`.

For status questions ("what's posted?", "what's in the library?"), check the Studio Library or query `studio/data/tracker.db` read-only. Upload, schedule or change visibility only when asked. Never write real secrets into files.
