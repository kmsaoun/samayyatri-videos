# Render the scene in 150-frame segments (resumable). usage: AE_EGL=1 AE_SAMPLES=2 python seg_render.py WIDTH OUTDIR
import sys, json, os, subprocess, importlib.util
from pathlib import Path
sys.path.insert(0, '/home/claude/nocodehack/animation-engine')
from engine.renderer import Renderer
W = int(sys.argv[1]); out = Path(sys.argv[2]); out.mkdir(exist_ok=True)
story = Path('/home/claude/nocodehack/animation-engine/stories/sk18')
spec = importlib.util.spec_from_file_location('scene', story / 'scene.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
scene = mod.scene
words = json.loads((story / 'words.json').read_text(encoding='utf-8'))
frames = list(scene.frames()); print(len(frames), 'frames', flush=True)
r = Renderer(scene, W, words)
SEG = 150
for i in range(0, len(frames), SEG):
    dst = out / f'seg{i:05d}.mkv'
    if dst.exists(): continue
    part = frames[i:i + SEG]
    tmp = out / 'tmp.mkv'
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'bgr24', '-s', f'{r.w}x{r.h}',
                          '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', str(tmp)],
                         stdin=subprocess.PIPE)
    for f in part:
        p.stdin.write(r.draw(f).tobytes())
    p.stdin.close(); p.wait(); tmp.rename(dst)
    print('done', i + len(part), flush=True)
r.ctx.release()
print('ALL DONE', flush=True)
