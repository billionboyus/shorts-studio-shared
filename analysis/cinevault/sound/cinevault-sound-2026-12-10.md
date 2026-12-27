# Cine Vault sound and length: two more Shorts, and the bed named (10 Dec 2026)

The owner's two picks from 9 Dec 2026. Same method as [cinevault-sound-2026-12-09.md](cinevault-sound-2026-12-09.md):
`yt-dlp`, `ebur128`, Demucs `htdemucs` stems, normalised cross-correlation against `channel-shorts/sounds`,
whisper.cpp, and Shazam (shazamio) on the whole file, on 4–5 s windows and on the music stem. Files stayed in a
scratch folder.

## Per video

| Short | Len (s) | Clip's own sound | Music | Vine boom | "FAHH" at loop | LUFS / peak |
|---|---|---|---|---|---|---|
| [xbrGlAZBfYA](https://www.youtube.com/shorts/xbrGlAZBfYA) RDJ losing his patience with Gwyneth over Marvel lore (1.76M views in a day) | 15.80 | kept: the podcast exchange ("Are you identical twins?" … "Who's Howard?" … "That's Howard Stark, your father-in-law") | the bed: muffled (95 % of its energy under 2 kHz, centroid 580 Hz), about **14 dB under the speech** (music stem −27 dB RMS, speech −11 to −15) | **two**: 2.02 s on the cut to RDJ's deadpan stare after her question, 9.86 s on her "Who's Howard?" (face in hand). Both about −5 dB RMS, about 7 dB over the speech | yes, starts 15.34 s = **0.46 s before the end** | −12.8 / +0.7 |
| [GDdZzegpcbY](https://www.youtube.com/shorts/GDdZzegpcbY) Chris Evans' MINISO shopping spree | 7.02 | **muted**: no speech, no crowd | the bed alone, still muffled (97 % under 2 kHz), about −26 dB RMS | none | yes, starts 6.58 s = **0.44 s before the end** | −21.2 / +0.4 |

Both are single-shot clips with no jump cuts. Header and reaction line are unchanged: "Gwyneth Paltrow asking who
Howard Stark is after spending over a decade in the MCU 😭" / "RDJ HAS HAD ENOUGH 😭", and "Chris Evans went
shopping at MINISO in China and came out with two massive bags 😭" / "HE'S JUST LIKE US 😭".

## The bed is named

The bed measured on 9 Dec ("nothing in our library matches it, and the track isn't named anywhere public") is
**"Just Asking at Night (Night Theme I)" by Max Specter**. Shazam names it on both Shorts here (on the RDJ one only
from the music stem, as the speech covers it) and on three of the 9 Dec Shorts tested again
([6gHttbtGUdg](https://www.youtube.com/shorts/6gHttbtGUdg), [Q2SZbSQzpzI](https://www.youtube.com/shorts/Q2SZbSQzpzI),
[w72rVo9VIbw](https://www.youtube.com/shorts/w72rVo9VIbw)).

- It is the same track BossClips uses ([../../bossclips/bossclips-sound.md](../../bossclips/bossclips-sound.md): album
  "No, I'm not a Human (Original Soundtrack)", label Trioskaz, 2026, ISRC RUAGV2608273). Cine Vault low-passes it at
  about 2 kHz, so it sounds dark and drumless. BossClips plays it full-range and loud.
- It is a commercial soundtrack, not free to use. Our renders use an original bed from `make_night.py`, shaped the
  same way. It was rebuilt the same day from these measurements of the track's stems
  (Demucs "other" on three Shorts, all opening at the same point of the track):
  - **no drums and no bass:** the drum stem is −62 dB on the Evans Short, and the bass stem is empty;
  - **soft, near-pure tones:** the 2nd harmonic is 23–32 dB down, tuned about 15 cents flat;
  - **mono:** L/R correlation 1.0;
  - **slow beating:** on held notes at about 2 Hz, 23–33 % deep on the D–F pedal and about 45 % on the upper B;
  - **tape wobble:** about ±20 cents, at about 0.65 Hz and 2 Hz;
  - **harmony:** a held D3–F3 pedal under B3/F4/B4 (Dm6) for about 3.2 s, then Dm (A3 D4 A4), F with C and G on top, Dm6 again, then Am7 (E3 A3 E4 G4 E5);
  - **band balance:** 20–150 / 150–300 / 300–500 / 500–1000 Hz at −8 / −3.5 / −6 / −8.5 dB of the total.

  Ours matches those numbers (−8 / −5 / −4.5 / −8 on seed 1) with its own progressions and top lines.
  The first version, a jazzy electric-piano groove with drums, was dropped; the owner said it didn't sound like theirs.

## What changes

- **Length:** a spoken exchange with two beats can run to about 16 s (15.8 s here, 1.76M views). Moments stay about 7 s.
- **Vine booms:** up to **two** on a longer exchange, one per beat: the cut to the listener's reaction, then the
  punchline line. That breaks the "always one, never more" rule from the 17.
- **A muted clip:** a silent "look" or shopping moment now drops the clip's sound and plays the bed alone, with only
  the FAHH on the loop (no boom). Before, such Shorts used a sung song.
- **"FAHH" timing:** confirmed at 0.44–0.46 s before the last frame.
