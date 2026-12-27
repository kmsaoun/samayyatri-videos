en03 Popsicle. Made with the blender-shorts skill, drawn without Blender (hidden browser, three.js).
- `scene.js` + `times.js`: the film. Render: `python3 run.py cartoon scene.js --video` (about 63 min on 2 CPUs).
- `script.txt`: voice lines (VoxCPM2, normal male narrator); `assemble_pop.py` joins them and writes times.js.
- `pop_sound.py`: music bed + effects, -14 LUFS.
- After render: grade `eq=gamma=1.3:saturation=1.15,colorbalance=rm=0.05:bm=-0.05:rh=0.04:bh=-0.04`, pop-up at 15.14 s.

v2 (12 Dec): voice made with Gemini TTS (`english/tools/gemini_tts.py`, voice Achird, style in speech_metadata), music from `english/tools/music.py bouncy`, mix `pop_sound2.py -15`, pop-up at 14.76 s.
