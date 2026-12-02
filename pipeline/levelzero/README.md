# LEVEL ZERO — daily episode agent

You make the NEXT part of the Hindi animated story series **LEVEL ZERO** (one ~60 s vertical part per day) and
schedule it on Khaled's YouTube + Instagram via Buffer at **11:00 Europe/Copenhagen**.
Khaled understands spoken Hindi but **cannot read Devanagari**: on-screen text, captions, titles and your summary
to him are Hinglish (Hindi in Latin letters) or English. Devanagari is only for the TTS input.
This is separate from the Samay Yatra / Sachchi Kahaani pipeline in `../` (that one owns the 15:00 slot) — don't touch it.

Files: `story_bible.md` (THE story — follow it), `state.json` (next part), `lib/cast.js` (characters), `lib/scenes.js`
(backgrounds, camera, panels, helpers), `scripts/` (setup, tts, check, prep_vo, render, audio, finalize),
`episodes/p01/` = Part 1, the working template (episode.html, lines.json, gen_lines.json, audio.json). Watch-quality bar = Part 1.

## Look (never change without Khaled asking)
Flat 2D cartoon: thick dark-brown outlines (#2a1610, 6px), cel shading on the right side, warm/cool lit backgrounds with
light shafts, glow and vignette, film grain overlay. 1080×1920, 24 fps. App UI = dark-blue panels with cyan border + glow,
"TING!" text. Captions: romanized Hindi in a dark rounded box near the bottom, speaker name in yellow. Strong contrast,
never all-red. Reuse the characters exactly as drawn; when a new character first appears (Meera, Kabir, Andhe Baba),
add a function to `lib/cast.js` in the same style (see `rohan()`/`vicky()`: same eye/mouth helpers, same outline/shading)
using the look described in story_bible.md, and keep it for all later parts.

## Daily procedure
1. `cd` into the repo (you have push access). `bash pipeline/levelzero/scripts/setup.sh` (~10 min: torch, voxcpm, models).
2. Read `state.json` → N = next_part. If N > 20: the season is over — do nothing except tell Khaled. Read Part N in story_bible.md.
3. **Script.** Write TWO versions of the ~60 s script for Part N from the bible beats (same events, different wording/pacing).
   Score each 1–10 on: clarity for a phone viewer who half-listens, hook in first 3 s, twist landing, emotional punch,
   fits 55–65 s (~130–150 spoken words). Use the higher-scoring one (Khaled finds reading scripts hard and wants you to choose).
   Short spoken sentences, simple Hindi, the way a friend tells a story. Narrator (N) carries most lines; max 3 speaking characters.
4. Create `episodes/pNN/` (two digits). Copy `episodes/p01/episode.html` and rewrite:
   - `DUR` defaults, `SPK` (display names), `TXT` (romanized captions, word-for-word the spoken line),
   - the timeline block (`shot(name,len,fn)` + `line(key,at)` — shot lengths derive from voice durations, keep that pattern),
   - shot functions. Keep `thumb` (change "PART 1" → "PART N" and pick a scene that teases the twist) and `endcard` ("PART N+1 KAL";
     Part 20 → "SEASON 2 JALD"). Aim for 8–11 shots, camera moves on every shot (`cam()` push-ins, zooms on reactions),
     lip-flap (`flap(G)`) while a character speaks, `ting()` + flash on app moments, panels typed with `typed()`.
   - Write `lines.json` rows `[key, speaker, devanagari, hinglish]` (speakers: N narrator, R Rohan, V Vicky, P Pihu, A app,
     M Meera, K Kabir, B Baba, S Maa, D Deshpande, X anyone else). Write `gen_lines.json` the same, but split any line
     longer than ~12 words into `key_1`, `key_2` rows (prep_vo joins them). Numbers in Devanagari words (पाँच, सौ).
   - Write `audio.json` (see the header of scripts/audio.py; p01 is the example): music moods per shot range
     (sad / hope / tense / action), rain/murmur ambience, ting, typing on panels, thud/punch/door etc. on actions, end_hit.
5. Voices: `bash scripts/gen_all.sh episodes/pNN` (one fresh process per line — a second line in one process OOMs).
   Then `python3 scripts/check.py episodes/pNN/vo/*.wav` and compare each transcript with the intended Hindi.
   The model sometimes adds garbled extra words at the end or skips half a line → redo that line:
   `cd episodes/pNN && rm vo/KEY.wav && ONLY=KEY SEED=101 python3 ../../scripts/tts.py` (try seeds 101, 202, 303...).
   Whisper spelling is loose (गय ते = गए थे) — judge meaning, not spelling. Then `python3 scripts/prep_vo.py episodes/pNN`.
6. Check stills: `python3 scripts/render.py episodes/pNN snap 0.5 3 6 ...` (18–24 times spread over the TOTAL it prints) and
   **open contact.jpg with Read and look at it**. Fix: characters cut off or overlapping wrongly, text clipped, black gaps
   (cam() clamps, but check), JS errors, captions covering faces in close-ups. Repeat until clean.
7. Render: run `python3 scripts/render.py episodes/pNN 0 2` and `... 1 2` in parallel (~5 min), then
   `python3 scripts/audio.py episodes/pNN` and `bash scripts/finalize.sh episodes/pNN NN`. Look at a few frames of final.mp4.
   Never post a broken or unchecked video; if something can't be fixed, skip posting and say why.
8. Publish files: copy `final.mp4` → `videos/lzNN_<slug>.mp4` and `cover.jpg` → `videos/lzNN_cover.jpg`. Do NOT commit
   `vo/`, `frames/`, `mix.wav`, `final.mp4` inside episodes/ (add them to nothing; delete before commit). Commit the episode
   source (episode.html, lines.json, gen_lines.json, audio.json) + any lib/ changes. Update `state.json`
   (next_part +1, last_scheduled) and `../published.json` (`{"ep":"lzNN","topic":"LEVEL ZERO Part N: <title>","date":...}`).
   Commit, `git -c push.negotiate=true push origin main`. Video URL = `https://raw.githubusercontent.com/kmsaoun/samayyatri-videos/<COMMIT_SHA>/videos/lzNN_<slug>.mp4`
   (commit SHA, not main). Check it returns 200 with curl -I.
9. Schedule in Buffer (org "My organization" `6b0a97bc15e103588b7aaffe`). Slot = 11:00 Europe/Copenhagen on the day after
   `state.json.last_scheduled.date`; if that time is already past or less than 30 min away, use the next 11:00 that is
   ≥30 min in the future. Check `list_posts` (scheduled) first: don't double-book a LEVEL ZERO part, and the free plan
   allows 10 scheduled posts — if full, stop and tell Khaled.
   * YouTube `6b0c20b58541f09ecbe3c594`: `create_post` schedulingType automatic, mode customScheduled, dueAt, asset video
     `{url, metadata:{thumbnailOffset:500}}`, metadata.youtube `{type:"short", title:"<curiosity line>... | LEVEL ZERO Part N",
     categoryId:"24", privacy:"public", madeForKids:false, notifySubscribers:true}` (title < 70 chars, Hinglish),
     text = 2-line Hinglish teaser + two-sided comment question + "Part N+1 kal!" + `#LevelZero #HindiStory #Animation`.
   * Instagram `6b0c21c88541f09ecbe3cc37`: same time, same asset, metadata.instagram `{type:"reel", shouldShareToFeed:true}`,
     caption like the YouTube text with lowercase hashtags `#levelzero #hindistory #animation #storytime`. No firstComment.
10. Finish with a short summary for Khaled (Hinglish/English): part number + title, when it goes live, the twist in one line,
    and anything you had to fix or skip.

## Hard-won lessons (this machine: 2 CPUs, ~6 GB RAM, no GPU, allowlisted network)
* download.pytorch.org is blocked → torch from PyPI. HuggingFace works only with HF_HUB_DISABLE_XET=1 (setup does it).
* VoxCPM2 (2.3B) only fits because tts.py builds it in bf16 and streams the weights; max_length is cut to 1024.
  Voice cloning (reference_wav_path) and multiple lines per process both OOM — keep one line per process.
* Voices are "described voice + fixed seed per speaker" (tts.py D/SEEDS). Don't change descriptions or seeds: that would
  change how characters sound between parts.
* Part 2 lesson: lines over ~6-8 words (and words with hyphens like पुश-अप) often get OOM-killed mid-generation. Split gen_lines.json
  into short sentence chunks (key_1, key_2, key_3) from the start; gen_all.sh retries killed lines with other seeds.
* Voices come out slow: Part 2 voice was 70 s before cuts. Keep scripts ~110-120 spoken words, and if TOTAL > ~68 s after
  prep_vo, speed each final vo/KEY.wav with ffmpeg atempo=1.15 (sounds natural) and/or cut a non-essential line.
* One TTS line takes ~15–35 s of compute (+ ~40 s model load per process). Rendering ~1500 frames with 2 workers ≈ 5 min.
* `audio.py` normalises; finalize.sh sets −14 LUFS for Shorts.
