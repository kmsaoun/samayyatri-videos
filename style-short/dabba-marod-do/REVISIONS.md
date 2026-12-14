# Dabba Marod Do (Sachchi Kahaani #13): revision log

Story: in the summer of 1899 a man in a small bicycle shop squeezes the long, empty cardboard box an inner tube came
in, and the box twists. He sees a way to twist a flying machine's cloth wings so it can lean and turn instead of being
flipped by the wind. In December 1903 he and his brother fly 12 seconds on the sand by the sea; the local papers
won't print it ("Why do we print such tripe?"), and for years people call them liars. In August 1908 he flies
banking circles before a big crowd at Le Mans, France, and a French flier says "Nous sommes battus" (we are beaten).
Today every airliner's ailerons do the same job. No names in the voiceover (Wilbur and Orville Wright stay in this log).
Built with the samay-yatri-3d-short skill from `style-short/ek-gilaas-bacteria` (the new bean cast), with the
Chaand Wali Rocket film's machinery (`film.ts` joins, looks, shutter) and its newer `subbtn.py`, `compose.sh`,
`sound.py`; film code in `src/films/dabba/`.

## Story ranking (from the 12 Dec draft, pipeline/drafts/sk13_dabba_marod_do.md; /70)
| # | Story | Score |
|---|---|---|
| 1 | **Wright brothers: the twisted inner-tube box -> wing warping; ignored, called liars -> Le Mans 1908 "we are beaten"** | **61** |
| 2 | Fulton's steamboat, "Fulton's Folly" | 55 |
| 3 | Bessemer blows cold air into molten iron | 53 |
| 4 | John Snow and the Broad Street pump handle (too close to #4/#6) | 52 |
| 5 | Jenner's cowpox cartoons (medicine again) | 50 |
| 6-10 | Cat's eyes 44, Harrison's sea clock 43, Post-it 42, Franklin's lightning rod 40, Dashrath Manjhi 39 | |

## Script
Used exactly as written in the draft (Khaled, 13 Dec: "Use that script as it is"): 198 words, 17 lines, Devanagari
for the voice and a Roman line for the captions, word counts equal line by line (checked again).

## Facts (from the draft, checked 12 Dec 2026)
- 1899, the shop: Wilbur twisted the pasteboard box of an inner tube while talking to a customer; squeezing opposite
  corners twisted it, the idea for warping biplane wings; a 5-foot biplane kite in July 1899 (wright-brothers.org,
  NPS "Road to the First Flight").
- They watched buzzards change the angle of their wing tips (wright-brothers.org); "cheel" stands in for the buzzard.
- First powered flight, 17 December 1903, about 12 seconds, on the sand at Kitty Hawk by the sea (NPS).
- Dayton papers ignored them; Dayton Journal editor Frank Tunison: "Why do we print such tripe?" (Fred C. Kelly,
  Harper's 1955, on wright-brothers.org); Scientific American, 13 Jan 1905: "The Wright Aeroplane and its Fabled
  Performance".
- Le Mans, August 1908: Wilbur's banking turns; Léon Delagrange: "Nous sommes battus" (historicwings.com).
- Ailerons are the descendant of wing warping (NPS: "the forerunner of ailerons").
- Dramatised (not documented): the shop laughing (line 2); "Isse insaan udega!"; line 13 gives "we are beaten" to
  the French fliers as a group (documented from one); line 10's remark was said in the newsroom, not to his face. On
  screen also: the letter "HUM UDE! 12 SECOND HAWA MEIN" tossed in a basket and the front page "BAAZAAR MEIN ANDE
  SASTE" stand for "the papers didn't print it"; the paper's name "AKHBAAR" is invented; the 1890s hang glider and
  its pilot are generic (several gliders of the time crashed); the shop sign "CYCLES · REPAIR" and the joke sign
  "ANDAR UDNA MANA HAI!" are ours.

## Voice
Gemini TTS (gemini-3.8-flash-tts, voice Achird) from Khaled's PC, first key, one request; style "native Hindi
speaker, Indian male storyteller, lively and expressive like a fun YouTube Short, short natural pauses, no long gaps".
Take 68.8 s; 13 pauses over 0.4 s shortened to 0.3 s (3.4 s removed), no other cuts (no stray sounds found: the only
loud "gaps" between Whisper's words were drawn-out words); no speed-up. Whisper medium heard every line (spelling
only). Word times: Whisper words matched to the script by letters (difflib), 196 of 198 matched, 2 interpolated
("वो", "ही"). 198 words in 65.4 s: about 182 words a minute, under the reference's 208-229 (Gemini reads slower;
no speed-up per Khaled's rule).

## Cast and costumes (bean look, 1899-1908)
Every character `bean: true` (FACES.md "THE STANDARD LOOK"). Nine people, no two alike:
- Hero (Wilbur stand-in): tall, a green shirt (not coral), a brown flat cap.
- Brother: shorter, brown, a bowler, a big walrus mustache, a black bow tie.
- Customers: a round man in mustard with a straw boater, a handlebar mustache and braces; a woman in magenta with
  Gibson-girl hair and gold earrings; an old bald man in blue with a white beard, round glasses and wrinkles.
- The 1890s glider pilot: orange, spiky hair, round goggles. The editor: grey, a green eyeshade, a handlebar
  mustache, a name tag. French fliers: a blue jacket, leather cap, goggles, mustache, belt; a dark jacket, a red cap,
  a goatee.
- New in the world: a twisting cardboard box and a 1900s flyer whose cloth wings warp (`warp()` in world.ts), a hang
  glider, kites with turning wing tips, bicycles, a Le Mans grandstand with a crowd and tricolour flags, an airliner
  wing with a moving aileron.

## Faces per line
1 smug, determined, proud, excited · 2 laugh (three customers), embarrassed · 3 happy · 4 determined, scared ·
5 worried, scared, shock · 6 thinking, surprised · 7 thinking, excited · 8 determined, happy · 9 excited,
suspicious, disgusted · 10 smirk, laugh · 11 laugh, smirk, sad, tired · 12 suspicious, smirk, surprised, confused,
shock · 13 shock, sad · 17 proud, happy. 20 different faces.

## Version 0 (stills, 3 rounds): fixed before the first full render
- The box covered the hero's mouth in the close-ups: held lower (0.6 of his height) and nearer him; on "Isse insaan
  udega!" he lifts it over his head.
- The twist close-up showed only the box and half a face: pulled back. The laughing customers stood outside the
  narrow 9:16 frame: moved into depth (in front and behind him), lens wider.
- The kites were invisible: placed twice over the dunes' offset (world position inside the dunes group); fixed.
- The kite model on the bench read as a bed frame: raised on a stand and tilted.
- The brothers, the French fliers and the board's machine were cut at the edges: reframed; the board's machine 9 m
  -> 6.4 m wide, labels moved in.

## v1, measured (out/m1, the YouTube file with the pop-up; scripts/measure_lite.py, a light stand-in for
reverse-video's measure.py, whose venv isn't in this workspace)
Brightness 0.540 (theirs 0.43-0.45), blacks 0.107 (0.14-0.15), saturation 0.447 (0.36-0.46), warmth +0.167
(+0.07-0.13), 23.5 cuts/min, 3 shots in the first 5 s, -14.1 LUFS, true peak -0.8.

## Round 1: too bright, blacks too deep, too warm
- **Fix**: trim gamma 2.15 -> 2.95, lift 0.95 -> 1.7, the film's warm push +0.13 -> +0.09; the dunes gamma 1.8
  (the sand read 0.59), the board gamma 1.6 (0.62), the airliner sky deeper blue with sat 1.45 (the white wing read
  0.75 with saturation 0.10); loudnorm true peak -1.5.
- **Checked**: 16 stills: brightness 0.445, blacks 0.157, saturation 0.455, warmth +0.104. v1's stills read the same
  as its frames (0.534 against 0.531).

## v2 (round 1), measured (out/final)
| Measure | Theirs | v1 | v2 |
|---|---|---|---|
| Length | ~65 s | 66.4 | 66.4 |
| Brightness | 0.43-0.45 | 0.540 | 0.439 |
| Blacks | 0.14-0.15 | 0.107 | 0.141 |
| Saturation | 0.36-0.46 | 0.447 | 0.473 |
| Warmth | +0.07 to +0.13 | +0.167 | +0.085 |
| Cuts/min, shots in first 5 s | 5.5-28, 3 | 23.5, 3 | 23.5, 3 |
| Words a minute | 208-229 | 182 | 182 |
| Longest pause | < 0.4 s | 0.4 | 0.4 |
| Effect moments a minute | 17-31 | 34.3 | 34.3 |
| Loudness | -14 LUFS | -14.1 (peak -0.8) | -14.2 (peak -1.2 dBTP) |
Both renders at --quality 0 (one subframe): a --quality 1 render (motion blur) ran at 5% in 12 minutes, about four
hours, so it was stopped to make the 15:00 slot. One v2 attempt crashed at frame 617 (a process stopped by mistake)
and was rendered again from the start.

## Loop and pop-up
- The last 0.9 s dissolves to the opening frame (the hero with the box, the straw-hat customer and the woman beside
  him); first and last frame differ by 0.9 of 255 on the top 60%.
- SUBSCRIBE (YouTube, red) / FOLLOW (Instagram, blue) at 31.0 s (47%), over the machine on the sand: the top third
  is sky.

## Sound
Our own synth bed (audio_kit 'hopeful', 100 bpm, gain 1.6) under the voice, effects x2: creaks on the box and the
wings, the laugh, hammer on a rim, wind and gusts on the dunes, the crash in the sand, the kite's cry, steps, the
engine, typing, the paper into the basket, the crowd, engines passing, applause, pops on the labels, the jet's hum
and the aileron's whirr, a bell on the punch. The 13 Dec wish to try Openverse sounds with the Clipwing "Real SFX" and
Leonxlnx "Earshot" skills: neither skill is installed in this workspace and Openverse isn't on its network
allowlist, so this mix uses the kit as before.

## Look rules check (stills and frames from v1 at 3 per second)
Brown lines (the bean cast's #33221f, the sets' brown ink); everyone acts (sway, breath, blinks, a new face on the
key word, gestures easing in); every shot punches in over 0.25 s, creeps ~16% and punches again on its key word.

## Scores (Claude's)
Look 8, motion 7, edit pace 8, captions 8.5, sound 6.5, story 8.5, facts 9, costumes 8.5, cast variety 9.

## For you to judge
- The Gemini voice: first time on a Sachchi Kahaani; it reads slower (182 words a minute against 208-229).
- The box sits a little above the hero's hat when he lifts it on "udega!".
- Saturation 0.47 is just over the reference's 0.46 (the green shop, the blue sky).

## Published
- videos/sk13_dabba_marod_do_yt.mp4 and _ig.mp4 on main (commit 57bb138); Buffer, 14 Dec 2026 15:00 Copenhagen:
  YouTube Short "Usne gatte ka dabba marod diya... | Sachchi Kahaani" (Education), Instagram reel (shared to feed),
  both captioned "Sab ne jhoothaa kaha… ek dabbe ne aasmaan khol diya ✈️😳" + 3 hashtags; cover frame at 4.5 s
  (the box over his head). Uploaded to Buffer from the commit-SHA raw URLs.
