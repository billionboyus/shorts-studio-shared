---
name: shorts
description: Find, cut, review and deliver portrait Shorts in this workspace (channel-shorts render kit + Studio). Use for a new Short or batch in a content style (Cine Vault, POPbuzz Memes, SwipeRadar), for sourcing fresh celebrity or film moments, for reviewing a cut before it goes to the Library, and for an upload the owner asks for.
---

# Shorts

Work from the workspace root (the folder that holds `channel-shorts/` and `studio/`). Everything the tools use (models, sounds, fonts, scripts) lives inside this workspace: never link or point to a file outside it (macOS blocks reads from Downloads, Documents and Desktop for some agents). Command-line programs come from Homebrew (`ffmpeg`, `whisper-cli`, `realesrgan-ncnn-vulkan`, `yt-dlp`). A request to make a Short ends with a
reviewed final in `channel-shorts/reviews/<date>/` with its title, description and tags, showing in
the Studio Library. Upload, schedule or change visibility only when the owner asks.

## 1. Pick the style and the channel

- **Each channel's own rules live in Studio, not in this repository.** In
  `channel-shorts/channels.json` every channel also has:
  - `notes`: the owner's standing instructions for that channel, such as where its content comes
    from ("only recreate the top Shorts in `analysis/popbasearena/recreate-queue.md`, then …"), how
    its headlines open, or how many to make for a day. Follow them before the style's defaults.
  - `template`: its own render settings over the style's (`highlight_color`, `caption_face`,
    `clip_top`, `caption_gap`). Put `"channel": "<channel name>"` in every render spec and
    `render_cinevault.py` applies them; don't copy them into the spec, so a change in Studio reaches
    every new render.
  When the owner gives a new standing rule for one channel, ask them to add it in Studio
  (Channels → the channel → Settings → Notes or Template), or add it there with them. Never write
  channel-specific rules into the skill, `AGENTS.md` or other repository files: another owner of
  this repository has other channels.
- **When the owner names a channel** ("source content for Example Channel"), look it up in
  `channel-shorts/channels.json` (written by Studio: each connected channel's `name`, `title`,
  `handle`, `youtubeChannelId`, `style`, an id from `styles.json`, and `videosPerDay`). Match the
  name, title or @handle without minding case. Use that channel's `style` and don't ask which style.
  Source `videosPerDay` Shorts for each day asked for ("tomorrow and the day after" at 6 a day is
  12). If the channel isn't listed or its `style` is null, ask the owner which style to use and
  suggest setting it in Studio (Channels → the channel → Settings → Content style). Never edit
  `channels.json` by hand.
- **When the owner gives a channel a new look or style, save it in Studio the same day** (2026-12-17,
  Example Channel: its template lived only in three specs). Open Channels → the channel → Settings
  and set the content style, highlight colour, headline font, headline size and line height, clip
  start, gap and reaction-line look. Put the sources, wording and sound in the channel's Notes. Then
  check that `channels.json` shows it, and drop those keys from the specs: the template supplies them.
- The content styles are in `channel-shorts/styles/styles.json`. Each points to its analysis in
  `analysis/<channel>/` (Cine Vault: `analysis/cinevault/cinevault-press-tour-style.md`; BossClips:
  `analysis/bossclips/bossclips-style.md`, the ASD Headers look cut to 6-8 s with the BossClips mix
  and same-day official-page sourcing; POPbuzz Memes; SwipeRadar). **Read the style's write-up
  before sourcing**: it holds the measured layout, caption voice, lengths and what makes that
  channel's Shorts work. These analyses are the source of truth for how a Short looks; don't invent
  new designs.
- Name the destination channel, and record it in each delivered Short's plan entry (`channel`, see
  Delivery) so Studio's upload window picks it. For a new channel or style, run the **channel-analyzer** skill first
  and save only its write-up under `analysis/<channel>/` (no frames).
- Check the Library (Studio, or `studio/data/tracker.db` read-only) and recent `reviews/` batches so
  the same moment isn't made twice.

### House rules for every channel

These are defaults for every Short, whatever the channel or style; a channel's Studio notes can add to
them.

- **Take the narrative from the post's caption and comments** (the owner's default, 2026-12-10 and
  2026-12-14). For a clip from Instagram, TikTok, X or any other social post, and for a YouTube
  video that has no caption of its own, read the post's caption and its top comments before writing
  anything, and build the headline angle and the reaction line on the strongest one (Sourcing →
  "Get the narrative"). Skip dark comments (abuse, death or trafficking jokes) and take the next
  clean angle. **Fallback:** when there is no caption and no usable comment (comments turned off,
  only music or emoji, nothing clean), write the headline and reaction line from what actually
  happens in the clip, from the footage and the Whisper transcript, as before. Say which caption or comment the angle came from in the pick and
  in `review.md`.
- **Subject high in the clip.** The faces sit in the top half of the clip and the beat about a
  third of the way down it, just under the headline and clear of YouTube's title and buttons at the
  bottom of the screen; the clip ends around y 1580 of 1920 (step 4 explains how).
- **No branding** (logo, profile picture, channel art) unless the owner asks for it.
- **Recreate queues are picked at random** (the owner, 2026-12-14), not top-down from the most
  popular. When a channel's notes name `analysis/<channel>/recreate-queue.md` lists, draw the batch
  with `python3 channel-shorts/tools/used_content.py pick --channel "<channel>" --count <n> <queues…>`:
  it chooses at random among the rows that channel hasn't had or skipped. If a drawn row can't be
  made (no clean source, a dark angle, a child), mark it skipped for that channel with the reason
  and draw again.
- **Headline: one plain sentence, context first.** Say what they were asked or what the situation
  was, then what happened ("Anthony Mackie and Simu Liu were asked to do their best teacher
  impression, and Mackie's was so scary that Simu couldn't stop laughing 😂"). No dangling
  "Asked to…" opener, no question fragments ("Favourite subject? …"), no bare "X vs Y", no
  result-only line without the setup. Describe the action exactly (knelt "out of respect", not "to
  inspect"). A channel's notes may fix how it opens ("When / After / The moment"); it is still one
  clear sentence.
  **It must sound natural**, the way a person would tell a friend what happened: read it aloud
  before rendering. Don't bolt a second clause onto the moment just to add drama ("…, and fans say
  her face shows she regretted it", "…, fans blamed muscle memory"); if the twist doesn't follow
  plainly from what's on screen, leave it for the reaction line or drop it. The owner rejected
  both of those on 2026-12-14 as not making sense.
- **A payoff beats freshness** (the owner, 2026-12-15, after a Codex Short built on a greeting with
  nothing happening). Every Short needs a setup and a payoff inside 6–8 s: a line that lands, a
  reaction, a reveal, a fail. A hello, a wave, a walk-in or a pose with no twist is not a Short,
  however fresh. When nothing in the time window has a payoff, widen the window (and say the clip
  is older) or tell the owner nothing good was posted; never deliver a weak moment to fill a slot.
  Links the owner sends are the exception: they are always made (Sourcing → "Get the narrative").
- **Audible dialogue carries the edit.** Prefer moments where someone says something that lands;
  the words must be clearly heard over the music in every style (Whisper on the final picking up
  the key line is the check). A moment that only works with music under it is a weak pick, unless
  it is a purely visual beat (a fall, a reveal) that reads with the sound off.
- **Reaction line: one height, near the middle, never low on the screen.** It holds one height for
  the whole Short, picked by the renderer nearest the middle of the clip where it covers faces
  least. Neither the automatic spot nor a hand-set `comment_position` may put the line's centre below
  y 1200 of 1920 (the renderer refuses a hand-set one; 1297 was still called low, 2026-12-15); when hands or faces fill the
  middle, go higher, not lower. On a short clip a high fraction can still be mid-screen (the owner
  approved Kelsey at 0.86 of a 608 px clip, y 1143). Lines "all the way at the bottom" were
  rejected on 2026-12-10 and 2026-12-15.
- **Trust the source's own rhythm; cut only what's dead weight** (the owner, 2026-12-15, pointing at
  Cine Vault's Natasha Short, youtube.com/shorts/-H2sn9IM7D8, 1.5M views). Cine Vault played that post
  as one continuous 13.8 s stretch: no jump cuts, no punch-in, the listeners' pause and "Be very careful"
  kept. Ours jump-cut over the pause, dropped a line and zoomed, and it felt choppy with a frozen frame
  at the join. Before cutting inside an exchange, ask whether the whole stretch already plays under 16 s:
  if so, start on the first word of the question and end in the gap before the next sentence, and
  leave the middle alone. Jump-cut only real dead air or a tangent, never people reacting, and never
  just to shave a second. No zoom on a shot that already reads. `dead_frames.py` reports a still that
  ends in a jump cut; a still that eases into movement in the same shot passes.
- **The setup must be on screen** (the owner, 2026-12-15, Zendaya backpack: "we dont even see the question or
  understand the context"). If the question isn't spoken in the clip, find the full interview where it is.
  If none is public, keep the source's own context shots (a title card's subject, inset photos, the
  object being talked about) instead of cropping them away, and make the headline ask the question. A
  Short that opens on an answer with no visible question is not done.
- **Every Short is a little story or timeline** (the owner, 2026-12-15/16/17, Example Channel recuts). Guide
  the viewer from setup to payoff in order:
  - **Cut on action.** Join on a movement, such as the cast starting to bend down, never on its
    result already done ("don't cut to them already knelt").
  - **Frame 0 shows the premise**, not a meaningless shot. The Pedro lift opened on RDJ's back over
    an empty street and "felt weird"; it now opens on Pedro on the floor with RDJ and Mackie
    reaching down.
  - **Start one frame inside the opening shot.** A single frame of the previous shot at frame 0 is
    a flash, and `dead_frames.py` doesn't catch it. Look at frames 0–2 of `cut.mp4`.
  - **Make the Short only about the moment the owner names.** "Only lifting him up, not the RDJ
    interview": drop a setup from another video when the owner says the moment is the content.
- **One crop through a continuous action** (2026-12-17, Pedro lift: "the zoom-ins are weird"). Never
  switch between two crops or punch-ins in the middle of one movement, or between a moment and its
  replay. Pick one framing that holds the whole action. A camera operator's own zoom in the footage
  is fine.
- **A very short moment: replay the action slower, don't pad it** (the owner, 2026-12-17). When the
  beat is too quick to read and the clip is under 6 s, play it at normal speed, then once more at
  0.5x (`setpts=(PTS-STARTPTS)/0.5`, with `minterpolate=fps=60:mi_mode=blend` for smooth frames),
  then let it run on normally to the reaction. Use the same crop as the first pass, and put a second
  boom at the top of the slow replay. Example: `videos/rdj-pedro-grown-on-me/cut.sh`.
- **When the post is a few seconds, find the outlet's full original before calling it short**
  (2026-12-17, Mackie "hips don't lie": a 3 s repost of a 73 s Complex interview). The account's
  watermark (@complexpop) names the source. Its upload titles often don't name the person, so list
  that account's uploads around the event date, open the plausible ones, and transcribe them to find
  the line. Then extend to the reaction the owner wants (Simu's "I'm leaving").
- **Write the owner's angle into the headline, with the facts right.** When the owner gives an
  angle, keep their idea and wording as a plain sentence:
  - "Pedro was so tired he needed both Mackie and RDJ to lift him up";
  - "Pedro stopped peppering the burgers the way people usually do and did it with his arms
    wrapped around Florence Pugh".
  Name everyone who does the action: both men pulled Pedro up, so both are in the headline. When
  the owner asks for a reaction line back, restore it word for word.
- **Mute host or voice-over commentary that isn't the joke** and play a CC BY track with its
  credit (2026-12-16, Avengers at RDJ's star: "mute the speech"). Keep the speech only when the
  line is the payoff.
- **Never put an effect over the punchline's words** (2026-12-15, Zendaya backpack: a boom on "he was
  in the backpack" made the line inaudible in the final). When the payoff is a spoken line, the boom
  lands in the gap right after its last word. Run Whisper on the final and confirm the punchline is
  heard; if it isn't, move the effect, don't just raise the speech.
- **Keep the sound that is the joke** (the owner, 2026-12-15). An interruption, a shout off camera, a
  crowd's reaction or a fan yelling is often the punchline: never jump-cut it out as a "pause". When
  it is quiet in the source, lift just that stretch in the cut before rendering (ffmpeg `volume` on
  `cut.mp4`, as in `videos/pugh-is-that-denis/render.sh`), then render with the house levels. A spec
  may not bury the music or effects either: in the house mix the renderer refuses a bed or boom more
  than 4 dB (FAHH 6 dB) further under the speech than the house level, `clip_db` included.
- **The channel's template is exact** (the owner, 2026-12-15). The `channel` in the spec brings its
  Studio template (highlight colour, headline font, clip position, gap, reaction-line look); a spec
  may not change any of them (the renderer refuses), and POPbuzz layouts take a 4:3 `crop` only
  (1080x810 on screen). To change a channel's look, change its Settings in Studio.
- **Sound design on every Short.** At least the vine boom on the beat (`payoff`), plus the FAHH or
  another effect where it fits (step 3, item 5); the renderer refuses a Short with no effect unless
  the spec sets `"sound": "none"` on purpose. Never re-mix or re-level a final with your own ffmpeg
  script afterwards (a `mix.sh` that swapped the house mix for plain loudnorm left a Example Channel
  Short flat, 2026-12-15): change the sound in the spec or with `shorts_sound.py`.
- **End on the beat, then a short hold.** Let the last word finish with its release and hold about
  a beat after it (the reaction), but stop before the next sentence starts and never on a still,
  silent tail (no dead frames, Review check 3).
- **Banned music:** Kevin MacLeod's "Carefree" and anything that sounds like it (sunny ukulele or
  whistle: "Life of Riley", "Wallpaper"); `sounds/index.json` marks it BANNED. "Dreamer" (soft
  piano) suits touching moments; the comedy tracks suit meme beats.

## 2. Source the moment

Follow [Sourcing](references/sourcing.md). In short: public sources only, freshest first, search by
cast and event, **watch the footage before shortlisting**, and give each candidate a link, a
timestamp and one sentence about what actually happens. Present the shortlist to the owner before
cutting unless they asked for finished Shorts.

## 3. Cut and render

Work in `channel-shorts/videos/<slug>/` (the slug names the moment, e.g. `chalamet-beard`).

1. Download the best rendition with its original audio (`yt-dlp`, see Sourcing). Check the source dimensions with `ffprobe` before framing.
2. Transcribe with Whisper for exact words and timings:
   `whisper-cli -m channel-shorts/models/ggml-small.bin -f clip.wav -l en -osrt -of clip`
   (make `clip.wav` with `ffmpeg -i source.mp4 -ar 16000 -ac 1 clip.wav`). Captions come from what is
   said and shown, never from guesses.
3. Set the in and out points: open on the action (frame 0 already shows the premise), end on a
   complete line, action or reaction, **before the speaker starts the next sentence** (no trailing
   "And…"). Keep the setup any later line refers to, so the story makes sense to a new viewer, and
   end each joined piece before any shot change in its last half second (no flash frames). The
   owner's corrections of 2026-12-12, for every Short: see Review checks 1-3. **Length, every style** (the owner's rule, 2026-12-10, worded
   from Cine Vault's newest three):
   - **6–8 s by default:** one beat and its reaction, such as a one-liner, a look or a reveal (Cine
     Vault: 5.1 s and 5.9 s).
   - **Longer only for a spoken exchange with two punchlines** (question, answer, follow-up): keep
     the setup line and each punchline, **16 s at most** (Cine Vault's two RDJ and Gwyneth exchanges,
     15.8 s each).
   - **Nothing in between:** a single line or a look never runs past 8 s.
   Drop filler and laughter gaps with jump cuts between sentences:
   `python3 channel-shorts/tools/join_cuts.py source.mp4 cut.mp4 15.15-22.95 24.95-28.5` (then render
   `cut.mp4` from 0).
4. **Plan the framing shot by shot** (merged from the reference repo's Shot Director, 2026-12-08).
   Step through the excerpt's shots (`contact_sheet.py`, or the shot changes `join_cuts.py` prints)
   and decide each one with captions hidden: who acts, who reacts, what connects them. The default is
   Cine Vault's plain view, the clip whole at its own shape with **no zoom**. Not every Short zooms:
   - none, when the wide shot already reads at phone size (most press panels, two-shots);
   - one or two **punch-ins** on the moments that matter: the line, the reaction, the gesture or the
     prop (the Thor axe Short punches in on Hemsworth's line and on the axe lift);
   - a reframe for a whole shot only when the wide view hides the subject (a speaker lost in a crowd,
     the one face that carries the beat).
   Never zoom from start to end, never zoom through a cut, and keep both people when their
   interaction is the point.
   **Keep the people and the beat high in the clip** (the owner's rule for every style, 2026-12-12; a default, not optional):
   YouTube's title and buttons cover the bottom of a Short, so a subject at the bottom is hard to
   watch. Crop off empty space *above* the people (wall, ceiling, backdrop) so the clip is shorter
   and ends around y 1580 of 1920, not at the bottom edge (e.g. `"crop": [1080, 960, 0, y]`). A
   punch-in centres the beat's exact spot (the hit, the reaction) about a third of the way down the
   clip. In a plain (no-zoom) shot the faces land in the clip's top half too: if they sit in its
   lower half, crop off the empty space above them. Check
   the frames past your out point so the beat itself is inside the cut (the Hemsworth
   head bump sat 0.6 s after the first cut's end). Punch-ins go in the spec as
   `"zooms": [{"at": 2.45, "until": 5.2, "x": 0.59, "y": 0.3, "scale": 1.8}]` (Short seconds; x and
   y are the centre as fractions of the crop) and are cut from the source pixels. The reference
   repo's automatic face tracking got 3 of 8 shots wrong on the beard Short, so every crop and
   punch-in is a decision checked on the frames, not left to a detector.
5. **Lock the sound first.** Mark the lines the Short needs (setup and payoff) with their Whisper
   times, keep every word whole with its release, and check each join; effects go on afterwards,
   under the speech.
   **Put every sound effect on a story beat** (the owner's rule, 2026-12-09). Every style gets the
   house sound automatically from both renderers (`channel-shorts/tools/shorts_sound.py`): the clip's
   own sound over an original dark bed (a different one for every Short), a -12 LUFS master, and
   the effects you place.
   - Step through the cut frame by frame and note the exact frame of each beat: the bow, the hug,
     the reveal, the swat, the look. An effect at the start or end of the Short just because it is
     the start or end is wrong.
   - **Vine boom** on the main visual beat, usually the one the reaction line names. Example: the
     frame where both men reach the bottom of the bow, under "THEY BOWED IN SYNC".
     - Put it on the word or the reveal itself, not ahead of it. Cine Vault's land on "jobs" in the
       setup line, on Law Roach walking into view, and on Gwyneth's laugh; in a 5–6 s Short that is
       about 35 % in.
     - In a long exchange, give **each punchline a boom or a FAHH**, about 6 s apart. Cine Vault's
       16 s one: boom 0.85, FAHH 7.08 on "was it any good?", boom 13.21, FAHH across the loop. A
       second boom is `"sfx": [{"name": "vine_boom", "at": …}]` and now takes the main boom's level.
   - **"FAHH"** on a comic action: a swat, a shove, a fail, an awkward miss. Example: Pedro
     swatting at RDJ. With no such beat it goes across the loop (the default), or is left out on a
     purely sweet Short.
   - These two are the primary effects, not the only ones. Add others from `channel-shorts/sounds`
     on their own beats when the content calls for them: a bonk on a hit, a ding on a realisation,
     a record scratch on a freeze.
   - The order is free: the FAHH can come before the boom. Decide from the content.
   - Write each beat's time and what happens on that frame in the spec's `audio` note and in
     `review.md`.
6. Render with the style's renderer:
   - **Paths in a spec are written from the workspace folder**, never with a user's home folder:
     `"source": "channel-shorts/videos/<slug>/cut.mp4"`, the same for `out` and `sound.song`. The
     tools find them from any working folder (`channel-shorts/tools/workspace_path.py`).
   - Cine Vault layouts (Cine Vault, Highlights, ASD Headers):
     `python3 channel-shorts/tools/render_cinevault.py channel-shorts/videos/<slug>/spec.json`.
     The effects go in the spec:
     - `"payoff": 1.84`: the vine boom;
     - `"sound": {"fahh": 5.6, "sfx": [{"name": "bonk", "at": 3.2}]}`: the FAHH and other effects
       (`"fahh": true` = across the loop, `false` = none);
     - `"sound": {"clip": "ambient"}` for crowd-only clips, `{"bed": "none"}` when the clip's sound
       is already music.
   - **Each style has its own reaction-line type** (the owner, 11 Dec 2026): Cine Vault and Highlights
     heavy italic capitals; BossClips regular slanted Arial, lowercase and chatty with a CAPS word;
     POPbuzz upright Inter Bold, small, sentence case; ASD Headers upright Poppins SemiBold; SwipeRadar
     Montserrat italic, lowercase. Put `"style": "<id>"` in the spec (bossclips, popbuzzmemes,
     asd-headers) so the preset picks it, and write the text in that style's voice and case.
   - Post-card (SwipeRadar): `python3 channel-shorts/tools/make_short.py --clip … --start … --end … --caption "…" --out …`
     with `--payoff 1.84 --fahh 5.6 --sfx bonk@3.2` (options in `channel-shorts/tools/make_short.README.md`).
   - **Changing only the sound of a finished Short needs no re-render** (about a second, picture
     untouched):
     `python3 channel-shorts/tools/shorts_sound.py FINAL.mp4 OUT.mp4 --spec channel-shorts/videos/<slug>/spec.json --payoff … --fahh … --sfx …`.
     Re-render only for caption, crop or timing changes.
   - Don't add the house effects again with `add_sfx.py`. It is only for extra effects by hand on a
     Short rendered with `"sound": "none"` / `--sound none`. The library and how to add sounds to it:
     `channel-shorts/tools/add_sfx.py` with the library in
     `channel-shorts/sounds` (names in its `index.json`; the `viral/` group holds
     the current myinstants viral sounds, including the trending "fah": `fah_original`, `fahhh_long`).
     New ones come from https://www.myinstants.com/en/categories/viral/us/: download the mp3, convert
     to 48 kHz mono wav at -16 LUFS into `viral/`, and add an `index.json` entry with its source link.
     Keep them under the speech (default gain 0.5; 0.3 for beds and laughter).
   - **A clip whose own audio is a copyrighted song (a DJ track, a pop song) gets it muted and a
     free-to-use track instead**, never the generated bed alone (a muffled bed carrying a muted
     Short sounded like a drone). Use a track from `channel-shorts/sounds/music/`: Kevin MacLeod
     tracks under CC BY 4.0, such as "Monkeys Spinning Monkeys" for goofing around, "Fluffing a
     Duck" for cheeky moments and "Sneaky Snitch" for pranks (the moods are in `sounds/index.json`).
     In the spec: `"sound": {"clip": "mute", "song": "channel-shorts/sounds/music/<name>.wav"}`.
     **Put the track's `credit` line from `sounds/index.json` in the upload description**: the
     licence requires it. Add new tracks only if they are CC BY 4.0 or from YouTube's Audio Library;
     a "no copyright" label on a random upload is not a licence. Keep a press-event's own sound only
     when it is speech or crowd noise, not a song.
   - **Effect levels:** the renderers set them; leave `boom_db` at 0.
     - **Vine boom:** about 4 dB over the speech, as measured on Cine Vault's newest three. With a
       muted or crowd-only clip it sits about 8 dB over the music, the owner's rule that the boom
       must clearly land. Before 10 Dec ours sat about 6 dB under the speech; specs that raised
       `boom_db` by hand (03-zendaya-law-roach: 6) should drop it on a re-render.
     - **FAHH:** across the loop, from 0.44 s before the end, about level with the speech to 3 dB
       over it.
     - **Other effects** sit under the boom. Harsh sounds (record scratch, airhorn) keep `"db": -8`:
       the owner set it by ear on 03 (+3 and -4 too loud, -12 a little quiet; -8 sits just over the
       music). Cine Vault's newest three use no harsh sounds, only the boom and the FAHH, so there is
       nothing to re-measure it against.
     - Every effect should be clearly heard over the music, but never jump out louder than the
       moment.
   - **The BossClips mix** (`"sound": {"mix": "bossclips", ...}`, `--mix bossclips`; the owner likes
     @bossclips001's sound, measured in `analysis/bossclips/bossclips-sound.md`): the music
     full-range, 6 dB under the clip and ducked under every spoken word, with the speech compressed and lifted; when the source's speech is itself quiet, add `"clip_db": 8, "bed_db": -6, "master": -10` to that Short's `sound` (the owner, 11 Dec 2026: speech must always be heard; 2 dB under buried it), the FAHH and vine boom 2-3 dB over the whole
     Short. Their pattern: 2-3 effects, never more: a FAHH across the loop (`"fahh": true`), the vine
     boom on the visual reveal about 40-50 % in, and sometimes a third on its own beat (a short "wow"
     voice right before the boom, or a second boom). BossClips Shorts run 6-8 s (16 s at most for a
     two-punchline exchange): one beat plus its reaction, or a story cut to its setup line and
     punchline. Use it for meme-energy Shorts; the house mix (music 10 dB under) stays the default.
     Never copy their music (an uncredited copyrighted loop); use an upbeat CC BY track from
     `sounds/music/` with its credit, or the auto bed.
7. Apply the Real-ESRGAN AnimeVideo v3 x2 pass once to every finished edit, after framing,
   captions and initial scaling. Both renderers (`render_cinevault.py`, `make_short.py`) run the
   pass automatically (`make_short.py --no-upscale` only for quick workprints).
   `render_cinevault.py` (the owner's call, 2026-12-09) upscales **only the clip**, saves it in
   `.clip-cache/` beside the output, and draws the headline and reaction line directly at
   2160x3840 on top, so text is never run through the upscaler. **A caption or reaction-line change
   re-renders in about 7 seconds**: just re-run the renderer. A new trim, crop, zoom or source
   upscales again automatically. The reaction line holds **one height for the whole Short**
   (the owner, 2026-12-12: it must not move around): the renderer scores every frame and picks the
   place nearest the middle that covers faces least. Never re-place it per shot; set
   `comment_position` (a fraction of the clip) only when the auto spot still touches the subject. For a finished
   30 fps edit from anything else, run
   `channel-shorts/tools/esrgan_clip.sh edited.mp4 final.mp4` and review the resulting file.

   Treat the first render as the workprint: review it (next step) before it goes to `reviews/`.

## 4. Review before it counts as final

Follow [Review](references/review.md) on every cut: an original point of view, the story readable
with captions hidden, whole words at every audio edge, no flash frames, no dead frames (nothing
still for 0.8 s, never still and silent for 0.3 s; the renderers print `DEAD FRAMES:` lines), the subject in frame, captions
matching what's on screen, family-friendly language. Write the findings in
`channel-shorts/videos/<slug>/review.md` against the exact file. A changed export needs a new review.

## 5. Deliver

Follow [Delivery](references/delivery.md): the final goes to `channel-shorts/reviews/<date>/NN-<slug>.mp4`
with an entry in that folder's `plan.json` (or a `publish.md`) that includes `source`, the link to
the page the footage came from (YouTube, TikTok, Instagram…; a list when the cut joins several). The
Library shows that link under the title. Then check it in the Studio Library.
Uploads go through Studio, only when the owner asks: the Library's **Upload** button for one, or
`pnpm --dir studio upload` (dry-run first) for a batch, see Delivery.

For batches, keep a distinct moment, slug and caption for each Short, review all the cuts first, then
render the finals.
