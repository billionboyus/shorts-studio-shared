"""Contact sheets for watching a clip: one frame every STEP seconds, 6 x 6 per sheet, each tile
labeled with its source time (m:ss.s). Use it to find and confirm a moment before shortlisting it.

    python3 channel-shorts/tools/contact_sheet.py VIDEO OUT_DIR STEP [START END]

Example: every half second from 3:20 to 3:48 of a download:
    python3 channel-shorts/tools/contact_sheet.py source.mp4 sheets/beard 0.5 200 228
Needs ffmpeg and Pillow. Writes OUT_DIR/s_01.jpg, s_02.jpg, ... (delete them once the pick is made).
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

if len(sys.argv) < 4:
    sys.exit(__doc__)
video, out, step = sys.argv[1], sys.argv[2], float(sys.argv[3])
start = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
end = float(sys.argv[5]) if len(sys.argv) > 5 else None
FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 15)
COLS, ROWS = 6, 6

os.makedirs(out, exist_ok=True)
tmp = tempfile.mkdtemp()
cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-i', video]
if end:
    cmd += ['-t', str(end - start)]
subprocess.run(cmd + ['-vf', f'fps={1 / step},scale=256:-2', '-q:v', '4', f'{tmp}/%05d.jpg'], check=True)
frames = sorted(glob.glob(f'{tmp}/*.jpg'))
if not frames:
    sys.exit('No frames: check the times against the clip length.')
w, h = Image.open(frames[0]).size
for first in range(0, len(frames), COLS * ROWS):
    sheet = Image.new('RGB', (COLS * (w + 3), ROWS * (h + 3)), 'black')
    draw = ImageDraw.Draw(sheet)
    for k, frame in enumerate(frames[first:first + COLS * ROWS]):
        t = start + (first + k) * step
        x, y = (k % COLS) * (w + 3), (k // COLS) * (h + 3)
        sheet.paste(Image.open(frame), (x, y))
        draw.rectangle([x, y, x + 52, y + 18], fill='black')
        draw.text((x + 3, y + 1), f'{int(t // 60)}:{t % 60:04.1f}', fill='yellow', font=FONT)
    sheet.save(f'{out}/s_{first // (COLS * ROWS) + 1:02d}.jpg', quality=80)
shutil.rmtree(tmp)
print(out, len(frames), 'frames')
