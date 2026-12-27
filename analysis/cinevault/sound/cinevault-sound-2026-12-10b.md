# Cine Vault: the three newest Shorts (10 Dec 2026, second check)

The owner asked for a fresh study of the newest three, sound effects first. The videos are in `videos/` (gitignored).

| ID | Title | Posted | Length | Views at download |
|---|---|---|---|---|
| [lVLyqZbzeBo](https://www.youtube.com/shorts/lVLyqZbzeBo) | Robert Pattinson Responds to Stealing Everyone's Acting Jobs 😭 | 10 Dec | 5.05 s | 13.7k |
| [avP0K20sY4w](https://www.youtube.com/shorts/avP0K20sY4w) | Zendaya Tells Law Roach to Stay in His Lane 😭 | 9 Dec | 5.89 s | 117k |
| [VT246UHuZvI](https://www.youtube.com/shorts/VT246UHuZvI) | RDJ Asks Gwyneth Paltrow if Their Kiss Was Any Good 😭 | 9 Dec | 15.79 s | 92k |

**Method:**
- Demucs htdemucs stems.
- Effects matched sample by sample (normalised cross-correlation) against `channel-shorts/sounds`. The FAHH is matched across the loop seam, by joining the last and first 1.5 s.
- Levels are the RMS of the first 0.6 s of an effect on its stem, against the speech's voiced frames and the bed just before it.
- The beds were checked by note content against the known track, since Shazam timed out from here.
- Word times are from Whisper.

## Sound effects, per Short

They use the same two files we use, and nothing else:
- `impact/vine_boom.wav`: correlation 0.88–0.95, and its second thud matched 0.32 s later.
- `viral/fahhh.wav`: correlation 0.73–0.95 at the seam.

All levels below are against the speech, unless the clip is muted.

### Pattinson (lVLyqZbzeBo), 5.05 s, 2 effects

| Effect | Time | Story beat | How it's placed | Level |
|---|---|---|---|---|
| Vine boom | 1.75 s (35 %) | On "jobs" ("you take that many jobs"), the accusation he's answering | On the word, not ahead of it, over his speech. Full length (about 0.9 s with its second thud). The bed isn't ducked. | +3.9 dB over speech; the mix peaks at +3 dBFS |
| FAHH | 0.44 s before the end, across the seam | Starts during his punchline "just a few crumbs" and carries into frame 0 | Over the last word; its tail opens the Short | About level with speech |

### Zendaya (avP0K20sY4w), 5.89 s, 2 effects. The clip is muted and the bed plays alone.

| Effect | Time | Story beat | How it's placed | Level |
|---|---|---|---|---|
| Vine boom | 2.15 s (36 %) | Law Roach comes into view, walking off after being sent away | On the reveal, with no speech | +4.9 dB over the bed |
| FAHH | 0.44 s before the end, across the seam | As Zendaya turns back to camera | Its tail opens the Short | About level with the bed (+0.6) |

### RDJ and Gwyneth (VT246UHuZvI), 15.79 s, 4 effects

| Effect | Time | Story beat | How it's placed | Level |
|---|---|---|---|---|
| Vine boom | 0.85 s (5 %) | On "lips" in his opening line ("you're sliding lips") | On the word | +4.2 dB over speech; the mix peaks at +3 dBFS |
| FAHH | 7.08 s | Right on the end of "was it any good?", his punch question | Over the last word, mid-Short, not at the seam | About 12 dB under speech, a quiet one |
| Vine boom | 13.21 s | On Gwyneth's laughing reaction shot (cut to her at 9.9 s) | Mid-shot, on the laugh, not on the cut | −1.1 dB against speech, about 5 dB under the first boom |
| FAHH | 0.44 s before the end, across the seam | Over his final "yeah… bye" | Its tail opens the Short | +2.2 dB over speech |

## The pattern

- **How many:**
  - one boom and one FAHH in a 5–6 s Short;
  - a boom and a FAHH **per punchline** in the 16 s exchange, so 4 effects about 6 s apart (0.85, 7.08, 13.21, 15.35).
- **Where:**
  - **The boom is on the word or the reveal itself**, never ahead of it: a key word of the setup, the reveal of the second person, or a reaction. In the short ones it lands at about 35 % (1.75 s, 2.15 s).
  - **The FAHH crosses the loop seam in every Short**, starting 0.44 s before the end: 3 of 3 here, and 5 of 6 counting the 10 Dec pair (xbrGlAZBfYA was at 0.46).
  - A long exchange adds a FAHH on its punch question.
- **Overlap:** both effects play over speech, with no ducking. The bed's level stays the same.
- **Levels:**
  - The main boom's first 0.6 s sits **about 4 dB over the speech** (+3.9, +4.2), and the masters clip on it.
  - A boom on a reaction sits about 5 dB softer.
  - The seam FAHH sits from level with the speech to 2 dB over it.
  - With the clip muted, the boom is about 5 dB over the bed and the FAHH level with it.
- **No other sounds at all,** so no harsh sound (record scratch, airhorn) to measure.

## The bed

- **Track:** "Just Asking at Night (Night Theme I)" in all three. Each opens at the same point of the track, with the same notes as the five checked earlier.
- **Shaping:**
  - Under speech it is low-passed hard: −27 dB at 1 kHz and −40 dB at 2 kHz, relative to 300–500 Hz.
  - With the clip muted it plays full-range: −21 dB at 2 kHz. Our renderer already does the same.
- **Level under speech:**
  - RDJ and Gwyneth: 12.7 LU under.
  - Pattinson: only 2.8 LU under. That one is loud, a short one-liner where the bed carries the energy.
  - The range is now 3–13 LU; our default of 10 stays.

## Length

- **One-liner with his reaction:** 5.05 s (Pattinson).
- **Silent look:** 5.89 s (Zendaya).
- **Spoken back-and-forth with two punchlines:** 15.79 s (RDJ and Gwyneth: "sliding lips" → "we made out for like a second" → "was it any good?" → "we're friends… and then you laugh"). It is the second 15.8 s RDJ and Gwyneth exchange; xbrGlAZBfYA was the first.
- **Pattern:** Cine Vault never sits in between. It's a one-beat Short of 5–7 s, or a two-punchline exchange of about 16 s.

## Captions

- **Headline: unchanged.**
  - Three lines in all three, Poppins SemiBold at 46 px (measured 45.7–46.4), the widest lines 778–836 px.
  - Gerund shape with the full name, ending in 😭: "Robert Pattinson defending himself after the internet accused him of stealing everyone's acting jobs 😭", "Zendaya telling Law Roach to "stay in your lane" while serving this look is sending me 😭", "Robert Downey Jr. casually asking Gwyneth Paltrow if their kiss was any good 😭".
  - 13–16 words. Static, branded.
- **Reaction line: changed.**
  - **No emoji in 3 of 3:** "BRO SAID JUST A FEW CRUMBS", "THE OUTFIT MATCHES THE ATTITUDE.", "THE WAY HE SAID "YEAHHH"". Before this, most ended in an emoji (the 10 Dec pair did).
  - Still heavy italic capitals, 4–6 words, now often quoting or riffing on what was said.
  - **Position follows the faces:**
    - about 56 % down the clip on the Pattinson close-up, under his eyes;
    - about 63 % on RDJ;
    - about 32 % on the full-length Zendaya shot, over the wall above her head.
- **Burned-in source text is kept:** the Zendaya clip still has its TikTok caption ("the way Zendaya just scolded off Law Roach 💀"), under the reaction line.

## What we changed

- **`shorts_sound.py`:**
  - The vine boom's level under speech went from −5 to **+1.5 LU**. Split the same way, the old level put our boom about 6 dB *under* the speech (02-rudd-folding); the new one puts it 3.8 dB over, as Cine Vault's is.
  - Crowd-only and muted clips went from +3 to **+9 LU**: the owner's rule that the boom must clearly land over the music. This is about 8 dB over the bed; Cine Vault is about 5.
  - A second `vine_boom` in `"sfx"` now takes the boom level instead of the quieter effects level.
  - **`FAHH_LEAD` went from 0.47 to 0.44 s.**
  - A Short over 10 s with only one beat now gets a warning that points to the boom-and-FAHH-per-punchline pattern.
- **Unchanged:**
  - the FAHH level (ours is +3.5 dB over speech, theirs 0 to +2);
  - the bed level and shaping;
  - the headline renderer;
  - the effect files.
