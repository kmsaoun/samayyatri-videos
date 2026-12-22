# Sachchi Kahaani #19 · Band Dabba (the pressure cooker)

Trial day 1 of 3 after #18 with the NoCodeHack **animation-engine** (Khaled, 21 Dec 2026: "3 days trial").
Same method as sk18: eight story beats, voice first, picture on the word times, stills before renders,
draft render, then the clean 1080p render with 2 motion-blur samples, engine sound mix, our caption burn,
loop + pop-up.

## Story ranking (scored /70: hook, clarity, emotion, visual, India relevance, comments, fact safety)
| Story | Hook | Clarity | Emotion | Visual | India | Comments | Facts | /70 |
|---|---|---|---|---|---|---|---|---|
| **Pressure cooker (bones locked in an iron pot, soft as cheese, 1679-82)** | 9 | 9 | 7 | 9 | 10 | 9 | 8 | **61** |
| Windshield wiper (woman in a snowy tram, "no commercial value", 1903) | 8 | 9 | 7 | 9 | 8 | 7 | 9 | 57 |
| Velcro (burrs on a dog after an Alpine hunt) | 8 | 8 | 6 | 8 | 7 | 6 | 7 | 50 |
| Cat's-eye road studs (fog, headlights, cat's eyes) | 7 | 7 | 6 | 8 | 8 | 6 | 6 | 48 |
| Earmuffs (boy's ears freeze while skating) | 8 | 9 | 7 | 9 | 5 | 6 | 9 | 53 |
| Snowflake photographer mocked by farmers | 7 | 7 | 7 | 9 | 5 | 6 | 9 | 50 |
| Safety match (scraped stirring stick) | 7 | 8 | 5 | 7 | 8 | 6 | 7 | 48 |
| Tea bag (silk sample bags dunked) | 6 | 8 | 4 | 6 | 9 | 7 | 7 | 47 |
| Seed drill (Jethro Tull) | 5 | 6 | 5 | 6 | 7 | 5 | 7 | 41 |
| Penicillin (mould on a dish) | 7 | 7 | 6 | 6 | 7 | 6 | 9 | 48 |
Chosen: the pressure cooker - a whistle every Indian kitchen knows, a workshop/town/dinner world the engine fits,
and a "wait, what?" with an everyday Indian picture (dal won't cook on a mountain).

## Scripts
- **A (used):** opens on the man locking bones in the pot ("ye paneer jaisi naram ho jaayengi!"); friend's joke
  "haddi ka halwa"; rival = the town's big cook with the biggest fire and pot, crowd picks him; the pot whistles,
  people run; the weight on the lid (safety valve); the dinner: the cook's bone breaks a guest's tooth, the locked
  pot's bones are soft as paneer with little coal; "Ruko, kya?" -> dal on a mountain; closed pot = steam trapped,
  pressure up, water above 100 degrees; 110 million cookers sold by one company; every whistle = his pot. 209 words,
  15 lines. Clarity 9/10.
- **B:** windshield wiper: a woman in a snowy tram sketches a rubber arm while the driver leans out wiping by hand;
  rival = the firm that says "no commercial value"; disaster = a driver with his head out of the window in a
  blizzard; "wait, what?" = a floor squeegee (pochha wiper). Clarity 8/10, but no big modern number and she never
  profits, so the payoff is weaker. A wins.

## Facts (checked 22 Dec 2026)
- Denis Papin invented the "steam digester", a pressure cooker with a safety valve, and showed it to the Royal
  Society in 1679 (Wikipedia "Denis Papin"; MacTutor St Andrews).
- His 1681 book: "A new digester or engine for softening bones" (MacTutor).
- 12 April 1682, John Evelyn's diary of the supper cooked in it: "the hardest bones of beef itself, and mutton, were
  made as soft as cheese ... with less than eight ounces of coals" (Amusing Planet, quoting Evelyn's diary).
- The valve: a weighted lever over a hole; when the pressure is too high the weight lifts and steam escapes
  (Amusing Planet; MacTutor).
- He died a pauper; his burial place was lost for 303 years (Wikipedia). Not used in the voice.
- Hawkins (India) "has sold over 110 million pressure cookers worldwide" (Wikipedia "Hawkins Cookers") = 11 crore.
- Water boils at a lower temperature on a mountain (less air pressure), so dal cooks slowly; a closed cooker raises
  the pressure so water boils at about 120 degrees C (standard physics; HyperPhysics "Pressure cooker";
  Wikipedia "High-altitude cooking").
- **Dramatised:** the laughing friend and the "haddi ka halwa" line, the town's big cook as a single rival, the crowd
  siding with him, people running from the hissing pot, the cook serving at the same dinner and the guest's tooth.
  The 1682 supper and the soft bones with little coal are documented. No names in the voiceover.

## Voice
- Gemini `gemini-3.8-flash-tts`, voice Achird, first key, one request, on Khaled's PC. Raw 69.1 s.
- Whisper (faster-whisper medium, hi) missed "Ruko, kya?"; re-ran that 1.8 s stretch alone and merged.
- 19 pauses over 0.4 s shortened to 0.3 s (3.9 s removed) -> 65.0 s, 209 words, ~193 wpm. No speed-up.
- Word times aligned to the script with character-level difflib.

## Cast (engine presets)
Hero = "swept" in a brown coat (sk18's hero was "gunner"), friend = "scarf", rival cook = "baker" (chef hat),
guests at the dinner = "mayor" (bites the bone), "bowler", "owner", "brim", street woman = "knit" (green),
modern mother = "curl" (pink and gold), crowd = flat, driver, waiter, guest, fur. 14 different people.

## Shots
37 shots on the word times; 3 in the first 5 s; punch-in on a key word in nearly every shot.
Sets: the workshop (brick stove, iron pot with brass lid, screw clamp and the weighted lever valve), the snowy
street with the cook's giant cauldron and fire, the candle-lit dinner hall, a white explainer room (snowy mountain
with a tiny pot and a low thermometer, the closed pot with steam racing inside, 100°C vs 120°C thermometers),
a shop wall of cookers under "110 MILLION SOLD", a modern kitchen where the cooker whistles. The last shot goes
back to the workshop and lands on the opening frame for the loop.

## Rounds
1. Stills v1 (one per shot): the era shot's pot stood inside a house (camera inside the walls), the crowd blocked
   the rival in his first shot and in the big-fire shot, the runners left the frame at once (walk direction),
   the hero was outside the "run" frame, the soft-bones shot was too dark (night light), the "110 MILLION SOLD"
   sign was cut, the mother was at the frame edge.
2. Stills v2: moved the woman's pot into the open street, crowd to the sides, runners start behind the stove,
   hall light dusk instead of night, wider sign and kitchen shots, the lid after opening goes behind the pot,
   the bitten bone held in front of the mouth, hero added to the "Ruko, kya?" lab shot, opening frame raised so
   the bones show above the pot. Loop checked: last frame = first frame.
3. Draft render (540p, whole film, resumable segments; an idle stop killed the engine's own one-piece draft at
   frame ~900, so the draft was redone with seg_render): checked on a 1 fps sheet; only the soft-bones close-up
   needed a lower aim.
4. Final clean 1080p render, AE_SAMPLES=2, 14 segments (~1 h 35 min), engine sound mix, word captions burned,
   loop dissolve + pop-up, re-encoded to CRF 21 (95 MB -> 70 MB).

## Measured
| | Target | Draft (540p) | Final (1080p, YouTube file) |
|---|---|---|---|
| Length | ~60-65 s | 66.2 s | 66.2 s |
| Voice pace | 208-229 wpm | 193 wpm (no speed-up) | 193 wpm |
| Brightness | 0.43-0.45 | 0.422 | 0.420 |
| Blacks | 0.14-0.15 | 0.058 | 0.058 (the engine's ink outline) |
| Saturation | 0.36-0.46 | 0.484 | 0.483 |
| Warmth | +0.07 to +0.13 | +0.122 | +0.122 |
| Cuts | a new framing every 1.3-2 s, 3 in first 5 s | 32.6/min, 3 in first 5 s | same |
| Loudness | -14 LUFS | -14.3 LUFS | -14.3 LUFS, -1.9 dBTP |
| Loop | last frame = first frame | - | difference 2.6 / 255 |
| Pop-up | 45-55 % | - | 29.8 s (45 %), on the dinner-hall shot |
Left as the engine grades it (Khaled asked for the engine's look).

## For Khaled to judge
- The voice at 193 wpm and the line "aur daant pakad liya!" (a comic beat).
- The explainer room is plain white again; the mountain is a simple snowy cone with a tiny pot.
- 37 shots (32.6 cuts/min) - a little faster than sk18.

## English version (en08, same clean picture)
- Gemini English voice (Achird), one request, 68.7 s raw. Each English line placed at its Hindi line's start;
  lines 0, 1, 5, 8, 9, 10 sped up 1.01-1.11x; line 4 needed 1.18x, capped at 1.15x - its last 0.07 s runs into
  the silent gap before line 5 (no overlap heard), so it was not regenerated.
- Same engine music and effects (engine.audio.mix with the English voice), English word captions, same loop
  and pop-up.

## Published
- Hindi: YouTube + Instagram scheduled in Buffer for 22 Dec 2026 15:00 Copenhagen, title
  "Band dabbe se bana Pressure Cooker | Sachchi Kahaani", caption
  "Sab hanse… aaj har ghar mein bajti hai uski seeti 🍲😳" + 3 hashtags, thumbnail at 5.0 s (hero close-up).
- English: en08 "He Locked Bones in a Pot… and Invented the Pressure Cooker" on branch english-shorts (status ready,
  Muse AI posts it).
