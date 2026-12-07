# Registan Mein Gaddhe (Sachchi Kahaani #7): revision log

Story: a farmer in Gourga, Yatenga province, Burkina Faso, digs bigger zaï pits in the dry season from about 1980,
fills them with manure, is called a madman, and over the years grows a forest on barren land ("the man who stopped
the desert"). No names in the voiceover (Yacouba Sawadogo goes in the post caption).
Built with the samay-yatri-3d-short skill from the Rassi Kaat Do project (film code in `src/films/desert/`).

## Story choice
Not used before and not close to any used story (rice mortar, water clock, bombers, hand-washing, lift brake,
bacteria drink). New place and continent (West Africa), farming instead of medicine/engineering. One strange,
visual action (digging holes in dead ground in the dry season and filling them with dung), mocked, proven by the rain,
explained in 3 visual steps (bowl catches rain / termites dig tunnels so water goes deep / seeds in the dung grow).
Runner-up considered: the Fosbury flop (jumping backwards over the bar, 1968), weaker on the 3-step picture.

## Script ranking
- **A (used, 9/10 for clarity)**: hook on the action plus a bold line ("Isi gaddhe se jungle ugega!"), village laughs,
  "Dekho" context (desert edge, hardly any rain, ground hard as stone, rain runs off, hunger), escalation (everyone
  waits for rain, he digs thousands of pits in the dry season, fills them with dung, nobody talks to him, "gobar mein
  kheti karega, paagal!"), turn (the rain: everyone's water runs away, every pit holds it, his field turns green,
  little trees come up, years later a forest), 3 steps, punch ("jise sab paagalpan keh rahe the... wahi gaddhe,
  registan ko rok rahe the").
- B (6/10): opened on context ("Afrika ke ek gaon mein saalon se baarish nahi hui thi...") and the forest first;
  no strange action in the hook, and the explanation came before the rain proved him right.
211 words, 16 lines; Devanagari and Roman word counts checked line by line (equal on every line).

## Facts (checked)
- Sahel drought roughly 1972-1984 (rainfall down about 30%), famine; he began around 1980 (some sources say the 1970s).
  Sources: Wikipedia "Yacouba Sawadogo"; UNEP Champions of the Earth 2020 profile; Salon (2006) "A tree grows in the
  Sahel"; NYT obituary reprinted by MyJoyOnline (Dec 2023); ECOticias (2026) summarising a 2017 termite study.
- What he changed in the traditional zaï: pits wider and deeper, filled with manure, dug in the dry season while
  others waited for rain (UNEP, NYT/MyJoyOnline, ECOticias).
- Mockery: "They said I was a crazy man"; "People wouldn't even speak to me" (his words, NYT obituary). This is what
  "Ab log usse baat bhi nahi karte the" rests on.
- How it works: the pits catch water; the manure draws termites whose tunnels break up the soil so water soaks in
  (Wikipedia, Salon; study: infiltration up 2-4x); seeds in the manure sprout (ECOticias, NYT); the soil stays moist for
  weeks after rain (NYT).
- Results: grain yields tripled; a forest of about 25-40 hectares with more than 60 species of trees and shrubs
  (sources differ on the size, so the script says only "ek poora jungle"). Right Livelihood Award 2018; UN Champions of
  the Earth 2020; documentary "The Man Who Stopped the Desert" (2010). Died 3 December 2023, aged 77.
- Dramatised (story, not documented): who laughed and when, the spoken lines, the neighbour's hoe bouncing, the
  single rain shower that proves him right (in reality the difference showed over seasons; in the 1990 drought "only
  the farmers who had used zaï got a reasonable harvest"), "kuch hafton mein" for the green field, the hungry-evening
  family.
- Left out on purpose: the later arson and land disputes (true, but they would break the 3-step shape).

## Voice
Cloned VoxCPM (openbmb/VoxCPM-Demo, reference vox_deep.wav), two takes a line, Whisper small picked the clearer
(scores 0.76-0.94), edges trimmed, inner pauses over 0.32 s closed to 0.24 s, 0.16 s between lines.
211 words in 64.9 s (195 wpm), no speed-up. Longest pause 0.30 s.

## Version 0 (stills): fixed before the first full render
- The hook's hero stood 5 m away and read tiny: camera in to 3.5-4 m. The hoe close-up showed legs and a pit but no
  hoe: pulled back to waist height.
- "Nobody talks to him": the villagers stood between the camera and the hero: hero walks in front of them now.
- The laughing villager's close-up cut off his head; the pit-filling close-up sat inside a pit's lip; a sapling crown
  sat on the lens; the green-field wide missed the hero; the forest wide had him tiny: all reframed.
- The dung read as the same brown as the empty pit: pits darker, dung lighter and taller.
- The runoff read as blue sticks: a translucent water sheet under the streaks.

## v1, measured (teardown/ours_v1)
Brightness 0.519 (theirs 0.43-0.45), blacks 0.178 (0.14-0.15), saturation 0.543 (0.36-0.46), warmth +0.124
(+0.07 to +0.13), 26.7 cuts/min, first cut 2.0 s, 3 cuts in the first 5 s, -14.3 LUFS.

## Round 1: the pits vanished in every close-up
- **Gap**: on the shots board the dung "plop" and the "every pit holds its water" close-ups showed bare cracked
  ground: the instanced pits' bounding sphere was cached while none were dug, so three.js culled them.
- **Fix**: frustum culling off for every instanced set (pits, dung, water, millet, trees, stalks).
- **Checked**: 13 stills (out/s2.jpg): pits, dung and water in every field shot.
## Round 2: too bright, too strong
- **Fix**: TRIM gamma 1.75 (was 1.6), lift 1.5, sat 0.8 (was 1.2); warm extra +0.03 (the desert is warm already).
- **Checked**: stills at gamma 1.85 / lift 1.3 / sat 0.9 read 0.435 brightness but blacks 0.09: settled between.
## Round 3: a 0.17 s "shot"
- **Gap**: the villagers' snap zoom right after a cut measured as its own 0.17 s shot. **Fix**: a plain push there.

## v2 (rounds 1-3), measured (teardown/ours_v2)
Brightness 0.486, blacks 0.142, saturation 0.433, warmth +0.082, 26.7 cuts/min, 3 cuts in the first 5 s.
Shots board: pits, dung and water now in every field shot. Loop check: first and last frame matched except the sky,
whose clouds had drifted.

## Round 4: still a little bright; the loop's clouds; a sapling on the lens
- **Fix**: TRIM gamma 1.95, lift 1.62 (blacks held); the sky's cloud clock resets in the loop shot; the sapling
  close-up looks down a column with no trees in it.
- **Checked**: 8 stills 0.433 / blacks 0.141 against the same frames of v2 at 0.45 / 0.127.

## v3 (round 4), measured (teardown/ours_v3, the YouTube file with the pop-up)
| Measure | Theirs | v1 | v2 | v3 |
|---|---|---|---|---|
| Length | ~65 s | 65.2 | 65.2 | 65.2 |
| Brightness | 0.43-0.45 | 0.519 | 0.486 | 0.464 |
| Blacks | 0.14-0.15 | 0.178 | 0.142 | 0.140 |
| Saturation | 0.36-0.46 | 0.543 | 0.433 | 0.437 |
| Warmth | +0.07 to +0.13 | +0.124 | +0.082 | +0.077 |
| Cuts/min, cuts in first 5 s | 5.5-28, 1-5 | 26.7, 3 | 26.7, 3 | 27.6, 3 |
| Words a minute (whole film) | 208-229 talking | 195 | 195 | 195 |
| Longest pause | < 0.4 s | 0.30 | 0.30 | 0.30 |
| Effects placed (audio_kit events) | 17-31 candidates/min | ~55 events/min scheduled (many are soft ticks/drips; stems not measured: demucs needs torch, not installable here) | | |
| Loudness | -14 LUFS | -14.3 | -14.3 | -14.3 |
(v3's extra cut is the pop-up button appearing; the 0.23 s "shot" is the snap zoom on the dung landing.)

## Round 5 (after v3): the hero on the frame's edge in the rain
- **Gap**: in "Phir baarish aayi" the hero stood half out of frame on the left.
- **Fix**: camera re-aimed; frames 935-985 re-rendered and spliced into v3 (re-encoded), checked on 3 frames.

## Loop and pop-up
- The last 0.9 s dissolves to the opening frame (same camera, hero at the hook pit, no pits dug, same sky):
  first vs last frame mean difference 5 (of 255) on the picture above the caption (the caption word differs).
- SUBSCRIBE (YouTube) / FOLLOW (Instagram) pop-up at 31.6 s (48%), over the rain clouds, top third clear.

## Scores (Claude's)
Look 7.5, motion 6.5, edit pace 8, captions 8.5, sound 6.5, story 9 (clear 3-step ending), facts 9.

## For you to judge
- Voice line 4 ("Khet sookh gaye, aur ghar ghar mein bhookh thi") scored lowest with Whisper (0.76), line 5 next (0.79): listen.
- Brightness is 0.46, a touch over theirs (0.43-0.45); the desert sky is bright by nature.
- The single rain shower is a story shortcut (in reality the difference showed over seasons); it's in the dramatised list.
- Music and effects at the same levels as Rassi Kaat Do.
