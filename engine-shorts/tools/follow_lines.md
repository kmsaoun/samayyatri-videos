# The "don't follow" line (Khaled's request, 23 Dec 2026): one in every video from #20 on, Hindi and English

Reverse-psychology follow line in the middle of the voiceover. It REPLACES the older "no call to action in the video" rule for this
one line only. Still no other follow/subscribe request, no first comment, and no call to action in the post caption.

## Rules
- One line per video, its own script line, spoken by the narrator at 40-55% of the film: after the twist is out, before the payoff.
  Never in the first 10 seconds, never over the last lines or a question at the end.
- Max ~14 words, 3-4 s. Take the words out of the rest of the script, so the film stays 60-65 s and under ~210 words in total.
- Platform-neutral: always say "follow", never "subscribe". One voiceover serves both files; only the pop-up differs
  (red SUBSCRIBE on YouTube, blue FOLLOW on Instagram).
- The pop-up starts when this line starts: `post.sh film.mp4 outdir <start of the line in seconds>` (Hindi and English each use
  their own time). The shot needs a clear top third.
- Picture: a character of the story turns to the camera with a sly face and shakes the head or holds up a hand; the camera punches
  in on "mat karna" / "don't". Don't move the mouth: it is the narrator's line. The story carries on in the next shot.
- Captions show it word by word like the rest.
- Never the same number two videos in a row; a topic line when it fits. Write `"follow_line": "3"` (or "food"...) beside the story in
  pipeline/sachchi_kahaani.json and look at the last few before choosing.
- The English line has the same number as the Hindi one. Lines must be true: no invented follower or viewer counts.

## Lines (Roman for captions, Devanagari for the voice, English)
| no. | Hinglish | Devanagari | English |
|---|---|---|---|
| 1 | Yahan roz aisi sachchi kahaani aati hai jo jhoothi lagti hai. Follow mat karna. | यहाँ रोज़ ऐसी सच्ची कहानी आती है जो झूठी लगती है। फ़ॉलो मत करना। | This page is full of true stories that sound fake. Definitely don't follow. |
| 2 | Warning! Yahan roz ajeeb sachchi kahaani aati hai. Pasand nahi? Follow mat karna. | वॉर्निंग! यहाँ रोज़ अजीब सच्ची कहानी आती है। पसंद नहीं? फ़ॉलो मत करना। | Warning: we post unbelievable true stories every day. Hate those? Don't follow. |
| 3 | Yahan un logon ki kahaani hai jin pe duniya hansi thi. Follow mat karna. | यहाँ उन लोगों की कहानी है जिन पे दुनिया हँसी थी। फ़ॉलो मत करना। | This page is full of people who got laughed at, then won. Don't follow. |
| 4 | Yahan roz ek aam aadmi kamaal kar deta hai. Boring? Follow mat karna. | यहाँ रोज़ एक आम आदमी कमाल कर देता है। बोरिंग? फ़ॉलो मत करना। | Every day here, a nobody does something huge. Sounds boring? Don't follow. |
| 5 | Kal ki kahaani isse bhi ajeeb hai. Kuch bhi karna, follow mat karna. | कल की कहानी इससे भी अजीब है। कुछ भी करना, फ़ॉलो मत करना। | Tomorrow's story is even stranger than this one. Whatever you do, don't follow. |
| 6 | Roz ek sachchi kahaani, jo sunne mein jhooth lage. Follow mat karna. | रोज़ एक सच्ची कहानी, जो सुनने में झूठ लगे। फ़ॉलो मत करना। | One true story a day that sounds made up. Prefer normal? Don't follow. |
| 7 | Ye page itihaas ke sabse ajeeb ittefaakon ka hai. Follow bilkul mat karna. | ये पेज इतिहास के सबसे अजीब इत्तेफ़ाक़ों का है। फ़ॉलो बिल्कुल मत करना। | This page is history's weirdest accidents. Not for you? Do not follow. |
| 8 | Follow kiya toh boring facts kabhi pasand nahi aayenge. Toh mat karna. | फ़ॉलो किया तो बोरिंग फ़ैक्ट्स कभी पसंद नहीं आएँगे। तो मत करना। | Following this page may ruin boring facts forever. So don't. |
| 9 | Yahan log pehle hanste hain, phir maafi maangte hain. Follow mat karna. | यहाँ लोग पहले हँसते हैं, फिर माफ़ी माँगते हैं। फ़ॉलो मत करना। | Here, everyone laughs first and apologises later. Dangerous page. Don't follow. |
| accident | Yahan galtiyon se bade aavishkaar bante hain. Pasand nahi? Follow mat karna. | यहाँ ग़लतियों से बड़े आविष्कार बनते हैं। पसंद नहीं? फ़ॉलो मत करना। | This page is full of accidents that became inventions. Hate those? Don't follow. |
| food | Yahan roz ke khaane ki ajeeb sachchi kahaaniyan hain. Bhookh nahi? Follow mat karna. | यहाँ रोज़ के खाने की अजीब सच्ची कहानियाँ हैं। भूख नहीं? फ़ॉलो मत करना। | We post weird true stories behind everyday food. Not hungry? Don't follow. |
| money | Yahan khaali jeb wale ajeeb tareeke se ameer bante hain. Follow mat karna. | यहाँ ख़ाली जेब वाले अजीब तरीक़े से अमीर बनते हैं। फ़ॉलो मत करना। | This page is full of broke people who got rich weirdly. Don't follow. |

Number 5 only when a video really goes out the next day. "accident" and "money" only when the page has such stories (it does).

## After 5 videos with a line
Compare with the 5 before them, at a similar age: views, average watch, likes, comments, shares. Tell Khaled in 3 plain lines and ask
for screenshots of his follower and subscriber counts (our tools can't read them for this channel). Views clearly down = say so.
