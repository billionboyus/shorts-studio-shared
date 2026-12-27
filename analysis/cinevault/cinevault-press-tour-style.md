# Cine Vault style: celebrity press-tour Shorts (from @cinevault.mp4)

Analysis of the channel's 40 latest uploads (30 Nov – 5 Dec 2026), downloaded and measured frame by frame, with every clip transcribed and scanned for cuts and loudness. The channel posts only Shorts (it has no videos tab), 6–10 a day, to about 69k subscribers.

## What they post

- **Subject:** celebrities from the films of the moment, filmed on press tours: premieres, red carpets, junkets, podcasts, talk shows, fan events, photo shoots.
  - The same casts come back every day. In these 40: *The Hunger Games: Sunrise on the Reaping* (Mckenna Grace 9, Inde Navarrette 5, Joseph Zada 3), *Dune: Part Three* (Zendaya 6, Timothée Chalamet 2, Florence Pugh), and *Avengers: Doomsday* (Hemsworth, RDJ, Pedro Pascal, Simu Liu, Hugh Jackman).
  - Now and then a film scene with a fan angle (Peeta and Katniss, Bucky and Sam, Cyclops in the Doomsday trailer).
- **Two kinds of clip:**
  - **A moment (21 of 40, 4.4–8 s):** something you see: a look, a reaction, a hug, a security team tackling a fan, two actors staring at each other. Nine of these replace the clip's sound with a music track (fashion looks, photo shoots).
  - **An answer (19 of 40, 10–37 s):** someone says something worth hearing, kept from the question to the end of the answer: Zendaya calling Tom Holland "my husband", Florence Pugh refusing to choose between Dune and Avengers, Mckenna Grace on child actors.
- **Views:** median 121k; top 10.0M (security rushing a man at Hemsworth, 6.9 s) and 6.9M (Zendaya, Florence Pugh, Anya Taylor-Joy and Ida Brooke together at the Dune 3 premiere, 5.4 s).

| Length | Shorts | Median views | Top |
|---|---|---|---|
| 4–8 s | 21 | 90k | 10.0M |
| 8–16 s | 7 | **243k** | 4.9M |
| 16–37 s | 12 | 101k | 834k |

| Sound | Shorts | Median views |
|---|---|---|
| The clip's own sound (speech, screams, laughs) | 31 | **140k** |
| A music track instead | 9 | 37k |

In that batch the clip's own sound clearly won; music was used only for silent-looking clips such as fashion shots. **Since about 6 Dec 2026 that has changed.** Every one of the next 17 Shorts has music, a vine boom on the payoff and a "FAHH" across the loop: see [Sound and music](#sound-and-music) below.

## Format (every Short)

| | |
|---|---|
| Size | 1080×1920, 30 fps |
| Length | 4.4–37 s (median 7.0) in the earlier batch; **4.4–13.5 s (median 6.0) since 6 Dec**, and one 15.8 s exchange on 9 Dec. See the length rule under [Sound and music](#sound-and-music). |
| Cuts | One continuous clip in 32 of 40. The rest are a promo, a TikTok or a two-angle comparison that already had cuts. No transitions, zooms or replays. |
| Loudness | −8 to −23 LUFS integrated (median about −13) in the earlier batch; −7 to −17 (median −11.7) since 6 Dec, with true peaks up to +0.9 dBTP. Not normalised. |
| Background | Black, with a faint dark texture behind the headline |

### Project typography

Use white Poppins SemiBold (600) for the headline and white Arial Narrow Bold Italic
(700 italic) for the comment.

**Headline, measured on 8 Shorts (10 Dec), what `render_cinevault.py` now draws:**

- **Three lines, every time** (8 of 8). The first two run nearly the full column and the third is shorter.
  - Write the caption to fill three lines: about 15–19 words.
  - The renderer sets a longer caption smaller until it fits three lines (down to 38 px) and warns. Shorten the wording instead.
- **Size:** 46 px on the 1080×1920 canvas, the same on every Short; line pitch 67 px.
- **Width:** centred in a column about 910 px wide (85 px margins); the widest lines measure 870–880 px.
- **Wrapping:** greedy word wrap, no hand balancing.
- **Emoji:** at the end, about 1.23× the type size (57 px), its foot on the baseline. Taller than the capitals, not text-sized. Outline the comment in solid `#0a0a0b` at 2 px.
The [Stormbreaker reference](https://www.youtube.com/shorts/F37GWm2Vmf0) uses a centered
three-line headline above the footage and an italic comment near its lower edge. On the
1080×1920 canvas, the headline is 46 px (above) and the comment about 44 px.
**No branding by default** (the owner's rule, 10 Dec 2026, every style): our Shorts carry no brand block, logo or watermark unless a render asks for it (`"branding": true`). Unbranded, the footage starts at y=632 with an 8 px headline layout gap.
Keep the headline in its 910 px column (85 px margins).
Place the comment above any source ticker or burned-in subtitles. After editing, the renderer applies Real-ESRGAN AnimeVideo v3 x2 to the complete frame for a 2160×3840 final with the edited audio.

## Layout, top to bottom (in the app's 720×1280 units)

1. **Brand block** at about y 130, left of centre (theirs, for reference; ours is off unless asked):
   - round picture, about 88 px;
   - the name `CINEVAULT` in heavy capitals (a geometric black weight), about 34 px;
   - the handle `@cinevault.mp4` underneath, regular weight, light grey.
   - No verified badge, no highlight colour.
2. **Headline**, centred, white, a geometric semibold (Poppins-like) at about 31 px, line height about 44 px, three lines (8 of 8 measured 10 Dec). No coloured words.
3. **The clip**, full width, right under the headline (from about y 400), **at its own shape**: a 16:9 clip is about 405 px tall and leaves black below it; a 4:5 or 9:16 clip runs to the bottom. It is never cropped to a fixed band.
4. **Reaction line** on the clip, about two thirds of the way down it:
   - **bold italic capitals**, white, with a dark outline and soft shadow, about 22–26 px;
   - 2–6 words, one row. **Since 9 Dec usually no emoji** (3 of the newest 3: "BRO SAID JUST A FEW CRUMBS", "THE OUTFIT MATCHES THE ATTITUDE.", "THE WAY HE SAID "YEAHHH""). Before that, most ended in one;
   - placed off the faces: about 56 % down a close-up (under the eyes), about 63 % on a seated two-shot, about 32 % on a full-length shot;
   - centred.
5. **Watermark** (theirs; we don't add one): `CINEVAULT` in heavy italic capitals, white at about 40% opacity, just under the reaction line.

## Sound and music

Measured on the 17 most recent Shorts (6–9 Dec 2026). The method: Demucs stems, loudness measured with `ffmpeg` `ebur128`, and the SFX matched sample by sample against our library. The per-video table is in [sound/cinevault-sound-2026-12-09.md](sound/cinevault-sound-2026-12-09.md). Two more (the owner's picks, 10 Dec: RDJ and Gwyneth's "Who's Howard?", Chris Evans at MINISO) are in [sound/cinevault-sound-2026-12-10.md](sound/cinevault-sound-2026-12-10.md). That check also named the bed.

### Length rule

- **Our rule (the owner's, 2026-12-10, reworded from the newest three):**
  - **6–8 s by default:** one beat and its reaction, such as a one-liner, a look or a reveal. Cine Vault's newest run 5.1 s and 5.9 s.
  - **Longer only for a spoken exchange with two punchlines** (question, answer, follow-up).
    - Keep the setup line and each punchline, and cut the gaps.
    - **16 s at most.** Cine Vault's two RDJ and Gwyneth exchanges are 15.8 s each.
  - **Nothing in between:** a single line or a look never runs past 8 s.
  - The measurements below are Cine Vault's own; the newest are in [sound/cinevault-sound-2026-12-10b.md](sound/cinevault-sound-2026-12-10b.md).
- **Cut 5–9 s; 6 s is typical.** 10 of 17 run under 7 s, and nothing passes 14 s.
  - Go to about 10 s only for a spoken answer, which runs from the question to the last word.
  - Go to about 13 s only for a film scene that needs its setup.
  - Go to about 16 s for a spoken exchange with two beats, from the question to the punchline (RDJ and Gwyneth, 15.8 s, 1.76M views in a day). The quiet "look" moments stay about 7 s (Evans at MINISO, 7.0 s).
- **Open 1–4 s before the payoff,** so the payoff lands around 2 s in (measured 1.1–4.2 s, median 2.05 s).
- **Hold the reaction for 4–6 s after the payoff,** then end. No fade at either end.

### Music: always, one of three ways

The background bed is **"Just Asking at Night (Night Theme I)" by Max Specter** (Shazam, 10 Dec, on five Cine Vault Shorts). It is the same track BossClips uses, low-passed here at about 2 kHz. It is a commercial game soundtrack, so our renders use an original bed shaped the same way, never this track. That bed is `make_night.py` through `shorts_sound.py`, rebuilt on 10 Dec from the track's stems (the first version, a jazzy groove with drums, didn't sound like it):
  - no drums and no bass: held chords only, mono;
  - soft, nearly pure tones, each a pair of detuned voices beating at about 2 Hz;
  - a worn-tape pitch wobble of about ±20 cents;
  - D minor with the Dorian B (Dm6, Dm, F add9, Am7-type chords) over a held D–F pedal, one to two bars a chord at about 70–80 BPM;
  - a different progression, voicing and top line for every Short.


1. **The clip's own sound plus a background bed** (13 of 17).
   - The bed is a dark, muffled track with no drums: its energy sits at 150–500 Hz, nothing above about 2 kHz, and there is no clear beat.
   - It starts at 0.0 s and runs to the end. It is never ducked; its level is set once per Short:
     - **about 9–12 LU under** speech that matters (an answer, a line);
     - **about level with** a clip that is only crowd or room noise, where the bed is most of what you hear.
   - The clip's sound is kept, never muted.
2. **A real song replaces the clip's sound** (4 of 17).
   - This is for "look", arrival and cast-together Shorts with nothing to hear: the Dune 3 premieres, Chris Evans arriving, the Golden Globe scream.
   - Their songs: The Smiths' "Heaven Knows I'm Miserable Now", used twice on the same sung section, and two other sung songs.
   - The song starts at 0.0 s, loud. These are the loudest Shorts (about −9 LUFS).
   - These are trending songs, not library music. We can't bake them into an API upload without a Content ID claim, so our version uses the bed. A song from YouTube's Shorts audio library can only be added in the YouTube app.
3. **The clip muted, the bed alone** (since 9 Dec: Evans at MINISO).
   - This is for a silent "look" or shopping moment with nothing to hear.
   - The bed plays full-range (it is the only sound), and the FAHH crosses the loop.
   - A vine boom goes on the reveal when there is one: the Zendaya and Law Roach Short (9 Dec) booms at 2.15 s as Law Roach comes into view, about 5 dB over the bed. Evans at MINISO had none.
   - Ours: `"sound": {"clip": "mute"}`.

### Sound effects: two, and only these two

- **Vine boom on the payoff** (7 of 17 had exactly one; since 9 Dec a longer exchange can have **two**, one per beat).
  - **Two beats:** the RDJ and Gwyneth Short (15.8 s) booms at 2.02 s on the cut to RDJ's deadpan stare after her question, and again at 9.86 s on her "Who's Howard?". Both are at the same level. Ours: `"payoff"` for the first and `"sound": {"sfx": [{"name": "vine_boom", "at": 9.86, "db": 1}]}` for the second (`db` 1 matches the first boom's level under speech).
  - **What it lands on:** the exact frame of the beat: he grabs both hammers, the fist bump, the hug, the moment she appears behind him, the cut to the co-stars laughing. A red circle drawn onto the clip appears with it.
  - **Level:** usually the loudest moment of the Short, about −6.5 dB RMS with a 0 dBFS peak, roughly 6–9 dB over the speech. Under an interview answer it is about 9 dB softer.
  - **Re-measured on the newest three (10 Dec), Demucs stems:**
    - The main boom's first 0.6 s sits **about 4 dB over the speech**, and the master clips on it.
    - A boom on a reaction shot sits about 5 dB softer.
    - With the clip muted, the boom sits about 5 dB over the bed.
    - Ours (`shorts_sound.py`) now matches this under speech, and goes louder over music (about 8 dB, the owner's rule that the boom must clearly land).
  - **Placement:** on the word or the reveal itself, never ahead of it: "jobs" in the setup line, Law Roach walking into view, Gwyneth's laugh. In a 5–6 s Short it falls at about 35 %.
  - **Per punchline:** the 16 s exchange has a boom and a FAHH on each punchline, about 6 s apart: boom 0.85, FAHH 7.08 (on "was it any good?"), boom 13.21, FAHH across the loop.
  - **When:** only on funny Shorts (💀 😭 😂), never on sweet or awe ones (🥹 ✨).
- **"FAHH" across the loop** (10 of 17).
  - **Timing:** the meme shout (`viral/fahhh`) starts **0.44 s before the last frame** (5 of 6 measured on 10 Dec; once 0.46). `shorts_sound.py` uses 0.44. The file ends on its attack, and its decaying tail (about 1.7 s) is mixed into the first seconds of the Short. On YouTube's loop it plays straight across the seam.
  - **Level:** about −12 dB RMS, near the speech and 3–5 dB under the vine boom.
  - **When:** on funny and awkward Shorts, and now and then on a sweet one.
- **Nothing else.** No whoosh, pop, ding, riser, record scratch, camera shutter, reaction voices, and no SFX on caption words (the captions are static).

### Mix levels

- Master loud: the channel's integrated loudness is −7 to −17 LUFS, median −11.7. Peaks are clipped at 0 to +0.9 dBTP.
- Our renders aim at **−12 LUFS with true peaks under −1 dBTP**: as loud as theirs, without clipping. YouTube turns both down to its playback level anyway.
- Song-only Shorts run hotter, at about −9 LUFS.

## Writing

### Headline (on the Short)

> **6–9 Dec update (17 Shorts):**
>
> **Length and form**
>
> - 14–22 words, written to fill exactly three lines (about 15–19 words at 46 px), in lowercase sentence case.
> - The capitals punch is now rare (1 of 17: "BOTH").
>
> **Endings**
>
> - 4 of 17 end with a **full stop and no emoji**: "Seeing Chris Evans promoting an Avengers movie again feels so surreal." The calm, wholesome and news ones end this way.
> - The rest end in 😭 (most), 🥹, or 😭💙.
>
> **Shapes**
>
> - The dominant one is a **gerund phrase**: "[Name] [doing X] … is so awkward / is sending me 😭".
>   - "RDJ greeting his Avengers: Doomsday co-stars but seemingly walking right past Simu Liu is so awkward 😭"
>   - "Chris Hemsworth being so ridiculously massive that even Chris Evans looks small standing next to him 😭"
> - **Setup and turn:**
>   - "People were convinced Robert Downey Jr. didn't like Simu Liu. Meanwhile, this is them backstage."
> - **Character names instead of the actors:**
>   - "Captain America and Shang-Chi settling their differences before saving the multiverse 😭"
>   - "President Snow watching Katniss reach the Cornucopia before Finnick… 😭"

- One casual sentence, 13–30 words, present or past tense, written like a fan telling a friend.
- Opens with the **full name** of the person (or both people), then what they did: "Zendaya just casually called Tom Holland "MY HUSBAND" while describing her phone wallpaper with their two dogs".
- **One phrase in capitals** for the punch in about half of them: "NO TIME", "MY HUSBAND", "SECOND LOOK", "CONFLICT", "GREAT".
- Fan words: "casually", "really", "literally", "actually", "randomly", "is so precious", "is actually killing me", "I can't unsee it".
- Ends with **one emoji**: 😭 for funny or chaotic (most), 🥹 for sweet or proud, 👀 for news or teases, 💀 rarely, ✨ for looks.
- Never a question, never a dry news line.

Recurring shapes:

- **[Name] [did X] [in a situation] [emoji]**: "Josh Hutcherson revealed his pants completely ripped during the first take of Peeta proposing to Katniss 😭"
- **[Name] says [news or opinion] [emoji]**: "Mckenna Grace says we might actually get the deleted scenes from Sunrise on the Reaping on DVD 👀"
- **The way [name] [did X] is so [adjective] [emoji]**: "The way Inde held Mckenna's hand and reassured her when she got a little flustered is so precious 🥹"
- **[Name] looking [adjective] at [event] [emoji]**: "Mckenna Grace looking absolutely gorgeous as she arrives at THR's Women in Entertainment Gala 🥹"

### Reaction line (on the clip)

Two to five words in capitals, a fan's reaction to what is on screen, ending in an emoji: "THEY WERE NOT PLAYING 💀", "WE FINALLY HEARD IT 🥹", "SHE DESERVES THIS MOMENT 🥹", "ON ONE KNEE TOO 💀", "LEAVE THE BABY ALONE 💀", "THE STACKIE AGENDA 😭", "SHE'S SO ADORABLE 💜", "JUSTICE FOR SCOTT SUMMERS 🔴".

6–9 Dec update (17 Shorts):

- **Emoji:** 💀 is now the most common (7), then 😭 / 😂, 🥹 and 💙.
- **Comma address:** "WELCOME BACK, CAPTAIN. 🥹", "KEVIN FEIGE, YOU HEARD HER 😭".
- **Full stop, no emoji:** 3 of 17 end this way: "WHAT AN INCREDIBLE CAST.", "WHAT A CAST.", "THE WINTER SOLDIER IS HERE.". These are the awe and arrival Shorts, the ones with a song or bed and no vine boom.

**On-screen rules:**

- **Position: per shot, as near the middle of the clip as it can be without covering a face, never lower than 0.72 of the clip; chosen automatically from the faces by the renderer (`channel-shorts/tools/comment_place.py`, the owner's rule for every style, 2026-12-10)** (until 10 Dec a fixed 0.62). Near the lower edge reads as too low.
- Headline and reaction line are static from the first frame to the last: no pop-in, no word timing.
- Burned-in source subtitles are kept and sit below the reaction line ("THAT YOU'RE A PEETA STAN!!!").
- Once in 17, a **hand-drawn red circle** marks the person in a wide crowd shot. It appears with the vine boom (about 2–2.5 s) and is gone about half a second later.

### Upload

- **Title:** Title Case, the name first, one word or phrase in capitals, ending in an emoji: "Zendaya Casually Calls Tom Holland "MY HUSBAND" and Fans Are Losing It 😭", "Timothée Chalamet Randomly KICKING the Interviewer 😭". 18 of 40 use a capitals phrase; 30 of 40 end in 😭 or 🥹. Our titles add one relevant hashtag after the emoji (`… 😭 #dune`).
- **Description:** first line is a short ALL-CAPS hook with an emoji ("MASON PLEASE 😭❤️", "ZENDAYA FOR VOGUE ✮⋆˙"), a blank line, then two or three sentences of context naming the people, the film and the event.
- **6–9 Dec:** 5 of 17 descriptions skip the CAPS hook and start straight with the context sentence, then end with a line of CamelCase hashtags (`#ChrisEvans #Marvel …`). Titles put one word in capitals in 6 of 17 (BOTH, HILARIOUS, SCREAMS, SMALL, FUMING, INCREDIBLE).
- **Tags:** about 15–20: each name, name pairs, the film, the event and year, and fan phrasings ("Mckenna Grace cute moments", "Mason and Mckenna").

## Sourcing

- Official press footage: junkets and podcasts (Variety, THR, Forbes, Vogue), talk shows, premiere and red-carpet coverage, local news clips (10 News Queensland), fan events (FAN X), and the actors' own TikToks and promos.
- They follow the press tour as it happens: most clips are from the last few days.
- Clips with burned-in source logos (10 News, Variety) are used as they are, logo and all.

## What Moments supports, and what it would need

| Cine Vault does | Moments today |
|---|---|
| Press-tour moments of famous people, opening on the action | Celebrity moments already finds and judges these |
| Fan-voice headline, name first, one CAPS phrase, one emoji | Celebrity captions are dry news lines (SwipeRadar); a new caption rule set is needed |
| Moments of 4–8 s **and** full answers of 10–37 s | Cuts are one fixed range per style (6–9 s for celebrity) |
| The clip at its own shape under the headline, black below | The clip fills a fixed band (cropped, or padded with a blur) |
| Bold italic CAPS reaction line two thirds down the clip | Font, bold, italic, size, colour, shadow and dragging exist; an all-caps switch does not |
| Channel name as a faint watermark on the clip | Not available |
| Heavy caps name, regular handle, centred white headline | Possible with the template's fonts (Montserrat bold caps name, Poppins centred caption) |
| Black header with a faint texture | Plain colour only (the texture is minor) |
| Bed under every Short, vine boom on the payoff, "FAHH" across the loop (since 6 Dec) | Both renderers add this by default (`tools/shorts_sound.py`): spec keys `payoff`, `sound.fahh`, `sound.sfx` for other effects; its sound-only mode remixes a finished Short in seconds (see [Sound and music](#sound-and-music)) |
| Title, description hook and tags in their format | The upload prompt follows each style; a new one is needed |
