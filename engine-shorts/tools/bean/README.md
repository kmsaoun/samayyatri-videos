# The bean cast (our own characters inside the animation engine), used from #20 on (Khaled's yes, 22 Dec 2026)

`tools/setup.sh` adds it to the engine by itself (prints "bean cast added"). Pictures: `characters.jpg` (12 people),
`faces.jpg` (all faces). A full worked film: `example/scene.py` (video 18 redone; needs sk18's voice.mp3 beside it).

```python
from engine.characters import pose                       # same pose()/walk() calls as the engine's own people
from engine.characters.bean import BeanSpec as B, talk_shape
hero = B("Hero", "#1f8f8a", hat="trapper", hatcol="#8a4a24", scarf="#e5262f", belt="#5a3418", collar="")
head, H = pose(m, t, hero, V(0,0,0), yaw=.3, expression="excited", talk=talk_shape(WORDS, t, line=1), hands=[...], id="hero")
Scene(..., cast=(hero, ...))                             # list every BeanSpec here
```
- Looks: body colour; hair short/sidepart/bald/balding/topknot/bun/curly/braid/long/spiky/none + haircol; hat none/peaked/flat/
  top/turban/bowler/trapper/chef + hatcol, hatband; collar, buttons ("" = none), belt, tie, bowtie, braces, sash, apron, scarf,
  hivis, tag, star, chain; beard full/goatee, mustache walrus/handlebar, beardcol; glasses, bindi, earrings, stubble; fat 0.9-1.25,
  tall 0.8-1.1.
- Faces: neutral smirk sly happy laugh excited content sad cry scared shock surprised worried confused angry furious tired
  thinking blink yawn (smile, squint, determined also work).
- `talk=` moves the mouth: use it when a character says the line to camera ("Bola, ..."), not under the narrator.
- Every character needs a different body colour AND a different hat or hair AND shape. Hero look changes every episode.
- Hands are round balls: show an action with the prop in front of the hand, no pointing fingers.

## Framing (heads are bigger than the engine's: head centre ~2.73 high, radius 0.62, top hat up to ~4.0)
- One person, head to belt: F(p, 2.3, 6.2, .., fov 38). Two people: distance 9-10, fov 42-46. Face close-up: distance 5.5-6.
- Side view: the face slides round to the camera by itself, so profiles still act.
- ALWAYS run `.venv/bin/python tools/headcheck.py stories/<slug>` before drawing stills (seconds, no drawing): no "FIX" line may
  last longer than ~0.4 s. It can't see a wall in front of the camera (a plain brown still = camera inside a house): the still sheet does.

## Lessons from #20 (sk20_gaay_ka_teeka)
- Coloured props without new materials: `from engine.characters.bean import blob, tube` and draw with k=81, any colour,
  edge=0.018 for the ink outline. sk20's scene.py has ready helpers: `cow()` (moo lifts the head), `horns()` and `spots()`
  on a head returned by pose(), `germ()` (spiky ball with a face), `jar()`, `bat()`.
- Groups in portrait: pack people 0.65-0.95 apart in two rows (front/back 1.2 apart), and pull the camera back ~1.3x;
  side-by-side rows of 5+ always cut the edge faces after the punch-in.
- Two people facing each other: keep them >= 1.9 apart and turn both ~40° to the camera, or their heads merge.
- A character not needed in the last shot is better left out than crossing the frame edge in the loop pull-back.

## Lessons from #21 (sk21_rubber_ka_jhaadu)
- Sets need their trees kept inside their own area: a second set 30 units away scattered pines over the first set's cameras
  (camera "behind a tree", one shot all white). Put sets >= 60 apart and keep random pines within ~15 units of their own origin.
- Vehicles from blobs work well: sk21 has `tram()` (open front platform, snowy glass, swinging wiper), `car()` (early or
  modern with wipers), `wiper()`, `mop()`, `squeegee()`. A glass box in front of a driver hides his face from most angles:
  keep windshields low and narrow.
- The silent beat: `tools/mix_duck.py STORY VOICE OUT.wav BEAT_START BEAT_END` lowers the music to x0.3 there (60 ms ramps).

## Lessons from #22 (sk22_safed_bottle)
- Desk scenes work: people stand behind desks at top height 1.3; a typewriter with a standing page (`typewriter()`, `page_marks()`
  with typo / white cover / black smear on both faces) reads from the FRONT: close-ups of a prop in someone's hands are framed from
  in front (F(page, 0.45, 3.5, ...)), never from behind the person (the camera ends up inside their body).
- A hand near the face hides the mouth: keep held tools (brush) coming in from the side, not from below the chin.
- m.rod(..., 81) glows orange: rods need a real material (44 wood, 48 brass); colour via blob/tube only.
- Dark brick walls + "dusk" pulled brightness to 0.35; a white office wall (13) and "dawn" for the garage gave 0.47 with the same grade.
- Walls must be taller than the widest shot sees (an office wall of 8 showed sky in a 15-unit wide shot): use 14.
- `tools/../sk22_safed_bottle/` has `bottle()` (nail-polish bottle with red band), `brush()`, `eraser()`, `desk()`, `typewriter()`.

## Lessons from #23 (sk23_khada_thaila)
- `blob()` is an ellipsoid: anything box-shaped (bags, crates, books, machines) reads as a potato or a pot. sk23's scene.py has
  `sbox(m, pos, size, col, R, edge)`: a super-ellipsoid coloured box with an ink edge (|q|^0.22), same call shape as blob.
- Ready props there: `env_bag()` (thin envelope bag that tips over its thin side), `flat_bag()` (square-bottom bag, open mouth,
  optional eyes for the silent stare), `machine()` (wooden/iron box machine with crank, paper roll, chute), `chulha()`, `patent()`, `diary()`.
- Court/crowd scenes: draw the crowd and the judge only in the wide shots; in close-ups they always cut at the narrow portrait edges
  (headcheck went from 112 cuts to 4 just by that).
- Warmth over target (+0.149) came down to +0.096 by swapping wood/brick walls for navy (35) and white (13); no grade change.
- An explainer with a person as the subject (shopkeeper) pulls focus from the object: close-ups of the objects alone read better.

## Lessons from #24 (sk24_patang_ka_pul)
- A gorge without a terrain function: two big cliff boxes (stone 25, snow 24 on top, TOP=5) with a water box (49) between them; people stand at
  y=TOP. Small rocks/ice in world() need `m.ball(p, radii, k, n=16, m=10)`: `blob()` always wants a colour.
- Person + something high above (kite, drone) in portrait: put the camera so the line from the person to the object runs AWAY from it
  (e.g. camera behind-left at yaw -22..-30); side-on they never fit in the narrow frame together.
- Ready props in sk24's scene.py: `kite()` (diamond with tail, optional eyes), `string()` (sagging line, any thickness/colour), `cannon()`,
  `teacup()`, `drone()`, `sack()`, `splash()`.
- A flying object over a wide gap: frame it close, camera below looking up (sky behind) and keep its travel short; a wide shot made it a speck.
- Snow + white sky + water measure bright and cool (0.58 / -0.12) with the engine grade.
- Whisper can hear "ladke" as "ladki": re-run Whisper on the line alone; if it still says ladki, re-voice that line and splice it in.

## Lessons from #25 (sk25_kaagaz_ki_nali)
- Ear on someone's chest: let the patient STAND and solve the listener's base from the chest point (`rival_base()` in sk25's scene.py:
  head_at() with lean 1.2, base = chest - dir*0.6 - head offset). A seated patient puts the chest so low that the listener's feet sink
  through the floor; a plain lean of 0.5 only reaches the patient's face. Camera in front, on the side the listener faces.
- A top hat on a bent-over character hides his face from most angles: give leaning characters hair, not tall hats.
- Hair and beard the same colour as the white face read as one blob: use dark hair/beard on a character seen close.
- Sound you can see: `ring()`/`waves()` in sk25 (circles travelling along a line); rings must be bigger than the tube they travel through.
- Ready props there: `paper_tube()`, `sheets()` (paper stack rolling into a tube), `wood_tube()`, `newspaper()`, `heart()`, `stetho()` (worn
  round the neck), `stetho_free()`, `eyes()` (googly eyes on any object for the silent stare), `bed()`, `desk()`.
- Portrait rooms: a 5-unit bench with a kid at each end never fits; 3 units with kids 3.7 apart does (wide shot at distance ~12).
- Whisper (medium, hi) can skip a 9 s stretch even when the line has some matched words: re-run it on fixed windows over that stretch
  (WIN=start-end in our align.py approach) and merge.

## Lessons from #26 (sk26_ulti_chhalaang)
- Bodies in the air: pose() puts the hip at o + LEG*tall, so for a jump compute the hip you want and pass o = hip - (0, LEG*tall, 0);
  lean -pi/2 lies a bean on its back (head toward -z when yaw 0), lean > pi/2 hangs the head below the hip (an arch); feet=[(pos, None)]
  puts the feet anywhere. The head keeps facing the camera (H has no lean): reads well as a cartoon. sk26's `flop()` (curved run-up,
  backwards arch, landing on the back), `straddle()` (face-down roll), `arched()` (frozen over the bar) and `run_pose()` are ready.
- A bar along X seen from the side (yaw 80-90) is end-on and the flight leaves the narrow portrait frame: film jumps at ~60° (`SIDE()` helper,
  target ~0.7 behind the bar, distance 12). Time the top of the arc onto the key word (t0 = word - 0.45*dur).
- Box 37 signs read correctly only from -x (mirrored from +x). Draw a sign box inside animate() for its one shot when it must not show elsewhere.
- Footprints on a coloured apron need y above the apron top (0.09), or they vanish.
- Ready props: `bar()` (uprights + striped crossbar that can fall), `mat()`, `medal()`, `truck()` (with eyes for the stare), `bow()`,
  `dupatta()` (cloth that opens into an upside-down V over a clothesline), `dot()`, `arrow_down()`; stadium stands with a cheap crowd in `field()`.

## Lessons from #27 (sk27_chhe_dot)
- Indoor rooms: `room()` in sk27's scene.py (floor + back wall + two side walls, 14 high, cream 31) with "dusk" for night scenes kept
  brightness ~0.41 and warmth +0.10 (wood floors); a full night shot ("night" light) is fine for one short beat.
- A close-up hand for an object (fingertip on dots): draw it lying palm-down and coming in from the side with a sleeve (`finger()` in sk27).
  A finger pointing straight DOWN with a round palm on top read badly (a rude shape): never draw that.
- Held props in front of the chest cover the face in a medium shot: hold cards/books at belt height or to the side.
- Ready props in sk27: `paper()` (dots appear as he pokes), `awl()`, `holes_sheet()`, `open_book()` with raised letters (`letter()`, A B C D
  E H L O ?), `big_book()`, `dice()`, `cell6()`, `card12()` (12 dots shrinking to 6), `sieve()` (chhalni with eyes), `stove()` with fire,
  `bubble()` (thought bubble whose letters vanish), `panel()` (lift buttons with braille), `candle()`, `bed()`, `snow()`.
- Tools added: `tools/whisper_words.py` (faster-whisper word times, optional window), `tools/align_words.py` (char-level difflib),
  `tools/measure.py` (brightness, blacks, saturation, warmth, LUFS).

## Lessons from #28 (sk28_machhar_tum_hi_kyun, first "Aisa Kyun?")
- People asleep on floor mattresses: `sleeper()` in sk28's scene.py: yaw=pi, lean -1.45 (head toward the camera at +z), hip y 0.55, feet
  along -z, and **turn = pi** so the head faces the camera (without it you see the back of every head); sit 0..1 sits them up with the same call.
  Pillow drawn under the returned head, blanket blob over the legs. A row of 5 sleepers 1.3 apart: film it at ~34° (row going into depth).
- `mozzie()` (cartoon mosquito: striped body, big eyes, nose, 6 legs, flapping wings; options hat/lens = detective, bow = lashes and bow,
  belly, card) and props `slipper()`, `bucket()` (water, handle), `eggs()`, `larva()`, `tiffin()` (person standing inside), `flower()`,
  `wavy()` (smell lines), `puff()` (breath), `halo()` (heat rings / crosshair).
- Sign box 50 (red) is unreadable under "dusk": draw short words as gold tubes on a red card (VIP in sk28).
- F() with a big yaw can put the camera inside a side wall in the loop pull-back (all-blue frame): keep eye x inside the room.

## Lessons from #29 (sk29_khud_ko_gudgudi)
- A prop on someone's BACK (wind-up key) is invisible when two people face each other at ~35° to the camera: put the gag on top of the head.
- `qmark(m, q, k, col, s)` in sk29 draws big: s 0.75 is enough in a medium shot; keep them beside the head, not above it (the frame top
  is close to the head in portrait).
- A face close-up with the hand at the mouth (thinking, looking at a wristwatch) hides the mouth: keep the hand at chest height to the side.
- Ready props in sk29's scene.py: `robot()` (table robot with eyes, antenna, red knob and an arm to any wrist point), `feather()` (peacock),
  `windkey()`, `clipboard()` (with a hand drawing, tick or ?), `panel()` (desk + meter with coloured arc and needle + TICKLE sign box 50 + a
  lever 0..1), `joystick()`, `wclock()`, `wiggles()` (tickle marks), `tears()` (laugh tears), `stars()`; rooms home/clinic/brain/lab/office.
- Day rooms with pale walls measured 0.57 brightness; deeper teal/blue/pink walls and warm floors brought it to 0.52 (still over target).

## Lessons from #30 (sk30_pyaaz_rulata_kyun)
- **Use the renderer's shot name in animate(): `n = getattr(m, "shot", None) or SHOT(t)`.** With SHOT(t) the motion-blur samples just before a
  cut drew the OLD scene through the NEW camera (34 s in the draft: an empty set with a stray "?"). Do this in every new scene.py.
- A family of 4 in a kitchen (one behind an island, two in front, a short one behind): front pair 2.5 apart, camera 9.6 away, fov 46; close-ups
  draw only the people they need; the neighbour/extra person only in her own shots.
- A prop that "rolls in and stares" must be big (scale ~1.2) and on the floor beside the hero's feet, not behind him at counter height.
- Ready props in sk30's scene.py: `onion()` (red onion with stripes, sprout, roots; moods innocent/happy/sad/angry, halo, tear, helmet, fists,
  white flag), `rings()` (onion rings), `knife()` (sharp thin / dull thick), `board()`, `tv()` with a marigold `garland`, `garland_on()` (neck),
  `plate()` with samosas, `pot()` of curry with steam, `magnifier()`, `bag()` (cell bags with eyes that burst), `puffs()` (gas cloud with sly
  eyes), `drops()`, `eyeball()` (giant eye with red veins and a lid), `bell()` (ringing), `mouse()` (runs, bites, cries), `stand_eat()` (bowl and
  spoon); sets kitchen (island, TV corner), inside-the-onion, eye room, field.
- Dusty ochre kitchen walls (#c48a3e) + muted teal (#2a7470) took brightness from 0.508 to 0.474 with the same grade.

## Lessons from #31 (sk31_jamhaai_kyun_failti_hai)
- **New face "yawn"** (mood 19 in bean.glsl / MOODS in bean.py): closed sleepy eyes, raised brows, tall open mouth with tongue. Ease into it
  with `tired` + talk=3 for ~0.2 s (sk31's `yw()` / `yface()` helpers), arms up (stretch) for a big one.
- **Sitting on a sofa:** sk31's `sit()`: hip at y 0.82 over the seat, `o = hip - (0, LEG*tall, 0)`, feet=[(floor point 1 unit forward, None)];
  head ends at ~2.49. Four people 0.9 apart on a 4.7-wide `sofa()` need a 13.8 camera distance at fov 46 for the wide shot.
- People falling asleep sideways must all fall the SAME way (domino): a head banking toward a neighbour merges with it on camera.
- A brain drawn as two side-by-side spheres reads as a heart or a bottom: draw it from the side, one wide blob + a bumpy outline of 8 blobs +
  thick wavy folds + a small cerebellum (`brain()` in sk31).
- Ready props in sk31's scene.py: `sofa()`, `tvset()` (any rotation), `lamp()` (on 0..1), `switch()`, `dog()` (sitting, moods neutral/yawn/sleep/
  happy, lie 0..1, wagging tail), `phone()`, `tank()` (oxygen), `mask()` (clear mask that leaves the mouth visible + hose), `brain()` (heat 0..1,
  sweat, cool air), `ac()`, `bubble()` (thought bubble with a yawning face), `rings()` (sound rings from A to B), `zzz()`, `table()`, `clipboard()`.

## Lessons from #32 (sk32_paani_mein_ungliyan_sikudti_kyun)
- **Close-up hand:** `bighand()` in sk32's scene.py: palm to the camera, four fingers up + thumb, sleeve in the hero's colour, w 0..1 = wavy ink
  wrinkle arcs on the fingertip pads (raisin fingers), `dead=i` = that finger stays smooth with a white shine and a yellow "nerve" cable plugged
  into the finger itself, unplugged from a socket below (a cable starting at the palm did not read). Frame the WHOLE hand (distance ~5-6 at fov
  40-42): cut fingertips hid the point of the shot.
- A "something rolls in and stares" prop at the hero's feet needs scale ~1.5 and z ~0.8 in front of him, or the frame bottom cuts it.
- A raisin is brown (#7a4226) with dark wavy lines; purple read as a hairy monster.
- Skin cut-open view: `slab()` (pink block, red vessels along the front face that narrow, blood cells flowing, a top layer of flat blobs that
  turns wavy). Tall narrow blobs on top read as teeth: keep the folds low and wide.
- A pocket on a dress: sbox on the body front at hip + (0.25, 0.5, 0.7*fat) turned with the character's yaw; something "in the pocket" pops up
  out of its top edge. A pin held in front of the chest at face height covers the face: hold it low and to the side.
- Other ready props: `raisin()`, `sponge()` (swells, eyes), `bowl()`, `marbles()`, `tyre()` (treads, spokes, spin), `pushpin()`, `balloon()` (the
  hero as a balloon with a pop), `thought()`, `bucket()`, `mug_in_hand()` (pouring), `stick()` (walking stick), `stopwatch()`, `rain()`,
  `car_costume()` (red box car with 4 tyres round the hero's waist); sets bathroom (teal tiles), hand counter, inside the skin, brain room,
  two labs, rainy road.
- On a 2-core machine the 540p draft took 67 min and the 1080p clean plate ~12.5 min per 150-frame segment (~2.9 h for 66 s).

## Lessons from #33 (sk33_gola_sir_dard_kyun)
- A held lolly/gola: put the HAND at head - 1.12 and the ball on a 0.42 stick above it, so the ball sits beside the mouth; a hand at head - 0.5
  put the ball right over the face.
- Effects on a face: cold puffs must be small (0.035-0.085) and drift sideways from the mouth; a pain burst goes at head + (0, 0.5, 0.62) with
  rays ~0.35 long, or it covers the eyes.
- A stick with a crossbar in a mound reads as a cross (religious): a tiny grave is a mound + one bare stick + a flower.
- Red blood pipes on a pink palate vanish: use a pale cream-pink surface (#f8d8d0) and make the squeeze big (radius 0.14 -> 0.04 -> 0.23).
- "Inside the mouth" set (mouth room in sk33's scene.py): palate box with teeth along its front edge, pipes, yellow nerve cable, a tongue blob
  that can arch up against the roof (a tall narrow tongue column read badly: use one wide blob). A bean walking on the tongue must stand in
  front of the teeth row (z +1.3) and be filmed from slightly below, or the flat cap hides the face.
- Ready props: `gola()` (eyes option), `cart()` (box 50 sign "GOLA" reads in noon light), `icecube()`, `dryer()`, `smoke()`, `pain()`,
  `coldpuffs()`, `bill()` (paper on the forehead), `envelope()`, `mound()`, `cap()` (a hat as a prop so it can be taken off), `run_pose()`.
- Day street with pale buildings measured 0.500; muted buildings (#b8643a, #2f9080, #b05a80...) and a darker road took it to 0.454.

## Lessons from #34 (sk34_apni_awaaz_ajeeb_kyun)
- **Phone close-ups:** `bigphone()` in sk34's scene.py (chat screen, voice-note bubble with waveform + play triangle, blue double ticks, a
  delete pop-up with two buttons that flash on press, a grid of up to 46 tiny faces = "seen by", optional eyes). Frame it at distance 2.1-2.5,
  fov 40. A pressing hand must be SMALL (`hand_at()`: sleeve radius 0.045, hand 0.055): the normal hand size covered the whole bubble.
- A 2D diagram on a board (`board()`: head in profile, a blue dotted air arc with travelling rings, a white jaw bone with orange pulses, bass rings
  at the ear) reads well; frame close-ups on the head centre at distance >= 7 (closer cut the ear and the arc).
- `shades()` (sunglasses that drop onto a head), `tape()` (tape over a mouth, drawn with the head's H), `vib()` (rings round a head), `dogbone()`, `redx()`.
- "night" light turns white faces blue (the hero stopped reading as the hero): use "dusk" for a dark, moody beat.
- Colour: a terracotta back wall (#b0683a) with the red sofa and wood floor took warmth from -0.03 (teal walls) to +0.21, over target; a muted
  sand/beige wall or one cool side wall is the middle ground.
- A quoted playback line can sound like a phone: band-pass only those seconds of the voice before the mix
  (`ffmpeg -af "highpass=f=550:enable='between(t,a,b)',lowpass=f=2800:enable='between(t,a,b)'"`).
