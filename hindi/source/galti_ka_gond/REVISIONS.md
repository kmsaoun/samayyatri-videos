# Sachchi Kahaani #15 Galti Ka Gond (Post-it notes) - cartoon test 2 of 3

Made by the daily task on 16 Dec 2026. Same picture for Hindi (Samay Yatri) and English (en04).
Kit: blender-shorts cartoon kit, drawn without Blender, copied from en03 Popsicle (english/source/popsicle).

## Story (the Popsicle pattern)
Mistake in line 1 (a man trying to make the strongest glue makes the weakest) -> what it does by chance (sticks, peels off
clean) -> nobody finds a use for 5 years -> a colleague's songbook bookmarks keep falling out -> he remembers the weak glue
-> a note on the boss's file -> shops: it barely sells (setback) -> free samples in one city, 90% say they'll buy ->
~50 billion made every year -> "all because one man's glue didn't stick properly" (ties back to the mistake).
No names in the voiceover; names (Spencer Silver, Art Fry, 3M) only in the English description.

## Scripts and ranking
- **A (used)**: chronological, opens on the mistake with the year, 13 lines, 161 words. Clarity 9/10: one new event per
  line, every line drawable, the setback and the free-sample turn are concrete.
- **B (not used)**: opened on the payoff ("Ek aadmi ne aisa gond banaya jo chipakta hi nahin tha... aur aaj woh har office
  mein hai") then went back in time. Clarity 7/10: the flash-back breaks the order, and the big number loses its surprise.

## Facts and sources
- 1968: Spencer Silver at 3M, trying to make a strong adhesive, made a weak "low-tack" one; spent about five years showing
  it to colleagues with no use found ("a solution waiting for a problem").
  [MNopedia](https://www.mnhs.org/mnopedia/search/index/thing/post-it-notes), [Lemelson-MIT](https://lemelson.mit.edu/resources/art-fry-spencer-silver), [Econlife](https://econlife.com/2021/05/post-it-note-innovation/)
- Art Fry (3M) sang in a church choir; his paper bookmarks kept slipping out of the hymnal; he used Silver's adhesive
  (1973/74). Lemelson-MIT, MNopedia. (We say "gaane ki kitaab" / "songbook".)
- The note on the boss's file: Fry's own oft-told account of writing on one and sticking it to a report for his
  supervisor. Widely retold; shown as story, not as a documented date.
- 1977: first market tests in several cities, "mixed success" (MNopedia) -> voiceover "bahut kam bika" / "barely sold".
- 1978: free samples in Boise ("Boise Blitz"); about 90 percent of people who tried them said they would buy (MNopedia).
- 1980: sold nationwide in the US (MNopedia, Lemelson-MIT).
- "50 billion a year": Econlife quoting a 2018 Quartz newsletter, "Each year, 3M produces 50 billion Post-its". This is a
  production figure, so the voiceover says "bante hain" / "are made", not "sold". 50 billion = 5,000 crore.
- Dramatised: the lab, office, choir room and shop are illustrative; who stood where and the faces are invented.
- Not used: the "yellow because the lab next door only had yellow scrap paper" story (no source read confirms it).

## Look check
Stills (27, one per shot) on a contact sheet before the full render; fixes in round 1: wider opening frame (the stick no
longer crosses his face), book held lower so faces stay clear, the shopkeeper moved out from behind the counter, office
and writing shots re-aimed at faces. Round 2 (second full render): stronger wall/floor colours (aqua lab, violet office,
pink choir room, yellow street), less haze, office group re-centred, the singer moved left of the glue pot, the
book-shake shot framed wider so the pop-up's top third is clear.

## Measured (1 fps frames, luma brightness, median HSV saturation)
| | brightness | saturation | true red share (max frame) | loudness |
|---|---|---|---|---|
| Target | 0.58-0.66 | 0.50-0.58 | never mostly red | -14 LUFS, <= -1.5 dBTP |
| #12 Popsicle (Hindi, for reference) | 0.549 | 0.374 | - | - |
| Render 1, required grade (sat x1.28, contrast x1.10) | 0.662 | 0.394 | 0.25 | - |
| Render 2, no grade | 0.613 | 0.419 | - | - |
| **Render 2 final (sat x1.30, contrast x1.10, captions, pop-up)** | **0.622** | **0.509** | 0.25 (the pink choir room is pink, not red) | -14.4 LUFS, -1.6 dBTP (Hindi) / -2.0 (English) |
Loop: frame 0 vs last frame of the film, mean difference 0.46/255. Length 51.5 s, 161 Hindi words (~192 wpm).
Rounds: 2 rounds of stills (27 + 14), 2 full renders (78 min each), frames at 6/s checked for acting, zooms and faces.


## For you to judge (Khaled)
- Hindi voice: Gemini Achird, one request, pauses over 0.4 s cut to 0.3 s, no speed-up.
- English voice: Gemini Achird, each line placed at its Hindi line's start; fastest atempo 1.02 (line 8), all other lines fit at normal speed.
- Music 17 dB under the voice; effects: glue bubble, paper slides, sticky "pop" and peel, calendar flips, choir notes,
  slips fluttering, idea bell, pencil taps, shop till, pad stack tipping, notes flying, crowd, bells on 90%.
