"""Synthesizes an original, copyright-free playful groove for a Short (pure Python, no samples).

A different bed from make_bed.py, so Shorts that need replacement music don't all sound alike:
swung rim clicks and shaker, a plucked marimba-like riff and a bouncy bass over a jazzy
ii-V-I-vi turnaround. --key shifts it (semitones from F), --seed varies the riff.

Usage: make_groove.py OUT.wav SECONDS [--bpm 96] [--key 0] [--seed 3]
Writes 48 kHz stereo 16-bit wav, faded in and out. Use it only in place of a clip's own sound
when that sound is a copyrighted song.
"""
import array, math, random, sys, wave

args = sys.argv[1:]
out, secs = args[0], float(args[1])
opt = lambda k, d: float(args[args.index(k) + 1]) if k in args else d
bpm, key, seed = opt('--bpm', 96.0), int(opt('--key', 0)), int(opt('--seed', 3))
SR = 48000
n = int(secs * SR)
L = array.array('f', [0.0]) * n
R = array.array('f', [0.0]) * n
beat = 60.0 / bpm
swing = beat / 2 * 1.32  # late off-beat 8th
rnd = random.Random(seed)
hz = lambda m: 440.0 * 2 ** ((m - 69 + key) / 12)
# F major: Gm7 - C7 - Fmaj7 - Dm7
CHORDS = [[55, 58, 62, 65], [55, 58, 60, 64], [53, 57, 60, 64], [50, 53, 57, 60]]
ROOTS = [43, 36, 41, 38]


def add(t, samples, gain, pan=0.0):
    i0 = int(t * SR)
    gl, gr = gain * (1 - max(0, pan)), gain * (1 + min(0, pan))
    for k, s in enumerate(samples):
        i = i0 + k
        if i >= n:
            break
        L[i] += s * gl
        R[i] += s * gr


def pluck(f, dur=0.35):
    m = int(dur * SR)
    return [math.exp(-9 * k / SR) * (math.sin(2 * math.pi * f * k / SR)
            + 0.35 * math.sin(2 * math.pi * 4 * f * k / SR) * math.exp(-30 * k / SR)) for k in range(m)]


def bass(f, dur):
    m = int(dur * SR)
    return [math.exp(-3.5 * k / SR) * math.tanh(1.6 * math.sin(2 * math.pi * f * k / SR)) for k in range(m)]


def rim():
    m = int(0.05 * SR)
    return [math.exp(-90 * k / SR) * (math.sin(2 * math.pi * 1700 * k / SR) + 0.4 * rnd.uniform(-1, 1)) for k in range(m)]


def shaker():
    m = int(0.06 * SR)
    return [math.exp(-60 * k / SR) * rnd.uniform(-1, 1) for k in range(m)]


def pad(freqs, dur):
    m = int(dur * SR)
    att = int(0.08 * SR)
    return [min(1, k / att) * math.exp(-1.2 * k / SR) * sum(math.sin(2 * math.pi * f * k / SR) for f in freqs) / len(freqs)
            for k in range(m)]


riff = [rnd.choice([0, 1, 2, 3]) for _ in range(8)]
t, bar = 0.0, 0
while t < secs:
    c = CHORDS[bar % 4]
    add(t, pad([hz(m) for m in c], 4 * beat), 0.10)
    for b in range(4):
        tb = t + b * beat
        add(tb, bass(hz(ROOTS[bar % 4] + (7 if b == 2 else 0)), beat * 0.9), 0.32)
        if b in (1, 3):
            add(tb, rim(), 0.22, 0.2)
        add(tb, shaker(), 0.06, -0.4)
        add(tb + swing, shaker(), 0.09, -0.4)
        for half, dt in ((0, 0.0), (1, swing)):
            note = c[riff[(b * 2 + half + bar) % 8]] + 12
            if rnd.random() < 0.8:
                add(tb + dt, pluck(hz(note)), 0.16, 0.3 if half else -0.1)
    t += 4 * beat
    bar += 1

peak = max(max(abs(x) for x in L), max(abs(x) for x in R)) or 1
fade_in, fade_out = int(0.15 * SR), int(0.6 * SR)
frames = array.array('h')
for i in range(n):
    g = min(1, i / fade_in, (n - i) / fade_out) * 0.8 / peak
    frames.append(int(32767 * L[i] * g))
    frames.append(int(32767 * R[i] * g))
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(frames.tobytes())
print('wrote', out, f'{secs:.2f}s', f'{bpm:g} bpm', 'key', key, 'seed', seed)
