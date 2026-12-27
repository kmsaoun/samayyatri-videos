# LEVEL ZERO — Season 1 Story Bible
(Copy of Khaled's Claude Doc "LEVEL ZERO — Season 1 Story Bible", 1 Dec 2026. Follow it. Hindi dialogue is romanized here; TTS needs Devanagari.)

## Hook
A bullied Lucknow boy called "Zero" gets a mysterious app (UTTHAN) that makes him stronger with every quest — until he learns each level he gains is stolen from someone else, and that the app was built by his missing father.
- Hindi, flat 2D cartoon, 20 parts of ~60 s, one per day.
- Two questions that keep people watching: "Har level ki keemat kaun chukata hai?" and "Papa kahan hain?"
- No dungeons/monsters: the "game" is real life in India (school, family, money, guilt). Power has a moral cost.
- Every level-up = "TING!" + app line "Level badha. Keemat chukayi gayi." Rohan's catchphrase: "Zero se hi shuru hota hai sab."

## Characters (look in lib/cast.js where drawn)
| Character | Seen as | Secret | Look | TTS speaker |
|---|---|---|---|---|
| Rohan Verma, 17 | Weak, quiet, glasses, "Zero" | Father built UTTHAN; unlocks hidden class RAKSHAK | white shirt, maroon tie, bag strap, glasses — `rohan()`, `rohanBust()`, `rohanFloor()` | R |
| Pihu, 8, sister | Cute, chatty | Kept Papa's diary hidden 5 years | pigtails, yellow frock — `pihu()` | P |
| Sunita Verma, Maa | Tired, double shifts | Knows about the app, hid Papa's phone | blue work uniform + maroon saree — `maa()` (only sleeping pose so far) | S |
| Vikram Verma, Papa | Missing 5 years | Creator of UTTHAN, alive at "Level 100" | photos only — `papaPhoto()` | — |
| Vicky Malhotra | Rich bully | Elder brother drains him; becomes ally | gelled hair, blue shirt, gold chain — `vicky()` | V |
| Kabir Malhotra, 21 | Perfect college topper | Rank 1 player draining people incl. Vicky; a puppet | black jacket, calm smile (NOT DRAWN YET) | K |
| Meera Saxena | Class topper, kind | Level 27 player draining others to save her mother; rival → ally | long plait, specs pushed up, books (NOT DRAWN YET) | M |
| Andhe Baba | Blind old man at crossing | Ex Level 80; penalty took his eyes; mentor | dark glasses, white beard, stick (NOT DRAWN YET) | B |
| Principal Deshpande | Strict, ignores bullying | The SUTRADHAR: Papa's ex-partner who corrupted UTTHAN | grey suit, bald, moustache, tea cup — `principal()` | D |

## Rules of UTTHAN (revealed one by one)
1. Quests → real body/mind changes. 2. Failing → penalty takes something from someone you love (Part 2). 3. ~10,000 players in India, ranked monthly (Part 5). 4. Rank 1 wins a Vardaan wish (Part 5) — every past winner is MISSING (Part 17). 5. Every stat gained is drained from another person nearby (Part 8). 6. Rakshak path: XP by lifting others, takes nothing; Papa was the first Rakshak (Part 16). 7. Level 0 by choice → Admin access (Part 19).

## Colours
Dull greys/purples while Rohan is weak; blue = the app; gold = Rakshak path from Part 16. Never an all-red look; keep strong contrast.

## Episodes (hook · beats · twist · last line)
### Act 1: Awakening
**Part 1: Zero** (DONE, posted 3 Dec)
**Part 2: 100** — Hook: "Raat ke 2 baje. 37 push-ups. Haath kaanp rahe the." Beats: collapses at 60; clock 5:52; looks at sleeping Pihu, gets up, 100th at 5:59. TING! Level 1. In the mirror the bruise on his face is gone. Twist: app: "Penalty avoided: Pihu ki awaaz." Last: "Yeh game nahi tha. Yeh zindagi thi."
**Part 3: Andhe Baba** — Hook: "Aaj ka quest: kisi ajnabi ki madad karo. Rohan ko laga, aasaan hai." Beats: helps a blind old man cross a busy road; truck; Rohan pulls him back with new speed. Baba: "UTTHAN ne tumhe chuna? Sambhal ke, beta. Yeh app deti kam hai, leti zyada hai." Twist: Baba lowers dark glasses — blank white eyes; old phone glows "Player. Level 80. Status: Retired." Last: "Baba dekh nahi sakte the. Par sab jaante the."
**Part 4: Main zero nahi hoon** — Hook: "Level 5. Aur pehli baar, Rohan sir utha ke school aaya." Beats: Vicky shoves him, Rohan doesn't move, Vicky's hand hurts. Quest: "Vicky ke saamne sach bolo." Rohan: "Main zero nahi hoon, Vicky." Silence. Vicky: "Chhutti ke baad milna." Twist: back row, topper Meera's phone flashes the same blue TING; she smiles: "Interesting." Last: "Rohan akela player nahi tha."
**Part 5: Rank** — Hook: Meera in the library: "Level 5? Cute. Main 27 pe hoon." Beats: 10,000 players, monthly ranks, Rank 1 wins a Vardaan. "Mujhe woh wish chahiye. Mere raaste mein mat aana." Twist: past winners — "5 saal pehle... Vikram Verma." His father. Last: "Papa... yeh game khel chuke the?"
**Part 6: Papa ka phone** — Hook: "Us raat Rohan ne Maa se pehli baar seedha sawaal poocha." Beats: Maa denies; at night he opens her locked steel trunk: Papa's old phone, same crack, same UTTHAN icon, battery 1%. Twist: last unsent message: "Sunita, Rohan ko yeh app kabhi mat dena. Woh mujhe dhoondne aayega." Screen dies. Last: "Papa nahi chahte the ki Rohan unhe dhoonde. Kyun?"
### Act 2: The price
**Part 7: Bina haath uthaye** — Hook: "Chhutti ke baad. Peeche ki gali. Paanch ladke. Ek Rohan." Beats: Level 10; quest "Bina haath uthaye jeeto"; slow-mo dodges until the gang is exhausted; Vicky's last swing — he collapses with a nosebleed, nobody touched him. Twist: TING! "Level 11. STR +5." Last: "Vicky gira... aur Rohan ka level badh gaya."
**Part 8: Keemat** — Hook: "Hospital. Doctor bole: Vicky ka sharir andar se khaali ho raha hai." Beats: Rohan opens stat details: "STR +5. Source: Vicky Malhotra." Every stat has a name: neighbour uncle, gym boy, a classmate. Twist: "Level badha. Keemat chukayi gayi." Every level was stolen. Last: "Rohan strong nahi ho raha tha. Woh logon ko kamzor kar raha tha."
**Part 9: Saza** — Hook: Rohan switches the phone off: "Ab koi quest nahi." Beats: phone turns itself on: "Quest refuse kiya. Penalty timer: 24:00:00." Morning: Pihu tries to say "Bhaiya" — no voice. Twist: timer still running: "Agli penalty: Maa." Last: "Khelna gunaah tha. Na khelna... usse bhi bada."
**Part 10: Baba ka sach** — Hook: Rohan runs to the crossing: "Baba, aap jaante the na?" Beats: Baba was Level 80; refused to drain, penalty took his eyes. "Nikalne ka ek hi raasta hai: isse banane wale ko dhoondho. Uska naam hai Sutradhar." Twist: "Sutradhar tumhe har roz dekhta hai. Woh tumhare school mein hai." Last: dark office, a cup of tea, a phone with a GOLD UTTHAN icon. No face.
**Part 11: Meera ki wajah** — Hook: "Meera ki rank ek raat mein 9 se 2 ho gayi." Beats: hostel with 30 students too weak to stand; Meera cries: mother on a ventilator, the Vardaan is her only hope. "Tum bhi toh le rahe ho. Fark bas itna hai ki main maanti hoon." Twist: hidden quest "Bina kuch chheene, kisi ko utha ke dikhao." He teaches Pihu to whistle all night. TING! Penalty timer stops; Pihu: "Bhaiya." Last: "Ek doosra raasta tha. Jahaan kisi ka kuch nahi chheenna padta."
**Part 12: Rank 1** — Hook: "Mahine ki aakhri raat. Ranking list aayi." Beats: Rohan Rank 41, Meera Rank 2, Rank 1: KABIR MALHOTRA, Vicky's perfect elder brother. Flashback: little Vicky growing weaker while Kabir topped everything. Twist: Kabir has drained his own brother since childhood — that's why Vicky bullied. Last: "Jisse Rohan sabse zyada darta tha... woh khud ek shikaar tha."
**Part 13: Dushman ka dost** — Hook: at Vicky's hospital bed: "Tujhe ek sach batana hai." Beats: Rohan tells everything; Vicky laughs, then breaks: "Bhaiya ne mujhe hamesha kamzor rakha... aur maine tujhe." Apology, fist bump. Twist: door opens — Kabir, smiling, peeling an apple: "Zero... tumne mera khilona chheen liya." Last: TING! Kabir's level above his head: 94.
**Part 14: Wapas zero** — Hook: "Level 94. Level 19. Rooftop." Beats: Rohan loses fast; Kabir grabs his wrist, blue light flows out: 19, 12, 7, 2. Kabir: "Tumhare baap bhi aise hi gire the." Twist: Kabir knew his father. Last: rain, Rohan blacks out. "Level 2."
### Act 3: The real rise
**Part 15: Papa ki diary** — Hook: "Teen din. Rohan kamre se bahar nahi nikla." Beats: Pihu slides Papa's diary under the door: "Papa ne kaha tha, jab bhaiya haar jaaye, tab dena." Diary: "Maine UTTHAN logon ko uthane ke liye banaya tha. Mere partner ne ise ulta kar diya. Ab yeh logon ko gira ke khud uthta hai." Twist: last page photo of Papa with his partner, face torn off, holding a cup of tea. Last: "Woh chai ka cup... Rohan ne roz dekha tha."
**Part 16: Rakshak** — Hook: "Naya plan. Kisi se kuch nahi lena. Sirf dena." Beats: one-day montage, Rohan + Vicky (crutches) + Baba help 100 people (stuck rickshaw, maths for a kid, old lady's bags, lost wallet), small TING +1 each. Twist: at the 100th, screen turns GOLD: "Hidden class unlocked: RAKSHAK. Jo doosron ko utha kar khud uthta hai. Pichla Rakshak: Vikram Verma." Last: "Level 2 se Level 30. Aur kisi ka kuch nahi chheena."
**Part 17: Gayab** — Hook: midnight, Meera at his door, shaking: "Rohan, tumhe kuch dikhana hai." Beats: winners list of 5 years — every winner MISSING, incl. Vikram Verma. "Vardaan wish nahi hai. Jaal hai." She returns her stolen stats and joins Rohan. Twist: every entry signed "Approved by: Sutradhar — D." Last: "D... Deshpande?"
**Part 18: Ranking Night** — Hook: "Purani mill. Aadhi raat. Top 50 players. Aur Rohan." Beats: Rohan vs Kabir rematch; Kabir drains, Rohan doesn't; the 100 people he helped send blue threads of trust; he matches Kabir. Twist: Kabir freezes, blank eyes, speaks in an old man's voice: "Shabaash, Rohan. Bilkul apne baap jaise." Last: slow footsteps, the sound of someone sipping tea.
**Part 19: Sutradhar** — Hook: Principal Deshpande walks in clapping: "Main tumhe har roz bacha sakta tha. Par mujhe dekhna tha, tum kitna uthte ho." Beats: Papa's partner; takes a cut of every drained stat; Kabir his puppet. Offer: "Rank 1 ban jao. Vardaan mein apne papa ko maang lo." Rohan refuses, gives every level back (Vicky, Kabir, hostel kids, Baba's sight) → Level 0. Deshpande laughs. Twist: "Secret condition met: Level 0 by choice. ADMIN ACCESS UNLOCKED." Last: Deshpande's teacup falls and shatters.
**Part 20: Zero se shuru** — Hook: "Ab Rohan game khel nahi raha tha. Game chala raha tha." Beats: Rohan BANs the Sutradhar; stolen strength flows back to 10,000 players; Deshpande ages 30 years and runs into the dark; Baba sees a sunrise. Twist: locked profile "Player 001: Vikram Verma. Status: ZINDA. Location: Level 100." Last: new quest "Apne papa ko dhoondo." Rohan: "Zero se hi shuru hota hai sab." End card: LEVEL ZERO, Season 2 jald.

## Format rules for every part
1. 0:00–0:01 "LEVEL ZERO / PART N" cover frame (Shorts + IG use it as cover; thumbnailOffset 500 ms).
2. 0:01–0:04 the hook line — never a recap.
3. 2–3 beats, max 2 locations, max 3 speaking characters.
4. 0:45–0:55 the twist (TING / zoom / freeze). 5. Last line + "PART N+1 KAL" end card.
6. Caption: a two-sided comment question tied to the twist. 7. Title: "<curiosity line>... | LEVEL ZERO Part N".
