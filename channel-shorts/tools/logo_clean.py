"""Removes a fixed on-screen logo with a tight mask instead of a big blurred box.

The mask follows the logo itself, and the hole is filled from the picture around it (OpenCV
inpainting), then softened a little inside the mask only, so no box edge shows.
  --shape rrect: a rounded rectangle exactly the logo's size (badges such as E! NEWS);
  --shape text:  only the logo's own pixels: inside the box, those whose colour differs from the
                 background by --thresh (letters such as COMIC BOOK with their coloured shadow),
                 grown by --grow pixels to cover the edges.
Usage:
  logo_clean.py in.mp4 out.mp4 X Y W H [--shape rrect|text] [--radius 22] [--thresh 40]
                [--grow 5] [--ss 7.667 --to 15.2] [--mask-preview mask.png]
X Y W H are source pixels of the logo's bounding box (measure them on a frame; keep them tight).
"""
import argparse, subprocess, sys
import cv2, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('x', type=int); ap.add_argument('y', type=int); ap.add_argument('w', type=int); ap.add_argument('h', type=int)
ap.add_argument('--shape', choices=['rrect', 'text'], default='rrect')
ap.add_argument('--radius', type=int, default=22, help='corner radius for rrect')
ap.add_argument('--thresh', type=int, default=40, help='text: colour distance from the background that counts as logo')
ap.add_argument('--grow', type=int, default=5, help='pixels added around the mask')
ap.add_argument('--ss', type=float); ap.add_argument('--to', type=float)
ap.add_argument('--mask-preview')
a = ap.parse_args()

probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                        '-of', 'csv=p=0', a.src], capture_output=True, text=True, check=True).stdout.strip().split(',')
W, H = int(probe[0]), int(probe[1])
fps = probe[2]
trim = ([] if a.ss is None else ['-ss', str(a.ss)]) + ([] if a.to is None else ['-to', str(a.to)])
rd = subprocess.Popen(['ffmpeg', '-v', 'error', *trim, '-i', a.src, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'],
                      stdout=subprocess.PIPE)
size = W * H * 3
first = np.frombuffer(rd.stdout.read(size), np.uint8).reshape(H, W, 3).copy()

mask = np.zeros((H, W), np.uint8)
x, y, w, h = a.x, a.y, a.w, a.h
if a.shape == 'rrect':
    r = min(a.radius, w // 2, h // 2)
    cv2.rectangle(mask, (x + r, y), (x + w - r, y + h), 255, -1)
    cv2.rectangle(mask, (x, y + r), (x + w, y + h - r), 255, -1)
    for cx, cy in ((x + r, y + r), (x + w - r, y + r), (x + r, y + h - r), (x + w - r, y + h - r)):
        cv2.circle(mask, (cx, cy), r, 255, -1)
else:
    # Logo pixels are the ones whose colour stands apart from the background (the box's border colour):
    # this catches the letters and their coloured edge or shadow, and leaves the plain background alone.
    box = first[y:y + h, x:x + w].astype(np.float32)
    border = np.concatenate([box[0], box[-1], box[:, 0], box[:, -1]])
    dist = np.linalg.norm(box - np.median(border, axis=0), axis=2)
    mask[y:y + h, x:x + w] = np.where(dist >= a.thresh, 255, 0).astype(np.uint8)
if a.grow:
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * a.grow + 1, 2 * a.grow + 1)))
soft = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 2.5)[..., None]
if a.mask_preview:
    view = first.copy(); view[mask > 0] = (0, 0, 255)
    cv2.imwrite(a.mask_preview, view[max(0, y - 60):y + h + 60, max(0, x - 60):x + w + 60])
print(f'mask: {int((mask > 0).sum())} px (box {w * h} px)', file=sys.stderr)

wr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', fps, '-i', '-',
                       *trim, '-i', a.src, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium',
                       '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', a.out], stdin=subprocess.PIPE)
pad = 40
x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(W, x + w + pad), min(H, y + h + pad)
m_roi = mask[y0:y1, x0:x1]
s_roi = soft[y0:y1, x0:x1]
frame = first
while frame is not None:
    roi = frame[y0:y1, x0:x1]
    filled = cv2.inpaint(roi, m_roi, 6, cv2.INPAINT_TELEA)
    filled = cv2.GaussianBlur(filled, (0, 0), 3)  # soften the fill only; outside the mask stays sharp
    frame[y0:y1, x0:x1] = (roi * (1 - s_roi) + filled * s_roi).astype(np.uint8)
    wr.stdin.write(frame.tobytes())
    buf = rd.stdout.read(size)
    frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy() if len(buf) == size else None
wr.stdin.close(); wr.wait(); rd.wait()
print('wrote', a.out, file=sys.stderr)
