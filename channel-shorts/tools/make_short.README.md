# make_short.py (was shortmaker)

Renders a 1080×1920 YouTube Short in the post-card style studied in `../../analysis/swiperadar/REPORT.md`.

## Setup
**No branding by default** (the owner's rule, 2026-12-10, every style). The card shows only the caption: no avatar, channel name, handle or watermark. Pass `--branding` to add them, using `channel-shorts/brand.json` (`name`, `handle`; `avatar` = a square image path, or `null` for coloured initials).

**POPbuzz Memes Shorts are not made with this script.** They use `render_cinevault.py` with `"style": "popbuzzmemes"`, the owner-approved framing of 10 Dec 2026. At 1080×1920 layout px (delivered 2160×3840, ESRGAN x2):
- **Clip:** a 4:3 window of the picture inside any letterbox (`crop [h*4/3, h, x, y]`, e.g. `[1072, 804, X, 138]`), shown 1080×810 at y 650–1459, black below.
- **Headline:** Poppins SemiBold 51 px, 77 px line pitch, centred in 910 px, white with the subject's name in yellow, up to 4 lines. The last line's box (descenders and emoji) ends at y 609, a 40 px gap above the clip. The first line's top is at y 403 for three lines (y 326 for four).
- **Branding:** none.

See `analysis/popbuzzmemes/popbuzzmemes-marvel-meme-style.md`.

## Make a video
```bash
python3 channel-shorts/tools/make_short.py \
  --clip "https://www.youtube.com/watch?v=XXXX"   # or a local file
  --start 12.4 --end 17.6 \
  --caption "Joseph Zada [got pranked with ketchup] mid-interview... [he looked worried]." \
  --overlay "ben dying laughing 😭" \
  --out channel-shorts/out/shortmaker/ketchup.mp4
```

## Options
| Option | What it does |
|---|---|
| `--caption` | The card text. Words in `[brackets]` turn orange; put the action and the payoff in brackets. Emoji work. |
| `--overlay` | A short italic fan-voice line on the clip. Its height is set per shot from the faces by default (`--overlay-pos auto`: as near the middle as it can be without covering a face, never in the bottom part; `comment_place.py`). `--overlay-pos top/middle/bottom` fixes one height by hand. |
| `--start/--end` | The trim. **Start ON the action**, so frame 0 already shows the premise. That was the #1 driver in the analysis, at 7.6× the median views. Aim for **6–9 s**, and **end in a pause in the speech** so nobody is cut off mid-sentence (burned-in subtitles in the source show exactly where sentences end). Avoid starting or ending on a transition or shot change. |
| `--loop 2` | Plays a very short beat twice so the video loops seamlessly (the Mockingjay-bow trick). |
| `--mode` | `auto` (default): fill for vertical clips, blurred background for landscape. `fill`: crop to fill the screen. `fit`: black below the clip (not recommended). |
| `--zoom 1.3`, `--focus-x 0.3` | Punch into the subject; set where the crop is centred. |
| `--mirror` | Flips the clip horizontally. |
| `--annotate arrow/circle --at-x X --at-y Y --ann-from 0.3 --ann-to 2` | A red arrow or circle on a subtle moment. Coordinates are in the 1080×1920 output. |
| `--music song.mp3 --music-mix 0.3` | A music bed (0 replaces the clip audio; 0.3 keeps the clip audio at 30%). With `--music`, no extra house bed is added. |
| `--payoff 1.84` | The vine boom lands on this Short second: the main visual beat, usually the one the overlay line names. |
| `--fahh 5.6` | The "FAHH" lands on this Short second: a comic action (a swat, a shove, a fail). `loop` (default) plays it across the loop; `off` leaves it out (a purely sweet Short). |
| `--sfx bonk@3.2 ding@5@-3` | Other effects from `channel-shorts/sounds`, each on its own beat (`NAME@SECONDS[@DB]`). The vine boom and the "FAHH" are the primary two, in either order; add others when the content calls for them. |
| `--clip-sound ambient` | For crowd-only clips: the bed sits about level with the crowd (default `speech`: about 10 dB under the speech). `mute` drops the clip's sound. |
| `--bed none`, `--bed-seed 7` | No house bed (the clip's own sound is already music), or another auto bed. |
| `--mix bossclips` | BossClips' loud mix: the music full-range about 2 dB under the speech, every effect about 5 dB over the music (default `house`). See `analysis/bossclips/bossclips-sound.md`. |
| `--branding` | Adds the channel avatar, name, verified badge, handle and the drifting `@handle` watermark from `brand.json`. Off by default. |
| `--sound none` | The old sound: the clip (or `--music`) only, normalised to −14 LUFS with short fades. |

Sound is the house sound (`shorts_sound.py`, the default for every style since 2026-12-09). The clip's own sound gets an original dark bed (a different one for every Short), the vine boom on `--payoff` and the "FAHH" on `--fahh`, with a −12 LUFS master and no fades. Pick the beats from the frames. Don't add these again with `add_sfx.py`. With `--branding` only, the `@handle` watermark drifts from mid-right to bottom-left over the whole video.

## Checklist (from the analysis)
1. Is the premise or payoff visible in the **first frame**?
2. Is the video **6–9 s**, and does it end in a pause in the speech rather than mid-sentence? Is there no transition or shot change in the first or last frame?
3. Does the caption contain **only what is on screen**? Spell names out in full and proofread.
4. Does the caption end on something people will argue about or relate to? ("many said…", or a question.) This drives comments.
5. Is there one CAPS word in the title, `😭` first, and one franchise hashtag?
6. Is this the only upload of this moment today? Don't post near-duplicates.
