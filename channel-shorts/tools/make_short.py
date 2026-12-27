#!/usr/bin/env python3
"""
make_short.py — render a SwipeRadar-style YouTube Short (1080x1920 edit, 30fps, upscaled to 2160x3840 with Real-ESRGAN x2).

Layout (from the channel analysis in ../../analysis/swiperadar/REPORT.md):
  - top: a bold caption where [bracketed phrases] are highlighted orange; with --branding, an
    X/Twitter-style post card header (avatar, name + verified badge, @handle) above it
  - below: the clip (trimmed to start ON the action), with an optional italic fan-voice
    overlay line and an optional red arrow / circle annotation
  - with --branding only: a faint @handle watermark drifting from mid-right to bottom-left
  Branding (logo, channel name, handle, watermark) is off by default in every style (the owner's
  rule, 2026-12-10); pass --branding to add it.
  - the house sound (shorts_sound.py, the default for every style since 2026-12-09): the clip's own
    sound over an original dark bed, a vine boom on --payoff, the "FAHH" on --fahh, -12 LUFS master;
    --sound none keeps the old sound (loudnorm -14, fades); optional "play twice" loop for very short beats

Usage:
  python3 make_short.py --clip <file-or-URL> --start 12.3 --end 18.1 \
      --caption "Joseph Zada [got pranked with ketchup] mid-interview... [he looked worried]." \
      --overlay "ben dying laughing 😭" --out out/prank.mp4
Brand details (used only with --branding) come from channel-shorts/brand.json.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import shorts_sound  # noqa: E402  (the house sound, shared with render_cinevault.py)
import comment_place  # noqa: E402  (per-shot reaction-line height, shared with render_cinevault.py)
W, H, FPS = 1080, 1920, 30
F_BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
F_BOLDITAL = '/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf'
F_REG = '/System/Library/Fonts/Supplemental/Arial.ttf'
F_EMOJI = '/System/Library/Fonts/Apple Color Emoji.ttc'
ORANGE = (255, 159, 90)
WHITE = (255, 255, 255)
GREY = (139, 152, 165)
BLUE = (29, 155, 240)

# ---------------------------------------------------------------- text helpers
EMOJI_RE = re.compile(
    '(?:[\U0001F000-\U0001FAFF☀-➿⬀-⯿←-⇿⌀-⏿]'
    '(?:️|‍[\U0001F000-\U0001FAFF☀-➿]|[\U0001F3FB-\U0001F3FF])*)')

_emoji_font = None
def emoji_img(ch, size):
    global _emoji_font
    if _emoji_font is None:
        _emoji_font = ImageFont.truetype(F_EMOJI, 160)
    im = Image.new('RGBA', (200, 200), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, 0), ch, font=_emoji_font, embedded_color=True)
    bb = im.getbbox() or (0, 0, 160, 160)
    im = im.crop(bb)
    s = size / max(im.size)
    return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)

def tokenize(text):
    """-> list of (word, color, is_emoji). [brackets] = orange. Spaces kept as separators."""
    out, orange = [], False
    for part in re.split(r'(\[|\])', text):
        if part == '[': orange = True; continue
        if part == ']': orange = False; continue
        for word in re.split(r'(\s+)', part):
            if not word: continue
            if word.isspace(): out.append((' ', None, False)); continue
            pos = 0
            for m in EMOJI_RE.finditer(word):
                if m.start() > pos: out.append((word[pos:m.start()], ORANGE if orange else WHITE, False))
                out.append((m.group(), None, True)); pos = m.end()
            if pos < len(word): out.append((word[pos:], ORANGE if orange else WHITE, False))
    return out

def layout(tokens, font, size, max_w):
    """Greedy wrap. Returns lines of [(token, width)]."""
    def tw(t):
        if t[2]: return int(size * 1.05)
        return int(font.getlength(t[0]))
    # merge adjacent non-space tokens into "words" so wrapping never splits a word
    words, cur = [], []
    for t in tokens:
        if t[0] == ' ' and not t[2]:
            if cur: words.append(cur); cur = []
        else: cur.append(t)
    if cur: words.append(cur)
    # an emoji-only word stays on the word before it, so it never wraps onto a line by itself
    glued = []
    for wd in words:
        if glued and all(t[2] for t in wd): glued[-1] += [(' ', None, False)] + wd
        else: glued.append(wd)
    words = glued
    space = font.getlength(' ')
    lines, line, lw = [], [], 0
    for wd in words:
        w = sum(tw(t) for t in wd)
        if line and lw + space + w > max_w:
            lines.append(line); line, lw = [], 0
        if line: line.append(((' ', None, False), int(space))); lw += space
        for t in wd: line.append((t, tw(t)))
        lw += w
    if line: lines.append(line)
    return lines

def draw_lines(img, lines, font, size, x0, y0, lh, centre_w=None, shadow=False, stroke=0):
    d = ImageDraw.Draw(img)
    y = y0
    for line in lines:
        lw = sum(w for _, w in line)
        x = x0 + ((centre_w - lw) // 2 if centre_w else 0)
        for (txt, col, is_emo), w in line:
            if is_emo:
                e = emoji_img(txt, int(size * 1.0))
                img.alpha_composite(e, (int(x), int(y + size * 0.05)))
            elif txt != ' ':
                if shadow:
                    for dx, dy in ((2, 2), (3, 3), (0, 2)):
                        d.text((x + dx, y + dy), txt, font=font, fill=(0, 0, 0, 200))
                d.text((x, y), txt, font=font, fill=col + (255,), stroke_width=stroke,
                       stroke_fill=(10, 10, 11, 255))
            x += w
        y += lh
    return y

# ---------------------------------------------------------------- graphics
def avatar_img(brand, d=104):
    p = brand.get('avatar')
    if p and os.path.exists(os.path.join(HERE, p) if not os.path.isabs(p) else p):
        im = Image.open(os.path.join(HERE, p) if not os.path.isabs(p) else p).convert('RGBA')
        s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
        im = im.resize((d, d), Image.LANCZOS)
    else:  # placeholder: initials on a coloured disc
        im = Image.new('RGBA', (d, d), tuple(brand.get('avatar_color', [255, 159, 90])) + (255,))
        f = ImageFont.truetype(F_BOLD, int(d * 0.42))
        ini = ''.join(w[0] for w in brand['name'].split()[:2]).upper() or 'S'
        dd = ImageDraw.Draw(im)
        dd.text((d / 2, d / 2), ini, font=f, fill=(0, 0, 0, 255), anchor='mm')
    mask = Image.new('L', (d, d), 0); ImageDraw.Draw(mask).ellipse((0, 0, d - 1, d - 1), fill=255)
    out = Image.new('RGBA', (d, d), (0, 0, 0, 0)); out.paste(im, (0, 0), mask)
    return out

def badge(d=40):
    im = Image.new('RGBA', (d * 4, d * 4), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    g.ellipse((0, 0, d * 4 - 1, d * 4 - 1), fill=BLUE + (255,))
    g.line([(d * 1.1, d * 2.1), (d * 1.75, d * 2.75), (d * 2.95, d * 1.35)], fill=WHITE + (255,), width=int(d * 0.45), joint='curve')
    return im.resize((d, d), Image.LANCZOS)

def render_card(brand, caption, branded=False):
    """Returns RGBA image W x card_h (black background). The avatar/name/handle row only when branded."""
    # shrink until the caption fits in 4 lines (the channel's card is always 3-4 lines)
    for size in (50, 48, 46, 44, 42):
        font = ImageFont.truetype(F_BOLD, size)
        lines = layout(tokenize(caption), font, size, W - 2 * 56)
        if len(lines) <= 4:
            break
    if len(lines) > 4:
        print(f'WARNING: caption is {len(lines)} lines; shorten it to 4 for the channel style', file=sys.stderr)
    lh = int(size * 1.32)
    top_caption = 186
    card_h = max(top_caption + len(lines) * lh + 34, 470)
    img = Image.new('RGBA', (W, card_h), (0, 0, 0, 255))
    if branded:
        img.alpha_composite(avatar_img(brand), (48, 46))
        g = ImageDraw.Draw(img)
        fn = ImageFont.truetype(F_BOLD, 44)
        g.text((172, 52), brand['name'], font=fn, fill=WHITE + (255,))
        img.alpha_composite(badge(40), (172 + int(fn.getlength(brand['name'])) + 12, 56))
        g.text((172, 106), '@' + brand['handle'], font=ImageFont.truetype(F_REG, 36), fill=GREY + (255,))
    draw_lines(img, lines, font, size, 56, top_caption, lh)
    return img

def render_overlay(text, width=W - 120):
    """SwipeRadar's reaction line (measured 11 Dec 2026 on four of @swiperadar's Shorts): Montserrat
    regular italic about 43 px, all lowercase, white with a ~2 px dark outline, no shadow, one emoji.
    Each style has its own reaction-line look; the Cine Vault layouts' are in render_cinevault.py."""
    size = 43
    font = ImageFont.truetype(os.path.join(HERE, '..', 'fonts', 'Montserrat-Italic.ttf'), size)
    lines = layout([(t, WHITE if c else c, e) for t, c, e in tokenize(text.lower())], font, size, width)
    lh = int(size * 1.25)
    img = Image.new('RGBA', (W, len(lines) * lh + 16), (0, 0, 0, 0))
    draw_lines(img, lines, font, size, 0, 4, lh, centre_w=W, stroke=2)
    return img

def render_watermark(handle):
    f = ImageFont.truetype(F_BOLD, 38)
    t = '@' + handle
    img = Image.new('RGBA', (int(f.getlength(t)) + 10, 52), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((4, 4), t, font=f, fill=(255, 255, 255, 80))
    return img

def render_annotation(kind, x, y, r=90):
    """Full-frame transparent PNG with a red arrow pointing at (x,y) or a circle around it."""
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(img)
    red = (255, 40, 40, 255)
    if kind == 'circle':
        for k in range(9):
            g.ellipse((x - r - k, y - r * 0.8 - k, x + r + k, y + r * 0.8 + k), outline=red)
    else:  # arrow coming from upper-right
        sx, sy = x + 170, y - 170
        g.line([(sx, sy), (x + 22, y - 22)], fill=red, width=16)
        g.polygon([(x, y), (x + 62, y - 14), (x + 14, y - 62)], fill=red)
    return img

# ---------------------------------------------------------------- pipeline
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit('command failed:\n' + ' '.join(cmd) + '\n' + r.stderr[-3000:])
    return r.stdout

def probe(path):
    out = json.loads(run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                          'stream=width,height', '-of', 'json', path]))
    s = out['streams'][0]
    has_audio = bool(run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries',
                          'stream=index', '-of', 'csv=p=0', path]).strip())
    return s['width'], s['height'], has_audio

def fetch(clip, work):
    if os.path.exists(clip):
        return clip
    out = os.path.join(work, 'src.%(ext)s')
    # No --extractor-args player_client override: it made every YouTube download fail (2026-12-08).
    run(['yt-dlp', '--no-update', '--no-playlist',
         '-f', 'bv*[height<=1080]+ba/b', '--merge-output-format', 'mp4', '-o', out, clip])
    return os.path.join(work, 'src.mp4')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--clip', required=True, help='local video file or URL (yt-dlp)')
    ap.add_argument('--start', type=float, default=0, help='trim start (s) — start ON the action')
    ap.add_argument('--end', type=float, help='trim end (s)')
    ap.add_argument('--caption', required=True, help='card caption; [brackets] = orange')
    ap.add_argument('--overlay', default='', help='italic fan-voice line on the clip')
    ap.add_argument('--overlay-pos', choices=['auto', 'top', 'middle', 'bottom'], default='auto',
                    help='auto (default; every style, 2026-12-12): one height for the whole Short from the faces in all its frames, as near the middle '
                         'as it can be without covering a face, never in the bottom part (comment_place.py); '
                         'top/middle/bottom = one fixed height by hand (bottom = 0.72 of the clip, the lowest allowed)')
    ap.add_argument('--mode', choices=['auto', 'fill', 'fit', 'blur'], default='auto',
                    help='fill = crop to fill area; blur = fit + blurred background; fit = fit width, black below')
    ap.add_argument('--zoom', type=float, default=1.0, help='extra zoom into the clip (e.g. 1.2)')
    ap.add_argument('--focus-x', type=float, default=0.5, help='horizontal crop focus 0..1 for fill mode')
    ap.add_argument('--mirror', action='store_true', help='horizontally flip the clip')
    ap.add_argument('--crop-bottom', type=float, default=0.0, help='trim this fraction off the bottom of the source (removes burned-in lower-thirds), e.g. 0.2')
    ap.add_argument('--fg-scale', type=float, default=1.0, help='blur mode: enlarge the sharp clip (e.g. 1.5) and trim its sides')
    ap.add_argument('--stack', help='"FX1,FX2": stack two crops of a side-by-side source (then-vs-now), e.g. 0.2,0.8')
    ap.add_argument('--stack-y', type=float, default=0.3, help='vertical crop position 0..1 for --stack panels')
    ap.add_argument('--loop', type=int, default=1, help='play the trimmed clip N times (2 = seamless double)')
    ap.add_argument('--annotate', choices=['arrow', 'circle'], help='red arrow/circle at --at-x/--at-y')
    ap.add_argument('--at-x', type=int, default=540); ap.add_argument('--at-y', type=int, default=1100)
    ap.add_argument('--ann-from', type=float, default=0.0); ap.add_argument('--ann-to', type=float, default=2.0)
    ap.add_argument('--music', help='optional audio file to use as the bed')
    ap.add_argument('--music-mix', type=float, default=0.0, help='0 = music replaces clip audio; 0.3 = clip audio kept at 30%%')
    ap.add_argument('--payoff', type=float, help='Short seconds of the main visual beat: the vine boom lands there')
    ap.add_argument('--fahh', default='loop',
                    help='Short seconds of a comic action for the "FAHH"; "loop" (default) = across the loop; "off"')
    ap.add_argument('--sfx', nargs='*', help='other library effects on their beats: NAME@SECONDS[@DB], e.g. bonk@3.2')
    ap.add_argument('--clip-sound', choices=['speech', 'ambient', 'mute'], default='speech',
                    help='speech: bed ~10 dB under the clip; ambient: crowd/room noise only, bed about level')
    ap.add_argument('--bed', default='auto', help='"auto" (a new original bed per Short), a wav path, or "none"')
    ap.add_argument('--bed-seed', type=int, help='pick another auto bed')
    ap.add_argument('--mix', choices=['house', 'bossclips'], default='house',
                    help='bossclips: music ~2 dB under the speech, effects ~5 dB over the music (shorts_sound.py)')
    ap.add_argument('--sound', choices=['house', 'none'], default='house',
                    help='none = the old sound: clip (or --music) only, loudnorm -14, fades')
    ap.add_argument('--brand', default=os.path.join(HERE, '..', 'brand.json'))
    ap.add_argument('--branding', action='store_true',
                    help='add the channel avatar, name, handle and drifting @handle watermark (off by default)')
    ap.add_argument('--out', required=True)
    ap.add_argument('--no-upscale', action='store_true',
                    help='skip the Real-ESRGAN x2 pass (quick workprints only; every final gets it)')
    a = ap.parse_args()

    brand = json.load(open(a.brand))
    work = tempfile.mkdtemp(prefix='short_')
    src = fetch(a.clip, work)
    sw, sh, has_audio = probe(src)

    card = render_card(brand, a.caption, a.branding); card_h = card.height
    card.save(f'{work}/card.png')
    if a.branding:
        render_watermark(brand['handle']).save(f'{work}/wm.png')
    else:  # no watermark: a transparent placeholder keeps the filter graph unchanged
        Image.new('RGBA', (8, 8), (0, 0, 0, 0)).save(f'{work}/wm.png')
    area_h = H - card_h

    seg = (a.end - a.start) if a.end else None
    dur = (seg * a.loop) if seg else None

    mode = a.mode
    if mode == 'auto':
        fit_h = W * sh / sw
        mode = 'fill' if fit_h >= area_h * 0.8 else 'blur'

    # ---- video filter graph
    trim = f"trim=start={a.start}" + (f":end={a.end}" if a.end else '') + ",setpts=PTS-STARTPTS"
    pre = f"[0:v]{trim},fps={FPS}" + (",hflip" if a.mirror else '')
    if a.crop_bottom > 0:
        pre += f",crop=iw:trunc(ih*{1 - a.crop_bottom}/2)*2:0:0"
        sh = int(sh * (1 - a.crop_bottom))
    if a.zoom != 1.0:
        pre += f",scale=iw*{a.zoom}:ih*{a.zoom},crop=iw/{a.zoom}:ih/{a.zoom}"
    if a.loop > 1:
        pre += f",loop=loop={a.loop - 1}:size=32767:start=0,setpts=N/{FPS}/TB"
    fc = [pre + '[v0]']
    if a.stack:
        # then-vs-now: two crops of the same (side-by-side) source stacked vertically
        fa, fb = [float(x) for x in a.stack.split(',')]
        hh = area_h // 2
        fc.append(f"[v0]split[sa][sb]")
        # scale so each panel shows ~half the source width (one person per panel);
        # crop biased upward (stack-y) to keep heads and drop burned-in lower-thirds
        # each panel = the half of the source centred on fx, shown full-height over a blurred fill
        for lab, fx in (('sa', fa), ('sb', fb)):
            fc.append(f"[{lab}]crop=iw/2:ih:x='max(0,min(iw/2,iw*{fx}-iw/4))':y=0,split[{lab}1][{lab}2]")
            fc.append(f"[{lab}1]scale=w='max({W},{hh}*iw/ih)':h='max({hh},{W}*ih/iw)',crop={W}:{hh},"
                      f"gblur=sigma=30,eq=brightness=-0.25[{lab}bg]")
            fc.append(f"[{lab}2]scale=-2:{hh}[{lab}fg]")
            fc.append(f"[{lab}bg][{lab}fg]overlay=(W-w)/2:0[{lab}c]")
        fc.append(f"[sac][sbc]vstack[clip]")
        clip_y, clip_h = card_h, hh * 2
        mode = 'stack'
    elif mode == 'fill':
        # cover the area, crop with horizontal focus
        fc.append(f"[v0]scale=w='max({W},{area_h}*iw/ih)':h='max({area_h},{W}*ih/iw)',"
                  f"crop={W}:{area_h}:x='(iw-{W})*{a.focus_x}':y='(ih-{area_h})/2'[clip]")
        clip_y, clip_h = card_h, area_h
    elif mode == 'blur':
        fc.append(f"[v0]split[a][b]")
        fc.append(f"[a]scale=w='max({W},{area_h}*iw/ih)':h='max({area_h},{W}*ih/iw)',crop={W}:{area_h},"
                  f"gblur=sigma=40,eq=brightness=-0.25[bg]")
        # fg-scale > 1 enlarges the sharp clip and trims its sides (focus-x), so group shots read bigger
        fs = a.fg_scale
        fg_h = min(int(W * fs * sh / sw) // 2 * 2, area_h)
        fc.append(f"[b]scale={int(W * fs) // 2 * 2}:-2,crop={W}:{fg_h}:x='(iw-{W})*{a.focus_x}':y='(ih-{fg_h})/2'[fg]")
        fc.append(f"[bg][fg]overlay=0:(H-h)/2[clip]")
        # text overlays should sit on the sharp clip, not the blurred fill
        clip_y, clip_h = card_h, area_h
        txt_y, txt_h = card_h + (area_h - fg_h) // 2, fg_h
    else:  # fit
        fc.append(f"[v0]scale={W}:-2[clip]")
        clip_h = min(area_h, int(W * sh / sw)); clip_y = card_h
    if mode != 'blur':
        txt_y, txt_h = clip_y, clip_h
    fc_clip = list(fc)  # the graph up to [clip], for the reaction-line face pass
    fc.append(f"color=black:s={W}x{H}:r={FPS}[base]")
    fc.append(f"[base][clip]overlay=0:{clip_y}:shortest=1[c1]")
    fc.append(f"[c1][1:v]overlay=0:0[c2]")
    last = 'c2'; inputs = ['-i', src, '-loop', '1', '-i', f'{work}/card.png', '-loop', '1', '-i', f'{work}/wm.png']
    idx = 3
    if a.overlay:
        ov = render_overlay(a.overlay); ov.save(f'{work}/ov.png')
        if a.overlay_pos == 'auto':
            # Frame the clip alone once (low res), find the faces per shot, and place the line per shot.
            prev = f'{work}/clip_preview.mp4'
            run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-filter_complex',
                 ';'.join(fc_clip) + f';[clip]crop={W}:{txt_h}:0:{txt_y - clip_y},fps=10,scale=360:-2[pv]',
                 '-map', '[pv]', '-an'] + (['-t', f'{dur:.3f}'] if dur else []) + [prev])
            plen = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', prev]))
            heights = comment_place.plan(prev, ov.height / 2 / txt_h, plen)
        else:
            oy = {'top': txt_y + 40, 'middle': txt_y + txt_h // 2 - ov.height // 2,
                  # "bottom" is the lowest the line may go: 0.72 of the clip (the owner, 2026-12-10/15)
                  'bottom': txt_y + round(txt_h * comment_place.HIGH) - ov.height // 2}[a.overlay_pos]
            heights = [{'from': 0, 'to': 1e6, 'position': (oy + ov.height / 2 - txt_y) / txt_h}]
        for i, c in enumerate(heights):
            oy = round(txt_y + c['position'] * txt_h - ov.height / 2)
            inputs += ['-loop', '1', '-i', f'{work}/ov.png']
            end_t = c['to'] if i < len(heights) - 1 else 1e6
            fc.append(f"[{last}][{idx}:v]overlay=0:{oy}:shortest=1:enable='between(t,{c['from']:.3f},{end_t:.3f})'[ov{i}]")
            last = f'ov{i}'; idx += 1
        print('reaction line', ' '.join(f"{c['from']:.2f}-{min(c['to'], 999):.2f}@{c['position']:.2f}" for c in heights))
    if a.annotate:
        render_annotation(a.annotate, a.at_x, a.at_y).save(f'{work}/ann.png')
        inputs += ['-loop', '1', '-i', f'{work}/ann.png']
        fc.append(f"[{last}][{idx}:v]overlay=0:0:enable='between(t,{a.ann_from},{a.ann_to})'[c4]"); last = 'c4'; idx += 1
    # drifting watermark: mid-right -> bottom-left over the full duration
    D = dur or 10
    x0, y0, x1, y1 = W * 0.70, clip_y + (H - clip_y) * 0.22, 20, H - 190
    fc.append(f"[{last}][2:v]overlay=x='{x0}+({x1}-{x0})*min(t/{D},1)':y='{y0}+({y1}-{y0})*min(t/{D},1)':shortest=1,format=yuv420p[vout]")

    # ---- audio
    music_idx = None
    if a.music:
        inputs += ['-stream_loop', '-1', '-i', a.music]; music_idx = idx; idx += 1
    atrim = f"atrim=start={a.start}" + (f":end={a.end}" if a.end else '') + ",asetpts=PTS-STARTPTS"
    if has_audio:
        cl = f"[0:a]{atrim}" + (f",aloop=loop={a.loop - 1}:size=2147483647" if a.loop > 1 else '') + "[ca]"
        fc.append(cl)
    if music_idx is not None:
        fc.append(f"[{music_idx}:a]atrim=0:{D},asetpts=PTS-STARTPTS[ma]")
        if has_audio and a.music_mix > 0:
            fc.append(f"[ca]volume={a.music_mix}[cav]")
            fc.append("[ma][cav]amix=inputs=2:duration=first:normalize=0[amix]"); alab = 'amix'
        else:
            alab = 'ma'
    elif has_audio:
        alab = 'ca'
    else:
        fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{D}[sil]"); alab = 'sil'
    sound = None
    if a.sound == 'house':
        fahh = {'loop': True, 'off': False}.get(a.fahh)
        sound = shorts_sound.settings({
            'mix': a.mix,
            'clip': a.clip_sound,
            # --music is already the music: no extra bed on top of it
            'bed': 'none' if a.music else a.bed,
            'fahh': float(a.fahh) if fahh is None else fahh,
            'sfx': shorts_sound.parse_sfx(a.sfx),
            **({'bed_seed': a.bed_seed} if a.bed_seed is not None else {}),
        }, a.payoff)
    if sound:
        # the house sound sets the level after the mix; only declick here (no fades: the loop carries the sound)
        fades = f",afade=t=in:d=0.01,afade=t=out:st={max(0, D - 0.01):.3f}:d=0.01" if dur else ''
        fc.append(f"[{alab}]aresample=48000{fades}[aout]")
    else:
        # short fades so a cut never starts or ends with a click mid-syllable
        fades = f",afade=t=in:d=0.06,afade=t=out:st={max(0, D - 0.25):.3f}:d=0.25" if dur else ''
        fc.append(f"[{alab}]loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000{fades}[aout]")

    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    cmd = ['ffmpeg', '-y', '-v', 'error'] + inputs + [
        '-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', str(FPS),
        '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']
    if dur: cmd += ['-t', f'{dur:.3f}']
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(a.out)), prefix='.make_short-') as tmp:
        edited = os.path.join(tmp, 'edited.mp4')
        run(cmd + [edited])
        if sound:
            length = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', edited]))
            edited = shorts_sound.mix(edited, length, sound, tmp, a.out)
        if a.no_upscale:
            shutil.copyfile(edited, a.out)
        else:
            # Every final gets Real-ESRGAN AnimeVideo v3 x2 on the finished 1080x1920 edit -> 2160x3840.
            subprocess.run([os.path.join(HERE, 'esrgan_clip.sh'), edited, a.out], check=True)
    print(f'wrote {a.out}  (mode={mode}, card={card_h}px, duration={dur or "full"}s,'
          f' {"no upscale" if a.no_upscale else "ESRGAN x2"})')
    # Dead frames (the owner, 2026-12-14): reported after every render; fix the cut before delivery.
    import dead_frames
    scale = 1 if a.no_upscale else 2
    for problem in dead_frames.check(a.out, top=clip_y * scale, bottom=(clip_y + clip_h) * scale,
                                     speech=src, offset=a.start):
        print('DEAD FRAMES:', problem, '(fix the cut, see review.md check 3)', file=sys.stderr)
    # Audible dialogue (the owner, 2026-12-11/15): Whisper on the final, music included, must hear the words.
    import speech_check
    speech = speech_check.check(a.out)
    if speech:
        print('NO CLEAR DIALOGUE:', speech, file=sys.stderr)

if __name__ == '__main__':
    main()
