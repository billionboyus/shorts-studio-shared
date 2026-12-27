"""Renders one Fan-moments Short in Cine Vault's layout: laid out at 1080x1920, delivered at 2160x3840.

Order (the owner's call, 2026-12-09): the clip alone is cut, framed and upscaled with Real-ESRGAN x2;
the headline and reaction line are drawn directly at 2160x3840 and laid over it afterwards, so the
text is never run through the upscaler and stays sharp. The upscaled clip is cached next to the
output (.clip-cache/, keyed on the source, trim, crop, zooms and clip size), so changing only the
text or its position re-renders in seconds.

Layout (analysis/cinevault/cinevault-press-tour-style.md), measured from Cine Vault's Shorts at 1080x1920:
- no brand block by default (the owner's rule, 2026-12-10: no logos or branding in any style unless a
  render asks for it). "branding": true adds it at y 195: round picture 132 px, heavy capitals name,
  regular handle underneath (spec "name", "handle", "initials");
- centred white headline (Poppins SemiBold, sized to the headline) starting at y 375;
- the clip full width at its own shape, 45 px under the headline, black below;
- the reaction line on the clip in the style's own type, at one height for the whole Short chosen from
  the faces in all its frames (comment_place.py; the owner's rules, 2026-12-10 and 2026-12-12): as near
  the middle as it can be without covering a face, never lower than 0.72 of the clip, and it never
  moves. "comment_position" (a fraction
  of the clip height) is now the preferred height instead of 0.5; "comment_positions":
  [{"from": 0, "to": 2.3, "position": 0.55}, ...] (Short seconds) sets the heights by hand.
Framing: by default the clip is shown whole at its own shape, Cine Vault's plain style, with no
zoom. A spec may add "zooms", hard punch-ins on the moments that need them (usually none, one or
two): [{"at": 6.5, "until": 9.0, "x": 0.62, "y": 0.4, "scale": 1.6}]. Times are seconds in the Short;
x and y are the punch's centre as fractions of the crop (0 = left/top); scale 1.6 shows 1/1.6 of the
width. Each zoom is cut from the source pixels, not an enlarged render.
"style": "popbuzzmemes" (Example Channel) applies the owner-approved headline and clip position (see
STYLES below and analysis/popbuzzmemes); pair it with a 4:3 "crop" of the picture.

Sound: every spec, in every style, gets the house sound from shorts_sound.py (see its docstring):
the clip's own sound over an original dark bed, a vine boom on "payoff" (Short seconds of the main
visual beat), the "FAHH" on "sound": {"fahh": <Short seconds of a comic action>} (true = across the
loop, false = none), and a -12 LUFS master. "sound": {"clip": "ambient"} for crowd-only clips,
{"bed": "none"} when the clip's own sound is already music. "sound": "none" keeps the old behaviour
(own sound only, loudnorm -14, 0.25 s fade-out). Don't add these again with add_sfx.py.
Uses channel-shorts/fonts. Usage: render_cinevault.py spec.json
"""
import hashlib, json, re, shutil, subprocess, sys, tempfile, os
from PIL import Image, ImageDraw, ImageFont

FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts') + '/'
EMOJI = '/System/Library/Fonts/Apple Color Emoji.ttc'
W, H = 1080, 1920  # layout coordinates; every layer is drawn at K times this size
K = 2  # the delivered size is 2160x3840: Real-ESRGAN x2 for the clip, text drawn at this scale


class SFont:
    """A font drawn at K times its size that measures in layout pixels, so the layout code stays at 1080x1920."""
    def __init__(self, real):
        self.real = real

    def getlength(self, text):
        return self.real.getlength(text) / K

    def font_variant(self, size):
        return SFont(self.real.font_variant(size=size * K))

    def set_variation_by_name(self, name):
        self.real.set_variation_by_name(name)


def font(face, size):
    return SFont(ImageFont.truetype(face, size * K))
# Cine Vault's headline, measured on 8 Shorts (10 Dec): Poppins SemiBold 46 px, line pitch 67 px,
# centred in a column about 910 px wide (85 px margins), three lines, the emoji about 1.23x the type size.
CAPTION_WIDTH = W - 2 * 85
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workspace_path  # noqa: E402
spec = workspace_path.resolve_spec(json.load(open(sys.argv[1])))
# "style": a named preset whose values the spec's own keys override. POPbuzz Memes (Example Channel) is
# the owner-approved framing of 10 Dec 2026: Poppins SemiBold 51 px on a 77 px pitch, the clip (a 4:3
# window, crop [h*4/3, h, x, y] inside any letterbox) full width at y 650 (1080x810), and
# a 40 px gap between the last line's descenders (y 609) and the clip.
STYLES = {
    'popbuzzmemes': {'clip_top': 650, 'caption_size': 51, 'caption_line_height': 77, 'caption_gap': 16,
                     'caption_weight': 'SemiBold', 'caption_lines': 4, 'comment_look': 'popbuzzmemes'},
    # ASD Headers (our house look): the clip at y 700 under a flush-left Poppins Medium header.
    'asd-headers': {'clip_top': 700, 'branding': False, 'caption_align': 'left', 'caption_weight': 'Medium',
                    'caption_size': 44, 'comment_look': 'asd-headers'},
    # BossClips (Example Channel): the ASD Headers look with the clip (and the header sitting on it) raised
    # 80 px from y 700 to y 620 (the owner, 11 Dec 2026).
    'bossclips': {'clip_top': 620, 'branding': False, 'caption_align': 'left', 'caption_weight': 'Medium',
                  'caption_size': 44, 'comment_look': 'bossclips',
                  # the owner, 12 Dec 2026: the highlighted words in a deep orange instead of ASD yellow
                  'highlight_color': '#ff6a13'},
}
# Each style's reaction line has its own type (the owner, 11 Dec 2026: "not the same italic across all the
# styles"). Measured on each channel's Shorts that day, white with a ~2 px dark outline in every case:
# - cinevault (also Highlights, the default): Arial Narrow Bold Italic capitals, about 44 px.
# - bossclips: @bossclips001's regular-weight slanted Helvetica/Arial, about 52 px, tight leading, written
#   lowercase and chatty with a CAPS word for emphasis ("y'all really did Anthony DIRTY. 😭").
# - popbuzzmemes: an upright bold grotesque (Inter Bold), small, about 36 px, sentence case.
# - asd-headers: no channel to measure (a house style); upright Poppins SemiBold to match its Poppins header.
# "size" is the reference size; "fit" lets Cine Vault's width-fitting scale it 0.88-1.12x.
COMMENT_LOOKS = {
    'cinevault': {'face': 'Arial Narrow Bold Italic.ttf', 'size': 44, 'leading': 1.2, 'fit': True},
    'bossclips': {'face': '/System/Library/Fonts/Supplemental/Arial Italic.ttf', 'size': 52, 'leading': 1.12},
    'popbuzzmemes': {'face': FONTS + 'Inter-Bold.ttf', 'size': 36, 'leading': 1.25},
    'asd-headers': {'face': FONTS + 'Poppins-SemiBold.ttf', 'size': 42, 'leading': 1.25},
    # Upright heavy capitals, for a channel that shares a style but wants its own reaction line.
    'montserrat': {'face': FONTS + 'Montserrat-Bold.ttf', 'size': 44, 'leading': 1.2, 'fit': True},
    'inter': {'face': FONTS + 'Inter-Bold.ttf', 'size': 44, 'leading': 1.2, 'fit': True},
}


def channel_template(name):
    """The template settings saved for a channel in Studio (channels.json "template", under the spec's
    own key names), found by its name, YouTube title or @handle without minding case."""
    want = name.strip().lower()
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'channels.json')
    for ch in json.load(open(path)).get('channels', []):
        if want in {str(ch.get(k, '')).strip().lower() for k in ('name', 'title', 'handle')}:
            return ch.get('template') or {}
    sys.exit(f'channel {name!r} is not in channels.json (connect it in Studio, or check the spelling)')


# Layers, each over the last: the style's preset, the channel's own template from Studio ("channel":
# the destination channel, as in plan.json), then the spec's own keys.
_template = channel_template(spec['channel']) if spec.get('channel') else {}
# The channel's template is exact (the owner, 2026-12-15): a spec may not change its colour, font,
# headline size and line height, clip position or gap. Change the channel's Settings in Studio instead.
for _key, _value in _template.items():
    if _key in spec and spec[_key] != _value:
        sys.exit(f'{_key} {spec[_key]!r} differs from {spec["channel"]}\'s template ({_value!r}). '
                 'The template is exact: drop the key from the spec, or change the channel in Studio.')
spec = {**STYLES.get(spec.get('style'), {}), **_template, **spec}

# Checks the owner asked for (2026-12-15), refused before anything renders:
# - POPbuzz layouts show the clip as a 4:3 window (1080x810 under the headline), never another shape.
if spec.get('style') == 'popbuzzmemes':
    _cw, _ch = spec['crop'][:2]
    if abs(_cw / _ch - 4 / 3) > 0.02:
        sys.exit(f'crop {_cw}x{_ch} is not 4:3: the POPbuzz template shows a 4:3 window '
                 f'({round(_ch * 4 / 3)}x{_ch} or {_cw}x{round(_cw * 3 / 4)}).')
# - Sound design: every Short gets at least one effect on a beat (the vine boom on the payoff, a FAHH
#   or another effect), unless the spec turns the house sound off on purpose ("sound": "none").
_sound = spec.get('sound')
if _sound != 'none':
    _s = _sound if isinstance(_sound, dict) else {}
    if not spec.get('payoff') and _s.get('fahh') is False and not _s.get('sfx'):
        sys.exit('no sound design: set "payoff" (the vine boom on the beat), keep the FAHH, or add an '
                 'effect in "sound.sfx" (SKILL.md step 3, item 5).')

_emoji_font = ImageFont.truetype(EMOJI, 160)
EMOJI_HEAD = 1.23  # the headline emoji's height as a share of the type size (ASD captions: 0.95)
emoji_re = re.compile('[\U0001F000-\U0001FAFF☀-➿⬀-⯿️‍]+')


def pieces(text):
    """Text split into plain runs and single emoji (a variation selector stays with its emoji)."""
    out = []
    for part in re.split('(' + emoji_re.pattern + ')', text):
        if not part:
            continue
        if not emoji_re.fullmatch(part):
            out.append(('text', part))
            continue
        buf = ''
        for ch in part:
            if ch in '️‍' and buf:
                buf += ch
                continue
            if buf:
                out.append(('emoji', buf))
            buf = ch
        if buf:
            out.append(('emoji', buf))
    return out


def emoji_image(e, size, scale=0.95):
    im = Image.new('RGBA', (200, 200), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((20, 20), e, font=_emoji_font, embedded_color=True)
    im = im.crop(im.getbbox() or (0, 0, 1, 1))
    h = round(size * scale)
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


def width(text, font, size, track=0.0, emoji=0.95):
    return sum(round(size * (emoji + 0.25)) if k == 'emoji' else font.getlength(p) + track * len(p)
               for k, p in pieces(text))


def draw_run(img, d, x, base, text, font, size, fill, stroke=0, stroke_fill=None, track=0.0, emoji=0.95):
    # emoji: the emoji's height as a share of the type size (the headline uses Cine Vault's 1.23).
    for kind, p in pieces(text):
        if kind == 'emoji':
            em = emoji_image(p, size * K, emoji)
            slot = round(size * (emoji + 0.25))
            drop = 0.14 if emoji < 1 else 0.07
            img.alpha_composite(em, (round((x + slot / 2) * K - em.width / 2), round((base + size * drop) * K - em.height)))
            x += slot
        elif track:  # letter by letter, for tracked type (ASD Mix captions)
            for ch in p:
                d.text((x * K, base * K), ch, font=font.real, fill=fill, anchor='ls', stroke_width=stroke * K,
                       stroke_fill=stroke_fill)
                x += font.getlength(ch) + track
        else:
            d.text((x * K, base * K), p, font=font.real, fill=fill, anchor='ls', stroke_width=stroke * K,
                   stroke_fill=stroke_fill)
            x += font.getlength(p)
    return x


def glued_words(text):
    """The text's words, with an emoji-only word kept on the word before it, so an emoji never
    wraps onto a line by itself (the owner, 2026-12-14)."""
    words = []
    for w in text.split():
        if words and emoji_re.fullmatch(w):
            words[-1] += ' ' + w
        else:
            words.append(w)
    return words


def wrap(text, font, size, max_w, track=0.0, emoji=0.95):
    lines, cur = [], []
    for w in glued_words(text):
        trial = ' '.join(cur + [w])
        if cur and width(trial, font, size, track, emoji) > max_w:
            lines.append(' '.join(cur))
            cur = [w]
        else:
            cur.append(w)
    lines.append(' '.join(cur))
    return lines


def fit_type(text, face, reference_size, target_width):
    """Scale to the measured text width, with a readable range around the reference size."""
    font_ = font(face, reference_size)
    measured = width(text, font_, reference_size)
    if not measured:
        return font_, reference_size
    scale = min(1.12, max(0.88, target_width / measured))
    size = round(reference_size * scale)
    return font_.font_variant(size=size), size


def header():
    """Brand block and headline on black; returns the layer and where the clip starts."""
    img = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    branded = spec.get('branding', False)  # off unless the spec asks for it (owner's rule, 2026-12-10)
    if branded:
        brand(d)
    # "clip_top" moves the clip (and the headline sitting on it) down or up; default 732 / 632.
    clip_top = int(spec.get('clip_top', 732 if branded else 632))
    # "caption_gap": layout px between the last line's box and the clip (default 8).
    gap = spec.get('caption_gap', 8)
    # "caption_align": "left" sets the headline flush left at x 78 (ASD Mix's margin), wrapping at W - 156.
    left = spec.get('caption_align', 'center') == 'left'
    col = W - 2 * 78 if left else CAPTION_WIDTH
    asd = spec.get('caption_font') == 'asd'
    global EMOJI_HEAD
    EMOJI_HEAD = 0.95 if asd else 1.23
    track = 0.0
    if asd:
        # ASD Mix captions (asd-mix-export skill): Montserrat ExtraBold 45.25 px, tracking -0.05 em,
        # line pitch 68.5 px, flush left at x 78, wrapping at 930 px; smaller only past 4 lines.
        left, col, size = True, 930, 45.25
        f = font(FONTS + 'Montserrat-wght.ttf', size)
        f.set_variation_by_name('ExtraBold')
        lines = wrap(spec['caption'], f, size, col, -0.05 * size)
        while len(lines) > 4 and size > 34:
            size -= 1.25
            f = font(FONTS + 'Montserrat-wght.ttf', size)
            f.set_variation_by_name('ExtraBold')
            lines = wrap(spec['caption'], f, size, col, -0.05 * size)
        track, lh = -0.05 * size, size * 68.5 / 45.25
    else:
        # Wrap into the narrower column before reducing the type size.
        # "caption_weight": a Poppins weight in channel-shorts/fonts (default SemiBold; Medium is a bit lighter).
        face = FONTS + f"Poppins-{spec.get('caption_weight', 'SemiBold')}.ttf"
        # "caption_face": another font file in channel-shorts/fonts for this Short's headline, e.g.
        # "Inter-Bold.ttf" (Example Channel, the owner 13 Dec 2026); replaces the Poppins weight above.
        if spec.get('caption_face'):
            face = FONTS + spec['caption_face']
        # "caption_size": the reference type size (default 48); smaller sets the headline smaller.
        # Cine Vault sets every headline at the same 46 px and writes it to fill three lines; a caption
        # that runs longer is set smaller until it fits (down to 38 px). Left-aligned headers (ASD Headers,
        # BossClips) keep their "up to 4 lines"; "caption_lines" overrides either.
        size = spec.get('caption_size', 46)
        max_lines = int(spec.get('caption_lines', 4 if left else 3))
        f = font(face, size)
        lines = wrap(spec['caption'], f, size, col, emoji=EMOJI_HEAD)
        while len(lines) > max_lines and size > 38:
            size -= 1
            f = f.font_variant(size=size)
            lines = wrap(spec['caption'], f, size, col, emoji=EMOJI_HEAD)
        if len(lines) > max_lines:
            print(f'headline runs to {len(lines)} lines (max {max_lines}): shorten the caption', file=sys.stderr)
        # "caption_line_height": line pitch in layout px (default 67/46 of the size).
        lh = spec.get('caption_line_height', round(size * 67 / 46))
    top = clip_top - gap - len(lines) * lh
    # "highlights": phrases of the caption drawn in ASD Mix yellow (#ffcd00) or the style's
    # "highlight_color" (BossClips: deep orange), the rest white.
    # Matched on the whole caption, so a phrase may wrap onto the next line.
    hl = [' '.join(h.split()) for h in spec.get('highlights', []) if h.strip()]
    hl_color = spec.get('highlight_color', '#ffcd00')
    full = ' '.join(lines)
    fmask = [False] * len(full)
    for h in hl:
        k = full.find(h)
        while k >= 0:
            fmask[k:k + len(h)] = [True] * len(h)
            k = full.find(h, k + 1)
    missing = [h for h in hl if h not in full]
    off = 0
    for i, line in enumerate(lines):
        x = 78 if left else (W - width(line, f, size, track, EMOJI_HEAD)) / 2
        base = top + size * 0.78 + i * lh
        mask = fmask[off:off + len(line)]
        off += len(line) + 1
        j = 0
        while j < len(line):
            e = j
            while e < len(line) and mask[e] == mask[j]:
                e += 1
            x = draw_run(img, d, x, base, line[j:e], f, size, hl_color if mask[j] else 'white', track=track,
                         emoji=EMOJI_HEAD)
            j = e
    if missing:
        print('highlight not found in the caption (skipped):', missing, file=sys.stderr)
    return img, clip_top


def brand(d):
    """The brand block: picture, then the name and handle beside it."""
    # Brand block: picture, then the name and handle beside it, the group centred like Cine Vault's.
    name_f = font(FONTS + 'Montserrat-Bold.ttf', 60)
    handle_f = font(FONTS + 'Poppins-Regular.ttf', 40)
    diam, gap = 132, 12
    text_w = max(name_f.getlength(spec['name']), handle_f.getlength(spec['handle']))
    ax = round((W - (diam + gap + text_w)) / 2) - 40
    ay = 195
    d.ellipse((ax * K, ay * K, (ax + diam) * K, (ay + diam) * K), fill='white')
    pc = font(FONTS + 'Montserrat-Bold.ttf', 50)
    d.text(((ax + diam / 2) * K, (ay + diam / 2) * K), spec['initials'], font=pc.real, fill='black', anchor='mm')
    tx = ax + diam + gap
    d.text((tx * K, (ay + 62) * K), spec['name'], font=name_f.real, fill='white', anchor='ls')
    d.text((tx * K, (ay + 108) * K), spec['handle'], font=handle_f.real, fill=(225, 225, 225), anchor='ls')


def overlay_type():
    """The reaction line's face, size and lines, in the style's own look ("comment_look", COMMENT_LOOKS)."""
    text = spec['overlay'].strip()
    look = COMMENT_LOOKS[spec.get('comment_look', 'cinevault')]
    # Prefer a project-supplied copy, otherwise resolve the installed face by name.
    face = look['face']
    local_face = os.path.join(FONTS, os.path.basename(face))
    face = local_face if os.path.isfile(local_face) else face
    if look.get('fit'):
        f, size = fit_type(text, face, look['size'], W * 0.40)
    else:
        f, size = font(face, look['size']), look['size']
    return f, size, wrap(text, f, size, CAPTION_WIDTH), round(size * look['leading'])


def overlay(clip_top, clip_h, position):
    """The reaction line, white (or "comment_color") with a dark edge, centred on `position` (a fraction
    of the clip height)."""
    img = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0))
    f, size, lines, lh = overlay_type()
    base = clip_top + clip_h * position + size * 0.36 - (len(lines) - 1) * lh / 2
    d = ImageDraw.Draw(img)
    for i, line in enumerate(lines):
        x = (W - width(line, f, size)) / 2
        draw_run(img, d, x, base + i * lh, line, f, size, spec.get('comment_color', 'white'), stroke=2,
                 stroke_fill='#0a0a0b')
    return img


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shorts_sound  # noqa: E402  (the house sound, shared with make_short.py)
import comment_place  # noqa: E402  (per-shot reaction-line height, shared with make_short.py)


work = tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(spec['out'])), prefix='.cinevault-')
tmp = work.name
edited = os.path.join(tmp, 'edited.mp4')
head, clip_top = header()
cw, ch, cx0, cy0 = spec['crop']
fit = spec.get('fit', False)
clip_h = min(H - clip_top, round(W * ch / cw))
# A clip taller than the space under the headline is cropped from the middle, never squashed;
# with "fit" it is shown whole instead, centred on a blurred, darkened copy of itself.
if round(W * ch / cw) > clip_h and not fit:
    keep = round(cw * clip_h / W / 2) * 2
    cy0 += (ch - keep) // 2
    ch = keep
hp = os.path.join(tmp, 'header.png')
head.save(hp)
start, end = spec['start'], spec['end']
dur = end - start
# The clip at its own shape, full width, under the headline; black below; header and line on top.
fit_w = min(W, round(clip_h * cw / ch) // 2 * 2)
def zoomed_clip(zooms):
    """The clip as plain and punched-in pieces, each cropped from the source and joined in order."""
    pieces, t = [], 0.0
    for z in sorted(zooms, key=lambda z: z['at']):
        a, b = max(t, float(z['at'])), min(dur, float(z['until']))
        if b <= a:
            continue
        if a > t:
            pieces.append((t, a, None))
        pieces.append((a, b, z))
        t = b
    if t < dur:
        pieces.append((t, dur, None))
    graph = f"[0:v]split={len(pieces)}" + ''.join(f'[z{i}]' for i in range(len(pieces))) + ';'
    for i, (a, b, z) in enumerate(pieces):
        if z:
            zw = round(cw / float(z['scale']) / 2) * 2
            zh = round(ch / float(z['scale']) / 2) * 2
            zx = min(max(cx0 + round(float(z['x']) * cw - zw / 2), cx0), cx0 + cw - zw)
            zy = min(max(cy0 + round(float(z['y']) * ch - zh / 2), cy0), cy0 + ch - zh)
            box = f"crop={zw}:{zh}:{zx}:{zy}"
        else:
            box = f"crop={cw}:{ch}:{cx0}:{cy0}"
        graph += (f"[z{i}]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS,{box},"
                  f"scale={W}:{clip_h}:flags=lanczos,setsar=1,fps=30[p{i}];")
    graph += ''.join(f'[p{i}]' for i in range(len(pieces))) + f"concat=n={len(pieces)}:v=1:a=0[clip];"
    return graph


inner = zoomed_clip(spec['zooms']) if spec.get('zooms') and not fit else (
    f"[0:v]crop={cw}:{ch}:{cx0}:{cy0},split[c1][c2];"
    f"[c1]scale={W}:{clip_h}:force_original_aspect_ratio=increase,crop={W}:{clip_h},gblur=sigma=40,eq=brightness=-0.12,setsar=1[blur];"
    f"[c2]scale={fit_w}:{clip_h}:flags=lanczos,setsar=1[fg];"
    f"[blur][fg]overlay=({W}-{fit_w})/2:0[clip];"
) if fit else f"[0:v]crop={cw}:{ch}:{cx0}:{cy0},scale={W}:{clip_h}:flags=lanczos,setsar=1[clip];"
# 1. The clip alone at 1080 wide, upscaled x2 once and cached: text changes never touch it.
src_st = os.stat(spec['source'])
key = hashlib.sha1(json.dumps([os.path.abspath(spec['source']), src_st.st_size, int(src_st.st_mtime), start, end,
                               spec['crop'], spec.get('zooms'), fit, clip_h]).encode()).hexdigest()[:16]
cache_dir = os.path.join(os.path.dirname(os.path.abspath(spec['out'])), '.clip-cache')
clip_up = os.path.join(cache_dir, key + '.mp4')
if os.path.isfile(clip_up):
    print('clip: reusing the upscaled clip', os.path.relpath(clip_up), file=sys.stderr)
else:
    os.makedirs(cache_dir, exist_ok=True)
    clip_1x = os.path.join(tmp, 'clip.mp4')
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-to', str(end), '-i', spec['source'],
        '-filter_complex', inner + '[clip]fps=30[c]', '-map', '[c]', '-an',
        # 4:4:4 so an odd clip height is fine; frames go to PNG for the upscaler anyway
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv444p', '-t', f'{dur:.3f}', clip_1x,
    ], check=True)
    subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)), 'esrgan_clip.sh'),
                    clip_1x, clip_up + '.part.mp4'], check=True)
    os.replace(clip_up + '.part.mp4', clip_up)
# 2. The reaction line's one height, from the faces in every frame of the framed clip (or the spec's own list).
_, osize, olines, olh = overlay_type()
# The owner's limit (2026-12-10, again 2026-12-15): the reaction line is never low on the SCREEN, where
# YouTube's title and buttons sit. A hand-set height whose centre falls below LINE_FLOOR (of 1920; 1300
# let a line through at 1297 that the owner still called low, 2026-12-15) is
# refused, not quietly clamped: go higher when the middle is busy. On a short clip a high fraction can
# still be mid-screen (Kelsey, 0.86 of a 608 px clip = y 1143, which the owner approved).
LINE_FLOOR = 1200
for value in [spec.get('comment_position')] + [c.get('position') for c in spec.get('comment_positions') or []]:
    if not isinstance(value, (int, float)):
        continue
    centre = clip_top + clip_h * value
    if centre > LINE_FLOOR:
        sys.exit(f'comment_position {value} puts the reaction line at y {centre:.0f} of 1920, below the limit '
                 f'(y {LINE_FLOOR}, where YouTube\'s title and buttons start). Pick a higher spot.')
    if value < comment_place.TOP:
        sys.exit(f'comment_position {value} is on the clip\'s top edge (below {comment_place.TOP}): '
                 'the reaction line sits on the clip, near the middle.')
if spec.get('comment_positions'):
    heights = [{'from': float(c['from']), 'to': float(c['to']), 'position': float(c['position'])}
               for c in spec['comment_positions']]
else:
    pref = spec.get('comment_position', 0.5)
    # The automatic spot keeps to the same screen limit as a hand-set one (y LINE_FLOOR of 1920).
    heights = comment_place.plan(clip_up, (len(olines) * olh) / 2 / clip_h, dur,
                                 target=pref if isinstance(pref, (int, float)) else 0.5,
                                 high=(LINE_FLOOR - clip_top) / clip_h)
ov_inputs, ov_chain = [], ''
for i, c in enumerate(heights):
    png = os.path.join(tmp, f'overlay{i}.png')
    overlay(clip_top, clip_h, c['position']).save(png)
    ov_inputs += ['-loop', '1', '-i', png]
    last = i == len(heights) - 1
    ov_chain += (f"[o{i}][{3 + i}:v]overlay=0:0:enable='between(t,{c['from']:.3f},{c['to'] if not last else dur + 1:.3f})'"
                 + (f"[o{i + 1}];" if not last else ",format=yuv420p[v]"))
# 3. Black 2160x3840 frame, the upscaled clip, then the text layers drawn at that size.
vf = (
    f"color=black:s={W * K}x{H * K}:r=30:d={dur}[bg];"
    f"[1:v]scale={W * K}:{clip_h * K}:flags=lanczos,setsar=1[clip];"
    f"[bg][clip]overlay=0:{clip_top * K}:shortest=1[v1];[v1][2:v]overlay=0:0[o0];" + ov_chain
)
sound = shorts_sound.settings(spec.get('sound'), spec.get('payoff'))
af = (f"afade=t=in:st=0:d=0.01,afade=t=out:st={dur - 0.01:.3f}:d=0.01" if sound else
      f"afade=t=in:st=0:d=0.06,afade=t=out:st={dur - 0.25:.3f}:d=0.25,loudnorm=I=-14:TP=-1.5:LRA=11")
subprocess.run([
    'ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-to', str(end), '-i', spec['source'], '-i', clip_up,
    '-loop', '1', '-i', hp, *ov_inputs,
    '-filter_complex', vf, '-map', '[v]', '-map', '0:a', '-af', af, '-ar', '48000',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-r', '30', '-c:a', 'aac', '-b:a', '192k',
    '-t', f'{dur:.3f}', '-movflags', '+faststart', edited,
], check=True)
if sound:
    edited = shorts_sound.mix(edited, dur, sound, tmp, spec['out'])
shutil.copyfile(edited, spec['out'])
print('wrote', spec['out'], f'{dur:.2f}s', 'clip top', clip_top, 'clip height', clip_h,
      'reaction line', ' '.join(f"{c['from']:.2f}-{c['to']:.2f}@{c['position']:.2f}" for c in heights))
# Dead frames (the owner, 2026-12-14): a still picture, or still and nobody speaking, is reported here
# and must be cut or justified in review.md before the Short is delivered.
import dead_frames  # noqa: E402
for problem in dead_frames.check(spec['out'], top=clip_top * K, bottom=(clip_top + clip_h) * K,
                                 speech=spec['source'], offset=start):
    print('DEAD FRAMES:', problem, '(fix the cut, see review.md check 3)', file=sys.stderr)
# Audible dialogue (the owner, 2026-12-11/15): Whisper on the final, music included, must hear the words.
import speech_check  # noqa: E402
speech = speech_check.check(spec['out'])
if speech:
    print('NO CLEAR DIALOGUE:', speech, file=sys.stderr)
