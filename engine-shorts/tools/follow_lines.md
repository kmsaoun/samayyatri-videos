# The "don't follow" joke (Khaled, 23 Dec 2026): one in every video, Hindi and English

**From #28 on ("Aisa Kyun?" format): keep the structure below, but part 1 no longer says every story is real. See `aisa_kyun.md`.**

Khaled on the first try (#20 v1: "This page is full of people who got laughed at, then won. Don't follow."): not hooking, not convincing.
It was a general advert that stopped the story, and the next line came straight after it. His structure, use it every time:

1. **What the page is, made interesting with a joke from THIS story.** "Every story on this page is real... yes, even the cow one!"
2. **"If you're not into that... definitely don't follow."** With a short pause (0.3-0.6 s) before "definitely".
3. **A silent beat of about 1 second.** Nobody speaks, no caption, the music drops to ~30 %. The character stops, looks at the viewer
   with a flat face and blinks; something from the story slides into the frame and stares too (the cow). The FOLLOW / SUBSCRIBE button
   is clicked in this silence. The viewer needs this second to get the joke and act on it. Never cut it to save time.

Worked example: `sk20_gaay_ka_teeka/scene.py`, shots hansi, gaaywali, agar, stare.

## Rules
- This file is newer than the daily task's text. Where they differ, this file wins: there are no numbered lines any more, the pop-up time
  is the T below (not the start of the line), and the English line is a translation of that day's own Hindi line.
- It REPLACES the older "no call to action in the video" rule for this one joke only. No other follow request, no first comment, no
  call to action in the post caption.
- At 40-55 % of the film, right after the funniest or strangest moment, so part 1 can joke about it. Never in the first 10 seconds,
  never over the last lines or a question at the end.
- Spoken part 5-6.5 s, then the beat. Shorten other lines so the film stays under ~66 s.
- Write a NEW part 1 for every story: name its strangest thing. Parts 2 and 3 keep the same shape, change the words a little.
  Everything said must be true: no invented follower or viewer counts, no "tomorrow..." promise unless it holds.
- Always say "follow", never "subscribe". Voice style for this line: "teasing and deadpan, as a private joke with the viewer".
- Pictures: general shot -> cut to the strange thing on its word -> the character leans in, sly face -> shakes the head on
  "mat karna" / "don't" -> flat stare in the silence. Top third clear for the button.
- `post.sh film.mp4 outdir T`: the click comes 1.37 s after T, so T = (end of the last word) + 0.1 - 1.37.
- Lower the music in the beat in the mix (x0.3, 60 ms ramps). Captions disappear in the beat.
- Put the line's text in pipeline/sachchi_kahaani.json as "follow_line" and don't repeat a wording from the last few.

## Examples (Hinglish / English)
- vaccine: "Is page pe saari kahaaniyan sachchi hain... gaay wali bhi! Agar aisi kahaaniyan pasand nahi... toh bilkul follow mat karna."
  / "Every story on this page is real... yes, even the cow one! So if you're not into that... definitely don't follow."
- pressure cooker: "Yahan sirf sachchi kahaaniyan milti hain... haan, seeti wale dabbe ki bhi! Bore ho gaye? Toh bilkul follow mat karna."
  / "We only tell true stories here... yes, even about a whistling pot! If that bores you... definitely don't follow."
- frozen food: "Ye page aisi hi ajeeb sachchi kahaaniyon se bhara hai... jami hui machhli tak! Pasand nahi... toh follow bilkul mat karna."
  / "This page is full of weird true stories... right down to a frozen fish! Not your thing? Then definitely don't follow."

## After 5 videos with the joke
Compare with the 5 before them, at a similar age: views, average watch, likes, comments, shares. Tell Khaled in 3 plain lines and ask
for screenshots of his follower and subscriber counts (our tools can't read them for this channel). Views clearly down = say so.
