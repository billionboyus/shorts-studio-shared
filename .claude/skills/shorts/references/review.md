# Review every cut

Adapted from the reference repo's Shot Director sign-off. Do this on the rendered file before it goes
into a `reviews/<date>/` batch, and again after any change to crop, timing, captions or audio.

## Before cutting: an original point of view

Finish the sentence "After watching our edit, the viewer will notice ___." Build the Short around
that: the headline, the reaction line, the sound effect and where the cut lands all point at it. If
the result still plays like the original clip with a new crop and caption, change the structure: open
on the reaction, return to what caused it, or replay the telling detail. That is what keeps a Short
clear of YouTube's reused-content rule.

## The checks

1. **Story without the caption.** Watch once at phone size with the headline hidden. Name who acts,
   who reacts and what connects them. If the caption needs someone or something the cut doesn't
   show, widen the crop, add the angle, or rewrite the caption around what is on screen.
   **Keep the setup** (the owner, 2026-12-12: the first Dune cut opened on "When did that secret
   second language come in handy?" and he didn't understand it). If a line refers to something
   ("that secret language", "it", "what he said"), the cut must show or say it first, even when
   that pushes a two-punchline exchange toward 16 s. The headline must tell the whole story with the
   sound off: who, what happened, and why it's funny or sweet, not a teaser that needs the clip.
2. **Sound at every edge.** Listen from a second before the in-point to a second after the out-point,
   then the export alone. Keep whole words: the first consonant, the last syllable and its release.
   No fragment of the next line: end right after the last word's release, before the speaker starts
   the next sentence (the owner, 2026-12-12: Krasinski's ended on Blunt's "And…" and felt cut off;
   check the tail with word timings, `whisper-cli … -ml 1 -sow -osrt` on the last 2 s). Check every internal join. Anything the caption mentions hearing
   must be audible, also on a phone speaker.
3. **Flashes.** Frame 0 must already be the opening shot: no frame of the previous shot, no black
   or half frame before the video starts (tile the first frames:
   `ffmpeg -i FILE -vf "select='lt(n,8)',scale=160:-2,tile=8x1" -frames:v 1 first.jpg`).
   `join_cuts.py` snaps piece edges onto nearby shot changes; with a single `start`, put it on or
   just after a shot change. Step through both sides of every cut, including cuts baked into the source. No one-
   or two-frame remnants, black frames, or a shot too short to read. **Before setting a piece's
   out-point, list the source's shot changes in that piece with a low threshold**
   (`ffmpeg -ss A -t D -i source.mp4 -vf "select='gt(scene,0.08)',showinfo" -f null -`) and end the
   piece at least a frame before any cut that falls inside its last half second. `join_cuts.py` only
   snaps to cuts it detects at its own threshold and missed one on 12 Dec (the Dune Short showed
   4 frames of a Denis shot between the on-set footage and the interview; the owner spotted it).
   After rendering, tile 30 fps frames across ±0.4 s of every join in the final and look at them.
   **No dead frames (the owner, 2026-12-14).** The Natasha Short held a still wide shot for 1.1 s
   while the off-camera question finished, then jumped to the walk, and it read as a frozen frame.
   - Every piece starts on movement or speech and ends within about 0.1 s of its last word or
     action: trim the tail where the shot just holds, and start the next piece where the action
     has already begun.
   - Nothing may stand still for 0.8 s or more, even under speech. When a voice talks off screen
     over a static wide shot (an interviewer's question), cut it shorter, punch in on a face, or put
     the line over the shot where people move.
   - Never still AND speechless for 0.3 s or more, anywhere, joins included.
   - Both renderers run `tools/dead_frames.py` after every render and print `DEAD FRAMES: …` lines.
     Fix every one before delivery, or, for a close-up of someone visibly listening or reacting,
     write in `review.md` why it stays. To check any file by hand:
     `python3 channel-shorts/tools/dead_frames.py FINAL.mp4 --speech CUT.mp4 --offset START --from TOP --to BOTTOM`
     (clip window rows in the final; the renderers fill these in).
4. **Framing.** Frame 0 is the poster: it shows the premise, never black or a transition. The subject,
   their hands and the other person in the exchange stay in frame through the action. Check all four
   edges for baked-in bars or source subtitles. The faces sit in the clip's top half and the beat
   about a third of the way down it, never down where YouTube's title and buttons cover the screen;
   the clip ends around y 1580.
5. **Captions and overlays.** Every caption matches what the viewer sees or hears, names are spelled
   in full, and it reads in the time it is up. Source graphics (logos, tickers, someone else's
   caption) don't hide the faces or the action. The angle comes from the post's caption or a named
   top comment (Sourcing → "Get the narrative"), and `review.md` says which.
   No emoji sits on a line by itself: the renderers keep an emoji on the word before it (the
   owner, 2026-12-14), so check the headline's last line on a frame.
6. **Language.** No strong profanity or slurs in the audio, burned-in text, title or description.
   Beep a word with a short, soft censor, or choose another clip.
7. **Low resolution.** If the subject looks soft at phone size, look for a better original first.
   Check the final AnimeVideo x2 pass in motion for flicker and invented detail.

## Write it down

In `channel-shorts/videos/<slug>/review.md`:

```
File: reviews/<date>/NN-<slug>.mp4
SHA-256: <first 12 characters of `shasum -a 256 FILE`>
Viewer notices: …
Sound: in/out words, joins, cue audible on phone speaker …
Flashes: cuts checked at …
Dead frames: dead_frames.py clean (or each line it printed and why it stays)
Dialogue: speech_check.py clear (or why a visual beat carries it)
Template: channel template untouched; POPbuzz crop 4:3; reaction line on the clip and its centre no lower than y 1200 of 1920
Joke sound: the interruption, shout or crowd reaction the joke needs is in the cut and audible
Framing: frame 0 shows …; subject in frame through …
Captions: … matches … at m:ss
Language: clean / beeped at …
```

Also record `Framing plan:` (no zoom, or each punch-in with its time and why) and, when the cut joins
several sources, `Source:` with every link.

Use real timecoded findings, not the prompts above. If the file changes, the hash changes: review it
again.
