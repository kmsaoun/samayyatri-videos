# Sachchi Kahaani #28 · Aisa Kyun? #1 · Machhar sirf tumhe hi kyun kaatta hai? (why do mosquitoes bite YOU the most?)

Daily run (started 02:49 UTC on 27 Dec 2026, no RUNNING.json lock found), for the next free 15:00 slot (31 Dec). First video in the new
**"Aisa Kyun?"** format (engine-shorts/tools/aisa_kyun.md, Khaled 26 Dec: everyday questions with a twist and dark humour, story 1 fixed by him).
NoCodeHack **animation-engine**, our **bean cast** (9th episode), the spoken **"don't follow"** joke, **2 review agents** (script critic +
final checker). Engine trial: 10th engine episode after #18 (trial results already sent on 26 Dec; no engine_decision yet).

## Story
Fixed by Khaled (aisa_kyun_queue[0], story shown to him on 26 Dec): no ranking of 10 candidates and no 3 ideas this time; the script critic got the
approved script and could only sharpen lines and timing (aisa_kyun.md).

## Script critic (agent, one round)
Scores: hook 6 ("sirf tumhe" breaks the "zyada, not only you" rule; 5 sleepers), clarity 7 (line 2 "baat khoon ki nahi" vs line 9 "she needs
your blood" sounds like a contradiction), emotion 7 (tiffin, chappal, funeral, address = 4 laughs), surprise 8, pictures 7 (breath and smell must
be drawn). Total ~176 words, a little short.
Fixes taken: (1) line 1 "machhar sabse zyada tumhe hi kaatega" (fact rule); (2) line 2 "Galat. Machhar khoon ka swaad nahi dekhta" (no clash with
line 9); (3) line 5 "...aur ye saalon nahi badalti"; (4) the follow joke now names this story's strangest thing ("machhar detective"), kept in the
house three-part format (its own shorter suggestion dropped the format); breath, smell and heat drawn as puffs, green wavy lines and orange rings.
Not taken: rewriting the "teen din se nahaye nahi" joke (Khaled's approved joke; line 5 still says the smell is skin smell that lasts years).
Its warning that about half of the 100 babies are male (and don't bite) is respected: the voice never says all 100 will bite.

## Script (199 words, 15 lines; script_dev.txt / roman.txt / script_en.txt)
1 five friends asleep in one room, the mosquito will bite you the most. Why? · 2 friend: "your blood is sweet!" Wrong, she doesn't taste blood ·
3 a detective: from far away she catches your breath · 4 closer: your smell ("no bath for three days, right?") · 5 some people's skin smell she likes
more, for years: congrats, VIP · 6 closer: your body heat, target lock · 7 she bites, you swing a slipper: CHATAAK, mosquito survives, the friend
doesn't · 8 follow joke (32.5 s) + silent stare · 9 only female mosquitoes bite, she needs your blood for her eggs · 10 she's a mother-to-be, you are
her babies' tiffin · 11 days later, a balcony bucket, 100 eggs · 12 she comes back, CHATAAK, you win · 13 two minutes' silence, a friend brings a
flower · 14 in the bucket 100 babies grow · 15 ten days later at night, bzzzz: "Mummy gave us this guy's address." (loop to the sleepers)

## Facts (checked 26 Dec, re-checked 27 Dec 2026)
- Mosquitoes find people by breath (CO2) from far, then skin odour, then body heat close up; some people are much more attractive to them and stay
  so for years (skin carboxylic acids): Rockefeller University / Cell 2022 - https://www.rockefeller.edu/news/33019-why-mosquitoes-bite-some-people-more/ ·
  https://pmc.ncbi.nlm.nih.gov/articles/PMC10069481 · https://www.scientificamerican.com/article/some-people-really-are-mosquito-magnets-and-theyre-stuck-that-way/
- Only females bite; they need blood to make eggs; Aedes lay eggs in small water containers: https://www.cdc.gov/mosquitoes/about/life-cycle-of-aedes-mosquitoes.html
- About 100 eggs at a time: https://stacks.cdc.gov/view/cdc/37599 ; egg to adult 7-10 days: https://www.cdc.gov/mosquitoes/about/life-cycles/aedes.html
- Said "zyada", not "only you"; no "sweet blood"/blood-type claim; not "she was not hungry"; the address joke is a joke (nothing about inheritance).
- **Invented / dramatised:** the five friends, the detective cap, the slipper on the friend's face, the second slap, the funeral, the eyes in the
  window, the card with the photo. No names.

## Follow joke
- "Is page pe har ajeeb "kyun" ka jawaab milta hai... machhar detective ka bhi! Pasand nahi... toh bilkul follow mat karna."
  / English: "This page answers every weird "why"... even mosquito detective work! Not into that... then definitely don't follow."
- Line 8 of 15, right after the slipper joke. Hindi 32.50-38.48 s (49-58 % of 65.9 s; starts at 49 %), silent stare 38.48-39.64 s (music x0.3).
  English 32.50-38.31 s, beat to 39.64 s. Pictures: hero sits up happy, a big yellow question mark -> the detective mosquito flies in -> he leans in,
  sly -> head shake -> flat stare; the mosquito slides in and stares and blinks. Top third clear. Pop-up T = 37.21 s (Hindi), 37.04 s (English).

## Voice
- Gemini `gemini-3.8-flash-tts`, Achird, key 1. Hindi: one take 72.6 s raw; pauses over 0.36 s cut to 0.26 s (8.2 s removed; at 0.4/0.3 the film
  would have run 68 s, over the format's 66 s); no speed-up; 1.0 s silence added after the joke. faster-whisper medium (hi): all 15 lines heard,
  196/199 words matched (misses interpolated; "bzzzz" placed from silencedetect).
- Line 2 re-voiced once and spliced (4.82-10.54 s): Whisper heard "Dost hansa" as "do sasa" in the take, also when run on that stretch alone;
  the new take was heard as "dost hasa". Same length, level matched (x0.97). LISTEN at 4.8 s.
- Whisper also hears "Kuch din baad" (48.4 s) as "koi din baad" (same meaning): LISTEN.
- English: one request (63.5 s raw), each line at its Hindi line's start; lines 1, 4, 13 sped up 1.06-1.11x; lines 10 and 11 were too long and were
  shortened and re-voiced once in one request ("So... she's going to be a mom. And you? Her babies' lunchbox." / "Days later, in a balcony bucket...
  a hundred eggs."), then sped up 1.12x and 1.14x; line 11 starts 0.16 s early and line 12 0.16 s late.

## Cast (bean)
Hero ("tum") = green, black side-part hair (#27's hero was a blue curly-haired boy with a yellow scarf); joker (doubter, talks to camera, gets the
slipper) = yellow, brown curly hair, short and round; Pinky = pink, bun, glasses, earrings, thin; Baldy = purple, bald, walrus moustache, tall;
Turban = orange, blue turban, full beard. 5 people + the mosquito (detective cap and magnifying glass; pink bow and lashes once she is revealed as
female; round tummy as a mother-to-be; baby mosquitoes). Faces: tired, confused, laugh, smirk, worried, angry, furious, content, smile, shock,
scared, happy, excited, sly, neutral, blink, determined, sad, cry (19).

## Rounds
1. headcheck 4 -> (faces turned to camera) 72 -> 4 face cuts over 0.35 s (all side sleepers at the frame edge in the group shots, 0.5-0.8 s);
   stills: sleepers showed the backs of their heads (head turned with turn=pi), opening row too small and the camera inside a wall in the loop
   (new angle), the mosquito covered the hero's face at the bite, the VIP sign was unreadable (gold letters on a red card).
2. Draft 540p (38 min) + sheet + measure + final checker; fixes; stills; final clean 1080p (AE_SAMPLES=2, seg_render).

## Final checker (agent, one round) and what was fixed
1. 12.5-14.5 s the breath puffs seemed to end at the curly friend, hero cut at the edge -> framed on the hero, puffs from his mouth to a nearer mosquito.
2. 4.8 s "Dost hansa" heard as "do sasa" -> line 2 re-voiced and spliced (see Voice); 47.4 s "koi din" -> left (same meaning), for Khaled's ear.
3. 45-46.5 s no round tummy in a face close-up -> side view, the tummy grows on "maa banne wali".
4. 63.9-65.5 s the address card was tiny -> a 1 s close-up of the baby mosquito with the card (green photo) on "isi ka address".
5. Brightness 0.517 / warmth +0.033 off target -> the engine grade NOT changed (trial rule); bedroom walls changed from light blue to a deeper
   violet blue to bring brightness down; reported below.
6. 56-57.9 s hero missing at the funeral -> hero stands in the middle, straight face, slipper still in his hand (the hand placing the flower was
   already in the 56.7 s shot).
Also: the stare shot was re-framed lower so the FOLLOW/SUBSCRIBE button has a clear top third.

## Measured
| | Target | Draft (540p) | Final (1080p, YouTube file) |
|---|---|---|---|
| Length | 60-66 s | 65.9 s | 65.9 s |
| Voice pace | ~190 wpm | 199 words / ~64 s spoken = ~186 wpm (no speed-up) | same |
| Brightness | 0.43-0.45 | 0.517 | 0.483 (deeper bedroom walls) |
| Blacks (share darker than 0.1) | - | 0.037 | 0.038 |
| Saturation | 0.36-0.46 | 0.389 | 0.402 |
| Warmth (R-B) | +0.07 to +0.13 | +0.033 | +0.047 |
| Cuts | new framing every 1.3-2 s, 3 in first 5 s | 38 shots, 34.5/min, 3 in first 5 s | 39 shots, 35.5/min, 3 in first 5 s |
| Loudness | -14 LUFS | -14.4 LUFS, -2.3 dBTP | -14.4 LUFS, -2.2 dBTP (English mix -14.6, -2.3) |
Files encoded at ~7.2 Mbit/s (~61 MB). Brightness and warmth are still off target (cool blue/violet night bedroom); the grade was not changed.

## For Khaled to judge
- By ear: 4.8 s "Dost hansa" (re-voiced line spliced into the take); 48.4 s "Kuch din baad"; 63 s the "bzzzz" (is it voiced clearly?).
- By eye: first "Aisa Kyun?" video: is the question clear in the first 3 s (five sleepers, the mosquito flying to the green hero, "Kyun?")?
- Dark jokes: the slipper on the friend's face, the mosquito's funeral with the hero holding the slipper, "you are her babies' tiffin".
- The look: night bedroom, brightness/warmth vs targets below; the grade was not changed.

## English version (en17, same clean picture)
- Gemini English voice, Achird, one request + one fix request (lines 10 and 11 shortened); same engine music and effects (music x0.3 in the
  beat), English captions, same loop; pop-up from 37.04 s. Title "Why Do Mosquitoes Bite YOU the Most?"; cover from a hero + mosquito frame with a
  big title. Branch english-shorts, status "ready" (Muse AI posts it).

## Publishing (27 Dec 2026, ~07:00 CET)
- YouTube: scheduled 31 Dec 15:00 Copenhagen (Buffer post 6b30a8a3b240e18b87451d6a), thumbnail at 28.1 s (hero close-up, shocked at the bite).
  Title "Machhar Sirf Tumhe Hi Kyun Kaatta Hai? | Aisa Kyun?".
- Instagram: scheduled 31 Dec 15:00 (Buffer post 6b30a8a3c0bef71c6913e6a4).
- Caption (both): "Machhar tumhe hi kyun dhoondhta hai? Jawaab chaunka dega 🦟😱 #AisaKyun #Science #Facts" (lowercase tags on Instagram).
- English en17 on branch english-shorts (status "ready"). Note: the first en17 push dropped the branch's other files by mistake (sparse
  clone); the next commit restored all of them within minutes (same tree as before + the en17 files).
