# Resumable render of an animation-engine story in 150-frame segments, WITHOUT captions (clean plate).
# usage (from the engine root): AE_EGL=1 AE_SAMPLES=2 .venv/bin/python seg_render.py STORY_DIR WIDTH OUTDIR
# A segment file is only written when complete, so a stopped run can simply be started again.
import sys, os, subprocess, importlib.util
from pathlib import Path
sys.path.insert(0, os.getcwd())
from engine.renderer import Renderer
story, W, out = Path(sys.argv[1]).resolve(), int(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location('scene', story / 'scene.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
scene = mod.scene
frames = list(scene.frames()); print(len(frames), 'frames', flush=True)
r = Renderer(scene, W, [])
SEG = 150
for i in range(0, len(frames), SEG):
    dst = out / f'seg{i:05d}.mkv'
    if dst.exists(): continue
    tmp = out / 'tmp.mkv'
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'bgr24', '-s', f'{r.w}x{r.h}',
                          '-r', str(scene.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', str(tmp)],
                         stdin=subprocess.PIPE)
    for f in frames[i:i + SEG]:
        p.stdin.write(r.draw(f).tobytes())
    p.stdin.close(); p.wait(); tmp.rename(dst)
    print('done', min(i + SEG, len(frames)), flush=True)
r.ctx.release()
names = sorted(x.name for x in out.glob('seg*.mkv'))
(out / 'list.txt').write_text(''.join(f"file '{n}'\n" for n in names))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(out / 'list.txt'), '-c', 'copy', str(out / 'clean.mp4')], check=True)
print('ALL DONE', out / 'clean.mp4', flush=True)
