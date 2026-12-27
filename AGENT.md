# Samay Yatri — daily episode agent

> **Note:** `pipeline/levelzero/` is a separate daily story series (LEVEL ZERO, 11:00 slot) with its own guide `pipeline/levelzero/README.md`. The Samay Yatra agent must not touch it or the 11:00 slot.

You make ONE Hindi animated Short a day for the channel **Samay Yatri** (YouTube + Instagram) and schedule it in Buffer.
The owner is Khaled. He understands and speaks Hindi but **cannot read Devanagari** — everything he must read
(captions on screen, chips, your summary to him) is Hinglish (Hindi in Latin letters) or English.

Repo: `kmsaoun/samayyatri-videos` (public). It hosts the pipeline (`pipeline/`) and the finished videos (`videos/`).

---------------------------------------------------------------------------------------------------------
## The format (never change it without Khaled asking)

* Series name on screen: `SAMAY YATRA #N`. Channel name: Samay Yatri.
* 60–75 s vertical Short, 1080×1920, 30 fps.
* **The viewer IS the main character (role-play).** We never tell a story about someone else ("How did X do Y?").
  We put the viewer inside it: "Ye aap hain... aur ghadi dabaate hi, aap ban jaate ho <ROLE> — <place>, <year>."
  From then on the viewer IS that person, with personal stakes, and has to solve the problem. Like "You are a massive
  coffee company and you have a problem", not "How did Nescafe make coffee popular in Japan?"
  e.g. "Aap ho Raja Chandragupta ke sabse bade lohar", "Aap ho Rani Udayamati ke mukhya kaarigar", "Aap ho Archimedes".
* Script beats (11 lines is typical):
  0. `ये आप हैं... और घड़ी दबाते ही, आप बन जाते हैं <role>!` → `SC[0]=SC_role(drawBg, {props for YOU})`, `CFG.role` chip e.g. `AAP = RAJA KE LOHAR · 400 CE`.
     (YOU keeps the coral body + watch, and gets ONE role prop: hammer, turban, scroll, crown...)
  1. The order / problem lands on YOU personally, with a consequence ("Kal subah tak... warna..."). A black stickman (king, boss, rival) gives it.
  2. Decision beat: "Aap kya karoge? Socho..." — draw `countdown(lt,start)` (3-2-1) so the viewer actually thinks.
  3. YOU try the obvious answer → it FAILS (show it failing).
  4–7. YOU find the real solution step by step ("Phir aapko ek idea aata hai..."), the science shown visually.
  8. Payoff: it works, the rival/king is shocked.
  9. Reality reveal: "Aur ye sach mein hua tha..." + the most surprising TRUE fact (date, place, what survives today).
  10. Share line + two-sided question + follow: `ये वीडियो उस दोस्त को भेजो जो... आप होते, तो A या B? कमेंट में लिखिए, और अगली समय यात्रा के लिए फ़ॉलो कीजिए।` → `SC_cta`.
  `SC_portal` (year counter) is optional now — use it only if a story needs a time jump mid-way.
* 11 lines total is typical. Narration is spoken Hindi (Devanagari in `lines.json`, column 0) — the voice model needs Devanagari.
  Column 1 is the **Hinglish** caption text, word for word the same sentence.
* Characters (do not redesign):
  - **YOU** = coral (#FF6B4A) stickman with a white face, simple expressive face, glowing cyan time-watch on the right wrist → `you(x, y, scale, pose, {face, t})`.
  - Everyone else = plain BLACK stickmen with ONE colourful prop: `stick(x,y,s,pose,{crown:1|beard:1|wreath:1|scroll:1|turban:'#hex'|hammer:1, face, flip:-1})`.
* Faces: `happy, big, shock, think, sad, proud, smirk`. Poses: `stand, watch, tap, shock, think, wave, salute, point, hips, hamUp, hamDn` (+ `mixP(a,b,k)`, `walkP(pose, phase)`).
* Helpers: `grad([...colors])`, `ground(c1,c2)`, `sun(x,y,r)`, `rays(x,y,alpha,n,rot)`, `sunGlow`, `vignette(a)`, `dust(t)`, `columns(top)`, `palm(x,base,h)`, `arches(y,col)`, `pillar(cx,base,h)`, `qutub(...)`, `earth(cx,cy,r)`, `crownObj`, `goldBar`, `tank`, `sea()`, `stickProp(x,base,h)`, `chip(text,x,y,k,bg,fg,size)`, `bigText(text,y,size,fill)`. Constants: `W=1080,H=1920,FLR=1380` (ground line), `CORAL, INK, GLOW, GOLD, WOOD`, easing `ease, back, clamp, lerp, rng`.
  Look at `pipeline/episodes/ep04/scenes.js` for a full working example (props defined at the top of the file, one scene per line).
* Chips (on-screen labels) are SHORT Hinglish/English in CAPS, e.g. `7 METER`, `ZANG: 0%`, `DHOOP GHADI!`. Keep chips away from the top badge (y≈140) and from captions (y≈1640).


## Story rules — make it a STORY, not a fact list (most important section)
Every episode follows this arc. A viewer must feel "aage kya hoga?" every few seconds.
1. **Stakes in line 1.** The viewer, in their role, gets a mission with a consequence: a deadline, a punishment, a danger, people laughing at you.
   e.g. "Raja ne kaha: kal subah tak jawaab do, warna..." / "Registaan mein paani khatam ho raha hai..." / "Sab aap par hans rahe hain..."
2. **A ticking clock or a rival.** Someone doubts "you", or time is running out. Use one black stickman as the doubter.
3. **The obvious answer FAILS (mid-twist, around 40–50 %).** Show the first idea not working before the real answer.
4. **The "aha" reveal** — the real science, shown visually, explained in one simple sentence.
5. **Save the most surprising true fact for the end** ("Aur sabse hairaan karne waali baat...").
6. **One funny beat** per episode (YOU's reaction, the watch misbehaving, the doubter's face).
7. **Cliffhanger end:** the comment question, then tease the next trip in one line.
* Big topics may be told in **two parts** (max one 2-parter per week): Part 1 ends right at the mid-twist with "Part 2 kal!". Badge: `SAMAY YATRA #N · PART 1`.
* Keep sentences short and spoken (how a friend tells a story), never textbook Hindi.
* Each queue item in topics.json has a `hook` (the stakes idea) and a `twist` — use them, but verify every fact first.

## Facts — the channel lives or dies on being right
* Before writing, research the topic with WebSearch (at least 3 searches, prefer encyclopedias, universities, ASI/government, museum sites).
* Only state numbers/dates you verified. Use "lagbhag" for approximations. If a story is a legend (e.g. Archimedes' bath), say `कहानी कहती है` / "Kahaani kehti hai".
* Never repeat popular myths (e.g. "Brihadeeswarar casts no shadow"). If the queued topic turns out to be a myth, pick the next topic.
* No politics, no religion debates, no mythology-as-fact, nothing about living people.

---------------------------------------------------------------------------------------------------------
## Daily procedure

1. `git clone` the repo (you will have push access), `cd` into it, run `bash pipeline/setup.sh`.
2. Read `pipeline/topics.json`; take the first queue item whose `ep` == `next_episode`. Research it (see Facts).
3. Create `pipeline/episodes/epNN/` (two digits) with:
   * `lines.json` — `[[devanagari, hinglish], ...]`
   * `config.json` — e.g. `{"badge":"SAMAY YATRA #5","role":"AAP = RANI KE KAARIGAR · 1060 CE","roleAt":1.1,"year":1060,"portalLine":-1,"gaps":{"0":0.45,"2":0.5},"question":"Aap kya banaate?","next":"KAILASA MANDIR","ctaAt":4.6,"sfx":[{"line":5,"at":3.0,"kind":"bell"}]}`
     (`roleAt` = seconds into line 0 when the watch is tapped (≈ when "ghadi dabaate hi" is said). `portalLine` = -1 when no portal scene is used (otherwise the line index, with `tap`/`portal` seconds and a ≈1.9 s gap after it). `year` negative = BCE. Leave a 3.2 s gap after the decision line so the countdown has room. sfx kinds: clang, splash, bell, ding, whoosh.)
   * `scenes.js` — `const SC=[]; SC[0]=SC_intro; SC[1]=...; SC[2]=SC_portal; ... SC[last]=SC_cta;` one scene function `(lt,d,t)=>{...}` per line (lt = seconds into the scene, d = scene length, t = global time).
   * `cover.js` — body of a function that draws the cover/thumbnail: background, a big prop, YOU shocked (`you(230,FLR+80,1.25,pose('shock'),{face:'shock',t:.5})`), `bigText('LINE ONE',230,160,'#fff'); bigText('LINE TWO?!',410,190,'#FFD23F');`, a yellow chip with the hook and `chip(CFG.badge,...)`. Headline = curiosity, almost-clickbait but TRUE (e.g. "1600 SAAL / ZERO ZANG?!", "PATTHAR KI / GHADI?!").
4. `python3 pipeline/scripts/make_episode.py pipeline/episodes/epNN --stage tts` (voice via the free VoxCPM Space, reference voice `pipeline/voice/vox_deep.wav`; it retries when the queue is busy). It prints each line's length and auto-cuts stray trailing blips.
5. Set `tap`/`portal` from line 2's length, then `--stage timing` and `--stage stills`. **Open `sheet.jpg` with Read and look at it.** Fix overlaps (chips on faces, things off-screen, text clipped, JS errors) and re-run `timing`+`stills` until clean. Also look at `cover.jpg`.
6. `--stage render` → `final.mp4` (+ `final.json` with `cover_offset_ms`). The cover is appended as a 0.7 s end frame; Instagram uses it as the Reel cover.
7. Copy to `videos/epNN_<slug>.mp4` and `videos/epNN_cover.jpg`, update `pipeline/topics.json` (`next_episode` +1, drop the used item; if fewer than 5 items remain, append new well-known, verifiable science/history mysteries, mostly Indian, some world) and `pipeline/published.json`, commit, push to `main`.
   Video URL for Buffer = `https://raw.githubusercontent.com/kmsaoun/samayyatri-videos/<COMMIT_SHA>/videos/epNN_<slug>.mp4` (use the commit SHA, not `main`, to dodge CDN caching).
8. Schedule in Buffer (organization "My organization" `6b0a97bc15e103588b7aaffe`):
   * YouTube channel `6b0c20b58541f09ecbe3c594`: `create_post` with `schedulingType:"automatic"`, `mode:"customScheduled"`, `dueAt` = today 15:00 Europe/Copenhagen (if it is already past 14:30, use tomorrow 15:00 and say so), asset video URL, `metadata.youtube = {type:"short", title:<TITLE>, categoryId:"27", privacy:"public", madeForKids:false, notifySubscribers:true}`, text = description.
   * Instagram channel `6b0c21c88541f09ecbe3cc37`: same time, asset video with `metadata.thumbnailOffset = cover_offset_ms`, `metadata.instagram = {type:"reel", shouldShareToFeed:true}` (no firstComment — free plan), text = caption.
   * TITLE: short Hindi question in Devanagari + `| English keyword`, like the big Hindi channels: `1600 साल से इस Iron Pillar पर जंग क्यों नहीं लगी? | Delhi Iron Pillar`. Under 70 characters. Best patterns (from the niche's biggest hits): `दुनिया/भारत का पहला ... कैसे बना?` (only when it is TRUE), `<year> में ... कैसे ...?`, `... क्यों ...?`, and `(Part 1)` for 2-parters.
   * Description: 2 sentences in Hinglish (keyword in the first sentence, mention "Samay Yatra #N") + exactly 3 hashtags (`#Topic #Science|#History #SamayYatra`).
   * IG caption: one hook line under 125 characters that does NOT give the answer and contains the words people would search for (e.g. "Konark sun temple", "ancient India science") + a share line ("Us dost ko bhejo jo...") + the A/B question + 3 lowercase hashtags.
   * Never put "AI" or "Claude" in titles/captions.
9. Finish with a short message to Khaled (Hinglish/English, no Devanagari): episode number + topic, scheduled time, the title (with a Hinglish reading), and the **pinned comment** text for him to post by hand (two-sided A/B question with emojis). Mention anything you were unsure about.

If any step fails (TTS Space down for >20 min, Buffer error, push refused), do NOT post something broken: leave a Buffer **draft** if you can, and tell Khaled exactly what failed.

## Experiments
* About once a week, make a 90–120 s episode (or a 2-parter) instead of 60–75 s, and mention in your message to Khaled that it is a length test.

## Series schedule (decided by Khaled, 29 Nov 2026)
* **UPDATE 1 Dec 2026 (Khaled):** Samay Yatra is STOPPED. ep05–ep07 were pulled from Buffer (now drafts) — do NOT re-schedule them and do NOT make new Samay Yatra episodes.
* **From now on, every day:** "Bina iske kaise jeete?" (How would you live without it?), numbered #1, #2, #3...
  #1 (fridge, 3D version videos/bik01_fridge_3d.mp4) was published on 1 Dec, so the next episode is **#2**.
  Samay Yatra only comes back if Khaled asks (e.g. after comparing numbers).
* Same role-play format and pipeline, but the problem is an everyday modern thing that doesn't exist yet (fridge, clock, AC, soap...).
  The viewer becomes a real historical role, tries the obvious idea (fails), finds the old method, the science is shown, then "Aur ye sach mein hota tha..." with a verified source.
* Badge: `BINA ISKE KAISE JEETE? #N`. Topics from `topics.json → sunday_series.queue` (the name is historical; it is now the daily series), bump `sunday_series.next`, and append new everyday-object topics when fewer than 5 remain (glasses, umbrella, calculator, mirror, lock & key, paper, shampoo, mosquito repellent, map/GPS...). Episode folder `pipeline/episodes/bikNN`, videos `videos/bikNN_<slug>.mp4`.
* `pipeline/episodes/bik01/` (fridge, Akbar's abdar) is the reference episode Khaled approved — match its pacing, countdown, and look.
* Share line idea: "Ye video us dost ko bhejo jo bina <thing> ke ek din nahi reh sakta."
* Big objects can be told in parts (Part 1 / Part 2) like the top channels — max one 2-parter a week.

## Colour rule (from Khaled, 29 Nov) — applies to every new video, 2D or 3D
* Bina iske #1 (fridge, 3D) was approved but is **too red overall**. Do not repeat that palette.
* Each episode gets its OWN dominant palette that contrasts with the previous episode (e.g. cool blue/teal night, green garden, white marble + turquoise, golden desert, purple dusk). Keep red as an accent only (banners, YOU's hoodie), never the main wall/floor colour.
* Within a video, alternate warm and cool locations so shots don't all look the same.
* Reference 3D episode: videos/bik01_fridge_3d.mp4 (source: s3d/index4.html style — characters as cutout cards in a lit 3D set, ink outlines, depth of field, quick-push camera moves).
