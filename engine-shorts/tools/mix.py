# usage: .venv/bin/python tools/mix.py STORY_DIR VOICE.mp3 OUT.wav
import sys, os, importlib.util
from pathlib import Path
sys.path.insert(0, os.getcwd())
from engine.audio import mix
story = Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location('scene', story / 'scene.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
mix(mod.scene, Path(sys.argv[2]).resolve(), mod.scene.frames(), Path(sys.argv[3]).resolve())
print('mixed', sys.argv[3])
