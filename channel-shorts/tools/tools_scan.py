import glob, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 18)
for v in sorted(glob.glob('clips/*.mp4')):
    vid = os.path.basename(v)[:-4]; out = f'scan/{vid}'; os.makedirs(out + '/f', exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-vf', 'fps=2,scale=320:-2', '-q:v', '4', f'{out}/f/%05d.jpg'], check=True)
    # loudness per 0.5s
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', v, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    M = {}
    for m in re.finditer(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+)', r):
        M[round(float(m.group(1)) * 2) / 2] = float(m.group(2))
    fr = sorted(glob.glob(f'{out}/f/*.jpg')); w, h = Image.open(fr[0]).size
    C, R = 6, 6
    for s in range(0, len(fr), C * R):
        sh = Image.new('RGB', (C * (w + 4), R * (h + 4)), 'black'); d = ImageDraw.Draw(sh)
        for k, fp in enumerate(fr[s:s + C * R]):
            t = (s + k) / 2; x, y = (k % C) * (w + 4), (k // C) * (h + 4)
            sh.paste(Image.open(fp), (x, y))
            lv = M.get(t, -70); lab = f'{int(t//60)}:{t%60:04.1f}  {lv:.0f}dB'
            d.rectangle([x, y, x + 150, y + 22], fill='red' if lv > -14 else 'black'); d.text((x + 4, y + 2), lab, fill='yellow', font=FONT)
        sh.save(f'{out}/sheet_{s // (C * R) + 1:02d}.jpg', quality=80)
    print(vid, len(fr), 'frames ->', len(glob.glob(f'{out}/sheet_*.jpg')), 'sheets')
