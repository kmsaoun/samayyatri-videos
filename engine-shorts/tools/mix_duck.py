# usage (engine root): .venv/bin/python mix_duck.py STORY VOICE OUT.wav BEAT_START BEAT_END
import sys, os, importlib.util
from pathlib import Path
import numpy as np
sys.path.insert(0, os.getcwd())
from engine.audio import mix
story = Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location('scene', story / 'scene.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
sc = mod.scene
b0, b1 = float(sys.argv[4]), float(sys.argv[5])
sr = 48000
n = round(sc.length * sc.fps) * (sr // sc.fps)
t = np.arange(n) / sr
r = 0.06
g = 1 - 0.7 * np.clip(np.minimum((t - b0) / r, (b1 - t) / r), 0, 1)
object.__setattr__(sc, 'music', g[:, None])
mix(sc, Path(sys.argv[2]).resolve(), sc.frames(), Path(sys.argv[3]).resolve())
print('mixed', sys.argv[3])
