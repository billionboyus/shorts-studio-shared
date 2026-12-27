# analysis: channel and Shorts analyses

One folder per channel a content style was learned from, plus research scans. Each style in
`channel-shorts/styles/styles.json` points at its folder here, and Studio's Content styles page
links to it.

| Path | What it is |
|---|---|
| `<channel>/REPORT.md` or `<channel>/<channel>-…-style.md` | The findings and style write-up for the channel (`swiperadar/REPORT.md`, `popbuzzmemes/`, `cinevault/`) |
| `<channel>/analysis/<videoId>/` | Per-Short breakdown: `report.md`, `probe.json`, `cuts.json`, `scene.txt`, `audio.txt`, `frames/`, `sheets/` |
| `<channel>/videos/`, `subs/` | The downloaded Shorts and their subtitles |
| `<channel>/meta.json`, `shorts_flat.json`, `transcripts.txt` | Channel-level data |
| `<channel>/reports/` | Extra write-ups |
| `research/` | Sourcing and research scans (e.g. `shortmaker-scan/`) |

**Don't keep frames.** Extract frames and contact sheets only while analysing, then delete them;
keep the write-ups, `report.md`, `cuts.json`, `probe.json`, `scene.txt`, `audio.txt` and
transcripts. (Older `swiperadar/analysis/*/frames` and `sheets` folders are from before this rule.)

To analyse a new channel, put its Shorts in `analysis/<channel>/videos/`, then run `tools/frames.sh` and `tools/sheets.py`. Both currently point at `analysis/swiperadar/`; change the folder name in each.
