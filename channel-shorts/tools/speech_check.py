#!/usr/bin/env python3
"""Is there dialogue a viewer can hear in a finished Short, over its music?

    python3 channel-shorts/tools/speech_check.py FINAL.mp4

The owner's rule (2026-12-11, again 2026-12-15 after a Codex Short built on a silent greeting):
audible dialogue carries the edit, and the words must be clearly heard over the music. This runs
Whisper on the final's own mix (music and effects included, as a viewer hears it) and counts the
spoken words, leaving out sound tags such as (screaming) or *Gunshot*. Fewer than MIN_WORDS is
reported: pick a moment where someone says something that lands, raise the speech, or, for a purely
visual beat that reads with the sound off (a fall, a reveal), say so in review.md.
Exit code 1 when it reports, 0 otherwise. Both renderers run it after every render.
"""
import os
import re
import subprocess
import sys
import tempfile

MIN_WORDS = 4
HERE = os.path.dirname(os.path.abspath(__file__))
# Only models inside the project (channel-shorts/models, gitignored): nothing the tools use lives
# outside the workspace (the owner, 2026-12-15).
MODELS = [
    os.path.join(HERE, '..', 'models', 'ggml-small.bin'),
    os.path.join(HERE, '..', 'models', 'ggml-tiny.en.bin'),
]


def model():
    return next((path for path in MODELS if os.path.exists(path)), None)


def heard(video):
    """What Whisper hears in `video` (text), or None when no Whisper model is installed."""
    path = model()
    if not path:
        return None
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-ar', '16000', '-ac', '1', wav], check=True)
        out = subprocess.run(['whisper-cli', '-m', path, '-f', wav, '-l', 'en', '-nt', '-np'],
                             capture_output=True, text=True).stdout
    return ' '.join(out.split())


def spoken_words(text):
    """The words in `text`, without sound tags like (screaming), [music] or *Gunshot*."""
    text = re.sub(r'\([^)]*\)|\[[^\]]*\]|\*[^*]*\*|♪', ' ', text)
    return re.findall(r"[A-Za-z0-9']+", text)


def check(video):
    """A problem line when the Short has too little audible dialogue, else None."""
    text = heard(video)
    if text is None:
        return None
    words = spoken_words(text)
    if len(words) >= MIN_WORDS:
        return None
    said = f': "{text}"' if text else ''
    return (f'only {len(words)} spoken word{"s" if len(words) != 1 else ""} heard over the music{said}. '
            'Pick a moment with a line that lands, raise the speech, or note in review.md why a '
            'visual beat carries it')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    problem = check(sys.argv[1])
    print('NO CLEAR DIALOGUE:', problem) if problem else print('dialogue: clear')
    sys.exit(1 if problem else 0)


if __name__ == '__main__':
    main()
