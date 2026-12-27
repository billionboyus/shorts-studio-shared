"""Synthesizes an original, copyright-free music bed for a Short (pure Python, no samples).

Usage: make_bed.py OUT.wav SECONDS [--bpm 124] [--mood hype|chill]
  hype: four-on-the-floor kick, off-beat hats, claps on 2 and 4, bass and bright chords (I-V-vi-IV in A)
  chill: no kick, soft hats, warm chords at a lower tempo
Writes 48 kHz stereo 16-bit wav, faded in and out, about -16 LUFS after the renderer's loudnorm.
Use it in place of a clip's own sound when that sound is a copyrighted song.
"""
import array, math, random, sys, wave

args = sys.argv[1:]
out, secs = args[0], float(args[1])
bpm = float(args[args.index('--bpm') + 1]) if '--bpm' in args else 124.0
mood = args[args.index('--mood') + 1] if '--mood' in args else 'hype'
SR = 48000
n = int(secs * SR)
L = array.array('f', [0.0]) * n
R = array.array('f', [0.0]) * n
beat = 60.0 / bpm
bar = 4 * beat
rnd = random.Random(7)
# A major I-V-vi-IV: A, E, F#m, D (MIDI notes)
CHORDS = [[57, 61, 64, 69], [52, 56, 59, 64], [54, 57, 61, 66], [50, 54, 57, 62]]
ROOTS = [45, 40, 42, 38]
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def add(start, samples, gain=1.0, pan=0.0):
    i0 = int(start * SR)
    gl, gr = gain * (1 - max(0, pan)), gain * (1 + min(0, pan))
    for k, s in enumerate(samples):
        i = i0 + k
        if i >= n:
            break
        L[i] += s * gl
        R[i] += s * gr


def kick():
    out, ph = [], 0.0
    for k in range(int(0.28 * SR)):
        t = k / SR
        ph += 2 * math.pi * (48 + 110 * math.exp(-t * 28)) / SR
        out.append(math.sin(ph) * math.exp(-t * 9))
    return out


def noise(length, decay, hp=True):
    out, prev = [], 0.0
    for k in range(int(length * SR)):
        w = rnd.uniform(-1, 1)
        s = (w - prev) if hp else w
        prev = w
        out.append(s * math.exp(-k / SR * decay))
    return out


def tone(freqs, length, attack=0.01, decay=1.5, bright=0.35):
    out = []
    for k in range(int(length * SR)):
        t = k / SR
        env = min(1, t / attack) * math.exp(-t * decay)
        s = 0.0
        for f in freqs:
            p = 2 * math.pi * f * t
            s += math.sin(p) + bright * math.sin(2 * p) / 2 + bright * 0.5 * math.sin(3 * p) / 3
        out.append(s / len(freqs) * env)
    return out


K, HAT, CLAP = kick(), noise(0.05, 70), noise(0.16, 22)
hype = mood == 'hype'
t, step = 0.0, 0
while t < secs:
    ci = int(t // bar) % 4
    if step % 4 == 0:  # a new bar: chords and their stabs
        for b in range(4):
            stab_t = t + b * beat + beat / 2
            add(stab_t, tone([hz(m) for m in CHORDS[ci]], beat * 0.45, decay=6 if hype else 2), 0.22, -0.3 + 0.6 * (b % 2))
        add(t, tone([hz(m) for m in CHORDS[ci]], bar, attack=0.25, decay=0.6, bright=0.1), 0.12)
    if hype:
        add(t, K, 0.9)
    if step % 2 == 1:
        add(t, CLAP, 0.28 if hype else 0.12)
    add(t + beat / 2, HAT, 0.18 if hype else 0.1, 0.4)
    root = ROOTS[ci]
    add(t + beat / 2, tone([hz(root)], beat * 0.4, decay=7, bright=0.6), 0.45)
    t += beat
    step += 1

peak = max(max(abs(x) for x in L), max(abs(x) for x in R)) or 1.0
fade_in, fade_out = int(0.05 * SR), int(0.6 * SR)
pcm = array.array('h')
for i in range(n):
    g = min(1, i / fade_in) * min(1, (n - i) / fade_out)
    pcm.append(int(L[i] / peak * 0.89 * g * 32767))
    pcm.append(int(R[i] / peak * 0.89 * g * 32767))
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', out, f'{secs:.2f}s', f'{bpm:.0f} bpm', mood)
