# Sachchi Kahaani #12 Barf Ki Chhadi (Popsicle), Hindi

The English en03 Popsicle film (branch english-shorts, english/source/popsicle, blender-shorts cartoon kit, drawn
without Blender) re-timed to Khaled's Hindi recording: the 16 English lines map 1:1 to `hl.txt`.
- `hw.py`: Whisper (hi) word times on the recording, crudely romanised, aligned to the Roman script; line starts then
  snapped to the recording's pauses -> `times.js` (LINES, WORDS, END).
- `scene.js`: en03's scene with Hinglish signs (EPSICLE 5¢, POP'S SICLE, POPSICLE, BIK GAYA, BACHAT, PATENT/BARF/CHHADI
  PAR, 200 CRORE / HAR SAAL). Render: `python3 <blender-shorts>/run.py cartoon scene.js --video` (98 min, 1822 frames).
- `hi_sound.py`: en03's mix moved to the Hindi words (72 events), -14 LUFS.
- `finish.sh 31.0`: grade, SUBSCRIBE / FOLLOW pop-up at 31.0 s, voice + mix -> sk12_barf_ki_chhadi_yt/ig.mp4.
Facts: Epperson, 1905 (age 11), Neptune Beach 1923, patent 1924, rights sold 1925 ("I was flat... I haven't been the same
since"), 2 billion+ Popsicles a year (Wikipedia, NPR, Mental Floss).
