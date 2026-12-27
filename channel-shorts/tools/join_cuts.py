"""Joins trimmed pieces of one source into a tighter cut, for Shorts that need jump cuts to fit 6-8 s.

Usage: join_cuts.py SOURCE OUT START-END [START-END ...]
  Times are seconds in SOURCE, e.g. 15.15-22.95 24.95-28.5. Pieces are joined in the order given,
  with hard cuts; picture and sound stay at the source's size and are re-encoded at 30 fps, 48 kHz.
The result is the "source" for render_cinevault.py (start 0, end = the printed length).
An edge within 0.2 s of a shot change moves onto it, so no piece opens or ends on a stray frame of
the neighbouring shot (pass --exact to keep the times as given).
"""
import re, subprocess, sys

SNAP = 0.2


def shot_changes(src, a, b):
    """Times of shot changes in SOURCE between a and b."""
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-an', '-vf',
                          f"trim={max(0, a)}:{b},select='gt(scene,0.25)',metadata=print:file=-",
                          '-f', 'null', '-'], capture_output=True, text=True).stdout
    return [float(t) for t in re.findall(r'pts_time:([0-9.]+)', out)]


def snap(src, a, b):
    """The piece a-b with each edge moved onto a shot change within SNAP of it."""
    near_a = [t for t in shot_changes(src, a - SNAP, a + SNAP) if abs(t - a) <= SNAP]
    near_b = [t for t in shot_changes(src, b - SNAP, b + SNAP) if abs(t - b) <= SNAP]
    a2 = min(near_a, key=lambda t: abs(t - a)) if near_a else a
    b2 = min(near_b, key=lambda t: abs(t - b)) if near_b else b
    if (a2, b2) != (a, b):
        print(f'  {a}-{b} -> {a2:.3f}-{b2:.3f} (shot change)')
    return a2, b2


def main():
    args = sys.argv[1:]
    exact = '--exact' in args
    src, out, *pieces = [arg for arg in args if arg != '--exact']
    if not pieces:
        sys.exit(__doc__)
    parts, labels = [], ''
    for i, piece in enumerate(pieces):
        a, b = (float(t) for t in piece.split('-'))
        if not exact:
            a, b = snap(src, a, b)
        parts.append(f'[0:v]trim={a}:{b},setpts=PTS-STARTPTS,fps=30,format=yuv420p[v{i}];'
                     f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,'
                     f'aformat=sample_rates=48000:channel_layouts=stereo[a{i}];')
        labels += f'[v{i}][a{i}]'
    graph = ''.join(parts) + f'{labels}concat=n={len(pieces)}:v=1:a=1[v][a]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', graph,
                    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium',
                    '-c:a', 'aac', '-b:a', '256k', out], check=True)
    dur = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out],
                         capture_output=True, text=True).stdout.strip()
    print('wrote', out, dur + 's')


if __name__ == '__main__':
    main()
