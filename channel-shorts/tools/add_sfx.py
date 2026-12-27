"""Lays viral sound effects from the meme library over a rendered Short.

Usage: add_sfx.py in.mp4 out.mp4 NAME@SECONDS[@GAIN] ... [--duck T0 T1 GAIN]
  NAME     a sound in channel-shorts/sounds (file name without .wav; see its index.json),
           e.g. vine_boom, fah_original, rizz_sound, credits_meme, bruh, bonk
  SECONDS  when it starts in the Short
  GAIN     its volume, 1.0 = library level (about -16 LUFS); default 0.5 (the owner wants them under the
           speech, not over it: about 0.4-0.6 for hits and shouts, 0.3 for beds and laughter)
  --duck   lowers the clip's own sound between T0 and T1 to GAIN (e.g. under an end-credits tune)
The video stream is copied untouched; the mix is limited so it never clips.
"""
import glob, os, subprocess, sys

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds')


def find(name):
    hits = glob.glob(f'{LIB}/*/{name}.wav')
    if not hits:
        sys.exit(f'no sound named {name} in {LIB}')
    return hits[0]


def main():
    src, out, *rest = sys.argv[1:]
    duck = None
    if '--duck' in rest:
        i = rest.index('--duck')
        duck = tuple(map(float, rest[i + 1:i + 4]))
        rest = rest[:i] + rest[i + 4:]
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src],
                               capture_output=True, text=True).stdout)
    inputs, chains, labels = ['-i', src], [], []
    base = '[0:a]aformat=sample_rates=48000:channel_layouts=stereo'
    if duck:
        t0, t1, g = duck
        # 0.3 s ramps so the dip doesn't click
        base += (f",volume='if(between(t,{t0},{t1}),{g}+(1-{g})*max(0,min(1,({t0}+0.3-t)/0.3)),1)'"
                 f":eval=frame")
    chains.append(base + '[a0]')
    labels.append('[a0]')
    for k, item in enumerate(rest, 1):
        parts = item.split('@')
        name, t = parts[0], float(parts[1])
        gain = float(parts[2]) if len(parts) > 2 else 0.5
        if t >= dur:
            sys.exit(f'{name} starts at {t}s but the Short is only {dur:.2f}s')
        inputs += ['-i', find(name)]
        ms = int(t * 1000)
        # trim at the Short's end with a short fade so a long sting never runs past the video
        room = dur - t
        chains.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{room:.3f},'
                      f'afade=t=out:st={max(0, room - 0.35):.3f}:d=0.35,volume={gain},adelay={ms}|{ms}[s{k}]')
        labels.append(f'[s{k}]')
    graph = ';'.join(chains) + ';' + ''.join(labels) + \
        f'amix=inputs={len(labels)}:normalize=0:duration=first,alimiter=limit=0.89:level=false[a]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
    print('wrote', out, ' '.join(rest), f'duck={duck}' if duck else '')


if __name__ == '__main__':
    main()
