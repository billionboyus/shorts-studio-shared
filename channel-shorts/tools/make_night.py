"""Synthesizes an original "night theme" bed for a Short (numpy, no samples).

Made to sit where Cine Vault's and BossClips' bed sits ("Just Asking at Night (Night Theme I)", Max Specter;
analysis/cinevault/sound/cinevault-sound-2026-12-10.md). Their track is commercial, so this one shares only
what was measured on its stems (10 Dec 2026), not its notes:
- drumless and bassless: held chords only, nothing under about 140 Hz;
- soft, almost pure tones (the 2nd harmonic 23-32 dB down), each a pair of slightly detuned voices that
  beat slowly (about 2 Hz, 45 % deep on the upper notes);
- a worn-tape wobble on everything: about +-20 cents, at about 0.65 Hz and 2 Hz, plus a slow drift;
- D minor with the Dorian B natural: a held D3-F3 pedal under Dm6, Dm, F(add9), Am7-type chords, each
  held one to two bars, the top voice moving to another chord tone now and then;
- mono, a small room, a lo-fi top (little above 3 kHz) and a faint tape hiss. It starts at full level.
Every seed gives a different progression, voicing and top line; --key shifts it (semitones from D minor);
--bpm sets how long the chords last (a beat is 60/bpm s; theirs moves at about 75).

Usage: make_night.py OUT.wav SECONDS [--bpm 75] [--key 0] [--seed 3]
Writes 48 kHz stereo (two identical channels) 16-bit wav. shorts_sound.py makes one per Short for
"bed": "auto".
"""
import sys, wave
import numpy as np

args = sys.argv[1:]
out, secs = args[0], float(args[1])
opt = lambda k, d: float(args[args.index(k) + 1]) if k in args else d
bpm, key, seed = opt('--bpm', 75.0), int(opt('--key', 0)), int(opt('--seed', 3))
SR = 48000
rng = np.random.default_rng(seed)
PRE = 1.0                      # rendered before 0 s and cut, so the Short opens mid-chord at full level
n = int((secs + PRE + 1.0) * SR)
t = np.arange(n) / SR
beat = 60.0 / bpm
hz = lambda m: 440.0 * 2 ** ((m - 69 + key) / 12)

# Chords as (pedal, inner, top) midi notes. The pedal is the held low dyad, the inner voices sit quieter,
# the top voice is as loud as the pedal (as measured: D3 and B4 level, the middle 4-10 dB under).
PEDAL = [50, 53]                                   # D3 F3
CHORDS = {
    'Dm6':    (PEDAL, [59, 65], [71]),             # B3 F4 | B4
    'Dm6b':   (PEDAL, [57, 59], [65]),             # A3 B3 | F4
    'Dm':     (PEDAL, [57, 62], [69]),             # A3 D4 | A4
    'Dm9':    (PEDAL, [57, 64], [69]),             # A3 E4 | A4
    'Fadd9':  ([53], [60, 67], [72]),              # F3 | C4 G4 | C5
    'Fmaj7':  ([53], [57, 64], [72]),              # F3 | A3 E4 | C5
    'Am7':    ([52], [57, 64], [67]),              # E3 | A3 E4 | G4
    'Am9':    ([52], [57, 67], [71]),              # E3 | A3 G4 | B4
    'Bbmaj7': ([53], [58, 62], [69]),              # F3 | Bb3 D4 | A4
    'Csus2':  ([48], [55, 62], [67]),              # C3 | G3 D4 | G4
    'Gm6':    (PEDAL, [58, 64], [67]),             # Bb3 E4 | G4
}
# (chord, beats). One per seed, looped.
PROGRESSIONS = [
    [('Dm6', 4), ('Dm', 2), ('Fadd9', 2), ('Dm6', 2), ('Am7', 6)],
    [('Dm6', 4), ('Bbmaj7', 4), ('Fadd9', 2), ('Am9', 6)],
    [('Dm9', 4), ('Dm6b', 4), ('Csus2', 4), ('Am7', 4)],
    [('Am7', 4), ('Dm6', 4), ('Fmaj7', 4), ('Dm6', 2), ('Am9', 2)],
    [('Dm6', 6), ('Gm6', 2), ('Fadd9', 4), ('Am7', 4)],
    [('Dm', 4), ('Dm6', 4), ('Bbmaj7', 2), ('Fadd9', 2), ('Am7', 4)],
]
prog = PROGRESSIONS[rng.integers(len(PROGRESSIONS))]
UP_TOP, UP_INNER = 0.55, 0.4
DORIAN = [50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]

# The tape: one wobble for the whole bed (pitch ratio per sample).
walk = np.cumsum(rng.normal(0, 1, n // 4800 + 2))
walk = np.interp(np.arange(n), np.arange(len(walk)) * 4800, walk)
walk = 8 * (walk - walk.mean()) / (np.abs(walk - walk.mean()).max() + 1e-9)
cents = (11 * np.sin(2 * np.pi * 0.65 * t + rng.uniform(0, 6.3))
         + 5 * np.sin(2 * np.pi * 2.05 * t + rng.uniform(0, 6.3))
         + walk)
wow = 2 ** (cents / 1200)

mix = np.zeros(n)


def tone(f, i0, i1, gain, attack=0.35, release=0.9, pair=0.8):
    """A held note from sample i0 to i1 (plus its release): two detuned soft voices on the tape wobble.
    pair: the second voice's level; lower beats more shallowly (measured: the pedal about 25 % deep, upper notes 45 %)."""
    i1r = min(n, i1 + int(release * SR))
    if i1r <= i0:
        return
    w = wow[i0:i1r]
    beat_hz = rng.uniform(1.6, 2.6)
    k = np.arange(i1r - i0)
    sig = np.zeros(i1r - i0)
    for side, lvl in ((-1, 1.0), (1, pair)):
        ph = 2 * np.pi * np.cumsum(w * (f + side * beat_hz / 2)) / SR + rng.uniform(0, 6.3)
        sig += lvl * (np.sin(ph) + 0.045 * np.sin(2 * ph) + 0.012 * np.sin(3 * ph))
    sig /= 1 + pair
    env = np.ones(len(k))
    a = int(attack * SR)
    if a:
        env[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    held = i1 - i0
    tail = len(k) - held
    if tail > 0:
        env[held:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
    mix[i0:i1r] += gain * sig * env


# Lay the chords from before 0 s to the end; the top voice may step to a neighbour once a chord.
pos, ci, first = 0.0, 0, True
while pos < secs + PRE + 0.5:
    name, beats = prog[ci % len(prog)]
    ped, inner, top = CHORDS[name]
    dur = beats * beat
    i0, i1 = int(pos * SR), int(min(n, (pos + dur) * SR))
    att = 0.0 if first else 0.35
    for m in ped:
        tone(hz(m), i0, i1, 1.0, att, pair=0.4)
    for m in inner:
        tone(hz(m), i0, i1, 0.42, att)
    # the upper shimmer: the top and the higher inner voice an octave up, quieter (the reference has
    # D5-A5 lines over the chords, so its 500-2000 Hz band sits only about 8 dB under 150-500 Hz)
    tone(hz(top[0] + 12), i0, i1, UP_TOP, att)
    tone(hz(inner[-1] + 12), i0, i1, UP_INNER, att)
    t0 = top[0]
    if beats >= 4 and rng.random() < 0.6:
        # move the top voice half way through to another chord tone or a scale neighbour
        j = DORIAN.index(t0) if t0 in DORIAN else None
        cands = [x for x in inner + [t0 + 3, t0 - 2] if x != t0]
        if j is not None:
            cands += [DORIAN[min(len(DORIAN) - 1, j + 1)], DORIAN[max(0, j - 1)]]
        t1 = int(rng.choice(cands))
        if t1 < 64:
            t1 += 12
        mid = i0 + (i1 - i0) // 2
        tone(hz(t0), i0, mid, 0.95, att, 0.5)
        tone(hz(t1), mid, i1, 0.95, 0.25)
    else:
        tone(hz(t0), i0, i1, 0.95, att)
    pos += dur
    ci += 1
    first = False

# The tape's hiss, then the room (noise impulse, 1.2 s), then a lo-fi top and no lows (FFT filters).
mix += rng.normal(0, 1, n) * 10 ** (-50 / 20) * np.abs(mix).max()
ir_n = int(1.2 * SR)
ir = rng.normal(0, 1, ir_n) * np.exp(-np.arange(ir_n) / (0.28 * SR))
ir /= np.sqrt((ir ** 2).sum())
size = 1 << int(np.ceil(np.log2(n + ir_n)))
F = np.fft.rfft(mix, size)
wet = np.fft.irfft(F * np.fft.rfft(ir, size), size)[:n]
mix = mix + 0.22 * wet * (np.std(mix) / (np.std(wet) + 1e-12))
F = np.fft.rfft(mix, size)
f = np.fft.rfftfreq(size, 1 / SR)
shape = 1 / np.sqrt(1 + (f / 3800) ** 4) * (1 / np.sqrt(1 + (110 / np.maximum(f, 1)) ** 4))
mix = np.fft.irfft(F * shape, size)[:n]

mix = mix[int(PRE * SR):int((PRE + secs) * SR)]
mix = np.tanh(1.2 * mix / (np.abs(mix).max() + 1e-9)) / np.tanh(1.2)
fi, fo = int(0.01 * SR), int(0.25 * SR)
mix[:fi] *= np.linspace(0, 1, fi)
mix[-fo:] *= np.linspace(1, 0, fo)
mix *= 0.8 / (np.abs(mix).max() + 1e-9)
pcm = (np.repeat(mix[:, None], 2, axis=1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
