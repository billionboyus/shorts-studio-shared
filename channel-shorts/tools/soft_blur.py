"""Soft blur of one rectangle for a time window: feathered mask, so no hard box edge.
Usage: soft_blur.py in.mp4 out.mp4 x y w h t0 t1 [feather]"""
import subprocess, sys
import cv2, numpy as np
src, out = sys.argv[1:3]
x, y, w, h = map(int, sys.argv[3:7]); t0, t1 = map(float, sys.argv[7:9])
fe = int(sys.argv[9]) if len(sys.argv) > 9 else 18
W, H, FPS = 720, 1280, 30
mask = np.zeros((H, W), np.float32)
mask[y:y + h, x:x + w] = 1
mask = cv2.GaussianBlur(mask, (0, 0), fe)[..., None]
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-i', src, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium',
                       '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], stdin=subprocess.PIPE)
n = 0
while True:
    buf = rd.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    t = n / FPS
    if t0 <= t <= t1:
        s = cv2.resize(f, (W // 20, H // 20), interpolation=cv2.INTER_AREA)
        b = cv2.GaussianBlur(cv2.resize(s, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 22).astype(np.float32)
        f = (f * (1 - mask) + b * mask).astype(np.uint8)
    wr.stdin.write(f.tobytes()); n += 1
wr.stdin.close(); wr.wait(); print('frames', n)
