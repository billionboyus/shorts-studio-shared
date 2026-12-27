# Cine Vault Highlights style (house style)

Our own variant of the Cine Vault layout, set by the owner on 2026-12-09 from the Pedro Pascal
light-stick Short (`channel-shorts/reviews/2026-12-09/01-pedro-light-stick.mp4`). Not learned from
another channel: the layout is Cine Vault's (`analysis/cinevault/cinevault-press-tour-style.md`),
the caption colouring is ASD Mix's. (The RDJ walk-out look with ASD Mix header writing is a
separate style: `analysis/asd-headers/asd-headers-style.md`.)

## What to source
Celebrity moments first: a celebrity doing something fans notice (hyping a crowd, a reaction, a
gesture, a fan interaction, a press-tour bit). Viral reels/TikToks of these work; crop out their
burned-in captions and stickers.

## Look
- Cine Vault canvas: black 1080x1920, no brand block (`"branding": false`), the clip full width at
  its own shape starting at y 632, black below.
- Headline: Poppins SemiBold, white, **left-aligned at x 78** (`"caption_align": "left"`), sat right
  above the clip, **three lines** like Cine Vault's (46 px, 67 px pitch, emoji about 1.23× the type; written to fill three lines, about 15–19 words). Cine Vault's caption voice: one sentence, an emoji at the end is fine.
- **ASD Mix colour coding:** 2-4 key phrases (the name, the action, the punchline) in **#ffcd00**
  (`"highlights": [...]`, a phrase may wrap across lines), everything else white.
- Reaction line on the clip: Cine Vault's heavy italic capitals, per shot, as near the middle of the clip as it can be without covering a face, never lower than 0.72 of the clip; chosen automatically from the faces by the renderer (`channel-shorts/tools/comment_place.py`, the owner's rule for every style, 2026-12-10). Never at the bottom.

## Cut and sound
- **6–8 s** for one beat and its reaction; open on the action. Longer only for a spoken exchange with two punchlines: keep the setup line and each punchline, **16 s at most**. Nothing in between (the owner's rule, 2026-12-10, from Cine Vault's newest three).
  A quiet "look" moment runs about 7 s. Only a spoken exchange with two beats that can't land in
  8 s may run longer, to about 16 s at most (Cine Vault's RDJ and Gwyneth "Who's Howard?" Short ran 15.8 s,
  1.76M views in a day; [measurements](../cinevault/sound/cinevault-sound-2026-12-10.md)).
- **Sound: the house sound, added by the renderer** (`channel-shorts/tools/shorts_sound.py`; the
  default for every style since 2026-12-09):
  - The clip's own sound over an original dark bed, a different one for every Short. When the clip's
    own sound is a song (likely copyrighted), mute it first (keep speech when the moment is about what
    is said).
  - Cine Vault's own bed is "Just Asking at Night (Night Theme I)" by Max Specter, low-passed at about
    2 kHz and about 14 dB under the speech. It is commercial (the same track as BossClips), so ours stays original.
  - A silent "look" or shopping moment: `"sound": {"clip": "mute"}`. The bed plays alone with the FAHH on the
    loop and no vine boom (Cine Vault's Evans at MINISO, 7.0 s).
  - A **vine boom on the main visual beat** (`"payoff"`, Short seconds), usually the beat the
    reaction line names. A longer exchange with two beats may have a second boom at the same level:
    `"sfx": [{"name": "vine_boom", "at": <s>, "db": 1}]`. Cine Vault's RDJ Short booms on the cut to his stare,
    then on her "Who's Howard?".
  - The **"FAHH" on a comic action** (`"sound": {"fahh": <seconds>}`): a swat, a shove, a fail.
    With no such beat it goes across the loop (the default, starting about 0.45 s before the last frame, as
    Cine Vault's do), or `false` on a purely sweet Short.
  - These two are the primary effects, not the only ones. Add others from `channel-shorts/sounds`
    on their own beats when the content calls for them (`"sound": {"sfx": [{"name": "bonk", "at": 3.2}]}`).
    The order is free: the FAHH can come before the boom. Choose what fits the content.
  - Pick both beats from the frames, never the start or end just because it is the start or end.
  - `"sound": {"clip": "ambient"}` for crowd-only clips.
  - Don't add these again with `add_sfx.py`.
- Every final gets the Real-ESRGAN x2 pass (the renderer does it): 2160x3840.

## Spec example
```json
{"source": ".../source_music.mp4", "start": 0, "end": 8.5, "crop": [1080, 852, 0, 298],
 "branding": false, "caption_align": "left",
 "caption": "Pedro Pascal hyping up the crowd with a light stick is still the best video of him ever 😭",
 "highlights": ["Pedro Pascal", "light stick", "best video"],
 "overlay": "HE'S HAVING THE TIME OF HIS LIFE 😭", "out": ".../reviews/<date>/NN-<slug>.mp4"}
```
Render: `python3 channel-shorts/tools/render_cinevault.py channel-shorts/videos/<slug>/spec.json`
