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
