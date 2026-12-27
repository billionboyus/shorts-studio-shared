"""The house sound for every Short, shared by render_cinevault.py and make_short.py.

Measured on Cine Vault's Shorts (analysis/cinevault/sound/), and the default for every style since
9 Dec 2026 (the owner's rule):
- the clip's own sound, with an original background bed under the whole Short. The bed is different
  for every Short (make_night.py, keyed on the output path: a drumless lo-fi "night theme" pad built from
  measurements of Cine Vault's bed, 10 Dec 2026) and dark (nothing above about 2 kHz);
- a vine boom on the main visual beat ("payoff": Short seconds, the frame the reaction line names);
- the "FAHH" shout on a comic action ("fahh": Short seconds). With true it plays across the loop,
  starting 0.44 s before the end with its tail opening the Short; with false it is left out;
- no fades; the master is -12 LUFS with true peaks under -1 dBTP.
The vine boom and the "FAHH" are the two primary effects, not the only ones: "sfx" adds any other
sound from channel-shorts/sounds on its own beat (a bonk on a hit, a record scratch on a freeze, a
ding on a realisation). The order is free: the FAHH can come before the boom, and either can be left
out. Choose what fits the content. Every effect goes on a story beat chosen from the frames, never
at the start or end just because it is the start or end. The renderers print a warning when no
beat is given.

Settings (a dict, the "sound" key of a spec): "clip": "speech" (default; the bed about 10 dB under) |
"ambient" (crowd or room noise only; the bed about level with it) | "mute"; "bed": "auto" (make_night.py) | "groove" (the older
make_groove.py bed) | path |
"none" (use "none" when the clip's own sound is already music); "bed_seed": a number for another
auto bed; "song": path, replacing the clip's sound (only a track we are licensed to use: sounds/music/ holds
CC BY 4.0 tracks by Kevin MacLeod; put the track's "credit" from sounds/index.json in the description);
"song_start": seconds into the song; "fahh"; "payoff"; "sfx": [{"name": "bonk", "at": 3.2, "db": 0}]
(name = a file in channel-shorts/sounds without .wav, see its index.json; at = Short seconds; db
optional); "bed_db" / "boom_db" / "fahh_db": dB added to the default level; "clip_db": dB on the clip's own sound
over everything else (quiet source speech); "master": a louder LUFS target than -12 (e.g. -10). "none" as the whole
setting keeps a renderer's old sound.
"mix": "house" (default, the levels above) | "bossclips": BossClips' loud mix (measured on @bossclips001's
last five Shorts, 9 Dec 2026, analysis/bossclips/bossclips-sound.md): the music full-range and only about
2 dB under the clip's speech (not 10), and every effect about 5 dB over the music, so the Short plays as
a music-driven meme edit. The master stays -12 LUFS / -1 dBTP (theirs clip at -6 to -12 LUFS, +1 dBFS).

Sound-only mode, for a finished Short whose picture is right (seconds instead of a full render; the
video stream is copied untouched):
  python3 shorts_sound.py FINAL.mp4 OUT.mp4 --spec videos/<slug>/spec.json [--payoff 1.84]
      [--fahh 5.6|loop|off] [--sfx bonk@3.2[@dB] ...] [--clip speech|ambient|mute] [--bed auto|none|PATH]
With --spec (render_cinevault.py Shorts) the clean clip sound is cut again from the spec's source,
start and end, so a final that already has a bed and effects is remixed from scratch, and the spec's
"sound" and "payoff" are the starting point (the options override them; edit the spec too so a later
render matches). Without --spec (make_short.py finals) FINAL's own sound is the clip sound, so use it
only on a final rendered with --sound none.
"""
import os, re, subprocess, sys, zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workspace_path  # noqa: E402

TOOLS = os.path.dirname(os.path.abspath(__file__))
SOUNDS = os.path.join(TOOLS, '..', 'sounds')
# Levels in LU relative to the clip's own sound. Boom and FAHH offsets apply to each sample's integrated
# loudness. Measured on Demucs stems of Cine Vault's newest three (10 Dec 2026, analysis/cinevault/sound/
# cinevault-sound-2026-12-10b.md) against ours split the same way:
# - their vine boom's first 0.6 s sits about 4 dB over the speech; ours at the old -5 sat about 6 dB
#   under it (02-rudd-folding); +1.5 puts it about 4 dB over the speech after the -12 LUFS master;
# - with the clip muted or crowd-only the owner wants the boom clearly over the music (it was too low
#   on 03-zendaya-law-roach until "boom_db": 6): +9 puts it about 8 dB over the bed;
# - their FAHH sits about 2 dB over the speech, ours about 3.5: unchanged.
# Other library effects ("sfx") sit under the vine boom; a second "vine_boom" in "sfx" takes the boom level.
SOUND_LEVELS = {
    'speech':  {'bed': -10.0, 'boom': 1.5, 'fahh': -2.0, 'sfx': -6.0},
    'ambient': {'bed': -1.0,  'boom': 9.0, 'fahh': -1.0, 'sfx': 1.0},
}
# "mix": "bossclips". Measured: the shared music loop at -14 to -15 LUFS, speech windows 2-4 dB over it,
# the FAHH and vine boom windows at -8.5 LUFS (about 6 dB over the music, 2-3 dB over the whole Short); here they land 2-3 dB over the -12 LUFS master. The same
# offsets for every clip kind; a muted clip uses ref -20 as usual.
BOSSCLIPS_LEVELS = {'bed': -6.0, 'boom': 2.0, 'fahh': 0.0, 'sfx': 0.0}
# The owner, 11 Dec 2026: "the speech is too low, we can't hear what they are saying" (the Pattinson sandworm
# Short). The clip's LUFS includes crowd noise and laughter, so a bed 2 dB under it sat over the words. Now:
# the bed 6 dB under the clip, ducked a further ~6-8 dB while anyone speaks (sidechain on the clip), and the
# speech compressed with a presence lift so the words cut through on a phone speaker. The owner confirmed this
# for every Short but one; a clip whose speech is itself quiet (a question shouted on a noisy carpet) gets
# "clip_db" (speech louder over the music) and, if needed, "master": -10 in its spec.
BOSSCLIPS_SPEECH = ('highpass=f=80,acompressor=threshold=-26dB:ratio=3:attack=5:release=150:makeup=5dB,'
                    'equalizer=f=3000:t=q:w=1.2:g=3')
BOSSCLIPS_DUCK = 'sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350:makeup=1'
FAHH_LEAD = 0.44  # across the loop: the shout starts this long before the last frame (Cine Vault: 0.44 on 5 of 6)
DEFAULTS = {'mix': 'house', 'clip': 'speech', 'bed': 'auto', 'fahh': True, 'bed_db': 0.0, 'boom_db': 0.0, 'fahh_db': 0.0,
            'clip_db': 0.0}


def settings(sound, payoff=None):
    """Full settings from a spec's "sound" value (None = defaults) and "payoff"; None for "none"."""
    if sound == 'none':
        return None
    s = {**DEFAULTS, **(sound or {})}
    # The owner, 2026-12-15 (a Example Channel Short at bed -6, clip +4, FAHH -10 in the house mix: "you can
    # barely hear the background music", "the sfx mix is poor"). The house mix already sits the music 10 dB
    # under the speech, so a spec may not push the music or the effects much further down relative to the
    # clip: bed at most 4 dB, boom 4 dB, FAHH 6 dB below where the house mix puts them (clip_db counts
    # against them). Raise an effect instead of lowering the rest; lift only a quiet stretch in the cut.
    if s.get('mix', 'house') == 'house':
        clip = float(s['clip_db'])
        limits = {'bed_db': -4.0, 'boom_db': -4.0}
        if s['fahh'] is not False:
            limits['fahh_db'] = -6.0
        for key, floor in limits.items():
            if float(s[key]) - clip < floor:
                sys.exit(f'sound: {key} {s[key]} with clip_db {clip} sits {clip - float(s[key]):.0f} dB further under '
                         f'the speech than the house mix (at most {-floor:.0f}). The music and effects must be clearly '
                         'heard: keep the house levels, or raise this one.')
    if payoff is not None:
        s['payoff'] = payoff
    if s.get('song'):
        s['song'] = workspace_path.resolve(s['song'])
    if s.get('payoff') is None and s['fahh'] is True and not s.get('sfx'):
        print('sound: no "payoff" or "fahh" beat given; the FAHH goes across the loop and there is no '
              'vine boom. Pick the beats from the frames (shorts skill, step 5).', file=sys.stderr)
    return s


def lufs(path, extra=()):
    """Integrated loudness of an audio file (or of the audio of a video), or None when it is silent."""
    err = subprocess.run(['ffmpeg', '-nostats', *extra, '-i', path, '-map', '0:a:0', '-af', 'ebur128', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    found = re.findall(r'I:\s+(-?[\d.]+) LUFS', err)
    value = float(found[-1]) if found else -70.0
    return None if value <= -69 else value


def find_sound(name):
    """A sound in channel-shorts/sounds by name (file name without .wav, in any group)."""
    for group in sorted(os.listdir(SOUNDS)):
        path = os.path.join(SOUNDS, group, name + '.wav')
        if os.path.isfile(path):
            return path
    sys.exit(f'sound: no sound named {name!r} in {SOUNDS} (see its index.json)')


def mix(edited, dur, s, tmp, out_path, video=None):
    """Mixes the bed and effects over the edited clip's sound; returns a new file in tmp.

    The clip's sound comes from `edited`; the picture is copied from `video` (default: `edited`)."""
    loud = s.get('mix') == 'bossclips'
    rel = BOSSCLIPS_LEVELS if loud else SOUND_LEVELS['speech' if s['clip'] == 'speech' else 'ambient']
    clip_l = lufs(edited) if s['clip'] != 'mute' else None
    ref = clip_l if clip_l is not None else -20.0  # a silent or muted clip: the music carries the Short
    inputs, chains, labels = ['-i', edited], [], []

    def add(path, chain, label, extra=()):
        k = inputs.count('-i')  # the input's index: 0 is the edited clip
        inputs.extend([*extra, '-i', path])
        chains.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,{chain}[{label}]')
        labels.append(f'[{label}]')

    # Ducking needs a bed to duck (a song or "bed": "none" leaves the key unused).
    duck = loud and s['clip'] == 'speech' and not s.get('song') and s['bed'] != 'none'
    if s['clip'] != 'mute':
        # "clip_db": the clip's own sound louder (or quieter) over the music and effects, which stay set from
        # the clip's measured level; for a clip whose speech is quiet in the source.
        boost = f",volume={float(s['clip_db']):.1f}dB" if s.get('clip_db') else ''
        if duck:
            # BossClips: the clip's speech cleaned up, and a copy keys the ducking of the music under it.
            chains.append(f'[0:a]aformat=sample_rates=48000:channel_layouts=stereo,{BOSSCLIPS_SPEECH}{boost},'
                          'asplit=2[clip][key]')
        else:
            chains.append(f'[0:a]aformat=sample_rates=48000:channel_layouts=stereo{boost}[clip]')
        labels.append('[clip]')
    if s.get('song'):
        # A song replaces the clip's sound and carries the Short from 0.0 s. It sits where a bed would sit
        # under crowd noise, so the effects stand out over it; the master brings the whole Short to -12 LUFS.
        target = ref + (rel['bed'] if loud else SOUND_LEVELS['ambient']['bed']) + s['bed_db']
        g = target - (lufs(s['song']) or target)
        add(s['song'], f'atrim=0:{dur:.3f},volume={g:.1f}dB', 'song', ('-ss', str(s.get('song_start', 0))))
    elif s['bed'] != 'none':
        bed = s['bed']
        if bed in ('auto', 'groove'):
            # A different original bed for every Short (the owner's rule: never reuse a bed), its key, seed and
            # tempo taken from the Short's output path, or from "bed_seed". "auto" is make_night.py, an original
            # drumless lo-fi pad built from the measurements of Cine Vault's and BossClips' bed (10 Dec 2026,
            # second version: the owner said the first, a jazzy groove, didn't sound like theirs); "groove"
            # keeps the older make_groove.py.
            h = int(s.get('bed_seed', zlib.crc32(os.path.abspath(out_path).encode())))
            gen, bpm, k = (('make_night.py', 70 + h % 11, h % 5 - 2) if bed == 'auto'
                           else ('make_groove.py', 64 + h % 20, h % 12 - 5))
            bed = os.path.join(tmp, 'bed.wav')
            subprocess.run(['python3', os.path.join(TOOLS, gen), bed, f'{dur + 0.5:.2f}',
                            '--bpm', str(bpm), '--key', str(k), '--seed', str(h % 997)],
                           check=True, capture_output=True)
        # Under the clip's sound: dark and muffled like Cine Vault's bed (nothing above about 2 kHz, little
        # low end) so it never fights the speech. With the clip muted the bed is the music, and muffling
        # it then pushing it to -12 LUFS made a loud drone (03-evans-hemsworth-seoul, 9 Dec): left full-range.
        # BossClips' music is full-range (heavy low end) even under speech.
        shape = ('highpass=f=40' if s['clip'] == 'mute' or loud else 'highpass=f=120,lowpass=f=1800,lowpass=f=1800')
        shaped = os.path.join(tmp, 'bed_shaped.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', bed, '-t', f'{dur:.3f}',
                        '-af', shape, '-ar', '48000', '-ac', '2', shaped],
                       check=True)
        # A muted or silent clip: the bed sits where it would under crowd noise, so the effects still stand out
        # over it (at -16 they rose only 3-5 dB over the music on 03-evans-hemsworth-seoul).
        target = ref + rel['bed'] + s['bed_db']
        g = target - (lufs(shaped) or target)
        if duck:
            add(shaped, f'volume={g:.1f}dB', 'bed_raw')
            labels.pop()
            chains.append(f'[bed_raw][key]{BOSSCLIPS_DUCK}[bed]')
            labels.append('[bed]')
        else:
            add(shaped, f'volume={g:.1f}dB', 'bed')
    if s.get('payoff') is not None:
        boom = os.path.join(SOUNDS, 'impact', 'vine_boom.wav')
        t = float(s['payoff'])
        g = ref + rel['boom'] + s['boom_db'] - lufs(boom)
        ms = int(t * 1000)
        add(boom, f'atrim=0:{max(0.05, dur - t):.3f},volume={g:.1f}dB,adelay={ms}|{ms}', 'boom')
    for k, fx in enumerate(s.get('sfx') or []):
        path = find_sound(fx['name'])
        t = float(fx['at'])
        # a second vine boom (Cine Vault's two-beat exchanges) sits where the first does
        level = rel['boom'] + s['boom_db'] if fx['name'] == 'vine_boom' else rel['sfx']
        g = ref + level + float(fx.get('db', 0)) - (lufs(path) or -16.0)
        ms = int(t * 1000)
        add(path, f'atrim=0:{max(0.05, dur - t):.3f},volume={g:.1f}dB,adelay={ms}|{ms}', f'sfx{k}')
    if s['fahh'] is not False and s['fahh'] is not None:
        fahh = os.path.join(SOUNDS, 'viral', 'fahhh.wav')
        g = ref + rel['fahh'] + s['fahh_db'] - lufs(fahh)
        if s['fahh'] is True:  # across the loop
            ms = int((dur - FAHH_LEAD) * 1000)
            add(fahh, f'atrim=0:{FAHH_LEAD},volume={g:.1f}dB,adelay={ms}|{ms}', 'fahh_end')
            add(fahh, f'atrim=start={FAHH_LEAD},asetpts=PTS-STARTPTS,volume={g:.1f}dB', 'fahh_tail')
        else:  # a number: the shout starts at that Short second, on a beat
            t = float(s['fahh'])
            ms = int(t * 1000)
            add(fahh, f'atrim=0:{max(0.05, dur - t):.3f},volume={g:.1f}dB,adelay={ms}|{ms}', 'fahh')
    if not labels:
        sys.exit('sound: the clip is muted and there is no song or bed to play')
    beats = (s.get('payoff') is not None) + len(s.get('sfx') or []) + (s['fahh'] not in (False, None, True))
    if dur > 10 and beats < 2:
        print('sound: a Short over 10 s with one beat. Cine Vault\'s long exchanges put a vine boom or a FAHH on '
              'every punchline, about every 6 s (VT246UHuZvI: boom 0.85, FAHH 7.08, boom 13.21, FAHH across the '
              'loop).', file=sys.stderr)
    graph = ';'.join(chains) + ';' + ''.join(labels) + \
        f'amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{dur:.3f}[a]'
    mixed = os.path.join(tmp, 'mix.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '[a]', '-ar', '48000',
                    mixed], check=True)
    # Cine Vault masters loud (median -11.7 LUFS, clipped peaks): -12 LUFS here, sample peaks limited to -2 dBFS
    # so the AAC file stays near -1 dBTP instead of clipping.
    # "master": a louder target than -12 LUFS for one Short; it needs the whole mix compressed first, or the peak
    # limiter pulls it back about 1.5 dB, and the gain is then corrected from what the limited mix measures.
    master = float(s.get('master', -12.0))
    louder = master > -12.0
    pre = 'acompressor=threshold=-20dB:ratio=3:attack=10:release=200:makeup=2dB,' if louder else ''
    limit = 'alimiter=limit=0.79:level=false:attack=1:release=50'
    if pre:
        squeezed = os.path.join(tmp, 'mix_squeezed.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mixed, '-af', pre.rstrip(','), squeezed], check=True)
        mixed = squeezed
    g = master - (lufs(mixed) or master)
    for _ in range(2 if louder else 0):
        probe = os.path.join(tmp, 'mix_probe.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mixed, '-af', f'volume={g:.1f}dB,{limit}', probe],
                       check=True)
        g += master - (lufs(probe) or master)
    out = os.path.join(tmp, 'edited_sound.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video or edited, '-i', mixed, '-map', '0:v', '-map', '1:a',
                    '-af', f'volume={g:.1f}dB,{limit}', '-ar', '48000',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f'{dur:.3f}', '-movflags', '+faststart', out],
                   check=True)
    parts = [f"mix {s.get('mix', 'house')}", f"clip {s['clip']} ({clip_l if clip_l is not None else 'silent'} LUFS)",
             'song' if s.get('song') else f"bed {s['bed']}"]
    if s.get('payoff') is not None:
        parts.append(f"vine boom @{float(s['payoff']):.2f}s")
    if s['fahh'] is True:
        parts.append(f'fahh @{dur - FAHH_LEAD:.2f}s + tail at 0')
    elif s['fahh'] not in (False, None):
        parts.append(f"fahh @{float(s['fahh']):.2f}s")
    parts += [f"{fx['name']} @{float(fx['at']):.2f}s" for fx in s.get('sfx') or []]
    print('sound:', ', '.join(parts), file=sys.stderr)
    return out


def parse_sfx(items):
    """["bonk@3.2", "ding@5@-3"] -> [{"name": "bonk", "at": 3.2}, {"name": "ding", "at": 5.0, "db": -3.0}]"""
    out = []
    for item in items or []:
        name, at, *db = item.split('@')
        out.append({'name': name, 'at': float(at), **({'db': float(db[0])} if db else {})})
    return out


def fahh_value(text):
    """--fahh: "loop" -> True, "off" -> False, else Short seconds."""
    return {'loop': True, 'off': False}.get(text, None) if text in ('loop', 'off') else float(text)


def main():
    import argparse, json, shutil, tempfile
    ap = argparse.ArgumentParser(description='Sound-only mode: put the house sound on a finished Short, '
                                 'picture untouched. See the module docstring.')
    ap.add_argument('final'); ap.add_argument('out')
    ap.add_argument('--spec', help="the Short's render_cinevault.py spec: clean clip sound and its sound settings")
    ap.add_argument('--payoff', type=float, help='Short seconds of the vine boom')
    ap.add_argument('--fahh', help='Short seconds of the "FAHH", or loop / off')
    ap.add_argument('--sfx', nargs='*', help='other library effects: NAME@SECONDS[@DB]')
    ap.add_argument('--clip', choices=['speech', 'ambient', 'mute'])
    ap.add_argument('--bed', help='auto, none or a wav path')
    ap.add_argument('--mix', choices=['house', 'bossclips'], help='level set (default house)')
    a = ap.parse_args()
    spec = workspace_path.resolve_spec(json.load(open(a.spec))) if a.spec else {}
    sound = spec.get('sound')
    sound = dict(sound) if isinstance(sound, dict) else {}
    if a.fahh is not None:
        sound['fahh'] = fahh_value(a.fahh)
    if a.sfx is not None:
        sound['sfx'] = parse_sfx(a.sfx)
    if a.clip:
        sound['clip'] = a.clip
    if a.bed:
        sound['bed'] = a.bed
    if a.mix:
        sound['mix'] = a.mix
    s = settings(sound, a.payoff if a.payoff is not None else spec.get('payoff'))
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                a.final], capture_output=True, text=True, check=True).stdout)
    out_dir = os.path.dirname(os.path.abspath(a.out))
    with tempfile.TemporaryDirectory(dir=out_dir, prefix='.sound-') as tmp:
        if spec:
            # The clean clip sound, cut again from the source exactly as render_cinevault.py cuts it.
            clip = os.path.join(tmp, 'clip.wav')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(spec['start']), '-to', str(spec['end']),
                            '-i', spec['source'], '-map', '0:a:0', '-af',
                            f'afade=t=in:st=0:d=0.01,afade=t=out:st={dur - 0.01:.3f}:d=0.01', '-ar', '48000',
                            '-t', f'{dur:.3f}', clip], check=True)
        else:
            clip = a.final
        done = mix(clip, dur, s, tmp, spec.get('out', a.out), video=a.final)
        shutil.copyfile(done, os.path.join(tmp, 'final.mp4'))
        os.replace(os.path.join(tmp, 'final.mp4'), a.out)
    print('wrote', a.out, f'{dur:.2f}s (sound only, picture copied)')


if __name__ == '__main__':
    main()
