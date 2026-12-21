# Burn the engine's pop-up word captions onto a clean render and add a sound track.
# usage (from the engine root): .venv/bin/python burn_captions.py clean.mp4 words.json audio.wav out.mp4
# words.json = [{"w": "Hello", "s": 0.1, "e": 0.4}, ...] in seconds (Hinglish words for Hindi, English words for English).
import sys, os, json, subprocess
import numpy as np, cv2
sys.path.insert(0, os.getcwd())
from engine.export import caption
src, words, audio, dst = sys.argv[1:5]
words = json.load(open(words, encoding='utf-8'))
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS) or 30
w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-',
                      '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-pix_fmt', 'yuv420p',
                      '-c:a', 'aac', '-b:a', '256k', '-shortest', dst], stdin=subprocess.PIPE)
f = 0
while True:
    ok, im = cap.read()
    if not ok: break
    caption(im, f / fps, words)
    p.stdin.write(im.tobytes()); f += 1
p.stdin.close(); p.wait(); print(f, 'frames ->', dst)
