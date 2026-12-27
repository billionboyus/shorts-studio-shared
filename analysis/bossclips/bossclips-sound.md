# BossClips (@bossclips001): sound

Measured 9 Dec 2026 on the channel's last five Shorts (the owner likes them). Sound only; the layout
was not analysed. Files were studied in scratch and deleted; nothing from them is kept.

| Short | Length | Loudness | What's on it |
|---|---|---|---|
| [RDJ, "This whole interview was a mess"](https://youtube.com/shorts/Bk4LwYqKnBQ) | 9.0 s | -11.3 LUFS, +1.2 dBFS peak | the shared loop; 3 effects: a "wow" voice at 3.08, vine boom at 3.40, FAHH across the loop (starts 0.41 s before the end) |
| [McKenna Grace, Hot Ones](https://youtube.com/shorts/ZKokGTkuSsA) | 6.9 s | -11.0 LUFS | the same loop; vine boom at 3.43, FAHH across the loop |
| [Taylor Swift vibing](https://youtube.com/shorts/qXBRGr3IPJ0) | 7.0 s | -12.4 LUFS | the same loop; 3 effects: "wow" at 3.08, vine boom at 3.40 on the red-circle reveal, FAHH across the loop |
| [McKenna Grace, Jedi skills](https://youtube.com/shorts/_M0gUuf-Q9M) | 7.0 s | -8.1 LUFS | a song instead (Shazam: Tamar Braxton, "Let Me Know"); no effects found |
| [McKenna Grace, Catching Fire](https://youtube.com/shorts/qV87v_ym2vQ) | 9.0 s | -6.4 LUFS | music under fast speech; two vine booms (2.42 and 6.02) |

## What they do

- **One music bed, used as a template.** Three of the five share the same loop, aligned to the
  sample from frame 0 (correlation 0.6-0.87 between Shorts), and a fourth uses it from another
  section. YouTube shows it as "Original Sound". Shazam names it **"Just Asking at Night (Night
  Theme I)" by Max Specter** (album "No, I'm not a Human (Original Soundtrack)", label Trioskaz,
  2026, ISRC RUAGV2608273): a commercial game soundtrack, not free to use. It is bass-heavy,
  full-range and steady (about 83/167 BPM), with no ducking under speech.
- **The music is loud.** On its own it measures -14 to -15 LUFS. Speech windows sit only 2-4 dB over it,
  against our house mix's 10 dB. The music drives the Short, and the clip's speech rides on it.
- **Two to three effects per Short, never more.** The FAHH and the vine boom are on almost every
  one. Two Shorts add a third: a short "wow" voice at 3.08 s, just before the boom. It isn't
  `wow_owen_wilson` or any other sound in our library. The Catching Fire Short uses the boom twice
  instead. We found these by matching all 285 library effects and by checking every sound onset
  against the other four Shorts.
  - The FAHH opens the Short at 0.0 s, and the loop's end starts it again, so it plays across the
    loop. That is our `"fahh": true`.
  - The vine boom lands on the visual reveal, about 40-50 % in (3.4 s of 7-9 s). It is a red circle
    on the Taylor Short and the punchline on the others.
- **The effects are hot.** The FAHH and boom windows measure about -8.5 LUFS, about 6 dB over the music
  and 2-3 dB over the whole Short.
- **The masters clip.** They run at -6 to -12 LUFS with sample peaks up to +1.2 dBFS. We don't copy this:
  ours stay at -12 LUFS and -1 dBTP.

## Length and sourcing

- **7-9 s** (6.9, 7.0, 7.0, 9.0, 9.0). That's shorter than our 13-15 s Cine Vault cuts. Cut to one
  beat plus its reaction; for a story, keep only the setup line and the punchline.
- **Fresh posts from official pages.** As the owner observed (9 Dec 2026), they source from official
  accounts' TikToks: studio, film and outlet pages, posted the same day. Official Instagram reels
  also turn up first (Marvel UK & Ireland, City News Service on 9 Dec), and `yt-dlp` downloads a
  public reel without a login. Sweep both TikTok and Instagram.

## In our kit

`"sound": {"mix": "bossclips", ...}` in a spec (`--mix bossclips` in `shorts_sound.py` and
`make_short.py`) uses these levels: the music or bed full-range, 6 dB under the clip's sound and ducked under speech, with clip_db / master for a quiet source (11 Dec 2026; it was 2 dB under, which buried the words), the
vine boom +2, the FAHH 0 and other effects 0 (`BOSSCLIPS_LEVELS` in `tools/shorts_sound.py`).
- Our test on `hemsworth-finger-heart` measured -12.3 LUFS and -1.8 dBFS.
- The boom window measured 1.8 dB over the master and the FAHH window 3.5 dB over it.

Their music is an uncredited copyrighted loop, so we don't use it. Use a CC BY track from
`sounds/music/` with its credit line, or the auto bed, at their level. Upbeat, bass-heavy picks
work best: `sneaky_snitch`, `monkeys_spinning_monkeys` and `scheming_weasel_faster`.
