# ASD Headers style (house style)

Our own style, set by the owner on 2026-12-09 from the RDJ walk-out Short
(`channel-shorts/reviews/2026-12-09/02-rdj-doomsday-walkout.mp4`). Cine Vault's layout with ASD Mix's
header writing and yellow colour coding, set in Poppins. Not learned from another channel.
Differs from Cine Vault Highlights (`analysis/cinevault-highlights/`) in the header: written to the
ASD Mix rules, no emoji, plus a full ASD Mix text package; and the reaction line sits higher.

## What to source
Celebrity moments first: a celebrity doing something fans notice (a walk-on, hyping a crowd, a
reaction, a gesture, a fan interaction, a press-tour bit). Viral reels/TikToks of these work; crop
out their burned-in captions and stickers.

## Look
- Cine Vault canvas: black 1080x1920, no brand block (`"branding": false`), the clip full width at
  its own shape starting lower than Cine Vault, at **y 700** (`"clip_top": 700`), black below.
- **Header: Poppins Medium, white, flush left at x 78** (`"caption_align": "left"`,
  `"caption_weight": "Medium"`, `"caption_size": 44`, a touch smaller than Cine Vault's 48), right
  above the clip, max 4 lines. Lighter than SemiBold, on the
  owner's request (2026-12-09).
- **ASD Mix colour coding:** 2-4 key phrases (the name, the event or action, the punchline) in
  **#ffcd00** (`"highlights": [...]`, a phrase may wrap across lines), everything else white.
- Reaction line on the clip: upright Poppins SemiBold about 42 px in sentence case with one emoji, its own look so it isn't Cine Vault's (the owner, 11 Dec 2026; put `"style": "asd-headers"` in the spec, which also sets the clip at y 700 and the header). Placed per shot, as near the middle of the clip as it can be without covering a face, never lower than 0.72 of the clip; chosen automatically from the faces by the renderer (`channel-shorts/tools/comment_place.py`, the owner's rule for every style, 2026-12-10). `"comment_position": 0.52` is now the preferred height the renderer aims for
  (about y 1335, mid-screen), well above the Shorts buttons, title and description.

## Header text (ASD Mix writing rules, `~/Downloads/asd-mix.skill`)
- Two sentences, 110-170 characters, **past tense** ("Robert Downey Jr. walked onto…", not
  "walks"/"is walking"; the owner's rule, overriding the skill's present tense). Sentence 1: the
  moment with the full name (or the question and who answers). Sentence 2: the channel's own take, 5-14 words.
- No emoji, no CAPS for emphasis, no "fans/viewers/people say", never open with When/After/While.
- Write all 4 headers (controversial, interesting, common, my pick), the description (3 lines,
  5 hashtags ending #Shorts, the A-H / I-P / Q-Z disclaimer), 2 extra titles and 3 SEO titles into
  `videos/<slug>/publish.md`. The chosen header goes on the video; the title and description go in
  the batch `plan.json`.

## Cut and sound
- 6-8 s (the owner's rule for every style, 2026-12-10), the best moment only; open on the action.
  Longer only when the moment can't land in 8 s.
- **Sound: the house sound, added by the renderer** (`channel-shorts/tools/shorts_sound.py`; the
  default for every style since 2026-12-09, first used here on
  `reviews/2026-12-09/07-pedro-rdj-bow.mp4`):
  - The clip's own sound over an original dark bed, a different one for every Short. When the clip's
    audio is a song or loud venue audio, mute it first. Keep speech when the moment is about what is
    said.
  - A **vine boom on the main visual beat** (`"payoff"`, Short seconds): the pose, the point, the
    reveal, the bow. Usually it is the beat the reaction line names.
  - The **"FAHH" on a comic action** (`"sound": {"fahh": <seconds>}`): Pedro swatting at RDJ. With no
    such beat it goes across the loop (the default), or `false` on a purely sweet Short.
  - These two are the primary effects, not the only ones. Add others from `channel-shorts/sounds`
    on their own beats when the content calls for them (`"sound": {"sfx": [{"name": "bonk", "at": 3.2}]}`).
    The order is free: the FAHH can come before the boom. Choose what fits the content.
  - Pick both beats from the frames, never the start or end just because it is the start or end, and
    write them in the spec's `audio` note and in `review.md`.
  - `"sound": {"clip": "ambient"}` for crowd-only clips.
  - Don't add these again with `add_sfx.py`.
- Every final gets the Real-ESRGAN x2 pass (the renderer does it): 2160x3840.

## Spec example
```json
{"source": ".../videos/<slug>/source_music.mp4", "start": 0.0, "end": 8.8,
 "crop": [1080, 1220, 0, 420], "clip_top": 700, "branding": false, "caption_align": "left",
 "caption_weight": "Medium", "caption_size": 44,
 "caption": "Robert Downey Jr. walked onto the Avengers: Doomsday stage like the whole franchise belonged to him. Honestly, he wasn't wrong.",
 "highlights": ["Robert Downey Jr.", "Avengers: Doomsday", "Honestly, he wasn't wrong."],
 "overlay": "MAIN CHARACTER ENERGY 😭", "comment_position": 0.52,
 "payoff": 4.9, "sound": {"fahh": 6.9},
 "out": ".../videos/<slug>/final.mp4"}
```
Then: `python3 channel-shorts/tools/render_cinevault.py channel-shorts/videos/<slug>/spec.json`.
The renderer adds the bed, the vine boom and the "FAHH" itself, so there is no separate `add_sfx.py`
step.
