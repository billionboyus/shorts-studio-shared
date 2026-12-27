# POPbuzz Memes style: Marvel meme Shorts (from @popbuzzmemes)

Analysis of the channel's 20 latest Shorts (uploaded 28–30 Nov 2026), downloaded and measured frame by frame. The channel has no long videos; it posts about 7 Shorts a day.

## What they post

- **Subject:** Marvel only: MCU films and series, plus Fox X-Men and Raimi's Spider-Man.
- **Three kinds of clip:**
  - **In-movie moments (11 of 20).** A funny or cool beat from a film scene: Wolverine's claw middle finger, Thor and Stormbreaker, Star-Lord's F-bomb, "Avengers assemble" turning into "Flame on".
  - **Behind the scenes and bloopers (8).** Raimi's train fight, Endgame green screen, Loki lifting Mjolnir, Thor and Ant-Man dancing.
  - **News (1).** James Spader returning as Ultron.
- **Views:** median about 95k, top 2.7M. The best performers are:
  - famous lines that land with the original sound (the F-bomb, "you have the little one", "Flame on");
  - behind-the-scenes footage of big franchises.

## Format (every Short)

| | |
|---|---|
| Size | 1080×1920, 30 fps |
| Length | **5.0–8.4 s** (median 5.9; 9 of 20 are 5.0–5.5) |
| Cuts | One continuous shot in 16 of 20. Up to 2 hard cuts, always inside the same scene. No transitions, zooms or replays. |
| Background | Black |

### Our framing: use these numbers (owner-approved, 10 Dec 2026)

The owner approved this look as final on 10 Dec 2026, after trying 22, 29, 60 and 80 px gaps. It is the layout of the snake-story and mug Shorts (reviews/2026-12-12/02 and 06). Every Example Channel Short uses it.
At 1080×1920 layout px (delivered at 2160×3840):

| | Value (1080×1920 layout px) |
|---|---|
| Branding | **None**: no avatar, channel name, handle, logo or watermark |
| Headline | Poppins SemiBold **51 px**, white with the subject's name in yellow, centred, wrapping inside 910 px, up to 4 lines (3 is the target) |
| Line pitch | **77 px** |
| Gap | **40 px** from the last line's descenders (**y 609**) to the clip; the headline stacks upward from there (3 lines: first line's top at y 403; 4 lines: y 326). A last line without descenders or emoji shows a little more black (53–69 px) |
| Clip | a **4:3 window** of the picture, full width: **1080×810 at y 650–1459** |
| Below the clip | black to the bottom |

With `render_cinevault.py` the preset carries all of it:

```json
"style": "popbuzzmemes",
"crop": [<h*4/3>, <h>, X, <y>],
"highlights": ["<subject's name>"]
```

The preset is `clip_top 650, caption_size 51, caption_line_height 77, caption_gap 16, caption_weight SemiBold, caption_lines 4`.
Keys in the spec still override it.

**The crop.** First find the picture inside any letterbox with `ffmpeg -i SRC -vf cropdetect -f null -`. For example,
Doomsday's official clips give `1920:804:0:138` and Endgame/Ragnarok film clips `1920:800:0:140`. Take a 4:3 window of that
picture's full height: `[1072, 804, X, 138]` or `[1067, 800, X, 140]`; a full 1080 frame gives `[1440, 1080, X, 0]`. Choose X from
the frames so every shot keeps its subjects (Thor & Steve: X 380; Gambit and Beast: X 700).

Write the headline to fit three lines at 51 px: about 12–16 words plus the emojis.
The reaction line is drawn upright in Inter Bold about 36 px, white with a thin dark outline, sentence case (measured on @popbuzzmemes, 11 Dec 2026; the preset sets `"comment_look": "popbuzzmemes"`), at a height set per shot. Use comment_place.py or set
`comment_positions` by hand, never below 0.72 of the clip and never over a face.

The reference channel measured differently. Its last three Shorts (P2WRPNeNU9k, p0AR75SQcyg, xzewlhFxN_c) showed the whole 16:9
frame at 1080×607, y 628, with a 32 px gap. The owner asked for the bigger 4:3 picture, so we don't copy that.

### The reference channel's layout, top to bottom (@popbuzzmemes, in the app's 720×1280 units)

Their brand block is shown here for reference only. **Our Shorts carry no branding unless a render asks for it.**

1. **Brand block**, starting at about y 120:
   - circular avatar, about 82 px wide, with a white ring;
   - the name `POPBUZZMEMES` in bold capitals with "BUZZ" in yellow, followed by a blue verified badge;
   - the handle `@popbuzzmemes` underneath in italic.
2. **Headline**, centred, 2–4 lines, white, ending in emojis.
3. **The clip**, full width. It starts at about y 470 and ends at about y 1050, then black to the bottom. The 16:9 source is cropped in slightly (about 720×580).
4. **Reaction line**, drawn on the clip about three quarters of the way down:
   - small white text with a thin black outline;
   - sentence case, not italic;
   - wrapped narrow, to about half the frame width, over 1–3 lines;
   - ends with an emoji.

### Two headline looks (both in use)

| | Look A: plain (10 Shorts) | Look B: highlighted (10 Shorts) |
|---|---|---|
| Font | Inter-like semibold, about 34 px | Larger rounded sans, about 50 px, tighter lines |
| Colour | All white | White, with the **first name** (character, actor or film) in yellow `#FBCD00` |
| Median views | about 60k | **about 270k** |

Look B also has the larger video band (cropped deeper). Topic is a confound, but B wins clearly.

## Headline writing

- One or two casual sentences, 13–30 words, present or past tense.
- Uses fan slang ("bro", "casually", "really", "literally", "like it was nothing").
- Always ends with 1–2 emojis: 😂😂, 😭💀, 😭🔥, 😂⚡, 😂❤️.
- It is not a dry news line, and it never asks the viewer a question.

Recurring shapes:

- **[Character] [did X] like [it was nothing / they don't have a movie to finish].**
  - "Wolverine really took the time to retract two claws just to give Cyclops the middle finger 😂😂"
- **[Character] tried/thought [plan], but [other] [twist].**
  - "Falcon tried to use the same shield-throwing move on Red Hulk, but he wasn't ready for what happened next 😂😂"
- **Behind the scenes (of [film]) shows [who] [doing X].**
  - "Behind the scenes shows Thor and Ant-Man goofing around and dancing like they don't have a movie to finish 😂😂"
- **[Moment] will never not be funny / never gets old.**
  - "Thor letting steve wield mjolnir but drawing the line at stormbreaker will never not be funny 😂⚡"
- **[Studio/character] really [did a notable thing].**
  - "Marvel really gave star-lord the first F-bomb in MCU history 😭💀"

In look B the highlight goes on the **subject's name** (Marvel, Bruce, Deadpool, Thor, Loki, "iron man", "Spider-man 2", "no way home"). That is the opposite of the app's default rule, which highlights actions and keeps names plain.

## Reaction line (on the clip)

- 3–9 words, sentence case, ending with 😂, 😂😂 or 😭.
- A second punchline in the voice of a friend watching. It is often a "bro" verdict:
  - "Bro, read the room 😂"
  - "Bro couldn't catch a break 😂"
  - "Wolverine has absolutely no respect for anybody 😂😂"
  - "Making it look that easy 😂"
  - "They forgot they were supposed to be superheroes 😂😂"
- Sometimes it quotes the clip's key line ("you have the little one") or adds a fact ("then comes Deadpool & Wolverine with approximately 119 f-bombs! 😂").

## Audio

- **Dialogue clips (7 of 20)** keep the film's own sound, and the joke is often the line itself: "open the f***ing door", "Avengers, assemble", "you have the little one".
- **Silent, action and behind-the-scenes clips (about 9)** replace the sound with a trending song (two share the same track).
- Loudness is not normalised: −27 to −5 LUFS.

## Upload copy

- **Title:** the headline sentence, cut at about 100 characters, followed by one relevant hashtag (our rule for every channel; the reference uses 3–5). No capitals gimmick.
- **Description:**
  - two short paragraphs retelling the moment, with emojis and "bro";
  - 7–12 hashtags (the reference uses about 30; our rule for every channel is 7–12);
  - the disclaimer from `channel-shorts/disclaimer.txt` last, after the hashtags (Studio adds it).
- **Tags:** 3 or 4.

## How this maps onto Moments

| POPbuzz | App today |
|---|---|
| Black `classic` layout: brand block, caption, video | Ours drops the brand block (no branding by default); caption and video as measured above |
| Centred headline, Inter or a larger rounded sans | Alignment, font and size are already template settings |
| Yellow highlight on names | Highlight colour is a setting, but the caption rules highlight actions and forbid names and emojis |
| Casual "bro" headline with emojis | Default rules are dry, past-tense SwipeRadar news lines with no emojis |
| Reaction line: sentence case, bottom third, narrow wrap | Overlay line: lowercase italic, top of the clip, one row |
| Video band ends about y 1050 with black below | Video runs to the bottom of the frame |
| Two-colour name and verified badge | Single-colour name, no badge |
| Trending song on silent clips | No music |
| 5–8.4 s clips | 6–9 s cuts (a product rule) |
| Sources: film scenes and behind-the-scenes footage | Sourcing looks for celebrity press-tour clips |
