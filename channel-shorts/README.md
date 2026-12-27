# channel-shorts: the render kit

| Path | What it is |
|---|---|
| `sounds/` | The meme sound library `add_sfx.py` uses: one folder per group (`viral/` is the myinstants viral list, including the trending "fah"), each sound listed in `index.json` with where it came from |
| `tools/` | Renderers and helpers: `render_cinevault.py` (Cine Vault layout; upscales only the clip, caches it in `.clip-cache/` beside the output, and draws the text at 2160×3840 on top, so a caption or reaction-line change re-renders in seconds), `make_short.py` (post-card layout, see `make_short.README.md`), `shorts_sound.py` (the house sound both renderers add to every Short by default: original bed, vine boom on `payoff`, "FAHH" on a comic beat, other library effects on their beats with `sfx`, −12 LUFS; its sound-only mode `python3 channel-shorts/tools/shorts_sound.py FINAL.mp4 OUT.mp4 --spec videos/<slug>/spec.json --payoff … --fahh … --sfx bonk@3.2` changes a finished Short's sound in seconds without re-rendering the picture), `make_groove.py` (the beds), `add_sfx.py` (extra effects by hand only), `esrgan_clip.sh`, `logo_clean.py` (removes a fixed channel logo with a mask the shape of the logo itself, filled from the picture around it, instead of a blurred box; needs OpenCV), `key_blur.py`, `soft_blur.py`, `tools_scan.py`, `contact_sheet.py` (labeled frame sheets for watching a clip), `join_cuts.py` (joins trimmed pieces of one source into a tighter cut) |
| `fonts/` | Fonts the renderers use (Poppins, Montserrat, Inter, …) |
| `channels.json` | Written by Studio: each connected channel, the content style its Shorts are made in and how many it posts a day (`videosPerDay`), set under Channels → a channel → Settings. The shorts skill reads it to pick a channel's style and how many Shorts to source per day. Don't edit by hand |
| `styles/` | Content styles: `styles.json` names each after the channel it came from (POPbuzz Memes, Cine Vault, SwipeRadar) and points to its write-up and analysis folder in `../analysis/<channel>/`. Shown under **Content styles** in Studio |
| `used/<handle>.json` | Each channel's record of the content it has already had (sources, the Short it recreated, moment, delivered or posted). Rebuilt by `tools/used_content.py sync` from `plan.json` entries and Studio uploads; `used_content.py check --channel <channel> <link>` says whether that channel has had it. Other channels may reuse the same content. Don't edit by hand |
| `brand.json` | Channel name, handle and avatar for `make_short.py` |
| `models/` | Whisper model (`ggml-small.bin`) for captions |
| `videos/<slug>/` | One work folder per Short: source, cuts, `spec.json`, frame checks, optional `publish.md`. Shown under **Previews** |
| `reviews/<date>/` | A delivered batch: the finals, `index.html` review page, `plan.json` with titles and descriptions. Shown in the **Library** |
| `out/<collection>/` | Other finished renders (`movie-shorts/`, `shortmaker/`). Shown in the **Library** |

The process (sourcing, review, delivery) is in the `shorts` skill: `../.claude/skills/shorts/SKILL.md`.

## Where files go

1. Work on a Short in `videos/<slug>/` (the slug names the moment, e.g. `rdj-peace`).
2. Render the final into the batch folder `reviews/<YYYY-MM-DD>/NN-<slug>.mp4`, with its title, description and tags in that folder's `plan.json` (or a `publish.md`).
3. Files named `*_preview`, `*_960`, `*-workprint`, `*-draft` count as previews wherever they are. Folders named `rejected/` or `dropped/` are skipped.

Run tools from the workspace root, for example:

```sh
python3 channel-shorts/tools/render_cinevault.py channel-shorts/videos/<slug>/spec.json
python3 channel-shorts/tools/make_short.py --clip <file> --start 12.4 --end 17.6 --caption "…" --out channel-shorts/out/shortmaker/<slug>.mp4
```

### Final 2× upscale

Install the `realesrgan-ncnn-vulkan` CLI and place
`realesr-animevideov3-x2.param` and `realesr-animevideov3-x2.bin` in
`channel-shorts/models/realesrgan/`. Both weights are included in the
[official Real-ESRGAN release](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0).
`render_cinevault.py` and `make_short.py` both apply this model to the completed
1080×1920 edit, producing a 2160×3840 MP4 with its audio stream copied
(`make_short.py --no-upscale` skips it for quick workprints). For other completed 30 fps clips,
run `channel-shorts/tools/esrgan_clip.sh edited.mp4 final.mp4` once.
