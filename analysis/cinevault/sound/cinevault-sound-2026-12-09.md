# Cine Vault sound and length, measured (9 Dec 2026)

The 17 most recent Shorts on [@cinevault.mp4](https://www.youtube.com/@cinevault.mp4/shorts), uploaded 6–9 Dec 2026. They include the owner's two picks, [Kpz5Mlg6xbA](https://www.youtube.com/shorts/Kpz5Mlg6xbA) and [p79Ic1-0yRM](https://www.youtube.com/shorts/p79Ic1-0yRM). The videos were downloaded with `yt-dlp` into `videos/` here, which git ignores. Frames and stems were kept only in a scratch folder. The rules that came out of this are in [../cinevault-press-tour-style.md](../cinevault-press-tour-style.md#sound-and-music).

## Method

- **Loudness:** `ffmpeg` `ebur128` (integrated LUFS and true peak) and `volumedetect` on each file.
- **Stems:** Demucs `htdemucs`, run from a scratch virtual environment. "Vocals" holds speech, screams and the meme voice. "Music" is drums + bass + other. Each stem gets integrated LUFS and a 0.25 s RMS envelope.
- **Shared tracks and SFX:** normalised cross-correlation of the music stems between videos, and of each video against every sound in `channel-shorts/sounds`. These are the same samples, not just similar ones:
  - the vine boom matches `impact/vine_boom.wav` at r = 0.89–0.94;
  - the "FAHH" matches `viral/fahhh.wav` at r = 0.65–0.83.
- **Speech and lyrics:** whisper.cpp (small) and YouTube's auto-captions. Songs were named from their lyrics.
- **What's on screen:** frames at the SFX hit, 0.5 s before it and 0.5 s after it. Cuts were found with an ffmpeg scene score above 0.3.

## Per video

Levels are dB relative to full scale. "Bed" means the shared background track described below the table.

| Short | Len (s) | Clip's own sound | Music | Music vs. clip | Vine boom (time · on screen · level) | "FAHH" at loop | LUFS / peak |
|---|---|---|---|---|---|---|---|
| [1IXa88hhy2Q](https://www.youtube.com/shorts/1IXa88hhy2Q) Hemsworth BOTH hammers | 5.09 | kept: room, laughs | bed from 0.0 | bed ≈ clip | 1.08 · he grabs both hammers · −6.6 RMS, 0.0 peak | yes | −9.3 / +0.9 |
| [3f5gvD2yNBY](https://www.youtube.com/shorts/3f5gvD2yNBY) RDJ & Simu backstage | 9.33 | kept: speech ("anybody else want a coffee?") | bed | speech −14.0, bed −19.4 (bed 5 LU under) | none | no | −11.7 / +0.1 |
| [6gHttbtGUdg](https://www.youtube.com/shorts/6gHttbtGUdg) RDJ skips Simu | 5.46 | kept: quiet crowd | bed | bed is the main sound | none | yes | −14.8 / +0.2 |
| [9jX4tAEfQyM](https://www.youtube.com/shorts/9jX4tAEfQyM) Chris Evans back | 5.06 | **replaced** | song: The Smiths, "Heaven Knows I'm Miserable Now" (sung part) | song only, loud | none | no | −9.1 / 0.0 |
| [FWm10qmiSdg](https://www.youtube.com/shorts/FWm10qmiSdg) Dune 3 cast, Berlin | 6.01 | **replaced** | the same song, same section | song only, loud | none | no | −9.3 / +0.1 |
| [FvfFoI4dc54](https://www.youtube.com/shorts/FvfFoI4dc54) Mckenna "I love Peeta" | 8.75 | kept: speech and scream | bed | speech −8.0, bed about −27 (12 LU under) | 3.85 · the hard cut to the co-stars laughing · −7.6 RMS, +0.5 peak | weak | −7.0 / +0.9 |
| [KLVRMtSsloA](https://www.youtube.com/shorts/KLVRMtSsloA) Evans & Hemsworth unserious | 5.09 | kept: room | bed (faint) | bed under clip | 1.08 · the fist bump · −6.5 RMS, 0.0 peak | yes | −9.7 / +0.3 |
| [Kpz5Mlg6xbA](https://www.youtube.com/shorts/Kpz5Mlg6xbA) Mackie & Simu hug (pick) | 5.78 | kept: crowd, a shout | bed | voice −15.1, bed about −24 (9 LU under) | 2.05 · the hug lands · −15.6 RMS, −6.6 peak (soft) | yes | −17.2 / +0.5 |
| [Q2SZbSQzpzI](https://www.youtube.com/shorts/Q2SZbSQzpzI) Florence sneaks up on Stan | 9.22 | kept: crowd | bed | bed ≈ clip | 4.18 · Florence appears behind him · −6.4 RMS, +0.1 peak | yes | −11.7 / +0.2 |
| [W8L6aV7vPaQ](https://www.youtube.com/shorts/W8L6aV7vPaQ) Kathryn Hahn on Agatha | 8.13 | kept: interview answer | bed | speech −16.4, bed −25.9 (9.5 LU under) | 2.05 · her "I do" · −14.9 RMS, −4.1 peak (soft) | yes | −14.7 / +0.8 |
| [Y_EbmxblE58](https://www.youtube.com/shorts/Y_EbmxblE58) Inde's Golden Globe scream | 4.39 | kept: screams, under the song | a sung song (not identified) | about equal | none | no | −12.9 / −0.6 |
| [mAn9cx_7J18](https://www.youtube.com/shorts/mAn9cx_7J18) President Snow fuming (film scene) | 13.51 | kept: film audio and score | bed | bed ≈ film audio | none (the hit at 3.9 is the film's own) | yes | −13.5 / +0.6 |
| [p79Ic1-0yRM](https://www.youtube.com/shorts/p79Ic1-0yRM) Sebastian Stan arrives (pick) | 5.46 | kept: cheering | bed | bed ≈ clip (−16.7 vs −16.0) | none | yes (r 0.47) | −10.2 / +0.2 |
| [sf8hKhXYyY8](https://www.youtube.com/shorts/sf8hKhXYyY8) Hemsworth makes Evans look small | 6.52 | kept: photographer's calls, crowd | bed | speech −15.5, bed −18.3 (3 LU under) | none | no | −12.8 / −0.6 |
| [w72rVo9VIbw](https://www.youtube.com/shorts/w72rVo9VIbw) Pedro finds RDJ | 8.68 | kept: quiet crowd | bed | bed is the main sound | 2.55 · the red circle appears on Pedro and RDJ · −6.5 RMS, 0.0 peak | yes | −12.1 / +0.3 |
| [wjESv72MbtY](https://www.youtube.com/shorts/wjESv72MbtY) Evans gives a smile | 5.06 | kept: "Chris, can you smile for us?" | music, louder than usual (partly the bed) | music −14.3 over speech −16.1 | none | no | −9.8 / +0.1 |
| [wulNxQcL80E](https://www.youtube.com/shorts/wulNxQcL80E) Dune 3 cast, Paris | 10.91 | **replaced** (montage with 4 cuts) | a sung song, vocals from 2.25 s (not identified) | song only | none | no | −8.7 / +0.4 |

### The bed

Thirteen of the 17 Shorts carry one and the same background track.

- **It starts at 0.0 s and lines up with the start of every Short.** Each music stem correlates with the bed-only part of 6gHttbtGUdg at r = 0.69–0.99; the bed is fainter in KLVRMtSsloA (0.34) and wjESv72MbtY (0.48).
- **The bed is dark and muffled.** It has no drums (−64 dB) and a little bass (−40 dB). Almost all of its energy is between 150 and 500 Hz, with a spectral centroid of about 600 Hz. Above 2 kHz it is −43 dB, as if a low-pass filter sits at about 2 kHz. There is no clear beat (the strongest tempo estimate is about 69 BPM).
- **It sits under the clip and is not ducked.** The level is set once per Short:
  - about 9–12 LU under speech that matters;
  - roughly level with a clip that has only crowd noise or room sound.
- Nothing in our sound library matches it. **Named on 10 Dec:** "Just Asking at Night (Night Theme I)" by Max Specter, the same commercial track BossClips uses, low-passed (see [cinevault-sound-2026-12-10.md](cinevault-sound-2026-12-10.md)).

## Patterns across the 17

### Length

- 4.4–13.5 s; median 6.0 s.
- 10 are under 7 s, 6 are 8–11 s, and 1 is 13.5 s (a film scene).
- Nothing in this batch is longer than 14 s. The earlier batch of 40 had answers of up to 37 s.

### Music

All 17 Shorts have music.

- **13 keep the clip's own sound and add the bed** under it.
- **4 replace the clip's sound with a real song:**
  - two use the same song from The Smiths;
  - two use other sung songs;
  - these are the "look" and "cast together" Shorts: the Chris Evans arrival, the Dune 3 Berlin and Paris premieres, and Inde's nomination.

### Vine boom

- 7 of 17 Shorts have one, always exactly one.
- It lands on the payoff beat: the grab, the fist bump, the hug, the reveal, or the cut to the laugh.
- It hits 1.1–4.2 s into the Short (median 2.05 s).
- It is usually the loudest thing in the mix: about −6.5 dB RMS and 0 dBFS peak, roughly 6–9 dB above the speech. Two Shorts with dialogue (Kpz5, W8L6) use it about 9 dB softer.
- It goes only on funny Shorts (💀 😭 😂), never on the sweet or awe ones (🥹 ✨).

### "FAHH" meme voice

- 10 of 17 Shorts have it (9 clear, 1 weak).
- **It always starts 0.47 s before the last frame.** The file ends on its attack, and its decaying tail is mixed into the first ~1.75 s of the Short. When YouTube loops the Short, the shout plays across the seam.
- Level: about −12 dB RMS, near the speech level and 3–5 dB under the vine boom.
- It is used on funny and awkward Shorts, and once on a sweet arrival (p79Ic1-0yRM).

### No other SFX

- No whooshes, pops, dings, risers, record scratches or shutters.
- No fade-in and no fade-out: the loop seam carries the "FAHH".

### Loudness

- −7.0 to −17.2 LUFS integrated; median −11.7.
- True peak reaches +0.9 dBTP: the masters are hot and clipped, not normalised.
- The song-only Shorts are the loudest (−8.7 to −9.3).

### Cut

- One continuous clip in 13 of 17 Shorts.
- Cuts appear only where the source was already edited:
  - a promo (9jX4tAEfQyM, 3 cuts);
  - a montage (wulNxQcL80E, 4 cuts);
  - a two-shot interview (FvfFoI4dc54, 2 cuts);
  - the end of a film scene.
- The payoff comes early (1–4 s in), and the Short then holds the reaction for another 4–6 s up to the loop.

### Compared with the 30 Nov – 5 Dec batch

That batch had 31 of 40 Shorts on the clip's own sound alone. The bed, the vine boom and the "FAHH" at the loop are new since about 6 Dec, and they are now the house sound.
