# Sachchi Kahaani #16 Pighli Chocolate (the microwave oven) - cartoon test 3 of 3

Made by the daily task on 17 Dec 2026. Same picture for Hindi (Samay Yatri) and English (en05).
Kit: blender-shorts cartoon kit, drawn without Blender, built from #15 Galti Ka Gond (itself from en03 Popsicle).

## Story (the Popsicle pattern)
Mistake in line 1 (an engineer stands next to a radar machine with a chocolate bar in his pocket; it melts) -> by chance
(he is curious, not angry) -> discovery (corn kernels pop into popcorn all over the lab; an egg bursts in a colleague's
face; the waves go into a metal box and food heats up) -> years later a business (patent, the first microwave) -> setback
(nearly six feet tall, over 300 kilos, 5,000 dollars; nobody can keep one at home, it doesn't sell) -> 20 years later a
small one reaches every home -> the huge number (over 15 billion dollars of microwaves sold a year) -> the irony (the
engineer got 2 dollars) -> last line ties back to the mistake ("all because of one melted chocolate bar").
No names in the voiceover; names (Percy Spencer, Raytheon, Amana Radarange) only in the English description.

## Scripts and ranking
- **A (used)**: chronological, opens on the mistake with the year, 13 lines, 167 words. Clarity 9/10: one new event per
  line, every line drawable (pocket, popcorn, egg, box, stamp, giant oven, little oven, billboard, $2 note).
- **B (not used)**: opened on the $2 irony ("Is aadmi ko duniya ki sabse kaamyaab machine ke liye sirf 2 dollar mile...")
  then went back in time. Clarity 7/10: the flash-back breaks the order and gives away the ending.

## Facts and sources
- 1945: Percy Spencer (Raytheon), testing magnetrons for radar, noticed a candy bar in his pocket had melted.
  History.com gives 1945 ("In 1945, Spencer noticed that a candy bar in his pocket had mysteriously melted while testing an
  active magnetron"); APS and the Library of Congress give no year; Wikipedia calls it a legend. Patent filed 8 Oct 1945
  (APS, LOC), so the melting was in or before 1945.
  [History.com](https://www.history.com/news/microwave-oven-invention), [APS News](https://www.aps.org/apsnews/2015/10/first-patent-for-microwave),
  [LOC blog](https://blogs.loc.gov/inside_adams/2021/01/microwaves/), [Wikipedia via Wikiwand](https://www.wikiwand.com/en/articles/Percy_Spencer)
- Popcorn kernels popped near the magnetron; an egg exploded, "splattering the face of a skeptical colleague" (APS;
  IEEE Spectrum quoting a 1958 Reader's Digest account). [IEEE Spectrum](https://spectrum.ieee.org/a-brief-history-of-the-microwave-oven)
- Microwaves fed into a metal box cooked food: first oven (LOC: "pointing microwaves at various food items surrounded by a
  metal box"; Wikipedia: magnetron "attached to an enclosed metal box").
- Patent filed 8 Oct 1945, granted 24 Jan 1950 (US 2,495,429; LOC). First commercial oven 1946/47: "nearly six feet tall
  and more than 750 pounds" (~340 kg), about $5,000 (APS, History.com, Wikipedia).
- "Didn't catch on at first, hampered by public fears ... and by the sheer cost and size" (APS); sold mainly to restaurants
  (LOC, IEEE). The voiceover's "woh bilkul nahin bika" / "it didn't sell at all" is a story simplification of this
  (it did not sell to homes); flagged for Khaled below.
- 1967: Amana's countertop Radarange for $495 (IEEE, History.com, Wikipedia). "Bees saal baad" = 1947 -> 1967.
- Today: over 90% of US homes have one (History.com, APS). Market: about $15.3-15.6 billion a year (2023; Biology
  Insights, inkl). Voiceover: "ek lakh crore rupaye se zyada" (15 billion dollars ~ 1.3 lakh crore rupees) / "over 15
  billion dollars"; the billboard says "$15,000,000,000 EVERY YEAR" so it reads in both languages.
- $2: "received no royalties, but he was paid a one-time $2.00 gratuity from Raytheon, the same token payment the company
  made to all inventors" (Wikipedia; also History.com and APS per the research notes).
- Dramatised: the lab, assistant, colleague's face, office, showroom, house door, kitchen and street are illustrative;
  who stood where and all faces are invented. The bar is drawn in a shirt pocket.

## Look check
Stills on contact sheets before the full render: round 1 (30 stills) fixed the extras painted on the people (the
chocolate in the pocket, the egg on the colleague's face and the women's long hair were drawn off-place), a smaller round
yellow horn instead of a grey wedge, smooth popcorn, and re-aimed pocket, corn, egg, box, office, showroom and kitchen
shots; round 2 (20 stills) and round 3 (7) fixed tags hidden inside the big oven, the $2 note over his eyes and wider
office framings. Render 1 frames (3-6/s) then fixed: the 6 FT tag peeking up early, office heads cut at the top, the
salesman out of the 340 KG shot, the SOLD: 0 sign cut off, the street shot's windows hidden behind the big oven, the $2
note over the boss's mouth, the stamp floating over the desk. Render 2 checked at 6 frames/s (acting, zooms, faces).

## Measured (1 fps frames, luma brightness, mean HSV saturation)
| | brightness | saturation | true red share (max frame) | loudness |
|---|---|---|---|---|
| Target | 0.58-0.66 | 0.50-0.58 | never mostly red | -14 LUFS, <= -1.5 dBTP |
| Render 1, no grade / with grade | 0.589 / 0.601 | 0.430 / 0.545 | 0.16 | - |
| Render 2, no grade | 0.592 | 0.441 | 0.14 | - |
| **Render 2 final (sat x1.30, contrast x1.10, captions, pop-up)** | **0.600** | **0.542** | 0.15 | -14.1 LUFS, -1.9 dBTP (Hindi) / -14.7, -2.1 (English) |
Loop: frame 0 vs last frame, mean difference 0.53/255. Length 51.0 s, 167 Hindi words (~197 wpm).
Rounds: 3 rounds of stills (30 + 20 + 7, plus 6 before render 2), 2 full renders (~78 min each).
Pop-up: at 23.95 s (47%), shortened to 2.6 s so it is gone before the MICROWAVE sign rises into the top third.

## For you to judge (Khaled)
- Hindi voice: Gemini Achird, one request, pauses over 0.4 s cut to 0.3 s, no speed-up. Listen to "zyada" in line 11
  (Whisper heard "saatha").
- "Woh bilkul nahin bika" (it didn't sell at all) simplifies "didn't catch on at first" (it sold to restaurants, not homes).
- English voice: Gemini Achird, each line placed at its Hindi line's start; line 5 was shortened ("Then an egg... it
  exploded, right in a coworker's face!") and made again in one extra request; fastest atempo 1.10 (lines 1 and 10).
- Music 18 dB under the voice; effects: machine hum, chocolate drips, shock bell, ? pop, footsteps, corn bag, bowl,
  16 popcorn pops, egg BANG + splat, metal box door, ding, STAMP, curtain + ta-da, ruler, 340 kg THUD, price tag,
  sad doink, calendar, little oven ding, window dings, billboard bells + crowd, handed note, "two dollars" doink, drips.
