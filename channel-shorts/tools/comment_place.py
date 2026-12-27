"""One height for the reaction line for the whole Short, chosen from the faces in all its frames (every
style). The owner's rules: as near the middle of the clip as it can be without covering a face, never
lower than 0.72 of the clip (2026-12-10); and it does not move around (2026-12-12: "look at the whole
frames, put the caption where it's in the way the least"), so every sampled frame of the Short is
scored together and the line holds that one place from start to end.

Over all the frames:
1. the clear height nearest the target (0.5, or the spec's own preferred height) between 0.35 and 0.72;
2. if none, the clear height above the faces (0.08-0.35), the one nearest the middle;
3. if every height covers a face, the one that covers the least, weighted so chin, neck and hair
   cost little and eyes and mouth cost a lot. It never drops below 0.72 to escape the faces.
Faces come from macOS Vision (faces.swift, built on first use), sampled every 0.1 s.

Positions are fractions of the clip height (0 = top of the clip, 1 = bottom), the same unit as
render_cinevault.py's "comment_position". Result: [{"from": s, "to": s, "position": p}, ...] in
Short seconds, covering the whole Short.

Usage on its own (prints the plan): comment_place.py CLIP.mp4 [half_band]
"""
import os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
LOW, HIGH, TOP = 0.35, 0.72, 0.08     # the middle band, the bottom limit, the highest the line goes
STEP = 0.1                            # seconds between sampled frames
MIN_SHOT = 0.3                        # shorter "shots" (flashes, whip pans) join the one before


def faces_bin():
    out = os.path.join(HERE, '.bin', 'faces')
    src = os.path.join(HERE, 'faces.swift')
    if not os.path.isfile(out) or os.path.getmtime(out) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['swiftc', '-O', src, '-o', out], check=True, capture_output=True)
    return out


def sample(video, vf=None, start=None, dur=None):
    """Frames every STEP s at 360 px wide; vf (an ffmpeg filter chain) frames them as on screen."""
    d = tempfile.mkdtemp(prefix='comment-place-')
    cmd = ['ffmpeg', '-v', 'error']
    if start is not None:
        cmd += ['-ss', f'{start:.3f}']
    cmd += ['-i', video]
    if dur is not None:
        cmd += ['-t', f'{dur:.3f}']
    chain = (vf + ',' if vf else '') + f'fps={1 / STEP:g},scale=360:-2'
    subprocess.run(cmd + ['-vf', chain, os.path.join(d, '%05d.png')], check=True)
    return d, sorted(f for f in os.listdir(d) if f.endswith('.png'))


def cut_times(video, vf=None, start=None, dur=None):
    """Exact shot-change times (s) from ffmpeg's scene score, shots shorter than MIN_SHOT joined to the one before."""
    import re
    cmd = ['ffmpeg', '-v', 'info']
    if start is not None:
        cmd += ['-ss', f'{start:.3f}']
    cmd += ['-i', video]
    if dur is not None:
        cmd += ['-t', f'{dur:.3f}']
    chain = (vf + ',' if vf else '') + "scale=320:-2,select='gt(scene,0.25)',showinfo"
    err = subprocess.run(cmd + ['-vf', chain, '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
    cuts = [0.0]
    for t in (float(x) for x in re.findall(r'pts_time:([0-9.]+)', err)):
        if t - cuts[-1] >= MIN_SHOT:
            cuts.append(t)
    return cuts


def face_spans(d, files):
    out = subprocess.run([faces_bin()] + [os.path.join(d, f) for f in files],
                         capture_output=True, text=True, check=True).stdout.splitlines()
    spans = {}
    for line in out:
        name, *boxes = line.split()
        spans[name] = [tuple(map(float, b.split('@')[0].split(','))) for b in boxes]
    return [spans.get(f, []) for f in files]


def cost(p, band, faces):
    """How badly a line at p covers these faces: eyes and mouth 10, brow and hair 3, chin, beard, a stuck-out
    tongue and neck 1 (Vision's box stops at the mouth line, so the zone runs 30% of the face below it)."""
    c = 0.0
    for a, b in faces:
        h = b - a
        for lo, hi, w in ((a - 0.25 * h, a + 0.25 * h, 3), (a + 0.25 * h, a + 0.92 * h, 10),
                          (a + 0.92 * h, b + 0.3 * h, 1)):
            c += w * max(0.0, min(p + band, hi) - max(p - band, lo))
    return c


def choose(frames, band, target=0.5, high=HIGH):
    # `high`: the lowest the line may go for this clip (the caller's screen limit, at most HIGH).
    low = min(LOW, high)
    grid = [round(TOP + i * 0.01, 2) for i in range(int(round((high - TOP) / 0.01)) + 1)]
    clear = [p for p in grid if all(cost(p, band, f) == 0 for f in frames)]
    mid = [p for p in clear if low <= p <= high]
    if mid:
        return min(mid, key=lambda p: abs(p - target)), 'clear'
    above = [p for p in clear if p < low]
    if above:
        return max(above), 'above the faces'
    return min(grid, key=lambda p: (round(sum(cost(p, band, f) for f in frames), 4), abs(p - target))), 'least covered'


def plan(video, band, dur, vf=None, start=None, target=0.5, log=sys.stderr, high=HIGH):
    """The reaction line's one height for a clip as it appears on screen (vf frames it if the file isn't
    framed yet), as a single span covering the whole Short."""
    high = min(high, HIGH)
    target = min(max(target, min(LOW, high)), high)
    d, files = sample(video, vf, start, dur)
    if not files:
        return [{'from': 0, 'to': dur, 'position': target}]
    spans = face_spans(d, files)
    # Every frame of the Short counts, so the line sits where it is in the way least overall.
    p, why = choose(spans, band, target, high)
    out = [{'from': 0, 'to': round(dur, 3), 'position': p}]
    print(f'  reaction line held at {p:.2f} for the whole Short ({why}, {len(files)} frames)', file=log)
    out[0]['from'], out[-1]['to'] = 0, round(dur, 3)
    for f in files:
        os.remove(os.path.join(d, f))
    os.rmdir(d)
    return out


if __name__ == '__main__':
    v = sys.argv[1]
    band = float(sys.argv[2]) if len(sys.argv) > 2 else 0.025
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v],
                               capture_output=True, text=True).stdout)
    print(plan(v, band, dur, log=sys.stdout))
