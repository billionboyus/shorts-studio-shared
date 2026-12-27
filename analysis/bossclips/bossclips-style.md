# BossClips style (house style)

Set by the owner on 2026-12-09. It is our ASD Headers look (Cine Vault layout, ASD Mix header
writing and orange colour coding, Poppins), cut and mixed the way @bossclips001 does it: short,
music-driven, two or three effects, sourced from official pages the same day.
- The measurements are in [bossclips-sound.md](bossclips-sound.md).
- The look comes from [ASD Headers](../asd-headers/asd-headers-style.md).
- First Shorts: `channel-shorts/reviews/2026-12-09/08-chalamet-pattinson-vape.mp4`,
  `09-mini-doom-mic.mp4`, `10-evans-miniso-shanghai.mp4`.

## What to source
Celebrity and film-cast moments: press tours, fan events, premieres, arrivals, a star out in the
city. The best are candid, funny or sweet, and show a reaction or bit that reads in one beat.
- **Official pages only, posted the same day.** Use studio, film, cast-event and outlet accounts on
  TikTok and Instagram, such as `marvel`, `marvelstudios`, `marvel_uk`, `dunemovie`, `etalkctv`, `enews`,
  `people`, and city or news accounts for an overseas stop (`city_news_service`). BossClips sources
  this way (the owner's observation, 9 Dec).
- **TikTok:** sweep each account's latest posts (`yt-dlp --flat-playlist -I 1:25 …@ACCOUNT`, see the
  shorts skill's Sourcing).
- **Instagram:** a public reel downloads without a login (`yt-dlp -o ID.mp4
  https://www.instagram.com/reel/ID/`), but profiles can't be listed from the shell. Take reel links
  from the owner, from cross-posts and from news coverage.
- **Credit** the page (and the original filmer, when the page names one) in the description.

## Look (same as ASD Headers)
- Black 1080x1920 canvas, no brand block (`"branding": false`). The clip is full width at its own
  shape from **y 620**, up to 1220 px tall, with the header right above it: put `"style": "bossclips"`
  in the spec (render_cinevault.py preset; the owner raised it 80 px from ASD Headers' y 700 on
  2026-12-11).
- **Crop out burned-in subtitles, captions and logos.** Official reels nearly always have them.
  Crop the top to the band above them, with the faces kept in frame. Check a frame zoomed in for
  slivers of a logo badge.
- **Header:** Poppins Medium 44, white, flush left (`"caption_align": "left"`, `"caption_weight":
  "Medium"`, `"caption_size": 44`), right above the clip, up to 4 lines. Put 2–4 key phrases in
  deep orange **#ff6a13** (`"highlights"`; the preset's `"highlight_color"`, the owner's call on
  12 Dec 2026, replacing ASD yellow #ffcd00).
- **Reaction line:** BossClips' own look (measured on @bossclips001, 11 Dec 2026; `"comment_look": "bossclips"`, set by the preset): regular-weight slanted Arial about 52 px, white with a thin dark outline. Write it lowercase and chatty, one word in CAPS for emphasis, a period, then 😭 ("y'all really did Anthony DIRTY. 😭"), 4–8 words. Not Cine Vault's capitals. Held at one height for the whole Short (it never moves, the owner's rule of 12 Dec 2026), as near the middle of the clip as it can be without covering a face over all its frames, never lower than 0.72 of the clip; chosen automatically by the renderer (`channel-shorts/tools/comment_place.py`, every style).
  Move it off faces: on tight close-ups it goes between the eyes and the mouth (0.66 on the
  Chalamet Short).

## Header text (ASD Mix rules)
- Two sentences, 110–170 characters, **past tense**.
  - Sentence 1: the moment, with full names.
  - Sentence 2: our own take, 5–14 words.
- No emoji, no CAPS for emphasis, no "fans say", and never open with When/After/While.
- Write `videos/<slug>/publish.md` with the 4 headers, the description, 2 extra titles and 3 SEO
  titles.
- The description ends with 5 hashtags (`#Shorts` last), the fair-use block, the video credit and
  the music credit line.

## Cut
- **6–8 s** (the owner's rule for every style, 2026-12-10; BossClips itself runs 6.9–9.0 s): one beat
  plus its reaction. Longer only for a spoken exchange with two punchlines: keep the setup line and
  each punchline, **16 s at most**. Nothing in between.
  - For a story, keep only the setup line and the punchline.
  - For a montage, keep one short line per person.
- Join pieces at shot changes or in a pause, with every word whole: `join_cuts.py` snaps to shot
  changes. Check the level envelope at each join.
- Open on the action. Frame 0 already shows the premise.

## Sound: the BossClips mix
`"sound": {"mix": "bossclips", ...}`. Levels are in `BOSSCLIPS_LEVELS`, `tools/shorts_sound.py`.
- **Music is loud and full-range, but the words always win** (the owner, 11 Dec 2026: "we can't hear what they are saying"): 6 dB under the clip and ducked a further ~6-8 dB while anyone speaks, with the speech compressed and given a presence lift. A clip whose speech is itself quiet (a question shouted on a noisy carpet, like the Pattinson sandworm Short) gets `"clip_db": 8, "bed_db": -6, "master": -10` in its `sound`; check it against a Short whose speech is fine. Not muffled. (Until 11 Dec it sat 2 dB under, which buried red-carpet speech under crowd noise.)
  - Use an upbeat CC BY track from `channel-shorts/sounds/music/`, and put its `credit` line from
    `sounds/index.json` in the description.
  - BossClips' own loop is "Just Asking at Night (Night Theme I)" by Max Specter (a commercial game
    soundtrack). Never use it or any other copyrighted song.
  - If the clip's own audio is music, mute it (`"clip": "mute"`).
  - Keep speech when the moment is about what is said.
- **Two or three effects, never more:**
  - the **FAHH across the loop** (`"fahh": true`);
  - the **vine boom on the visual reveal** (`"payoff"`), usually 40–60 % in: the punchline word,
    the gesture or the reveal;
  - sometimes a third effect on its own beat (`"sfx"`): a short "wow" voice just before or on a
    reveal (we use `wow_owen_wilson`), or a second boom.
- The master is -12 LUFS with true peaks under -1 dBTP. The renderer does this; don't copy their
  clipping masters.
- Every final gets the Real-ESRGAN x2 pass (2160x3840), which the renderer runs.

## Spec example
```json
{"source": ".../videos/<slug>/cut.mp4", "start": 0.0, "end": 8.1,
 "crop": [1072, 1211, 0, 150], "clip_top": 700, "branding": false,
 "caption_align": "left", "caption_weight": "Medium", "caption_size": 44,
 "caption": "Chris Evans landed in Shanghai and went straight to MINISO, carrying a giant red shopping bag through the store. Captain America has his priorities straight.",
 "highlights": ["Chris Evans", "went straight to MINISO", "Captain America has his priorities straight."],
 "overlay": "FIRST MISSION: SHOPPING 😭", "comment_position": 0.62, "payoff": 3.1,
 "sound": {"mix": "bossclips", "clip": "mute", "song": ".../sounds/music/fluffing_a_duck.wav",
           "fahh": true, "sfx": [{"name": "wow_owen_wilson", "at": 6.0}]},
 "out": ".../videos/<slug>/final.mp4"}
```
Then run `python3 channel-shorts/tools/render_cinevault.py channel-shorts/videos/<slug>/spec.json`.
To change only the sound later, use sound-only mode:
`python3 channel-shorts/tools/shorts_sound.py FINAL.mp4 OUT.mp4 --spec …/spec.json`.
