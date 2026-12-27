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
3. **Script.** Write TWO versions of the script for Part N from the bible beats (same events, different wording/pacing).
   Score each 1–10 on: clarity for a phone viewer who half-listens, hook in first 3 s, twist landing, emotional punch,
   story richness. Use the higher-scoring one (Khaled finds reading scripts hard and wants you to choose). Save both + scores
   in `episodes/pNN/scripts.md`.
   **More voice, more story (Khaled, 3 Dec, from Part 3 on):** 160–190 spoken words, final video 80–95 s. Narrator talks
   through the pictures: no stretch longer than ~1.5 s without a voice except the cover, the TING/twist freeze and the end card.
   Use 4 beats instead of 2–3: add feelings, small concrete details (sounds, what Rohan thinks, what he sees) and a short
   inner-voice line or two from Rohan, all inside Part N's bible events (never spoil later parts). Max 3 speaking characters,
   max 2 locations still apply (this overrides the bible's "2–3 beats"). Keep each lines.json row ≤ ~14 words so
   the caption stays 2–3 lines; more story = more rows, not longer rows. Short spoken sentences, simple Hindi, the way a friend tells a story.
4. Create `episodes/pNN/` (two digits). Copy `episodes/p01/episode.html` and rewrite:
   - `DUR` defaults, `SPK` (display names), `TXT` (romanized captions, word-for-word the spoken line),
   - the timeline block (`shot(name,len,fn)` + `line(key,at)` — shot lengths derive from voice durations, keep that pattern),
   - shot functions. Keep `thumb` (change "PART 1" → "PART N" and pick a scene that teases the twist) and `endcard` ("PART N+1 KAL";
     Part 20 → "SEASON 2 JALD"). Aim for 8–11 shots, camera moves on every shot (`cam()` push-ins, zooms on reactions),
     lip-flap (`flap(G)`) while a character speaks, `ting()` + flash on app moments, panels typed with `typed()`.
   - Write `lines.json` rows `[key, speaker, devanagari, hinglish]` (speakers: N narrator, R Rohan, V Vicky, P Pihu, A app,
     M Meera, K Kabir, B Baba, S Maa, D Deshpande). ONLY these 10 voices exist (voices/*.wav) — no other speakers; a minor
     character's line goes to the narrator ("Doctor ne kaha: ..."). Whole sentences per row (≤ ~14 words); NO splitting into
     pieces any more. No hyphenated words (पुशअप, not पुश-अप). Numbers in Devanagari words (पाँच, सौ). gen_lines.json is no longer used.
   - Write `audio.json` (see the header of scripts/audio.py; p01 is the example): music moods per shot range
     (sad / hope / tense / action), rain/murmur ambience, ting, typing on panels, thud/punch/door etc. on actions, end_hit.
5. **Voices (Khaled, 6 Dec — hard rule):** each character must sound like ONE person in every line and every part.
   `python3 scripts/clone.py episodes/pNN` copies every line from that character's fixed reference voice
   (`voices/<speaker>.wav`, approved by Khaled; never replace or regenerate them) via the free VoxCPM Space, and keeps a take
   only if voice similarity ≥ 0.80 AND the words match. It writes `voice_report.txt` and must end with `ALL VOICES OK`.
   If a line FAILs: reword it slightly in lines.json (simpler words), delete vo/KEY.wav and run clone.py again.
   If the Space stays busy/down for ~30 min, STOP and report — never fall back to tts.py (described voices = different person
   every line; that is exactly the bug Khaled caught in Parts 1–5). Then speed every line 15% (pitch stays):
   `for k in $(python3 -c "import json;print(' '.join(r[0] for r in json.load(open('episodes/pNN/lines.json'))))"); do ffmpeg -y -loglevel error -i episodes/pNN/vo/$k.wav -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=1.15" /tmp/a.wav && mv /tmp/a.wav episodes/pNN/vo/$k.wav; done`
6. Check stills: `python3 scripts/render.py episodes/pNN snap 0.5 3 6 ...` (18–24 times spread over the TOTAL it prints) and
   **open contact.jpg with Read and look at it**. Fix: characters cut off or overlapping wrongly, text clipped, black gaps
   (cam() clamps, but check), JS errors, captions covering faces in close-ups. Repeat until clean.
7. Render: run `python3 scripts/render.py episodes/pNN 0 2` and `... 1 2` in parallel (~5 min), then
   `python3 scripts/audio.py episodes/pNN` (it prints "voice over background"; it must be +13..+17 dB — the voice is meant
   to be clearly louder than music since Part 3) and `bash scripts/finalize.sh episodes/pNN NN`.
   **Then the sync check (Khaled, 3 Dec):** `python3 scripts/sync_check.py episodes/pNN`. It must print `SYNC OK`
   (every voice inside its own shot, no overlaps, each voice found in the final mix within 1 frame of where the picture
   expects it, no missing frames). Fix every FAIL, and fix dead-air WARNs by adding narration or shortening the pause.
   Then open EVERY `sync_*.jpg` with Read and check line by line: the right character is on screen, his mouth moves only
   while he speaks (closed in the "after" frame), the picture shows what the words say (counter/clock/panel numbers match
   the words), captions match the voice. Fix, re-render the affected frames (delete them from frames/ and re-run render.py),
   re-run audio/finalize/sync_check until clean. Look at a few frames of final.mp4 too.
   Never post a broken or unchecked video; if something can't be fixed, skip posting and say why.
8. Publish files: copy `final.mp4` → `videos/lzNN_<slug>.mp4` and `cover.jpg` → `videos/lzNN_cover.jpg`. Do NOT commit
   `vo/`, `frames/`, `mix.wav`, `final.mp4`, `sync_*.jpg`, `contact.jpg`, `*.log`, `timeline.json` inside episodes/ (add them to nothing; delete before commit). Commit the episode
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
    the video link, the voice check (lowest similarity per character from voice_report.txt), the sync-check result, and anything you had to fix or skip.

## Hard-won lessons (this machine: 2 CPUs, ~6 GB RAM, no GPU, allowlisted network)
* download.pytorch.org is blocked → torch from PyPI. HuggingFace works only with HF_HUB_DISABLE_XET=1 (setup does it).
* VOICES: old way (tts.py, "described voice + seed", local model) made every line sound like a different person
  (measured: same narrator 0.39–0.71 similarity). New way (clone.py, copy from voices/<speaker>.wav via the Space): 0.80–0.93.
  tts.py / gen_all.sh are kept only for history — do not use them.
* Voices come out slow, hence the atempo=1.15 step. With it, ~2.1 spoken words per second (Part 2: 110 words = 53 s of voice).
* audio.py voice level: each line is loudness-normalised + gently compressed, music/ambience ducked 60% under speech.
  Part 2 (old mix) measured only +7 dB voice over background — that's what Khaled found too quiet.
* One TTS line takes ~15–35 s of compute (+ ~40 s model load per process). Rendering ~1500 frames with 2 workers ≈ 5 min.
* `audio.py` normalises; finalize.sh sets −14 LUFS for Shorts.
