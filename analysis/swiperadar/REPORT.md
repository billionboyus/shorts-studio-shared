# SwipeRadar (@swiperadar): Shorts channel analysis

Analysed on 2026-11-22. The sample is the **last 30 Shorts** (Nov 15–22, 2026) plus the **10 most-viewed Shorts of all time**, 40 videos in total.

## How it was analysed

- **Every frame was reviewed.** All 40 videos were downloaded in full and every one of their **7,515 frames** was extracted. These were laid out on 260 contact sheets, one labelled tile per frame, and every sheet was read. Full-size frames were checked at the first frame, the last frame and the key moments.
- **Per-frame scene-change scores** come from ffmpeg. The cut detector under-reports: it misses whip-pans, punch-ins and cuts between similar colours. The reviewers caught those cuts by eye, so the cut positions below come from what they saw, not from the detector.
- **Audio** was measured for loudness (EBU R128) and silences. **Transcripts** come from YouTube auto-captions, which were available for 25 of the 40 videos. For the other 15, nothing is claimed about what is said.
- **Metadata** comes from YouTube: views, likes, comments, duration and upload date.

---

## 1. The channel at a glance

| Metric | Value |
|---|---|
| Subscribers | 42.3K |
| Shorts published | 879 |
| Total Shorts views | ~579M |
| Typical (median) Short | 124K views |
| Shorts ≥ 1M / ≥ 5M / ≥ 10M | 103 / 21 / 7 |
| Upload rate (last 30) | ~3.75 per day (30 videos in 8 days) |
| Length | 5–8 s, all 30 fps, 608×1080 |
| Last 30 uploads, combined | 17.5M views; median 239K |
| The newest 100 videos | median 258K, the channel's best stretch |

**What the channel does:** it reposts fan-shot clips of celebrities and film press tours (premieres, junkets, behind-the-scenes footage). Each clip is wrapped in the same branded frame and given a clickbait title.

**Subjects:**
- **Older videos** (most of the all-time top 10): Tom Holland, Zendaya, Spider-Man, RDJ, Marvel, music awards.
- **Last 30 uploads:** 100% Hunger Games (*Sunrise on the Reaping*) press tour, heavily centred on McKenna Grace and Joseph Zada.
- **Typical views by subject across all 879 Shorts:** McKenna Grace or Hunger Games ~263–267K, ahead of Zendaya at 166K and Tom Holland at 118K. Avengers videos are typically 418K, but there are only 25 of them.

---

## 2. The template (identical in all 40, with small variations)

> **Reaction line (measured 11 Dec 2026):** Montserrat regular italic about 43 px, all lowercase with no apostrophes, white with a thin dark outline and no shadow, one line, one emoji at the end ("i'm only hyped to see cyclops frfr 😂"). `make_short.py` draws it that way and lowercases the text.

> **Ours (the owner's rule, 10 Dec 2026):** no branding by default. `make_short.py` leaves out the avatar/name/handle header and the moving watermark unless it is run with `--branding`. The caption, clip and overlay are unchanged.

The frame is a 9:16 black canvas.

1. **Fake X/Twitter post header (top ~27%, y 0–295 px):**
   - Round avatar, "SwipeRadar", a blue verified badge and "@swiperadar".
   - Below that, a **4-line bold white caption** in which **3–4 phrases are highlighted in orange**. The orange words are always the action and the emotional payoff, for example "pranked", "squeeze ketchup on his face", "he looked worried".
   - The card is static and identical on every frame of a video.
2. **The clip (bottom ~73%).** Three framings are used:
   - **Full-bleed fill:** a vertical or cropped source that runs to the bottom edge.
   - **Landscape strip:** the clip is fitted to the width, leaving **25–39% empty black** below it. This happens in about 12 of the 40.
   - **Blurred side-pillars:** used in a few.
3. **Original source caption:** small white italic lowercase text, usually with 😭. It is a second punchline written in fan voice, for example "she left stevie wonder wondering" or "slaymitch swagernathy 😭".
4. **Moving watermark:** a faint "@swiperadar" drifts in a straight line from mid-right (y≈500) at frame 0 to bottom-left (≈10, 885) at the last frame, on every video. This is probably meant to protect against re-uploads or Content ID.
5. **Edit graphics (only occasionally):** red arrows (Bucky, Ben Wang), a red circle (Tom Holland's hand), split-screens (Haymitch then and now), and stacked triptychs (Mockingjay bow).

**Older template (June 2026):** black padding at the top, a smaller card, all-lowercase titles in the form *"…has fans melting/crying/losing it"*, and captions that read *"many said…"*. Three of the all-time top 10 use it.

**Thumbnails:** none of the 40 uses frame 0. All are YouTube's automatic picks from the middle of the video (16:9 with blurred sides). The channel is not choosing its thumbnails.

---

## 3. The main finding: show the whole premise in frame 0

The reviewers recorded, for every video, **when the premise or payoff first becomes visible**. Grouping the last 30 uploads by that timing gives:

| Group | Videos | Median views |
|---|---|---|
| **Premise or payoff visible at frame 0 (≤ 0.5 s)** | 10 | **1.43M** |
| Payoff arrives at 2 s or later, or never appears on screen | 20 | **187K** |

That is a **7.6× difference**.

- **All 7 recent videos above 900K are in the first group:**
  - Haymitch then-and-now split-screen: trigger at 0.4 s
  - Wings: face and wings at frame 0
  - Mockingjay-bow triptych
  - Ketchup prank: the bottle is already aimed at frame 0
  - Banana gag: the full joke is visible at frame 0
  - Dancing montage
  - Waiting-room flailing
- **The all-time top 10 mostly follow the same rule:**
  - Bucky's fly-catch happens at **0.27 s**.
  - Tom Holland's hand on Zendaya's leg is circled from 0.1 s.
  - The Stevie/Mariah mic moment is already under way at frame 0.
  - Zendaya is already stacking perfumes at frame 0.
  - RDJ's hand is on his wife's ankle at frame 0.
  - The only exception is the 35.8M Spider-Man bathtub clip. It uses a deliberate 2.2 s "where's Peter?" build-up, and the caption has already promised the payoff.
- **The weakest videos break the rule:**
  - The Ben Wang crash video (90K) opens without its subject on screen.
  - The handshake video (73K) opens on a face looking down.
  - The tattoo video (229K) never shows the tattoos at all.
  - The Katniss-hair video (21K) is a static pose, with the reveal at 4.4 s.

**What separates the hits:** the caption card tells viewers what to watch for, and the first frame already shows it happening. Once the card has made a promise, a delayed payoff just loses viewers.

---

## 4. Other patterns

### What the hits share

- **A readable physical action** such as a prank, flailing, a wave, a spin or a fly-catch. Verbal jokes underperform: "Say it LIKE HE MEANS IT" (262K) and the Haymitch audition story (381K) both need the sound to make sense.
- **Lore or nostalgia comparisons** are the strongest new format:
  - **Mockingjay-bow triptych:** Katniss, Lucy Gray and Maysilee stacked on screen at once, 1.89M.
  - **Haymitch split-screen:** the original and new Haymitch both "forgetting the interview", 2.48M.
  - The **Katniss-outfit comparisons** (21K and 201K) did worse. They put the original Katniss image at the **end**; the hits show the comparison all at once.
- **Shorter is better:** the five 5-second videos had a median of 603K, against about 206–229K for the 6–7 second ones. Short clips get watched more than once, and that boosts reach.
- **Seamless loops:** only a few videos loop cleanly. The best-looping one, the Mockingjay bow, is a 2.93 s clip played twice, so the end flows straight back into the start. It got 9× the views of the next video in its batch. Most videos jump from a close-up back to a wide shot at the loop point.
- **Big names:** the all-time top 10 come from A-list or crossover moments (Tom and Zendaya, RDJ, Marvel, Mariah and Stevie). The current Hunger Games run has a lower ceiling, and so far only one video has passed 10M (11.2M).

### Engagement

- **Comments have collapsed.** The last 30 videos have a **median of 6.5 comments**, against **425** for the top 10.
  - The older caption style invited opinions: *"many felt bad for laughing & agreed it was an easy mistake"*, *"many said Spider-Man never stops protecting his MJ"*.
  - The current captions only describe what happens, so there is nothing to argue about.
- **Like rate falls as reach grows.** Small niche videos get 2–3.7% likes (Katniss hair 3.7%, diva spin 3.1%). Breakout videos sit at 0.3–1% because they reach casual viewers.

### Titles

- **Current formula:** `[Name] [ONE CAPS VERB/PHRASE] [situation] [On Set / Mid-Interview / At Premiere]! 😭 + (😂 | ❤️ | 🥹 | 💙 | 🔥) #HungerGames`
  - 😭 always comes first.
  - 😂 marks funny clips; ❤️, 🥹 or 💙 mark sweet ones.
- **Older formula:** `name's [x] moment with name has fans [melting/crying/losing it] 😭[theme emoji] #name`, all lowercase. It still accounts for 3 of the top 10.
- **Character names beat actor names in titles:** "Silka Offers Haymitch A BANANA" (1.55M), "OG Haymitch FORGETS…" (2.48M), "Katniss, Lucy Gray & Maysilee…" (1.89M).

### Audio

- **Loudness is very inconsistent.** It runs from **−6 to −21 LUFS** integrated: some videos are hot music beds and others are quiet location sound.
- **A trending song as the bed** was spotted in some videos: "Candy Shop" on the dancing montage (1.31M), and a ballad on the Lewis Pullman video (18M). Two of the June hits share the exact same music bed.
- **Sync with the payoff:** in several videos the music swell or drop lands right on the payoff. In the salute-to-dress video, the audio dips to −27 LUFS just before the transition and comes back at the reveal.

### Quality problems in the weaker videos

- **Caption-card errors:**
  - "Whitney Ben Wang & Percy": surnames missing.
  - "SiriusXM Hunger interview": "Games" missing.
  - "their dresses matched blue color at the": broken grammar.
  - Inconsistent "Mckenna" / "McKenna".
- **Card contradicts the overlay:** the card says "TERRIFIED" while the overlay says "they're so tickled". The same overlay was reused across two videos.
- **Overlay doesn't match the story:** an overlay about Joseph sits on a video about Mason.
- **Near-duplicate uploads on the same day:** wings ×4 on Nov 17. The duplicates cannibalise each other: one got 2.57M and the others 174–287K.
- **Wasted screen space:** landscape clips leave 25–39% of the screen as dead black space.

---

## 5. Per-video findings

Columns:
- **Payoff** gives the frame range and time of the money moment.
- **F0** is ✔ when the premise or payoff is visible at frame 0.
- **Loop**: ✔ seamless, ~ soft (same scene), ✗ a hard jump.

### Last 30 uploads (newest first)

| # | Video | Views | Like % | Len | F0 | Payoff | Loop | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Tributes TERRIFIED of Drusilla (daN8FZhVLZU) | 143K | 1.69 | 7.0 | ✗ | #83–112 (2.8–3.7 s) Glenn Close smirk; Whitney's stiff wave #183–208 | ~ | 3 shots. The card says "terrified" but the overlay says "tickled"; surnames missing. |
| 2 | McKenna & Joseph CAN'T KEEP THEIR COOL (FqzAO4sW96s) | 937K | 1.71 | 7.0 | ✔ | Flailing from #0; both laughing #113–142 (3.8–4.7 s) | ~ | One handheld take, pillarboxed. Loops as calm then erupting again. |
| 3 | McKenna ALWAYS DANCING on set (9IuWaF9IfWs) | 1.31M | 1.68 | 7.0 | ✔ | Whole montage; hair-flip #53–85, group finale #167–208 | ✔ | 6-shot TikTok montage set to "Candy Shop"; cuts at #35/53/86/127/167. |
| 4 | OG Haymitch REJECTED THE ROLE TWICE (eFybnCIJYco) | 381K | 1.16 | 6.9 | ✗ | Woody answering #63–179 (2.1–6.0 s) | ✔ | Talking heads, dialogue only, quiet (−20.7 LUFS). Letterboxed with 34% black. |
| 5 | Silka offers Haymitch a BANANA (ou5u_xNTwAI) | 1.55M | 0.82 | 5.1 | ✔ | Offer #20–59 (0.7–2.0 s); grin and push-in #120–151 | ~ | The whole joke is in frame 0. 5 s long, character names in the title. |
| 6 | McKenna calls Joseph her OTHER best friend (EEZJKZsvxWA) | 250K | 1.18 | 6.4 | ~ | Line at ~3.5 s; head-on-arm #146–179 (4.9–6.0 s) | ✗ | Verbal twist, explained by the card. |
| 7 | McKenna & Ben MOCK deleted scenes (w6coGZ8Yhw8) | 125K | 0.94 | 6.9 | ✗ | "Drag" #126–149 (4.2–5.0 s), "drop" #150–161 | ~ | Inside joke that starts late (#118). |
| 8 | McKenna & Ben BEATBOX for Joseph (7im657lbfI4) | 138K | 1.35 | 6.9 | ~ | Joseph refusing #120–165 (4.0–5.5 s); punch-in #166 | ✗ | High energy, but four people and no real event. |
| 9 | McKenna calls Karate Kid her favourite (3XtszrYL7Zc) | 194K | 1.06 | 6.0 | ✗ | Line ~3 s; eye-lock grin #140–178 | ✔ | Cross-franchise hook; faces small in a square full-body shot. |
| 10 | McKenna & Whitney secret handshake (BEzQqnqVKwo) | 73K | 1.30 | 5.9 | ✗ | Hands-up arch #144–177 (4.8–5.9 s) | ✗ | Weakest opening (face looking down); 39% black; 3 hidden cuts. |
| 11 | McKenna PRANKS Joseph with ketchup (XQXqxbi75fM) | 1.67M | 1.50 | 5.1 | ✔ | Joseph winces #41–53 (1.4 s), Ben's laughing fit #54–71, wide-shot collapse #98+ | ✗ | Prank under way in frame 0, two stacked laughs, 5 s. |
| 12 | Ben says it LIKE HE MEANS IT (LmrH-KzGu-M) | 262K | 0.77 | 6.9 | ✗ | Forced grins #20–71; mutual pointing #150–190 (5.0–6.3 s) | ~ | Verbal joke that needs sound; visual payoff late. |
| 13 | McKenna BLUSHING about love letter (8H8al9QaeDI) | 584K | 1.22 | 7.0 | ✔ | Giggle collapse onto Whitney #116–208 (3.9–6.9 s), peak #120–160 | ~ | Crush emotion visible at frame 0; the overlay contradicts the card. |
| 14 | MATCHING ladybug tattoos (ozq2ibi-RMg) | 229K | 1.14 | 7.0 | ✗ | Pointing at the tattoo spot #126–149; tattoo **never shown** | ✗ | Cluttered 4-person podcast shot in frame 0; the promised tattoos never appear. |
| 15 | McKenna STYLES HER HAIR like Katniss (CVtd4AjuioQ) | 21K | 3.72 | 5.9 | ✔ | Katniss reveal #132–177 (4.4–5.9 s) | ✔ | Static fashion pose; lowest views, highest like rate. |
| 16 | Ben Wang CRASHES interview (_7TCr-sb7A8) | 90K | 1.81 | 5.0 | ✗ | Ben against the glass #54 (1.8 s) plus red arrow #59 | ✗ | Subject not on screen at frame 0; card typo. |
| 17 | McKenna WRAPS HER WINGS around Rachel (KA6YtlK18Ck) | 603K | 1.68 | 5.2 | ✔ | Wing wrap visible at #0; Rachel laughing #84–101 | ✔ | Payoff in frame 0, 5 s, near-seamless loop; −6.2 LUFS (very loud). |
| 18 | OG Haymitch FORGETS interview (nUMbr6VrQo8) | **2.48M** | 0.43 | 7.0 | ✔ | Banks enters #12 (0.4 s); turn-and-grin #36–83 | ~ | **Then-and-now split-screen**; original location audio. |
| 19 | Mockingjay SALUTE-TO-DRESS transition (FYwSeZ1ScBE) | 188K | 1.26 | 6.0 | ✗ | Hand-wipe transition #96–100; dress revealed #101 (3.4 s) | ✗ | Payoff at 56% of the runtime; the audio drop is synced to it. |
| 20 | McKenna FANGIRLS over her wings (jpBOQ_kIUCM) | 174K | 1.00 | 7.0 | ✗ | Wings turned to camera #72–101; "it's crazy" face #104–111 | ~ | Opens on a generic talking close-up. |
| 21 | Fans SCREAM as McKenna spreads wings (TU8RrH64idk) | 287K | 0.93 | 7.0 | ✗ | Spread #36–60; arms up #90–102 | ✗ | Opens on her back with the wings closed. |
| 22 | McKenna spreads blue MOCKINGJAY WINGS (1WPizDm-ipk) | 278K | 1.09 | 6.0 | ~ | Spread #60–89 (2.0–3.0 s) | ✗ | Near-duplicate of #24, posted the same day. |
| 23 | McKenna & Whitney FREAK OUT over matching looks (DOSZu65JA1k) | 186K | 2.19 | 7.0 | ✔ | Wing offered #72–95; hug #162–173 | ✗ | Whitney mid-shriek in frame 0; caption grammar broken. |
| 24 | McKenna stuns in MOCKINGJAY WINGED dress (zkNw8q3y8W4) | **2.57M** | 1.57 | 6.1 | ✔ | Wings fully spread #84 (2.8 s), held to the end | ✔ | Eye contact and wings in frame 0; payoff held for over half the video; best loop of the wing videos. |
| 25 | Whitney SMACKS Joseph (sLc0WOr7x-4) | 210K | 1.13 | 5.7 | ✗ | Smack #64–89 (2.1–3.0 s) | ✗ | Calm frame 0; the card's 3-part story shows only partly on screen. |
| 26 | McKenna ROCKS Katniss leather jacket (1OeJpHddj2o) | 201K | 1.17 | 6.0 | ✔ | Cut to Katniss #134 (4.5 s) | ✗ | Comparison placed at the end rather than side by side. |
| 27 | McKenna SPINS Joseph like a DIVA BRIDE (BgDGURhJjd8) | 75K | 3.14 | 6.5 | ✗ | Spin #72–113, peak #90–101 (3.0 s) | ~ | Glossy IMAX promo footage that looks like an ad; −8.3 LUFS. |
| 28 | McKenna & Joseph LAUGH at Mockingjay whistle (gXajJ0ginT4) | 122K | 1.56 | 7.0 | ✗ | Laugh starts #100 (3.3 s), head thrown back #114–127 | ~ | Dark, low-resolution fan footage; a 3.3 s wait. |
| 29 | Katniss, Lucy Gray & Maysilee MOCKINGJAY BOW (nR-1raU5HEc) | **1.89M** | 0.79 | 6.0 | ✔ | Synced bow #30–59, repeated #118–147 | **✔ perfect** | **Triptych across three eras**; a 2.93 s clip played twice; quietest audio. |
| 30 | Joseph wears socks on his HANDS (Xc0qfYaM_qg) | 263K | 0.70 | 5.1 | ✔ | The gag runs the whole clip; clearest #60–89 | ✔ | Instantly readable but no escalation. |

### All-time top 10

| # | Video | Views | Like % | Len | F0 | Payoff | Loop | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Spider-Man 4 BTS: Florence & Tom in the bathtub (uis964KUaDs) | **35.8M** | 0.82 | 6.9 | ✗ | Tom revealed #67 (2.2 s); feet out of the water #96–150 | ~ | A 2.2 s "where's Peter?" build-up; the Zendaya-jealousy overlay works as shipping bait. |
| 2 | Zendaya turns Prada perfumes into a LEGO SET (38EfhNcq_zY) | 30.5M | 0.92 | 5.9 | ✔ | Wince #66–90; collapse and laugh #120–160; smirk punch-in #168 | ~ | 5 shots, a tension → wobble → collapse arc, mirrored footage. |
| 3 | Zendaya brings Tom BACK to her old school (rfmhggrjvOA) | 22.1M | **2.27** | 7.6 | ✔ | Dap #60–96; kid's "you're one of us" #150–200 | ✗ | Older plain template with no orange words; a wholesome kid moment; −8 LUFS. |
| 4 | RDJ FORGETS he's in an interview (6xq8rfpKjVk) | 20.7M | 0.69 | 5.9 | ✔ | Tap #118–124 (3.9–4.1 s) | ~ | A 0.5 s silence just before the tap acts as a natural beat; one static shot. |
| 5 | Lewis Pullman SO SHY with the Avengers cast (RH0txOJkP0A) | 18.2M | 0.65 | 6.0 | ~ | Hands in pockets, shy smile from #24 | ✗ | "Strongest hero but shy" contrast in the card; ballad as the audio bed. |
| 6 | McKenna & Joseph wave the second fans SPOT THEM (n3xkQMEu7xQ) | 11.2M | 0.91 | 6.0 | ✔ | Turn #96–108; wave #138–177 (ends on the wave) | ~ | Three colour-flip jump cuts in the first second; caught goofing, then switch to fan mode. |
| 7 | Tom Holland lost Spider-Man contest, Zendaya judging (h5zwxnQ5Vgg) | 10.2M | 1.02 | 5.8 | ✔ | Unmasking #49–80 (1.6–2.7 s); Zendaya laughing #134+ | ✗ | Unmasking reveal; "lost his own contest" irony. |
| 8 | Bucky CAUGHT a fly mid-air (JB-LLGyxAgk) | 8.6M | 0.66 | 5.7 | ✔ | **#8–12 (0.27–0.40 s)** | ~ | Easy-to-miss action plus a red arrow, so viewers rewatch it. |
| 9 | Tom moves Zendaya back from the fire (vuidrhWjLAY) | 8.4M | 0.30 | 5.8 | ✔ | Hand on her leg #8–14, circled #3–75 | ✗ | Red circle on a subtle gesture; "protecting his MJ" shipping angle. |
| 10 | Mariah missed the mic with Stevie Wonder (uOP232d20FI) | 7.9M | 0.70 | 6.0 | ✔ | Stevie holding out the ignored mic #90–177 | ~ | Pun overlay ("left stevie wonder wondering"); the "felt bad for laughing" framing draws comments. |

---

## 6. Recommendations

1. **Open on the premise.**
   - **Trim** the clip so frame 0 already shows the subject, the situation and the action starting.
   - **Cut** any lead-in before the action.
   - **Don't promise in the card** anything the clip never shows (the tattoos).
2. **Make more comparison and lore formats.** These are the clearest new winners: split-screen then-and-now, and stacked triptychs.
   - Show the comparison **all at once**, never as a reveal at the end.
   - Use **character names in the title** (Haymitch, Katniss, Silka).
3. **Aim for 5 s and a seamless loop.**
   - Trim to the shortest complete beat.
   - If the clip is short, play it twice (the Mockingjay-bow approach) so the last frame flows into the first.
4. **Bring back opinion-bait captions.**
   - **Problem:** comments fell from ~425 to ~6.
   - **Fix:** use the older "many said… / many felt…" lines, or end with a question or a side to take. A good current example is "wondering how many dance video drafts she still has".
5. **Use annotations on subtle moments.** A red arrow or circle (Bucky, Tom's hand) turns a gesture that is easy to miss into something viewers rewatch to catch.
6. **Fill the screen.**
   - **Problem:** landscape clips leave 25–39% dead black.
   - **Fix:** scale up, crop, or move the clip down under the card.
7. **Don't post near-duplicates on the same day.** The 4 wing videos on Nov 17 split one moment: one got 2.57M and the other three 174–287K. Post the best angle and drop the rest.
8. **Proofread the caption card.** Several cards had missing surnames, a missing "Games", broken grammar, overlays that contradict the card, and a reused overlay.
9. **Normalise loudness** to about −14 LUFS. It currently runs from −6 to −21, and the quiet talking-head clips (−20 LUFS) underperform. Where the original sound isn't the joke, use a trending song as the bed.
10. **Plan for the end of the Hunger Games run.**
    - **Problem:** all 30 recent uploads come from one press tour (the film opened around Nov 20), and that supply will dry up.
    - **What history shows:** the 10M+ ceiling comes from A-list crossover moments (Tom and Zendaya, Marvel or Spider-Man 4, RDJ, music icons).
    - **Fix:** queue the next tentpole press cycle (Spider-Man 4, Avengers: Doomsday) before the current one runs out.
11. **Thumbnails are low priority.** The Shorts feed doesn't rely on them; every thumbnail is a YouTube auto-pick. Choosing a thumbnail that shows the payoff costs nothing, though.

---

### Files

- **Per-video deep dives:** detailed frame-range timelines for 15 videos are in `analysis/<id>/report.md`. The other 25 are summarised in the tables above.
- **Raw data:**
  - `analysis/<id>/frames/`: every frame
  - `analysis/<id>/sheets/`: contact sheets
  - `analysis/<id>/cuts.json`: cut detection
  - `analysis/<id>/audio.txt`: loudness and silence
  - `meta.json`: metadata
  - `transcripts.txt`: auto-caption transcripts
