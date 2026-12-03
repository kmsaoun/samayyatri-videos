# Haath Dho: revision log

The Ricks-Clips-style Short "Haath Dho" (original story, our cast, our sets) for Samay Yatri / Sachchi Kahaani. Each round:
the gap found against their three videos, the fix, where it was checked. Theirs: teardown/ref1-3 (reverse-video). Ours:
the same measure.py on our renders. Scores out of 10 (Claude's judgement): look, motion, edit pace, captions, sound, story.

## Script (before any build)
Two hooks written and ranked for clarity against the true-story-shorts-script rules:
- A (used, 9/10): "Ek doctor ne har doctor ke haath badboodaar chune ke paani mein dhulwaye... 'Tumhare haath maut baant rahe hain!'"
  Strange action + bold line in the first 5 s, mockery, "Dekho" context, escalation (thrown out), turn (microscope),
  3 visual steps (germs on the body > on the hands to the mother > fever), lime kills them, punch callback.
- B (7/10): opened on the two rooms ("Ek hospital mein daaiyon wale kamre mein maayein bachti thi..."): no strange action, weaker hook.
Facts (checked): Vienna General Hospital, 1847; the doctors' ward had about three times the midwives' ward's deaths; doctors
came from autopsies; chlorinated lime hand-washing brought deaths from 18% to under 2%; he met opposition and his post wasn't
renewed; deaths rose again after he left; germ theory proved it later. Invented/dramatised: the dunk, every spoken line,
who laughed, the street scene, the modern ending. No names in the voiceover (Ignaz Semmelweis goes in the caption).
212 words, 15 lines.

## Voice
Cloned VoxCPM voice, two takes a line, Whisper picked the clearer (scores 0.73-0.97). Pauses over 0.32 s cut to 0.24 s
(silence removed, no stretching). 63.8 s, 199 wpm overall: inside theirs (208-229 while talking) without any speed-up.

## v1 (full render, quality 0: no motion blur; 2 CPUs + software GL make one full render about 50 min)
Measured (teardown/ours_v1) against theirs:
| Measure | Theirs (ref1/ref2/ref3) | v1 |
|---|---|---|
| Cuts a minute | 5.5 / 15.7 / 27.7 | 21.5 (inside) |
| Brightness | 0.438 / 0.430 / 0.454 | **0.594** |
| Saturation | 0.46 / 0.39 / 0.36 | **0.232** |
| Light frames | 2.3 / 3.9 / ? % | **43.8%** |
| WPM while talking | 208 / 220 / 229 | ~199 (overall) |
| Captions | 1 word, 0.37 s, y 70.5%, 4.3% high | 1 word, 0.30 s, y 70.6%, 4.3% high (inside) |
| Loudness | -14.1 LUFS | -14.0 LUFS |
| Camera | handheld push/pull 77-98% | 95.6% (inside) |
| Effect candidates a minute | 17.5 / 31.4 / 30.5 | 18.7 |

## Round 1: washed-out picture
- **Gap**: v1 brightness 0.594, saturation 0.232 (theirs 0.43-0.45, 0.36-0.46): pale mint walls, white windows, pale floor.
- **Fix** (looks.ts TRIM.day: gamma 1.35, sat 1.75, lift 0.85, contrast 1.06; HOSP gamma 1.3; lens texture darker plum).
- **Checked**: 9 stills, lk.py (same formula as measure.py): 0.575 / 0.407 then 0.505 / 0.53.

## Round 2: the ward's windows and sun shafts
- **Gap**: every ward frame dominated by near-white windows (0.70 luma); the sun shafts drew as flat hard-edged planes.
- **Fix** (world.ts: window glass sky-blue, emissive 0.5; shafts off; floor less orange).
- **Checked**: stills: 0.459 brightness.

## Round 3: saturation overshoot
- **Gap**: 0.544 after round 2. **Fix**: TRIM sat 1.45. **Checked**: 0.45 (theirs 0.36-0.46).

## Round 4-5: the last shot
- **Gap**: the punch line ended on a snap zoom into the modern doctor's face; the scrub wall had fallen-plaster brick patches.
- **Fix**: pull back from the sink to find the coral hero laughing in the corner; flat clean wall; scrub room gamma 1.45.
- **Checked**: f1800, f1900.

## Round 6: the music bed sat too low
- **Gap**: our bed about 24 dB under the voice (the mixer scales music by 0.55 under narration); theirs 14.5-21.4 dB (median 20).
- **Fix** (sound.py): bed gain 1.6 (+4 dB), about 20 dB under. mix_v1.wav kept.
- **Checked**: RMS of the two stems before the mix; to re-check on v2's measured mix. Music only moved by a level number (allowed unattended).

## Round 7: the hook held one angle for 5 s
- **Gap**: v1's first 5 s were one slow push (first cut 3.8 s, the dunk never read); theirs cut 1-5 times in the first 5 s and show the strange action plainly.
- **Fix** (film.ts): three beats: he drags the boss to the bucket (0-1.7 s), the dunk from above with the boss's face and the stink (1.7-3.7 s), the stink hits the boss's face (3.7-5.0 s), then the hero's line.
- **Checked**: out/hook7.jpg (f20, f90, f160); reframed once (people cut off at the left).

## v2 (rounds 1-7), measured
| Measure | Theirs | v1 | v2 |
|---|---|---|---|
| Brightness | 0.43-0.45 | 0.594 | **0.442** |
| Blacks | 0.14-0.15 | 0.118 | 0.078 |
| Saturation | 0.36-0.46 | 0.232 | 0.477 |
| Warmth | +0.07 to +0.13 | +0.035 | -0.001 |
| Light frames | 2-4% | 43.8% | 1.6% |
| Cuts a minute | 5.5-27.7 (median 15.7) | 21.5 | 23.4 |
| First cut / cuts in first 5 s | 0.9-3.8 s / 1-5 | 3.8 s / 1 | 1.7 s / 3 |
| Loudness | -14 | -14.0 | -14.0 |

## Round 8: blacks too deep, picture too cool
- **Gap**: v2 blacks 0.078 (theirs 0.14), warmth -0.001 (theirs +0.07 to +0.13).
- **Fix**: TRIM lift 1.6, gamma 1.5 (to hold brightness), sat 1.3; +0.03 warm on every shot's grade (film.ts gradeOf).
- **Checked**: 9 stills: blacks 0.121, warmth 0.094, brightness 0.473 (stills read ~0.02-0.03 above the full measure).

## Rounds 9-11: framing found on v2's contact sheets
- 9: the two-rooms crane showed the cast tiny for 6 s: camera 3 m closer and lower. The ward shot drifted onto an empty wall: now holds the mothers and ends on the tally board.
- 10: the bucket shot opened on an empty doorway for 0.8 s: the hero is in frame from the first frame; camera eased back so his face isn't cut.
- 11: the dissection-room join flew through the partition wall: a plain cut (still 23 cuts/min, inside theirs).
- **Checked**: out/r9.jpg.

## v3 (rounds 8-11), measured
Brightness 0.458 (theirs 0.43-0.45), blacks 0.145 (0.14-0.15), saturation 0.407 (0.36-0.46), warmth +0.039 (+0.07 to
+0.13), light frames 1.6%, dark frames 7.0% (0.4-7%), 22.5 cuts/min, first cut 1.7 s, 3 cuts in the first 5 s. Sent to Khaled.

## Round 12: the turn shot showed an empty wall
- **Gap**: "jis kamre mein haath dhule, wahan maut ruk gayi" played over a wall and a chair; the mothers were out of frame.
- **Fix**: the camera starts on the first bed's mother laughing and travels to the tally board (now 2 marks).

## Round 13 and 15: the microscope shot
- **Gap**: 6.6 s on a dark desk; the man at the microscope never appeared; the candle blew out; 0.28 brightness.
- **Fix**: he stands behind the desk, the microscope beside him, the camera in front; candle down to 1.6; lighter blue walls;
  more fill; study gamma 0.72. **Checked**: f1320: 0.36.

## Round 14: warmth
- **Fix**: +0.06 warm on every grade (v3 measured +0.039).

## Round 15 (also): the dusk ward turned olive
- **Fix**: the ward's lamps at 4 (were 7), cooler lamp colour, a bluer evening fill; DUSK exposure 1.4.

## v4 (rounds 12-15), measured
Brightness 0.480, blacks 0.156, saturation 0.447, warmth +0.081 (now inside theirs), dark frames 1.2%, 25.3 cuts/min.
Effect candidates 8.4 a minute: below theirs (17.5-31.4).

## Round 16: effects buried under the bed
- **Gap**: 8.4 effect candidates a minute (theirs 17.5-31.4) since the bed came up in round 6.
- **Fix** (sound.py): every effect +6 dB (FX = 2.0). Effects only; the voice and the music untouched. mix_r6.wav kept.
- **Checked**: v4 remixed (teardown/ours_v4b): 25.3 a minute, loudness -14.0 LUFS, true peak -1.3 dBTP.

## Round 17: brightness a touch high
- **Gap**: 0.480 (theirs 0.43-0.45). **Fix**: TRIM gamma 1.6 (was 1.5). Checked on v5.

## Scores now (Claude scored it, v4/v5; keep pile against their videos, yours pile against PILES.md)
| Look | Motion | Edit pace | Captions | Sound | Story |
|---|---|---|---|---|---|
| 7 | 6 | 8 | 8.5 | 6.5 | 8 |
Open gaps: no motion blur (quality 0 renders: a quality-1 final takes 2-3 h on this machine); sets are simpler and
flatter than theirs (painted 3D rocks, depth of field everywhere); characters move less (no squash on every beat); the
music bed is our plain synth pad, not a produced track.

## For you to judge (by ear and eye)
- The voice: in several lines "maut" comes out close to "mod/mut" (Whisper heard it that way); line 8 starts "Pat" not
  "Par". A re-take of those lines with the cloned voice is free; only you can say if it's needed.
- The music bed (our audio-kit synth, "hopeful", 96 bpm) about 20 dB under the voice: listen against their videos.
- Effects are +6 dB since round 16: check none jump out.
- The facts and the post caption (name Ignaz Semmelweis, Vienna, 1847 there, not in the voiceover).

## v5 (rounds 16-17), measured: the current film
| Measure | Theirs | v1 | v5 |
|---|---|---|---|
| Brightness | 0.43-0.45 | 0.594 | 0.467 |
| Blacks | 0.14-0.15 | 0.118 | 0.150 |
| Saturation | 0.36-0.46 | 0.232 | 0.456 |
| Warmth | +0.07 to +0.13 | +0.035 | +0.076 |
| Cuts a minute | 5.5-27.7 | 21.5 | 23.4 |
| Captions | 1 word, ~0.37 s, y 70% | same | 1 word, 0.30 s, y 70.6% |
| Effects a minute | 17.5-31.4 | 18.7 | 25.3 |
| Loudness | -14 LUFS | -14.0 | -14.0 |
