# Sachchi Kahaani #18 · Hawa Wali Machhli (frozen food)

First episode made with the NoCodeHack **animation-engine** (github.com/nocodehack/animation-engine), on Khaled's request
(21 Dec 2026: "Generate our next video using this skill", "follow his story instructions too, the way it gets viral").
Tonight's 03:49 daily run was paused once so this video takes the #18 slot; the daily task goes back on afterwards.

## What we took from the engine's skill
- **Eight story beats** (prompts/storytelling.md): crazy-but-smart action in the first seconds, "you see" + stakes,
  a doubter with a joke line, a rival who looks smarter and the crowd picks him, escalation, the disaster hits the rival
  on screen, "wait, what?" with an everyday analogy, and a last line that calls back to the start.
- **Voice first, picture follows the word times** (words.json drives every cut, punch and action).
- **Contact sheets of stills before any full render**, then a draft render, then the full-quality render.
- **Its 3D toon cast** (bean bodies, white heads, ink outline, rim light) and its sets (snow, pines, houses, lanterns),
  its synthesized sound effects and music bed mastered to about -14 LUFS, and its word-time captions.
- Not used: ElevenLabs (we keep the Gemini voice, Khaled's rule) and the 4K "final" quality (too slow without a GPU).

## Setup notes (cloud workspace, no GPU)
- `python3 -m venv --system-site-packages .venv`, `pip install moderngl python-dotenv imageio-ffmpeg`.
- The engine asks for an X display; headless needs the EGL backend. Local patch in `engine/__main__.py` and
  `engine/renderer/__init__.py`: `create_standalone_context(require=330, backend='egl')` when `AE_EGL=1`.
  Renders on Mesa llvmpipe: ~1.3 s per frame at 540x960 (draft), about 4x that at 1080x1920.

## Story ranking
| Story | Hook | Clarity | Emotion | Visual | India | Comments | Facts | /70 |
|---|---|---|---|---|---|---|---|---|
| **Frozen food (fish frozen in the Arctic wind)** | 9 | 9 | 8 | 10 | 8 | 8 | 9 | **61** |
| Earmuffs (boy's ears freeze while skating) | 8 | 9 | 7 | 9 | 5 | 6 | 9 | 53 |
| Snowflake photographer mocked by farmers | 7 | 7 | 7 | 9 | 5 | 6 | 9 | 50 |
Chosen because it fits the engine's snowy world and its everyday payoff (frozen peas, chips and fish in every fridge).

## Scripts
- **A (used):** opens on the man leaving a fresh fish in the wind; rival = the city cold-storage owner with big machines;
  "wait, what?" explained with a bottle forgotten in the freezer. 207 words, 15 lines. Clarity 9/10.
- **B:** opens on "This man froze fish slower than a machine... no, faster"; explanation by ice-cube trays. Clarity 7/10
  (the hook needs a second listen). A wins.

## Facts (checked 21 Dec 2026)
- Clarence Birdseye was in Labrador 1912-1915; the Inuit showed him fish freezing almost instantly at about -40 °C,
  and it tasted fresh when cooked (Wikipedia; NPR 2012; Smithsonian).
- Frozen fish sold in cities then was poor and mushy because it was frozen slowly (Wikipedia; Supermarket News).
- His first company, Birdseye Seafoods (1922), went bankrupt about two years later (Austin Chronicle, 2012).
- 1929: his company and patents were sold to Postum and Goldman Sachs for $22 million (Wikipedia; Encyclopedia.com;
  some sources say $23.5 million).
- Slow freezing makes large ice crystals that damage the flesh; quick freezing makes small ones (The Hustle; NPR).
- Global frozen food market about USD 325 billion in 2025 (Fortune Business Insights; other reports go up to USD 530 billion)
  = about ₹27 lakh crore at ~₹84/$ (we used the lowest estimate).
- **Dramatised:** the line "Yahan ke log aise hi karte hain, ye mahino tak taazi rahegi", the laughing friend, the single
  cold-storage owner as the rival (stands for the slow-freezing trade of the time), the crate scene, "Pagal tha".
  The voice credits the locals' method ("yahan ke log aise hi karte hain"). No names in the voiceover.

## Voice
- Gemini `gemini-3.8-flash-tts`, voice Achird, first key, one request, on Khaled's PC. Raw 67.4 s.
- Whisper (faster-whisper medium) skipped 13-25 s on the first pass; re-ran those two parts separately and merged.
- 8 pauses over 0.4 s shortened to 0.3 s (1.48 s removed) -> 65.9 s, 207 words, ~189 wpm. No speed-up.
  No stray sounds found. Word times aligned to the script with character-level difflib.

## Cast (engine presets)
Hero = "gunner" (fur hat, red scarf, green coat), friend = "fur" (purple coat), locals = "guest" and "knit",
rival = "owner" (black suit, pocket watch), buyer = "bowler", market lady = "swept", crowd = baker, brim, flat, driver,
curl, waiter. 13 different people.

## Shots
35 shots on the word times; 3 in the first 5 s; punch-in on a key word in almost every shot.
Sets: frozen lake (hole in the ice, pines, drying rack), city market and the COLD STORAGE hall with brass machines,
a workshop, a white explainer room (fish slice with big spikes vs tiny crystals, a bottle bursting), the SOLD sign,
shop shelves with the 27 LAKH CRORE sign. The last shot pulls back into the opening frame for the loop.

## Rounds
1. Stills v1: every camera far too close (the engine's people are ~3.5 units tall). Rewrote all framings with a
   frame-a-point helper (aim height, distance, side angle).
2. Stills v2: fish too dark (navy material) -> grey-blue with cream belly, 1.5x bigger; crowd hid the rival -> moved;
   hero close-up was on the back of his hat -> camera in front; market camera inside a house -> moved.
3. Stills v3: portrait frames are narrow (explainer table and slice cut) -> wider lenses; the $22,000,000 sign read
   mirrored from behind -> moved the deal scene to the sign's front; signs made narrower.
4. Draft render (540p, whole film): checked on a 1 fps sheet -> the house shop signs showed our label texts
   (SOLD...), a passer-by blocked the market shot, the seller covered the fish -> fixed.
5. The 1080p render with the engine's 5 motion-blur samples would take ~4.5 h on CPU; rendered with 2 samples in
   150-frame segments (an idle stop killed the first attempt at frame 780), joined, engine sound mix added.

## Measured (final 1080p, YouTube file)
| | Target | Result |
|---|---|---|
| Length | ~55-65 s | 66.9 s |
| Voice pace | 208-229 wpm | 189 wpm (no speed-up) |
| Brightness | 0.43-0.45 | 0.464 |
| Blacks | 0.14-0.15 | 0.094 (the engine's dark ink outline) |
| Saturation | 0.36-0.46 (3D) / 0.50-0.58 (cartoon) | 0.511 |
| Warmth | +0.07 to +0.13 | +0.084 |
| Cuts | 5.5-28 /min, 3 in first 5 s | 29.6/min, 3 in first 5 s |
| Loudness | -14 LUFS | -14.5 LUFS, -2.2 dBTP |
| Loop | last frame = first frame | difference 2.6 / 255 |
| Pop-up | 45-55 % | 30.0 s (45 %) |
Left as the engine grades it: Khaled asked to use this engine's look; blacks are low because of its ink lines.

## For Khaled to judge
- The engine's look vs our 3D bean style; the explainer room is plain white.
- Voice pace (189 wpm) and the line "poori machhli paani paani".
- Less motion blur than the engine's default (2 samples instead of 5).

## Published
YouTube + Instagram, 21 Dec 2026 15:00 Copenhagen, title "Ek jami machhli se bana Frozen Food | Sachchi Kahaani".
