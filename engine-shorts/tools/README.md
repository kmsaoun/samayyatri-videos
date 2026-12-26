# Sachchi Kahaani with the NoCodeHack animation engine

**NEW STORY FORMAT FROM #28 ON (Khaled, 26 Dec 2026): "Aisa Kyun?", everyday questions with a twist and dark humour, 60-66 s, instead of true
history stories. Read `tools/aisa_kyun.md` FIRST: it wins over the daily task's STORY, title and caption text. First story: the mosquito.**

Trial from 21 Dec 2026 (#18 Hawa Wali Machhli was the first). Engine: github.com/nocodehack/animation-engine
(Python + ModernGL, its own 3D toon cast and snowy town sets). Read its `.claude/skills/animation-engine/SKILL.md`,
`engine/SCENE_API.md`, `prompts/storytelling.md`, and our first film `sk18_hawa_wali_machhli/` (scene.py, REVISIONS.md).

**Characters: our own bean cast from #20 on. Read `tools/bean/README.md` first.** The engine's own people are only the fallback.
**Every video from #20 on has one "don't follow" line at 40-55%, with the pop-up on it: `tools/follow_lines.md`.**
**ONE RUN AT A TIME (Khaled's rule). First thing in every run, before story, voice or anything else: pull main and look for
`pipeline/RUNNING.json`.** If it is there and `started` is less than 6 hours ago and it isn't your own run, WAIT: poll in the foreground
(sleep 540, git fetch, look again) and do nothing else until the file is gone, then pull main and start as normal. Older than 6 hours =
a crashed run: carry on and say so in the summary. When you start, push your own `pipeline/RUNNING.json`
({"started": "<ISO time>", "by": "nightly" or "extra", "number": NN}); delete it in your last push, also when the run fails.

**Extra runs (23 Dec to 3 Jan 2027, Khaled wants to use his doubled Claude limit): the daily task may also be started by hand to build a
stock of finished videos.** So: pull main again just before you pick the story and before you push (another run may have added one); each
video goes to the next free 15:00 day. Send "ENGINE TRIAL RESULTS" and "FOLLOW LINE RESULTS" only when every video they compare has been
LIVE for at least 24 hours; with videos in stock that is later than the day the count is reached.

1. `bash tools/setup.sh /home/claude/animation-engine` (clone, venv, headless EGL patch, AE_SAMPLES patch, doctor).
2. Story folder `stories/<slug>/` in the engine with scene.py, voice.mp3, words.json (Hinglish words, engine format).
3. Stills: `AE_EGL=1 .venv/bin/python -m engine still stories/<slug> --at <times>` (portrait frames are narrow: people are
   ~3.5 units tall; frame with the F() helper in sk18's scene.py; wide lenses 46-54 for anything wider than ~3 units).
4. Draft (540p, ~45 min): `AE_EGL=1 .venv/bin/python -m engine render stories/<slug> --quality draft`, then
   `... -m engine sheet stories/<slug>/out/draft.mp4`, fix, measure.
5. Final clean plate, NO captions, resumable (~1.5 h for 1 min):
   `AE_EGL=1 AE_SAMPLES=2 .venv/bin/python tools/seg_render.py stories/<slug> 1080 <outdir>` (re-run after a stop).
6. Sound: the engine mix (`engine.audio.mix(scene, voice.mp3, scene.frames(), mix.wav)`), about -14 LUFS.
7. Captions: `.venv/bin/python tools/burn_captions.py clean.mp4 words.json mix.wav film.mp4` (Hinglish for Hindi,
   English words for the English version: the same clean plate serves both).
8. Loop + pop-up: `SUB=tools/pop bash tools/post.sh film.mp4 outdir <popup_s>` (yt red SUBSCRIBE, ig blue FOLLOW).
Signs in the picture: short English words and $ numbers only (both audiences read them); never "crore" on a sign.
