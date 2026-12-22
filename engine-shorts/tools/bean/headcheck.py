"""Lists the moments where a bean character's face is cut off by the edge of the frame. No drawing, takes seconds.
usage (from the engine folder): .venv/bin/python tools/headcheck.py stories/<slug> [checks per second, default 4]
A face counts when it is turned to the camera, not behind it, and its centre is on screen. People seen from behind in the
foreground are ignored. A hat that touches the top edge is reported as "hat" (fine in a close-up), a face as "FACE" (fix it)."""
import importlib.util, os, sys
from pathlib import Path
sys.path.insert(0, os.getcwd())
import numpy as np
from engine.camera import project
from engine.core import unit

st = Path(sys.argv[1]).resolve()
sp = importlib.util.spec_from_file_location("scene", st / "scene.py")
mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
sc = mod.scene
step = 1 / float(sys.argv[2]) if len(sys.argv) > 2 else 0.25
R, HAT = 0.62, dict(none=1.0, top=2.1, turban=1.75, chef=1.8, trapper=1.35, bowler=1.5, peaked=1.4, flat=1.3)
bad, seen, last = {}, 0, None
for t in np.arange(0.05, sc.length - 0.02, step):
    shot = sc.shot(int(t * sc.fps))
    eye, basis, lens, vp, _ = project(shot.spline(t))
    m = sc.geometry(t, eye, shot)
    for name, head, H, hat in m.__dict__.get("beans", []):
        c = vp @ np.r_[head, 1]
        if c[3] < 0.3 or np.dot(H[:, 2], unit(eye - head)) < -0.1:
            continue
        x, y = c[0] / c[3], c[1] / c[3]
        rx, ry = R * 16 / 9 / lens / c[3], R / lens / c[3]
        if abs(x) > 1 or abs(y) > 1 or ry < 0.05:
            continue
        seen += 1
        side = max(0, abs(x) + rx - 1) / (2 * rx)
        top = max(0, y + ry - 1) / (2 * ry)
        low = max(0, -1 - (y - ry)) / (2 * ry)
        crown = max(0, y + ry * HAT.get(hat, 1.4) - 1) / (2 * ry)
        why = []
        if side > 0.10: why.append(f"FACE cut {side:.0%} at the {'right' if x > 0 else 'left'}")
        if top > 0.04: why.append(f"FACE cut {top:.0%} at the top")
        elif crown > 0.12: why.append("hat")
        if low > 0.04: why.append(f"FACE cut {low:.0%} at the bottom")
        if why:
            bad.setdefault((shot.name, name), []).append((t, ", ".join(why)))
for (s, n), v in bad.items():
    w = max((x[1] for x in v), key=lambda q: ("FACE" in q, q))
    print(f"{'FIX ' if 'FACE' in w else 'note'} {v[0][0]:5.1f}-{v[-1][0]:4.1f}s  shot {s:12s} {n:10s} {w}")
faces = sum("FACE" in x[1] for v in bad.values() for x in v)
print(f"{seen} faces checked, {faces} cut off")
