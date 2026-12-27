"""Build contact sheets containing EVERY frame (6 cols x 5 rows = 30 frames/sheet), each tile labeled
with frame number, timestamp and scene-change score. Also writes cuts.json per video."""
import glob, json, os, re
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'analysis', 'swiperadar', 'analysis')
COLS, ROWS, TW = 6, 5, 240
try:
    FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 18)
except Exception:
    FONT = ImageFont.load_default()

for vdir in sorted(glob.glob(f'{ROOT}/*/')):
    frames = sorted(glob.glob(vdir + 'frames/*.jpg'))
    txt = open(vdir + 'scene.txt').read()
    scores = [float(x) for x in re.findall(r'scene_score=([\d.]+)', txt)]
    times = [float(x) for x in re.findall(r'pts_time:([\d.]+)', txt)]
    w, h = Image.open(frames[0]).size
    TH = int(TW * h / w)
    for f in glob.glob(vdir + 'sheets/*'):
        os.remove(f)
    per = COLS * ROWS
    for s in range(0, len(frames), per):
        sheet = Image.new('RGB', (COLS * (TW + 4), ROWS * (TH + 4)), 'black')
        d = ImageDraw.Draw(sheet)
        for k, fp in enumerate(frames[s:s + per]):
            i = s + k
            im = Image.open(fp).resize((TW, TH))
            x, y = (k % COLS) * (TW + 4), (k // COLS) * (TH + 4)
            sheet.paste(im, (x, y))
            sc = scores[i] if i < len(scores) else 0
            t = times[i] if i < len(times) else i / 30
            lab = f'#{i} {t:.2f}s' + (f' CUT {sc:.2f}' if sc > 0.3 else '')
            d.rectangle([x, y, x + 9 * len(lab) + 8, y + 22], fill='red' if sc > 0.3 else 'black')
            d.text((x + 4, y + 2), lab, fill='yellow', font=FONT)
        sheet.save(f'{vdir}sheets/s_{s // per + 1:02d}.jpg', quality=85)
    cuts = [dict(frame=i, t=round(times[i], 3), score=round(sc, 3)) for i, sc in enumerate(scores) if sc > 0.3]
    json.dump(dict(frames=len(frames), w=w, h=h, cuts=cuts,
                   max_motion=round(max(scores[1:] or [0]), 3),
                   mean_motion=round(sum(scores[1:]) / max(len(scores) - 1, 1), 4)),
              open(vdir + 'cuts.json', 'w'))
    print(vdir.split('/')[-2], len(frames), 'cuts:', [(c['t']) for c in cuts])
