"""Blurs logos from hand-placed keyframes: fixed boxes for the whole clip, and moving boxes whose
centres are marked every few frames (keys: frame -> [cx, cy] or [cx, cy, size]). Between two marks
up to 12 frames apart the box glides; a box is also held 5 frames either side of a mark.
Usage: key_blur.py in.mp4 out.mp4 keys.json [--preview dir]   (in.mp4 must be constant frame rate)
"""
import json, os, subprocess, sys
import cv2

src, out, keyfile = sys.argv[1:4]
preview = sys.argv[5] if len(sys.argv) > 5 and sys.argv[4] == '--preview' else ''
spec = json.load(open(keyfile))
cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS)
W, H = int(cap.get(3)), int(cap.get(4))


def box_at(track, n):
    keys = sorted((int(k), v) for k, v in track['keys'].items())
    w0, h0 = track['size']
    prev = max((k for k in keys if k[0] <= n), default=None, key=lambda k: k[0])
    nxt = min((k for k in keys if k[0] >= n), default=None, key=lambda k: k[0])
    def size(v):
        return (v[2], v[2]) if len(v) > 2 else (w0, h0)
    if prev and nxt and nxt[0] - prev[0] <= 12 and nxt[0] != prev[0]:
        t = (n - prev[0]) / (nxt[0] - prev[0])
        cx = prev[1][0] + (nxt[1][0] - prev[1][0]) * t
        cy = prev[1][1] + (nxt[1][1] - prev[1][1]) * t
        (pw, ph), (nw, nh) = size(prev[1]), size(nxt[1])
        w, h = pw + (nw - pw) * t, ph + (nh - ph) * t
    elif prev and n - prev[0] <= 5:
        cx, cy = prev[1][:2]; w, h = size(prev[1])
    elif nxt and nxt[0] - n <= 5:
        cx, cy = nxt[1][:2]; w, h = size(nxt[1])
    else:
        return None
    return (int(cx - w / 2), int(cy - h / 2), int(w), int(h))


def blur(frame, b):
    x, y, w, h = b
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 - x0 < 4 or y1 - y0 < 4:
        return None
    # Strong enough that no lettering survives: pixelate, then blur the blocks smooth.
    roi = frame[y0:y1, x0:x1]
    small = cv2.resize(roi, (max(1, (x1 - x0) // 24), max(1, (y1 - y0) // 24)), interpolation=cv2.INTER_AREA)
    roi = cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR)
    k = max(61, (min(x1 - x0, y1 - y0) // 2) | 1)
    frame[y0:y1, x0:x1] = cv2.GaussianBlur(roi, (k, k), 0)
    return (x0, y0, x1, y1)


writer = None
if preview:
    os.makedirs(preview, exist_ok=True)
else:
    writer = subprocess.Popen([
        'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
        '-i', src, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium',
        '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-shortest', out,
    ], stdin=subprocess.PIPE)
n = 0
while True:
    ok, frame = cap.read()
    if not ok:
        break
    boxes = [tuple(b) for b in spec['fixed']] + [b for b in (box_at(t, n) for t in spec['tracks']) if b]
    drawn = [r for r in (blur(frame, b) for b in boxes) if r]
    if preview and n % 15 == 0:
        shot = frame.copy()
        for x0, y0, x1, y1 in drawn:
            cv2.rectangle(shot, (x0, y0), (x1, y1), (0, 0, 255), 5)
        cv2.imwrite(os.path.join(preview, f'{n:04d}.jpg'), cv2.resize(shot, (W // 6, H // 6)))
    if writer:
        writer.stdin.write(frame.tobytes())
    n += 1
if writer:
    writer.stdin.close(); writer.wait()
print('frames', n)
