# Faces, extras and brown lines (11 Dec 2026)

Khaled asked for real expressions, not just mouth changes, and for brown lines instead of black.
This base kit (copied for every new Sachchi Kahaani / English story film) now has:

- **22 faces** for `Pose.face`: neutral, happy, laugh, excited, proud, smirk, smug, sad, cry, scared, shock,
  surprised, worried, confused, thinking, suspicious, disgusted, embarrassed, relieved, angry, furious, tired, sleepy,
  determined, blow. Contact sheet: `docs/faces.png`.
- **Extras on any face** (`Pose`): `sweat` 0-3 drops, `tears` 0-1, `flush` 0-1 red cheeks, `vein` anger mark,
  `gloom` 0-1 blue dread lines. Some faces add their own (scared: sweat; cry: tears; embarrassed: flush + sweat;
  furious: vein + flush; shock / worried / relieved: a sweat drop); a value in the Pose overrides it.
- Lip sync (`talk`) still replaces only the mouth, so eyes, brows and extras keep the feeling while he talks.
- **Brown lines**: `INK` in cast.ts and `uInk` in core.ts are `#6e5540`; after the film's light and grade the lines land
  on screen at about #41271b (dark brown, measured on Ulcer frame 150). Don't set them to the on-screen colour: the
  grade darkens them to near-black.
- cast.ts is the newest film's (Barf Ka Jahaaz) so its outfits carry over: hats fur, sailor, bowler, bonnet, fedora,
  visor, hair, bun, pagdi, straw, wrap; arms scissors, stir, stretch, paper, phone, torch; coats.

How to use: pick the face that matches each line's feeling, change it on the key word behind a blink, and use the
extras for strong moments (sweat when caught, tears at a loss, flush when mocked, vein when furious).

# More characters (13 Dec 2026)

Khaled asked for more characters: new faces, new hairstyles, new dresses. All new parts are in `src/engine/cast.ts`
(CastSpec), drawn with the same brown INK lines. Contact sheet: `docs/cast_new.png`.

- **7 new hairstyles** (`hat`, coloured by `hatColor`): `curly`, `sidepart` (neat combed, a parting), `bald` (shiny top,
  grey sides: older men), `long` (centre parting, falls past the shoulders), `gibson` (1890s-1910s piled-up pouf with a
  top knot), `braid` (one plait over the shoulder, ribbon colour = `hatStripes`), `spiky` (a young lad).
- **Face details**: `glasses: 'round' | 'square'`; `beard: 'full' | 'goatee' | 'stubble' | 'mutton'` (in the `hair`
  colour); `mustacheStyle: 'handlebar' | 'walrus'`; `wrinkles` (forehead lines, smile folds, crow's feet: older
  people); `freckles`; `bindi` (colour); `earrings` (colour).
- **Clothes**: `dress` (long skirt to the ankles), `kurta` (knee-length tunic with side slits), `tie`, `bowtie`,
  `suspenders`, `pinstripes` (on the vest), `sash` (shoulder to hip: an official's sash, a dupatta or saree pallu).

Casting rule: every film has at least 5 people who look different at a glance (silhouette first: hair shape, height,
belly, skirt or coat), including at least one woman and one older person where the story allows. Mix the new parts
with the older hats and coats; don't give two people the same hair + body colour.
Note: the walrus mustache covers the top of the mouth, so lip sync shows less on that character.

# THE STANDARD LOOK from 13 Dec 2026: Ricks-Clips-style bean cast (`bean: true`)

Khaled compared our cast with Ricks Clips screenshots and chose this as the standard for every Sachchi Kahaani /
Samay Yatri film. **Give every character `bean: true`.** Sheets: `docs/cast_bean.png` (12 example people),
`docs/faces_bean.png` (all expressions on a bean head).

What `bean: true` does (all in `src/engine/cast.ts`):
- an egg-shaped body (narrow shoulders, widest low down) in one flat strong colour with one soft shadow, no weave;
  the costume is drawn on it: collar flaps, button placket, and optional `belt`, `badge` (star), `nametag`, `hivis`
  (vest with silver bands), plus the older `suspenders`, `sash`, `tie`, `bowtie`, `waistcoat`;
- white round heads with a thicker outline and a cool grey-blue shadow, no side hair patch;
- very dark brown lines (`#33221f`: close to their near-black, still brown per Khaled's 11 Dec rule);
- the face drawn 1.3x, with wider solid eyes under a heavy flat lid (the sly look) on the eye-based faces;
- fuller hair down the sides for `hair`, `bun`, `topknot`; arms hang just outside the body.
New hats: `peaked` (uniform cap: crown `hatColor`, band `hatStripes`), `topknot` (onion tuft on top).

Measured (CLIP ViT-B-32, our cast vs 6 Ricks Clips characters cut out onto the same plain background):
heads 67.8 / whole 62.3 for bean, vs 63.9 / 60.6 for the old vest style and 60.3 / 54.7 for realistic faces.
Their own characters score about 57 against each other, so this is within their style's range.
Not built for bean: `faceStyle 'real' | 'cute'` and the realistic suit (`jacket`, `sleeves`, `trousers`, `shoes`)
exist (docs/cast_suit.png) but Khaled preferred the bean look; don't use them unless he asks.
Casting: at least 5 clearly different people per film (silhouette, hair, hat, body colour), at least one woman and one
older person where the story allows; hero colour different from recent episodes.
