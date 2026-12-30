# Sachchi Kahaani #31 · Aisa Kyun? #4 · Jamhaai dekhte hi jamhaai kyun aati hai? (why does seeing a yawn make you yawn?)

Daily run (started 09:41 UTC on 30 Dec 2026, no RUNNING.json lock found). Fourth video in the **"Aisa Kyun?"** format
(engine-shorts/tools/aisa_kyun.md; story = aisa_kyun_queue[0] "jamhaai_kyun_failti_hai", removed from the queue, 1 entry left). NoCodeHack
**animation-engine**, our **bean cast** (12th episode), the spoken **"don't follow"** joke, **2 review agents** (script critic + final checker).
Engine trial: 13th engine episode after #18 (trial results sent on 26 Dec; still no engine_decision).

**Publishing blocked:** Buffer now refuses automatic YouTube posts ("Automatic publishing to YouTube is not available on the Free plan right
now"). Khaled was told at the start of the run. Nothing of #31 was scheduled (see "Publishing" below).

## Story
Fixed by the queue: no ranking of 10 candidates. As aisa_kyun.md says, the script critic got 3 different ways to TELL it.

## Script critic (agent, one round)
- A "Class chain" (hook 7 / clarity 7 / humour 6 / surprise 5 / pictures 7): teacher starts it, so the hero isn't in the chain; windows open in
  winter would mean cold air, which bends the temperature fact.
- B "Shaadi speech" (6/6/7/5/8): the hero is Uncle, not "tum"; too many characters; "speech ka shok" repeats #30's shok sabha.
- C "Night TV domino" (8/8/7/7/9): home at night, "tum" is in the chain, one family, one problem. **Picked.**
- Fixes taken: (1) no fan (moving air muddles the AC point): only the oxygen mask, then a yawn inside the mask, like the real oxygen
  experiment; (2) the twist hedged: "Scientists ka sabse bada shak" + "Pakka abhi bhi kisi ko nahi pata"; (3) dogs: "zyaadatar kutton ne" in
  one experiment (21 of 29), not all dogs; (4) the dark line "Papa ne ek jamhaai se poora parivaar gira diya. Bina haath lagaaye."; (5) the
  follow joke "jaise Papa ka muh, ghar ka off switch!" at ~49 %. Its black-frame idea for the last line was not used (the loop needs the sofa).

## Script (200 words, 15 lines; script_dev.txt / roman.txt / script_en.txt)
1 One yawned... the whole house yawned. Why? · 2 night, TV: Papa, Mummy, Didi, you, and the dog · 3 Papa knocked out the whole family with one
yawn, without touching anyone · 4 you tried to hold it: jaw stuck, eyes watering, lost · 5 a friend on a video call: "Low oxygen, bro! Wear a
mask!" · 6 you wear an oxygen mask... and yawn inside it · 7 an experiment: people breathed pure oxygen, yawned just as much · 8 so not
oxygen... then what? · 9 follow joke + silent stare · 10 twist: scientists' best guess, a yawn is the brain's AC · 11 long cool breath, jaw
stretch, hot brain cools a little · 12 seeing is enough to catch it, hearing too, thinking too · 13 in one experiment most dogs caught a human's
yawn, poor dog · 14 nobody knows for sure yet · 15 watching this, you yawned too, right? Yes, you. And now... Papa is opening his mouth again.

## Facts (checked 30 Dec 2026)
- Seeing, hearing, reading and even thinking about yawning triggers yawns (Provine, quoted in Psychology Today:
  https://www.psychologytoday.com/us/blog/brain-sense/201111/why-do-you-yawn-when-youre-not-sleepy ; Frontiers for Young Minds:
  https://kids.frontiersin.org/articles/10.3389/frym.2017.00052 ).
- "Neither breathing pure oxygen nor increased levels of carbon dioxide altered the rate of yawning in humans" (Provine's experiment, Frontiers
  for Young Minds, same link; Psychology Today: "subjects yawn just as much in oxygen-rich air").
- Brain cooling is the leading idea, not proven: "yawns serve as a brain cooling mechanism" (Frontiers for Young Minds); "scientists do not
  know the true biological function of a yawn" (The Conversation: https://theconversation.com/what-is-it-about-yawning-98292 ).
- Dogs: 2008 study, "Twenty-one out of the twenty-nine dogs – 72% in total – yawned at least once when the experimenter yawned"
  (National Geographic: https://www.nationalgeographic.com/science/article/dogs-catch-yawns-from-humans ); later studies mixed (Scientific
  American: https://www.scientificamerican.com/blog/thoughtful-animal/searching-for-the-social-in-contagious-yawning/ ). The video says
  "ek experiment mein zyaadatar kutton ne".
- **Invented / dramatised:** the family, the domino of sleepers, the friend's call and his oxygen advice, the oxygen mask at home, the
  volunteers and scientist (the real experiment is only described), the brain room with an AC, the sound rings, the thought bubble. No names.

## Follow joke
- "Is page pe aise hi ajeeb sawaalon ke jawaab milte hain... jaise Papa ka muh, ghar ka off switch! Pasand nahi... toh bilkul follow mat karna."
  / English: "This page answers weird questions like this... like Dad's mouth, the house's off switch! Not into that... then definitely don't follow."
- Line 9 of 15, right after "toh phir kya?". Hindi 32.40-39.06 s (48-58 % of 67.7 s), 0.3 s pause added before "toh bilkul", silent stare
  39.06-40.30 s (music x0.3). English line placed to end at 39.06 too. Pictures: hero with question marks -> Papa yawns, the wall switch flips
  OFF and the lamp goes dark on "off" -> hero leans in, sly, shakes his head -> flat stare; the dog walks in, stares and blinks. Top third clear.
  Pop-up T = 39.06 + 0.1 - 1.37 = 37.79 s (both languages).

## Voice
- Gemini `gemini-3.8-flash-tts`, Achird, key 1, one request per take. Take 1 was 71.4 s raw (206 words, 67.5 s after pause cuts: too long), so 6
  filler words were cut ("phir", "Sach mein", "bas", "toh", "hai") and the whole script was voiced again: take 2, 72.6 s raw, 66.6 s after
  cutting pauses over 0.4 s to 0.3 s (6.0 s removed); no speed-up. A 1.3 s breathy pause before "Papa phir muh..." was shortened by 0.65 s.
  faster-whisper medium (hi): all 15 lines heard, 188/200 words matched by characters (the rest are English words written in Devanagari).
- English: take 1 (69.6 s) had line 2 too long for its slot; lines 2, 7, 11 shortened and voiced again (64.9 s raw, 59.4 s after pause cuts),
  each line placed at its Hindi line's start; line 2 sped up 1.13x, line 10 1.007x. 190/190 words matched.

## Cast (bean)
Hero ("tum") = purple, black side-part hair (#30's hero was pink-red with curly hair); Papa = red, bald, glasses, handlebar moustache, big;
Mummy = teal, bun, bindi, earrings; Didi = yellow, braid, pink sash, small; Dost = blue, orange cap, thin; Scientist = white coat body,
grey spiky hair, glasses, blue tie; two volunteers (orange with navy flat cap, round; green with curly hair, short); a brown dog; a brain with a face.
Faces used: content, happy, smirk, sly, tired, yawn (new), blink, confused, surprised, worried, scared, laugh, excited, thinking, neutral,
angry (16+).

**New in the bean cast:** a "yawn" face (bean.glsl mood 19: closed eyes, raised brows, tall open mouth with tongue), committed to tools/bean/.

## Rounds
1. headcheck 69 face cuts -> (wider sofa shots, close-ups draw only the people they need) 3, all one frame. Stills: question marks outside the
   narrow frame, phone covering the face, Mum's head merging into Papa's when she falls asleep (all now fall to the right, domino style), TV
   cabinet blocking the off-switch shot, sound rings out of frame.
2. Draft 540p (32 min) + sheet + measure + final checker; fixes; stills; final clean 1080p (AE_SAMPLES=2, seg_render).

## Final checker (agent, one round) and what was fixed
1. Colour: warmth +0.009 / saturation 0.477 -> engine grade NOT changed; navy living-room walls -> warm ochre, lab teal -> cream, brain room
   dusty rose.
2. 42-49 s the brain read as a heart -> redrawn as a side-view brain: bumpy cloud outline, thick wavy folds, cerebellum, lighter pink.
3. 54-57 s no human yawn for the dogs to catch -> new close-up of the scientist yawning wide with arms up, then a closer shot of the dogs yawning.
4. 65-67 s loop payoff missing -> Papa's close-up now yawns on "phir muh khol rahe hain", the wide opening frame only in the last 0.5 s.
5. ~52 s "Sunna bhi" had no clear picture -> Papa yawns in the background, big yellow sound rings travel to the hero's ear.
6. ~20 s "Oxygen kam hai" heard as "ka mein" by Whisper -> left for Khaled's ear (not re-voiced).
- Minor: 63-64 s head cropped -> camera pulled back.

## Measured
| | Target | Draft (540p) | Final (1080p, YouTube file) |
|---|---|---|---|
| Length | 60-66 s | 67.7 s | 67.7 s |
| Voice pace | ~190 wpm | 200 words / ~65 s spoken = ~185 wpm (no speed-up) | same |
| Brightness | 0.43-0.45 | 0.433 | 0.446 |
| Blacks (share darker than 0.1) | - | 0.016 | 0.018 |
| Saturation | 0.36-0.46 | 0.477 | 0.501 |
| Warmth (R-B) | +0.07 to +0.13 | +0.009 | +0.207 (the warm ochre walls overshot) |
| Cuts | new framing every 1.3-2 s, 3 in first 5 s | 39 shots, 35/min, 3 in first 5 s | 40 shots, 35/min, 3 in first 5 s |
| Loudness | -14 LUFS | -14.5 LUFS, -2.4 dBTP | -14.6 LUFS, -2.2 dBTP |

Warmth and saturation are over target in the final (the checker's colour fix was done with the set colours, not the grade, and the ochre
walls overshot: +0.207, 0.501); the grade was not changed and a third render was not allowed. Next time: walls between navy and ochre.

## For Khaled to judge
- By ear: "Oxygen kam hai" (20 s, Whisper heard "ka mein"); "jabda" (16 s, heard "jabra"); the breathy beat after "Aur ab..." (65 s).
- Length 67.7 s, a little over the 66 s target (the voice was slower than #30's even after cutting 6 words).
- By eye: the new yawn face, the sofa domino (12-13 s), the brain with the AC (42-49 s).
- Dark jokes: "poora parivaar gira diya, bina haath lagaaye", "Bechara kutta", the closing "Papa phir muh khol rahe hain".

## English version (en20, same clean picture)
- Gemini English voice, Achird; same engine music and effects (music x0.3 in the beat), English captions, same loop; pop-up from 37.79 s.
  Title "Why Is Yawning Contagious?"; cover from the yawning family with a big title. Branch english-shorts, status "ready" (Muse AI posts it).

## Publishing
**NOT SCHEDULED (30 Dec 2026).** Buffer refused a YouTube test post for #30 (2 Jan 15:00): "Automatic publishing to YouTube is not available
on the Free plan right now. Use notification scheduling (Notify Me) instead, or upgrade your plan." The 29 Dec YouTube post (#26) had already
failed with "would go over this channel's daily posting limit". By the task's rule nothing was posted (Instagram also held back, so both go
out together). Khaled was asked to upgrade Buffer, allow "Notify Me" reminders, or name another way.
- Ready to schedule: videos/sk31_jamhaai_kyun_failti_hai_yt.mp4 (YouTube Short, category 27, title "Jamhaai Dekhte Hi Jamhaai Kyun Aati Hai? | Aisa Kyun?",
  thumbnail ~3.9 s = hero's big yawn) and _ig.mp4 (Instagram reel, share to feed), the next free 15:00 day after #30.
- Caption: "Jamhaai dekhte hi jamhaai kyun? Wajah sunke chaunk jaoge 🥱🧠 #AisaKyun #Science #Facts" (lowercase tags on Instagram).
- Files re-encoded at CRF 21 (~30 MB each).
