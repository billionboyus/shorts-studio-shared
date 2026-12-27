#!/usr/bin/env python3
"""Find dead stretches in a finished Short: picture standing still, sound gone quiet, or both.

    python3 channel-shorts/tools/dead_frames.py FINAL.mp4 [--speech CUT.mp4 --offset START]
        [--from TOP --to BOTTOM] [--still 1.0] [--dead 0.3]

The owner's rule (2026-12-14, the Natasha Short): no dead frames. That Short held a still wide shot
for 1.4 s while the off-camera question finished, then jumped to the walk; it read as a frozen
frame at the join. This tool measures, frame by frame:

- **Still picture**: motion inside the clip window. Each frame is compared with the frame two
  before it (so the repeated frames of a 25 -> 30 fps conversion don't count as stills), in a grid
  of blocks, and the busiest blocks decide; the headline and reaction line never move, so they
  don't hide motion in the clip.
- **No speech**: the clip's OWN sound (`--speech`, the cut the Short was rendered from, read from
  `--offset`), quieter than -30 dBFS in 0.1 s windows. The final's music bed never goes quiet, so
  without `--speech` the final's own sound is used at -38 dBFS, which misses most pauses.

Problems (exit code 1; the renderers print them after every render):
- **dead**: still picture AND no speech for `--dead` s or more (default 0.3). On the Natasha
  Short: 4.8-5.25 s, the question over and nobody moving yet.
- **still**: still picture for `--still` s or more (default 0.8) under speech that ends in a jump cut
  (our first Natasha cut), or any still of 2 s or more. A still that eases into movement in the same
  shot passes: Cine Vault's version of the Natasha Short (2026-12-15) holds the listening cast for
  1.1 s under the end of the question, then lets them walk, with no cut, and it reads naturally.
- **flash**: a shot of 1-2 frames, most often one frame of the previous shot at the very start of a
  piece (the Mackie Short, 2026-12-17). Start the piece a frame or two later.
`--from/--to` limit the motion check to the clip window rows (pixels in the final).
"""
import argparse
import json
import re
import subprocess
import sys

import numpy as np

W = 240                    # analysis width; the height keeps the window's shape
GRID = 6                   # blocks per side when judging motion
STILL_LEVEL = 1.5          # mean grey-level change of the busiest blocks below which nothing moves
QUIET_DB = -38.0           # the final's own sound (bed included)
SPEECH_DB = -30.0          # the clip's own sound: below this nobody is talking
CUT_LEVEL = 8.0            # motion this high right after a still means a cut, not people starting to move
CUT_WINDOW = 0.15          # how soon after the still (s)
LONG_STILL = 2.0           # a still under speech this long is reported however it ends
FLASH_LEVEL = 25.0         # change from the previous frame this big is a shot change
FLASH_FRAMES = 2           # a shot this many frames long or shorter is a flash


def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                          'stream=width,height,r_frame_rate:format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    info = json.loads(out)
    stream = info['streams'][0]
    num, den = stream['r_frame_rate'].split('/')
    return int(stream['width']), int(stream['height']), float(num) / float(den), float(info['format']['duration'])


def motion(path, top, bottom, width, height, fps):
    """Per-frame motion (busiest blocks' mean change against two frames back), and frame times."""
    crop = f'crop={width}:{bottom - top}:0:{top},' if (top or bottom != height) else ''
    H = max(2 * round(W * (bottom - top) / width / 2), GRID * 2)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf',
                          f'{crop}scale={W}:{H},format=gray', '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
    values = np.zeros(len(frames))
    bh, bw = H // GRID, W // GRID
    for i in range(2, len(frames)):
        diff = np.abs(frames[i] - frames[i - 2])[:bh * GRID, :bw * GRID]
        blocks = diff.reshape(GRID, bh, GRID, bw).mean(axis=(1, 3)).ravel()
        values[i] = np.sort(blocks)[-GRID:].mean()   # the busiest sixth of the picture
    values[:2] = values[2] if len(values) > 2 else 0
    # Shot changes: change against the previous frame (2026-12-17, the Mackie Short opened on one
    # frame of the previous wide shot before its close-up, a flash the still check can't see).
    cuts = []
    for i in range(1, len(frames)):
        diff = np.abs(frames[i] - frames[i - 1])[:bh * GRID, :bw * GRID]
        if diff.reshape(GRID, bh, GRID, bw).mean(axis=(1, 3)).mean() >= FLASH_LEVEL:
            cuts.append(i)
    return values, np.arange(len(frames)) / fps, cuts


def quiet_spans(path):
    """(start, end) of every stretch quieter than QUIET_DB for at least 0.15 s."""
    log = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af',
                          f'silencedetect=noise={QUIET_DB}dB:d=0.15', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    return list(zip(starts, ends + [float('inf')] * (len(starts) - len(ends))))


def speech_levels(path, offset, times):
    """Whether the clip's own sound is quiet (< SPEECH_DB over 0.1 s) at each of `times`."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{offset:.3f}', '-i', path, '-ac', '1',
                          '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    quiet = []
    for t in times:
        a, b = int(max(t - 0.05, 0) * 16000), int((t + 0.05) * 16000)
        chunk = audio[a:b]
        level = 20 * np.log10(np.sqrt((chunk ** 2).mean()) + 1e-9) if len(chunk) else -99
        quiet.append(level < SPEECH_DB)
    return np.array(quiet)


def runs(flags, times, step):
    """(start, end) of each run of True in `flags`."""
    out, begin = [], None
    for flag, t in zip(flags, times):
        if flag and begin is None:
            begin = t
        elif not flag and begin is not None:
            out.append((begin, t))
            begin = None
    if begin is not None:
        out.append((begin, times[-1] + step))
    return out


def check(path, still=0.8, dead=0.3, top=0, bottom=0, speech=None, offset=0.0):
    """Problems found in `path`, as readable lines (empty when the cut is clean)."""
    width, height, fps, _ = probe(path)
    bottom = bottom or height
    values, times, cuts = motion(path, top, bottom, width, height, fps)
    is_still = values < STILL_LEVEL
    if speech:
        is_quiet = speech_levels(speech, offset, times)
    else:
        spans = quiet_spans(path)
        is_quiet = np.array([any(a <= t < b for a, b in spans) for t in times])
    problems = []
    bounds = [0] + cuts + [len(times)]
    for a, b in zip(bounds, bounds[1:]):
        if 0 < b - a <= FLASH_FRAMES:
            problems.append(f'flash {a / fps:.2f}-{b / fps:.2f} s ({b - a} frame{"s" if b - a > 1 else ""}): '
                            'a shot this short reads as a flash; trim it off the piece')
    for a, b in runs(is_still & is_quiet, times, 1 / fps):
        if b - a >= dead:
            problems.append(f'dead {a:.2f}-{b:.2f} s ({b - a:.2f} s): nothing moves and nobody speaks')
    for a, b in runs(is_still, times, 1 / fps):
        if b - a < still:
            continue
        # A still under speech that eases into movement in the same shot is natural: people listening
        # until the question ends, then moving (Cine Vault's Natasha Short, 2026-12-15, keeps post
        # 4.1-5.2 whole and it reads fine). It reads frozen when it ends in a jump cut (motion leaps
        # within CUT_WINDOW s, our first Natasha cut) or simply runs too long.
        after = values[(times >= b) & (times < b + CUT_WINDOW)]
        if b - a >= LONG_STILL:
            problems.append(f'still {a:.2f}-{b:.2f} s ({b - a:.2f} s): nothing moves in the clip for too long')
        elif after.size and after.max() >= CUT_LEVEL:
            problems.append(f'still {a:.2f}-{b:.2f} s ({b - a:.2f} s): nothing moves, then a jump cut '
                            '(let the shot run into the movement instead)')
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('video')
    parser.add_argument('--still', type=float, default=0.8, help='longest still picture allowed (s)')
    parser.add_argument('--dead', type=float, default=0.3, help='longest still and speechless stretch (s)')
    parser.add_argument('--speech', help='the cut the Short was rendered from (its own sound)')
    parser.add_argument('--offset', type=float, default=0.0, help='where the Short starts in --speech (s)')
    parser.add_argument('--from', dest='top', type=int, default=0, help='clip window top row')
    parser.add_argument('--to', dest='bottom', type=int, default=0, help='clip window bottom row')
    args = parser.parse_args()
    problems = check(args.video, args.still, args.dead, args.top, args.bottom, args.speech, args.offset)
    for line in problems:
        print('DEAD FRAMES:', line)
    if not problems:
        print('dead frames: none')
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
