# Rassi Kaat Do: revision log

Sachchi Kahaani #5 in the Ricks-Clips style, built with the samay-yatri-3d-short skill from the Haath Dho project.
Story: the elevator safety brake (New York Crystal Palace fair, 1854). No names in the voiceover (Elisha Otis goes in the caption).

## Script
- A (used, 9/10 for clarity): hook on the strange action ("Kulhaadi uthao, meri rassi kaat do!"), crowd calls him mad,
  "Dekho" context (old hoists fell when the rope broke, so people took stairs and buildings stayed short), nobody buys,
  "maut ka jhoola", money runs out, the fair, the cut, two fingers and it stops, "Sab theek hai, bhaiyon!", 3 steps
  (bent wagon spring on top / rope keeps it bent / rope cut: it snaps straight, ends lock into the teeth), punch.
- B (6/10): opened on context ("ek zamaane mein lift mein chadhna maut se khelna tha"): no strange action in the hook.
Facts checked: before the brake, a falling hoist fell; sales slow until the 1854 New York fair; he rode the platform
up and had the rope cut; it dropped a few inches and held; the device was a wagon spring whose ends locked into
saw-toothed rails. Dramatised: who laughed, the shop scene, every spoken line ("All safe, gentlemen" became "Sab theek
hai, bhaiyon!"), the warehouse fall (an illustration, no one hurt on screen).
190 words, 16 lines. Voice: cloned VoxCPM, best of two takes (Whisper 0.77-0.97), 59.7 s, ~191 wpm, no stretching.

## Version 0 (stills only): fixed before the first full render
- The hook's platform was empty (the hero wasn't placed): he's on it now, the crowd's heads in frame below.
- The crowd stood wider than the 9:16 frame: packed into 3.8 m.
- The warehouse worker was tiny and far, the room 0.19 dark: camera in close, more fill, gamma 0.65.
- The pulley filled every explainer shot: tower raised to 14 m.
- The axe man stood behind a brace: moved in front.
- The city ending sat inside a tower, and its windows vanished (metre UVs): camera 60 m back, windows on default UVs.

## v1, measured (teardown/ours_v1)
Brightness 0.440 (theirs 0.43-0.45), blacks 0.151, saturation 0.494 (0.36-0.46), warmth +0.015 (+0.07-0.13),
20 cuts/min, first cut 3.3 s with 1 cut in the first 5 s, 27 effect candidates/min, -14.2 LUFS.

## Round 1: the axe man's shot vanished
- **Gap**: shot 2 of the hook never showed: the line's word indexes were one word early, and the join swallowed it.
- **Fix**: indexes checked word by word; no join in the hook: three cuts in 5 s again.
## Round 2: the explainer pushed into the post
- **Gap**: the last 11.5 s measured as one shot: the camera's push to the spring's end went inside the tower post.
- **Fix**: the push ends in front of the post, looking back at the tooth.
## Round 3: colour
- **Fix**: TRIM sat 1.2 (was 1.3), +0.09 warm (was +0.06). Stills: sat 0.447, warmth +0.062.
## Round 4: the warehouse held 8.7 s on a brick wall
- **Fix**: two shots: the worker high on one rope with his crates, then a low angle as it snaps and falls into dust.
- **Checked**: out/r1.jpg.

## v2 (rounds 1-4), measured
| Measure | Theirs | v1 | v2 |
|---|---|---|---|
| Brightness | 0.43-0.45 | 0.440 | 0.468 |
| Blacks | 0.14-0.15 | 0.151 | 0.161 |
| Saturation | 0.36-0.46 | 0.494 | 0.466 |
| Warmth | +0.07 to +0.13 | +0.015 | +0.058 |
| Cuts/min, cuts in first 5 s | 5.5-27.7, 1-5 | 20.0, 1 | 25.0, 3 |
| Effects/min | 17.5-31.4 | 27 | 27 |
| Loudness | -14 | -14.2 | -14.2 |
Scores (Claude's): look 7, motion 6, edit pace 8, captions 8.5, sound 6.5, story 8.5.
Open: the fair's glass walls make 15% light frames (theirs 2-4%); the street-stairs shot reads weakly; no motion blur.

## For you to judge
- The voice in line 10 ("Kulhaadi chali. Rassi kati.") scored lowest (0.77): listen to it.
- Music and effects: same levels as Haath Dho.
