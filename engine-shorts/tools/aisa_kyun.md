# "Aisa Kyun?" - the story format from #28 on (Khaled, 26 Dec 2026)

Khaled: not every age group is interested in the true-history stories and some viewers don't understand what the story is about. He wants
something more relatable, with a twist: interesting facts, science facts. It does not have to be a true story. Keep the channel's originality.
He approved this format and the first three stories by name. **This file is newer than the daily task's text. Where they differ, this file wins**
(story type, eight beats, story picking, length, title, caption, follow line wording). Everything else in the task stays: bean cast, Gemini
voice, look rules, two review agents, sound, loop, pop-up, posting, English version, safety rules.

## Which story
Take the first entry of `aisa_kyun_queue` in pipeline/sachchi_kahaani.json, make it, remove it from the queue in the last push.
Stories 1-3 are fixed (Khaled chose them): never swap them. When the queue is empty, pick a new everyday "why" yourself the same way.
SCRIPT CRITIC: give it 3 different ways to TELL today's story (hook, middle, twist), not 3 different stories.

## How it is told
1. **0-3 s: the question, on a picture everyone knows from their own life.** The hero is "tum" (you), today, at home. No history, no
   old palace, no inventor, no years, no company names, no science words. The very first sentence must tell a 10-year-old what it is about.
2. A small funny story with 2-4 characters and one clear problem. A friend may tease the hero.
3. The search for the answer: each step is something you can SEE. One idea per sentence, short everyday words.
4. "Don't follow" joke at 40-55 % with the silent beat (rules in follow_lines.md).
5. **The twist: an answer the viewer would not guess**, that changes how the opening looks. Then one short last line that leads back to
   the first picture (loop).
- 35-45 s in total, about 110-135 Hinglish words with the follow line. Shorter is fine; never pad.
- Test before the voice: read only the first two lines. Is it clear what the video is about? If not, rewrite them.
- Facts must be true and checked by web search, sources in REVISIONS.md. The small story around them is invented and may be silly;
  never present an invented event or study as real.
- Set: a modern Indian home, kitchen, street or school, bright and colourful. No snow. Night scenes still bright (blue light, warm lamp).

## Follow joke in this format
The page is no longer only true stories, so do NOT say "saari kahaaniyan sachchi hain". Same three parts, new part 1 from this story:
"Is page pe aise hi ajeeb sawaalon ke jawaab milte hain... haan, machhar ki jasoosi bhi! Pasand nahi... toh bilkul follow mat karna."
/ "This page answers weird questions like this... yes, even mosquito detective work! Not into that? Then definitely don't follow."
(example only: write a fresh one each time, and keep it short because the film is short)

## Title, caption, record
- YouTube title: the question itself, under ~60 characters, ending "| Aisa Kyun?". Caption still ONE line, max ~10 words, 1-2 emojis,
  3 hashtags: #AisaKyun #Science #Facts (lowercase on Instagram). A question is allowed in this format's caption. Don't start with "Sab hanse".
- English title: the question in English. The description names no people; one simple line plus 5 hashtags.
- In `used`: "format": "aisa_kyun" beside kit, cast, review and follow_line. Files stay skNN_<slug>.

## The first three stories (facts checked 26 Dec 2026; check again before the voice)
**1. machhar_tum_hi_kyun - "Machhar sirf tumhe hi kyun kaatta hai?"**
Friends asleep in one room, the mosquito flies past everybody and picks you. She works like a detective: your breath from far away, then your
smell, then your body heat. Some people really do get bitten much more, and it stays so for years (skin smell, more carboxylic acids).
Twist: only female mosquitoes bite, and she wants the blood to make her EGGS. She is a mother-to-be, and you are the chosen one.
Careful: say "zyada", not that others are never bitten (the title is a joke). Do NOT say "she was not hungry": some species also use blood as food.
Don't say blood type or "sweet blood" is the reason.
Sources: Cell 2022 (pmc.ncbi.nlm.nih.gov/articles/PMC10069481); rockefeller.edu/news/33019-why-mosquitoes-bite-some-people-more/ .
Eggs: find a good source in the run.

**2. khud_ko_gudgudi - "Tum khud ko gudgudi kyun nahi kar sakte?"**
Your friend's finger only comes near and you already laugh; you try it yourself: nothing. Flat face. Part of your brain (say "dimaag ka ek
chhota hissa") knows your own hand's move before it lands and turns the feeling down. Twist: in an experiment a robot copied the person's own hand
movement, and with a tiny delay it tickled again: your brain can be fooled. Good moment for viewers to try it on themselves.
Sources: scientificamerican.com/article/why-cant-a-person-tickle/ ; Blakemore 1998, doi.org/10.1038/2870 .
Careful: "much less ticklish", tickling stays innocent (sole of the foot, palm, between friends).

**3. pyaaz_rulata_kyun - "Pyaaz kaatte hi rona kyun aata hai?"**
Mum cuts an onion, everyone in the kitchen cries, someone walks in and thinks something terrible happened. The whole onion has no tear gas in it.
Cut it, and two things that were kept apart mix and make a gas that goes to your eyes; the tears wash it out. Twist: the onion is not sad, it is
FIGHTING BACK: this is its defence against whoever eats it. And it lost: we put it in everything. Useful last tip: a sharp knife makes far fewer drops.
Sources: edu.rsc.org/magnificent-molecules/propanethial-s-oxide/3010038.article ; livescience.com/32299-why-does-slicing-onions-make-me-cry.html .
Careful: defence is what scientists think is likely; the sharp knife helps, it doesn't stop all tears.

## After 5 videos in this format
When all 5 have been LIVE for at least 24 hours and the json has no "aisa_kyun_report": compare views, likes, comments, average watch time and
average watch as a % of length (these films are shorter, so seconds alone are unfair) with the 5 episodes before #28 at a similar age. Send
Khaled "📊 AISA KYUN RESULTS:" with a short table and 2-3 plain lines, say it is only a hint, and ask: keep it or go back? Set
"aisa_kyun_report": "<date>". Until he answers, keep making this format.
