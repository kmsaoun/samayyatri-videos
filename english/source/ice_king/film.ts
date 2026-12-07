// The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
// look and a night look (StarterDay and StarterNight run this same file). A TEMPLATE to start a new film from: the machinery is the worked example's
// (films/mill/film.ts) cut to the minimum; the place, the actor and the shots are placeholders.
// Change for your story (marked YOURS): W (your words), the cast in the constructor, the shot list, and the light
// in looks.ts and the sets in world.ts.
// Keep: the Shot fields, the camera helpers, join(), frame()'s motion blur and dissolves, the ink pass and the grade.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { BAR, BOSTON, buildWorld, CALCUTTA, ICEHOUSE, ISLAND, MOON_SKY, PRISON, World } from './world';
import { CELL, EnvKind, HOT, Look, LOOKS, Mode, PUB, SHED, skyLight, SUN, TRIM, WINTER } from './looks';
import lineTimes from './lines.json';
import words from './words.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30; // a dissolve's length: 9 frames (mill round 94: the reference's are 5 to 9)
/** fov is vertical, in degrees. A 9x16 frame is 0.56 as wide as it is tall: line things up in depth, not side by side. */
export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }

// ---------------------------------------------------------------- shots
export interface Shot {
  id: string; // a name you'll recognise in the logs
  a: number; // start and end, seconds: always from W
  b: number;
  dissolve?: boolean; // comes in on a dissolve of D (else a cut): keep them for changes of place
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void; // place the cast (f.put) and move anything that moves
  blur?: number; // motion-blur subframes at quality 1 (default 2, raised on fast moves)
  shutter?: number; // in frames; unset = adaptive (blur only on fast moves)
  shutterMax?: number; // a ceiling on the adaptive shutter: a face stays readable through a fast move
  grade?: (t: number) => Partial<Grade>; // on top of the look's grade
  aperture?: number; // depth of field (0, the default, is off); the focus is where the camera aims
  hand?: number; // the handheld wobble's strength (1 = default, 0 = locked off)
  focus?: (t: number) => number; // a focus distance override, metres
  part?: (t: number) => Shot; // set by join(): the part on screen at t, for its look, action, lens and handheld
  mix?: (t: number) => { A: Shot; B: Shot; k: number } | null; // set by join(): inside the move, both parts and how far along
}

// ---------------------------------------------------------------- joins: two shots as one camera move
// The reference's cut rate is usually far under one cut per line (the worked example's reference 5.5 to 21 a minute;
// a starter film that cuts on every line measured 36). A join turns a cut into a camera move: shot A until `at`, then
// a move of `blend` seconds into shot B, the cast switching to B's places at `at`, inside the move's motion blur.
// What reverse-video's cut detector still counts as a cut (all found by measuring, none visible on stills):
// - a move under about 0.7 s (a 0.3 s whip measured as a hard cut): keep `blend` at 0.7 to 1.4 s;
// - the light switching in one frame inside a smooth move: here the whole look blends inside the move (every light,
//   the cast's tint, the fog, bloom, depth of field and the grade), so give each shot its own look freely;
// - someone vanishing in front of the lens when the cast switch: put the same people in both shots, or keep the
//   path clear of them (`lift` cranes the camera over heads on the way);
// - a camera that turns 100 degrees or more: a slid aim point passes under the lens and the move looks at the floor;
//   `turn` turns the camera on the short arc instead. Only where the aims are far apart: turning every join made
//   more hard cuts, not fewer.
// Check a join on the measured render (scripts/cutspots.py on its work folder, or the detector's cut list), never on
// stills: three rounds of a test film "passed" on stills a few frames apart and the detector still counted the cut.
/** Two shots as one camera move into B, centred on `at` (seconds, from W). */
function join(A: Shot, B: Shot, at: number, blend = 0.9, lift = 0, turn = false): Shot {
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeInOutCubic(remap(t, at - blend / 2, at + blend / 2));
    const ca = A.cam(t);
    const cb = B.cam(t);
    const pos = ca.pos.clone().lerp(cb.pos, k);
    pos.y += lift * Math.sin(Math.PI * k); // a crane over heads on the way
    const da = ca.tgt.clone().sub(ca.pos);
    const db = cb.tgt.clone().sub(cb.pos);
    let tgt = ca.tgt.clone().lerp(cb.tgt, k);
    if (turn && da.angleTo(db) > 1.75) {
      // yaw on the short arc, pitch and aim distance, from the moving camera
      const la = da.length();
      const lb = db.length();
      const ya = Math.atan2(da.x, da.z);
      let dy = Math.atan2(db.x, db.z) - ya;
      while (dy > Math.PI) dy -= 2 * Math.PI;
      while (dy < -Math.PI) dy += 2 * Math.PI;
      const yaw = ya + dy * k;
      const pitch = lerp(Math.asin(da.y / la), Math.asin(db.y / lb), k);
      tgt = pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(lerp(la, lb, k)));
    }
    return { pos, tgt, fov: lerp(ca.fov ?? 50, cb.fov ?? 50, k), roll: lerp(ca.roll ?? 0, cb.roll ?? 0, k) };
  };
  const mix = (t: number): { A: Shot; B: Shot; k: number } | null => {
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeInOutCubic(remap(t, at - blend / 2, at + blend / 2)) };
    const x = t < at ? A : B;
    return x.mix ? x.mix(t) : null;
  };
  // a joined shot can join again: part and mix look inside
  const part = (t: number): Shot => {
    const x = t < at ? A : B;
    return x.part ? x.part(t) : x;
  };
  return { ...A, id: `${A.id} + ${B.id}`, b: B.b, dissolve: A.dissolve, cam, part, mix, blur: Math.max(A.blur ?? 2, B.blur ?? 2, 3) };
}
/** Join the shot whose id starts with `id` to the one after it, in place. */
function joinAt(L: Shot[], id: string, at: number, blend = 0.9, lift = 0, turn = false) {
  const i = L.findIndex((x) => x.id.startsWith(id));
  if (i < 0 || i + 1 >= L.length) throw new Error(`ice: no shot "${id}" with a shot after it to join`);
  L.splice(i, 2, join(L[i], L[i + 1], at, blend, lift, turn));
}

// ---------------------------------------------------------------- camera helpers. mill also has bez (a curved move),
// keyPath (one camera through many keyframes) and shake (impacts): copy them from films/mill/film.ts as you need them
/** A straight move from p0 to p1 between times a and b. */
function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic) {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}
/** A slow gimbal drift: a little life in a camera that would otherwise sit still. */
function drift(p: THREE.Vector3, t: number, k = 1) {
  return p.clone().add(V(noise1(t * 0.6, 11) * 0.03 * k, noise1(t * 0.5, 12) * 0.02 * k, noise1(t * 0.55, 13) * 0.03 * k));
}
/** Handheld: a small aim and roll wobble at 2 to 6 Hz, the same angle near or far. renderShot applies it to every
 *  shot at the shot's `hand` (mill: the reference's frame-to-frame jitter is 0.5 to 2.5% of the frame's width). */
function handheld(c: Cam, t: number, k = 1) {
  const d = c.pos.distanceTo(c.tgt);
  const a = 0.006 * k;
  const yaw = (noise1(t * 2.4, 21) + 0.6 * noise1(t * 5.5, 22)) * a;
  const pitch = (noise1(t * 2.2, 23) + 0.6 * noise1(t * 4.7, 24)) * a * 0.8;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, yaw * d).addScaledVector(u, pitch * d);
  c.roll = (c.roll ?? 0) + noise1(t * 1.2, 25) * 0.005 * k;
  return c;
}

// ---------------------------------------------------------------- the word times we cut on (YOURS: your words)
const WORDS = words as Word[];
/** When the nth saying of a word starts, in words.json. It throws if the word isn't there: after a new script or take,
 *  fix W and every shot follows (each shot's a, b and action times come from W, never from raw seconds). */
function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`ice: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
const LT = lineTimes as { s: number; e: number }[];
/** line i's start (s) or end (e), from lines.json (voice/words.py writes it with words.json) */
const ln = (i: number) => LT[i].s;
const W = {
  open: 0,
  sends: at('sends'), island: at('island'),
  people: ln(1), captain: at('No'), so: at('So', 0),
  three: ln(2), melted: at('melted'),
  islanders: ln(3), nobody: at('Nobody'),
  loses: ln(4), prison: at('thrown'), times: at('times'),
  everyone: ln(5), diary: at('diary'), let: at('Let'),
  fixes: ln(6), sawdust: at('sawdust'),
  builds: ln(7),
  bartenders: ln(8), once: at('Once'),
  sails: ln(9), expects: at('expects'),
  arrives: ln(10), city: at('city'),
  king: ln(11), rich: at('rich'),
  turns: ln(12),
  end: WORDS[WORDS.length - 1].e + 0.45,
};
export const DURATION = W.end;

/** Lip sync on the words (mill's viseme): a new mouth shape every 2 frames inside a word (1 closed smile, 2 small open,
 *  3 teeth, 4 "O"), a closed smile between. Only for a character saying the words; a narrator off screen needs none. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

// head height of a 1.5 m actor: 1.24 m
const H = (p: THREE.Vector3, dy = 1.24) => p.clone().add(V(0, dy, 0));
const P = (base: THREE.Vector3, x: number, z: number) => base.clone().add(V(x, 0, z));
/** a punchy snap zoom: fov eases fast from f0 to f1 over 0.25 s at time a */
const snap = (t: number, a: number, f0: number, f1: number) => lerp(f0, f1, easeOutCubic(remap(t, a, a + 0.25)));

// the marks
const BO_HERO = P(BOSTON, -1.2, 1.4), BO_L1 = P(BOSTON, -4.2, 2.2), BO_L2 = P(BOSTON, -3.2, 2.6), BO_CAP = P(BOSTON, 1.6, 1.8);
const IS_HERO = P(ISLAND, 0.2, 1.6), IS_A = P(ISLAND, 2.6, 2.0), IS_B = P(ISLAND, 3.4, 1.5);
const PR_HERO = P(PRISON, -1.0, -1.6);
const IH_HERO = P(ICEHOUSE, 0.6, 0.2);
const BA_TENDER = P(BAR, 0.3, -1.4), BA_DRINK = P(BAR, -0.45, 0.9), BA_HERO = P(BAR, 1.0, 1.1);
const CA_HERO = P(CALCUTTA, -0.6, 2.4), CA_1 = P(CALCUTTA, 0.9, 3.2), CA_2 = P(CALCUTTA, -1.5, 3.7), CA_3 = P(CALCUTTA, 1.9, 2.5);

function shots(_L: Look): Shot[] {
  const S: Shot[] = [
    // ---------------- hook: the action, a close view, the reason it's crazy
    {
      id: 'boston wide: ice on the dock, the brig behind',
      a: W.open, b: W.sends, look: WINTER, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.open, W.sends, P(BOSTON, 1.8, 7.5).setY(2.2), P(BOSTON, 0.6, 5.6).setY(1.7)), tgt: P(BOSTON, -0.8, -1.5).setY(1.4), fov: 52 }),
      act: (t, f) => f.put('hero', BO_HERO, { face: 'determined', arms: 'point', armsFrom: 'hips', armsK: smoothstep(0.3, 0.8, t), turn: 0.4, breath: t }),
    },
    {
      id: 'close: he pats the ice',
      a: W.sends, b: W.island, look: WINTER, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: H(BO_HERO).add(V(1.3, 0.1, 1.6)), tgt: H(BO_HERO).add(V(-0.35, -0.3, 0)), fov: snap(t, W.sends, 50, 38) }),
      act: (t, f) => f.put('hero', BO_HERO, { face: 'smug', arms: 'hammer', phase: (t * 1.5) % 1, turn: 0.5, breath: t }),
    },
    {
      id: 'island: where it never snows',
      a: W.island, b: W.people, look: SUN, hand: 0.5,
      cam: (t) => ({ pos: move(t, W.island, W.people, P(ISLAND, -4.5, 5.5).setY(2.2), P(ISLAND, -5.2, 4.2).setY(2.0)), tgt: P(ISLAND, -7.5, -9).setY(3.4), fov: 52 }),
    },
    // ---------------- people laugh, no captain, he buys a ship
    {
      id: 'boston: townsfolk laugh',
      a: W.people, b: W.captain, look: WINTER, aperture: 2,
      cam: (t) => ({ pos: move(t, W.people, W.captain, H(BO_L1).add(V(1.6, 0.0, 2.8)), H(BO_L1).add(V(1.3, 0.0, 2.3))), tgt: H(BO_L1).add(V(0.5, -0.2, 0)), fov: 44 }),
      act: (t, f) => {
        f.put('l1', BO_L1, { face: 'laugh', arms: 'belly', turn: 0.3, shake: 2, breath: t });
        f.put('l2', BO_L2, { face: 'laugh', arms: 'point', turn: 0.5, breath: t + 0.5 });
      },
    },
    {
      id: 'boston: the captain says no',
      a: W.captain, b: W.so, look: WINTER, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: H(BO_CAP).add(V(-0.9, 0.05, 2.2)), tgt: H(BO_CAP).add(V(-0.4, -0.2, 0)), fov: snap(t, W.captain, 46, 40) }),
      act: (t, f) => {
        f.put('captain', BO_CAP, { face: 'angry', arms: 'cross', turn: -0.4, shake: t < W.captain + 0.6 ? 3 : 0, breath: t });
        f.put('hero', P(BOSTON, 0.4, 1.6), { face: 'worried', arms: 'down', turn: 0.4, breath: t + 1 });
      },
    },
    {
      id: 'boston: he buys his own ship',
      a: W.so, b: W.three, look: WINTER, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.so, W.three, H(BO_HERO).add(V(0.6, 0.1, 2.2)), P(BOSTON, -0.9, 7.8).setY(2.4), easeInOutCubic), tgt: move(t, W.so, W.three, H(BO_HERO).add(V(0, -0.2, 0)), P(BOSTON, -0.2, -2.5).setY(2.6)), fov: 50 }),
      act: (t, f) => f.put('hero', BO_HERO, { face: t < W.so + 0.8 ? 'determined' : 'smug', arms: t < W.so + 0.8 ? 'coin' : 'up', armsFrom: 'coin', armsK: smoothstep(W.so + 0.8, W.so + 1.2, t), coinMark: '$', turn: 0.2, breath: t }),
    },
    // ---------------- the island: melted, nobody buys
    {
      id: 'island: arriving, the ice melting',
      a: W.three, b: W.islanders, look: SUN, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.three, W.islanders, P(ISLAND, 3.5, 6.5).setY(2.0), P(ISLAND, 2.6, 3.6).setY(1.3)), tgt: move(t, W.three, W.islanders, P(ISLAND, 0.4, 0).setY(1.2), P(ISLAND, 1.2, 0.8).setY(0.8)), fov: 50 }),
      act: (t, f) => {
        const melt = smoothstep(W.three + 0.5, W.melted + 0.4, t);
        f.world.meltBlock.scale.set(1, 1 - 0.65 * melt, 1);
        f.world.meltPuddle.scale.setScalar(0.4 + 1.4 * melt);
        f.put('hero', IS_HERO, { face: t > W.melted ? 'shock' : 'determined', arms: t > W.melted ? 'flail' : 'hips', armsFrom: 'hips', armsK: smoothstep(W.melted, W.melted + 0.3, t), turn: 0.4 });
      },
    },
    {
      id: 'island: the islanders shrug',
      a: W.islanders, b: W.loses, look: SUN, aperture: 2,
      cam: (t) => ({ pos: move(t, W.islanders, W.loses, P(ISLAND, 3.0, 5.2).setY(1.5), P(ISLAND, 2.6, 4.4).setY(1.45)), tgt: P(ISLAND, 2.2, 1.4).setY(1.1), fov: 46 }),
      act: (t, f) => {
        f.world.meltBlock.scale.set(1, 0.35, 1);
        f.world.meltPuddle.scale.setScalar(1.8);
        f.put('isa', IS_A, { face: 'worried', arms: 'shrug', turn: -0.3 });
        f.put('isb', IS_B, { face: t > W.nobody ? 'smirk' : 'neutral', arms: t > W.nobody ? 'cross' : 'shrug', turn: -0.5 });
        f.put('hero', IS_HERO, { face: 'worried', arms: 'coin', coinMark: '$', turn: 0.5 });
      },
    },
    {
      id: 'island: he loses a fortune (close)',
      a: W.loses, b: W.prison, look: SUN, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: H(IS_HERO).add(V(0.5, 0.15, 1.5)), tgt: H(IS_HERO, 1.1), fov: snap(t, W.loses, 44, 34) }),
      act: (t, f) => {
        f.world.meltBlock.scale.set(1, 0.2, 1);
        f.world.meltPuddle.scale.setScalar(2.0);
        f.put('hero', IS_HERO, { face: 'worried', arms: 'grope', turn: 0.2, emanata: 0.8 });
      },
    },
    // ---------------- prison
    {
      id: 'prison: thrown in, three times',
      a: W.prison, b: W.everyone, look: CELL, hand: 0.6,
      cam: (t) => {
        const k = t < W.times ? 0 : Math.min(2, Math.floor((t - W.times) / 0.28) + 1);
        return { pos: P(PRISON, -2.6, 5.4).setY(1.6), tgt: H(PR_HERO, 0.6), fov: [50, 42, 36][k] };
      },
      act: (t, f) => f.put('hero', PR_HERO, { face: 'shock', arms: 'hang', turn: 0.3, shake: t > W.times ? 3 : 0 }),
    },
    {
      id: 'prison: the diary, by candle',
      a: W.everyone, b: W.let, look: CELL, aperture: 3,
      cam: (t) => ({ pos: move(t, W.everyone, W.let, P(PRISON, 0.8, 1.6).setY(1.4), P(PRISON, 0.4, 0.6).setY(1.2)), tgt: P(PRISON, -0.6, -2.3).setY(0.8), fov: 46 }),
      act: (t, f) => f.put('hero', P(PRISON, -0.9, -1.75), { face: t > W.diary ? 'determined' : 'worried', arms: 'match', turn: 0.4 }),
    },
    {
      id: 'prison: "let those laugh who win" (snap close-up)',
      a: W.let, b: W.fixes, look: CELL, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: H(PR_HERO).add(V(0.3, 0.05, 1.5)), tgt: H(PR_HERO, 1.12), fov: snap(t, W.let, 48, 36) }),
      act: (t, f) => f.put('hero', PR_HERO, { face: 'smirk', arms: 'cross', turn: 0.1 }),
    },
    // ---------------- the fix
    {
      id: 'ice house: packing in sawdust',
      a: W.fixes, b: W.builds, look: SHED, dissolve: true, hand: 0.9,
      cam: (t) => ({ pos: move(t, W.fixes, W.builds, P(ICEHOUSE, 2.4, 4.0).setY(1.6), P(ICEHOUSE, 1.6, 3.0).setY(1.4)), tgt: P(ICEHOUSE, -0.2, -1.6).setY(0.8), fov: 50 }),
      act: (t, f) => f.put('hero', IH_HERO, { face: 'determined', arms: 'hammer', phase: (t * 1.3) % 1, turn: -0.3 }),
    },
    {
      id: 'ice house: pull back, the sign',
      a: W.builds, b: W.bartenders, look: SHED, hand: 0.5,
      cam: (t) => ({ pos: move(t, W.builds, W.bartenders, P(ICEHOUSE, 1.0, 3.2).setY(1.5), P(ICEHOUSE, 0.4, 6.8).setY(2.4), easeOutCubic), tgt: P(ICEHOUSE, 0.4, -2.5).setY(2.4), fov: 52 }),
      act: (t, f) => f.put('hero', IH_HERO, { face: 'smug', arms: 'hips', turn: 0.0 }),
    },
    // ---------------- the bar
    {
      id: 'bar: free ice, the first cold drink',
      a: W.bartenders, b: W.sails, look: PUB, dissolve: true, aperture: 2,
      cam: (t) => ({ pos: move(t, W.bartenders, W.sails, P(BAR, 0.3, 6.6).setY(1.7), P(BAR, 0.25, 5.8).setY(1.6)), tgt: P(BAR, 0.25, -0.2).setY(1.2), fov: 50 }),
      act: (t, f) => {
        f.put('tender', BA_TENDER, { face: t > W.once ? 'laugh' : 'neutral', arms: t > W.once ? 'up' : 'down', armsFrom: 'down', armsK: smoothstep(W.once, W.once + 0.3, t), turn: 0.2 });
        f.put('drinker', BA_DRINK, { face: t > W.once + 0.6 ? 'laugh' : 'smirk', arms: 'blow', phase: 0.5, turn: 0.3 });
        f.put('hero', BA_HERO, { face: 'smug', arms: 'coin', coinMark: '', turn: -0.4 });
      },
    },
    // ---------------- India
    {
      id: 'calcutta: the brig sails in, nobody believes',
      a: W.sails, b: W.arrives, look: HOT, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.sails, W.arrives, P(CALCUTTA, 4.5, 9.5).setY(2.4), P(CALCUTTA, 3.2, 8.0).setY(2.0)), tgt: P(CALCUTTA, -0.5, -4).setY(2.2), fov: 54 }),
      act: (t, f) => {
        f.world.arriving.position.x = lerp(-14, 0, easeOutCubic(remap(t, W.sails, W.arrives)));
        f.put('c1', CA_1, { face: t > W.expects ? 'smirk' : 'neutral', arms: 'cross', turn: -0.3 });
        f.put('c2', CA_2, { face: 'smirk', arms: 'shrug', turn: -0.2 });
        f.put('c3', CA_3, { face: 'neutral', arms: 'hips', turn: 0.4 });
      },
    },
    {
      id: 'calcutta: a hundred tons of ice, the crowd cheers',
      a: W.arrives, b: W.king, look: HOT, hand: 1.0,
      cam: (t) => ({ pos: move(t, W.arrives, W.king, P(CALCUTTA, 0.3, 8.6).setY(1.7), P(CALCUTTA, 0.3, 7.4).setY(1.6)), tgt: P(CALCUTTA, 0.4, 2.2).setY(1.0), fov: 52 }),
      act: (t, f) => {
        f.world.arriving.position.x = 0;
        const cheer = t > W.city;
        f.put('c1', CA_1, { face: cheer ? 'laugh' : 'shock', arms: cheer ? 'up' : 'flail', turn: 0.2, bob: cheer ? 8 * Math.abs(Math.sin(t * 9)) : 0 });
        f.put('c2', CA_2, { face: cheer ? 'laugh' : 'shock', arms: 'up', turn: 0.3, bob: cheer ? 8 * Math.abs(Math.sin(t * 9 + 1)) : 0 });
        f.put('c3', CA_3, { face: cheer ? 'laugh' : 'shock', arms: cheer ? 'up' : 'point', turn: -0.3, bob: cheer ? 8 * Math.abs(Math.sin(t * 9 + 2)) : 0 });
        f.put('hero', CA_HERO, { face: 'smug', arms: 'hips', turn: 0.1 });
      },
    },
    {
      id: 'calcutta: the Ice King, rich (close)',
      a: W.king, b: W.turns, look: HOT, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: H(CA_HERO).add(V(-0.6, 0.1, 1.6)), tgt: H(CA_HERO, 1.1), fov: snap(t, W.king, 46, 36) }),
      act: (t, f) => f.put('hero', CA_HERO, { face: t > W.rich ? 'laugh' : 'smug', arms: 'coin', coinMark: '', turn: -0.2 }),
    },
    // ---------------- callback: the laughers are shocked, he gets the last laugh
    {
      id: 'boston: the laughers, shocked',
      a: W.turns, b: W.turns + 1.0, look: WINTER, aperture: 2,
      cam: (t) => ({ pos: H(BO_L1).add(V(1.4, 0.0, 2.4)), tgt: H(BO_L1).add(V(0.5, -0.2, 0)), fov: snap(t, W.turns, 46, 40) }),
      act: (t, f) => {
        f.put('l1', BO_L1, { face: 'shock', arms: 'flail', turn: 0.3 });
        f.put('l2', BO_L2, { face: 'shock', arms: 'down', turn: 0.5 });
      },
    },
    {
      id: 'calcutta: his last laugh',
      a: W.turns + 1.0, b: W.end, look: HOT, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: H(CA_HERO).add(V(0.4, 0.05, 1.4)), tgt: H(CA_HERO), fov: snap(t, W.turns + 1.0, 44, 32) }),
      act: (t, f) => f.put('hero', CA_HERO, { face: 'laugh', arms: 'belly', turn: 0.0, shake: 2 }),
    },
  ];
  return S;
}

/** Blend two looks (or grades) k of the way from a to b: numbers, number arrays, '#rrggbb' colours and Vector3s blend,
 *  plain objects (the sky) blend field by field, everything else (envKind, the shadow box) switches at halfway. */
function blendObj(a: object, b: object, k: number): object {
  const A = a as Record<string, unknown>;
  const B = b as Record<string, unknown>;
  const o: Record<string, unknown> = { ...(k < 0.5 ? A : B) };
  for (const key of Object.keys(B)) {
    const x = A[key];
    const y = B[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (Array.isArray(x) && Array.isArray(y) && key !== 'shadow') o[key] = y.map((v: number, i: number) => lerp(x[i] as number, v, k));
    else if (typeof x === 'string' && typeof y === 'string' && /^#[0-9a-f]{6}$/i.test(x) && /^#[0-9a-f]{6}$/i.test(y)) o[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3) o[key] = x.clone().lerp(y, k).normalize();
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !(x instanceof THREE.Vector3)) o[key] = blendObj(x, y, k);
  }
  return o;
}

// ---------------------------------------------------------------- the film
type Who = 'hero' | 'l1' | 'l2' | 'captain' | 'isa' | 'isb' | 'tender' | 'drinker' | 'c1' | 'c2' | 'c3';

export class Film {
  core: Core;
  scene = new THREE.Scene();
  world: World;
  sky = new Sky();
  cast: Record<Who, Actor>;
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  fog = new THREE.FogExp2('#000000', 0.01);
  env: Record<EnvKind, THREE.Texture>;
  readonly shots: Shot[];
  private trim: Partial<Grade>;
  private placed = new Set<Who>();
  private redraw = true;
  private curT = 0;
  private probeCams = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()];

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    return new Film(canvas, o, mode);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    this.core = new Core(canvas, o);
    this.shots = shots(LOOKS[mode]);
    void [SUN, HOT, CELL, SHED, PUB, WINTER];
    this.trim = TRIM[mode];
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(4096, 4096);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.sky.mat.uniforms.uMoonDir.value.copy(MOON_SKY);
    this.world = buildWorld(s);
    // YOURS: the cast. Design your own (engine.md, "The cast"): colours, hat, hair, height, extras and a seed
    this.cast = {
      hero: new Actor({ body: '#f26b5b', shirt: '#f6f0e4', hat: 'tophat', hatColor: '#2a2440', hair: '#5a3a24', scarf: '#4a7ad8', scarfDots: '#ffffff', waistcoat: true, height: 1.5, seed: 1806 }),
      l1: new Actor({ body: '#6a8a5a', shirt: '#efe6d4', hat: 'flatcap', hatColor: '#4a3a2e', hair: '#8a5a2a', belly: 0.6, mustache: true, blush: true, height: 1.45, seed: 11 }),
      l2: new Actor({ body: '#8a5aa8', shirt: '#f2eadc', hat: 'beanie', hatColor: '#c84a3a', hatStripes: '#f2e6c8', hair: '#2a1a14', height: 1.6, seed: 12 }),
      captain: new Actor({ body: '#24345a', shirt: '#f4f0e8', hat: 'cap', hatColor: '#1a2240', hair: '#d8d0c4', mustache: true, belly: 0.5, height: 1.55, seed: 13 }),
      isa: new Actor({ body: '#f0c43a', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#1a1210', height: 1.45, blush: true, seed: 21 }),
      isb: new Actor({ body: '#3ab0a0', shirt: '#ffffff', hat: 'flatcap', hatColor: '#e8d6a8', hair: '#1a1210', height: 1.55, seed: 22 }),
      tender: new Actor({ body: '#3a5a3a', shirt: '#f6f0e4', hat: 'none', hatColor: '#000000', hair: '#2a1a14', apron: '#f2ecdc', mustache: true, height: 1.55, seed: 31 }),
      drinker: new Actor({ body: '#a84a6a', shirt: '#f2eadc', hat: 'tophat', hatColor: '#3a2a2a', hair: '#c89a5a', blush: true, height: 1.5, seed: 32 }),
      c1: new Actor({ body: '#e8e2d4', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#1a1210', scarf: '#d84a6a', height: 1.5, seed: 41 }),
      c2: new Actor({ body: '#4aa0d8', shirt: '#ffffff', hat: 'flatcap', hatColor: '#f2d27a', hair: '#1a1210', height: 1.4, blush: true, seed: 42 }),
      c3: new Actor({ body: '#d8a03a', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#2a1a14', mustache: true, belly: 0.4, height: 1.6, seed: 43 }),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s); // last: every mesh built so far gets its normal material for the ink pass
  }

  /** Place a character with its feet at p, facing the camera, in a Pose (engine/cast.ts: face, arms, turn, walk, talk). */
  put(who: Who, p: THREE.Vector3, pose: Pose, flip = false) {
    const a = this.cast[who];
    a.place(p.x, p.y, p.z, this.core.camera, flip);
    if (this.redraw) a.draw(this.alive(who, pose)); // drawn once a frame, not per motion-blur subframe
    this.placed.add(who);
  }

  /** Nobody is ever still: a slow sway, breathing and a blink every 3.2 s, each actor on his own phase. */
  private alive(who: Who, pose: Pose): Pose {
    const T = this.curT;
    const ph = 1.7 * (Object.keys(this.cast).indexOf(who) + 1);
    const closed = pose.face === 'laugh' || pose.face === 'sleepy' || pose.face === 'blow';
    return {
      ...pose,
      tilt: (pose.tilt ?? 0) + 0.05 * Math.sin(T * 1.6 + ph) + 0.02 * Math.sin(T * 3.3 + 2 * ph),
      lean: (pose.lean ?? 0) + 0.02 * Math.sin(T * 1.05 + 3 * ph),
      bob: (pose.bob ?? 0) + 2.5 * Math.sin(T * 2.3 + ph),
      blink: pose.blink || (!closed && (T + ph * 0.61) % 3.2 < 0.09),
    };
  }

  /** The shots on screen at t and their weights (two during a dissolve). */
  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const S = this.shots;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const inD = s.dissolve ? D / 2 : 0;
      const outD = S[i + 1]?.dissolve ? D / 2 : 0;
      if (t < s.a - inD || t >= s.b + outD) continue;
      let w = 1;
      if (inD > 0 && t < s.a + inD) w = remap(t, s.a - inD, s.a + inD);
      if (outD > 0 && t > s.b - outD) w = Math.min(w, 1 - remap(t, s.b - outD, s.b + outD));
      if (w > 0.001) out.push([s, w]);
    }
    if (!out.length) out.push([S[S.length - 1], 1]);
    return out;
  }

  private setLook(look: Look, cam: Cam) {
    const s = this.scene;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    s.environment = this.env[look.envKind];
    s.environmentIntensity = look.env;
    this.key.color.set(look.keyColor);
    this.key.intensity = look.key;
    const [cx, cz, half] = look.shadow;
    this.key.target.position.set(cx, 0, cz);
    this.key.position.set(cx, 0, cz).addScaledVector(look.keyDir, 60);
    const sc = this.key.shadow.camera;
    if (sc.right !== half) {
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.updateProjectionMatrix();
    }
    this.fog.color.set(look.fog);
    this.fog.density = look.fogDensity;
    const u = this.sky.mat.uniforms;
    const k = look.sky;
    u.uTop.value.set(k.top);
    u.uHorizon.value.set(k.horizon);
    u.uBottom.value.set(k.bottom);
    u.uCloudCol.value.set(k.cloudCol);
    [u.uClouds.value, u.uStars.value, u.uMoon.value, u.uBands.value, u.uRanges.value] = [k.clouds, k.stars, k.moon, k.bands, 0];
    this.sky.mesh.position.copy(cam.pos); // the dome follows the camera: it's at infinity
    // the set's practicals (YOURS: whatever your set lights up)
    const w = this.world;
    w.lampLight.intensity = 5 * look.lamp;
    w.barLight.intensity = 7 * look.lamp;
    w.houseLight.intensity = 6 * look.lamp;
    w.lampGlass.emissiveIntensity = 2.4 * Math.max(0.3, look.lamp);
    w.windowGlass.emissiveIntensity = 1.2 * look.lamp;
    for (const a of Object.values(this.cast)) {
      (a.colorMat.uniforms.uTint.value as THREE.Color).setRGB(...look.tint);
      (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0); // a warm rim from a fire (mill's blast): off
    }
  }

  /** Point a camera along a Cam (the film's camera, or a probe for the shutter). */
  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    if (c.roll) q.rotateZ(c.roll);
    q.updateMatrixWorld();
  }

  /** How far the picture moves over the shutter, in output pixels: the most-moving of 27 probe points 2.5, 5 and 15 m
   *  out along the frame's rays (mill round 64). Drives the adaptive shutter and the number of subframes. */
  private shutterPx(shot: Shot, t0: number, t1: number) {
    const { W: w, H } = this.core;
    const [a, b] = this.probeCams;
    for (const [q, tt] of [[a, t0], [b, t1]] as [THREE.PerspectiveCamera, number][]) {
      q.aspect = w / H;
      this.aim(q, handheld(shot.cam(tt), tt, shot.hand ?? 1));
    }
    let px = 0;
    for (const nx of [-0.8, 0, 0.8])
      for (const ny of [-0.8, 0, 0.8])
        for (const d of [2.5, 5, 15]) {
          const v = V(nx, ny, 0.5).unproject(a).sub(a.position).normalize().multiplyScalar(d).add(a.position);
          const p0 = v.clone().project(a);
          const p1 = v.clone().project(b);
          if (Math.abs(p1.z) <= 1) px = Math.max(px, Math.hypot(((p1.x - p0.x) * w) / 2, ((p1.y - p0.y) * H) / 2));
        }
    return px;
  }

  private renderShot(shot: Shot, t: number, weight: number) {
    // a thumbnail can set its own fixed camera (Film.tsx's `thumbCam` prop); unset for the film
    const tc = (globalThis as { __thumbCam?: { pos: number[]; tgt: number[]; fov: number } | null }).__thumbCam;
    // a joined shot: the part on screen for the action, lens and handheld; inside the move, the two looks blended
    const bl = this.blendAt(shot, t);
    const p: Shot = { ...(shot.part ? shot.part(t) : shot), look: bl.look, aperture: bl.aperture };
    const cam = tc ? { pos: V(tc.pos[0], tc.pos[1], tc.pos[2]), tgt: V(tc.tgt[0], tc.tgt[1], tc.tgt[2]), fov: tc.fov } : handheld(shot.cam(t), t, p.hand ?? 1);
    this.aim(this.core.camera, cam); // before act: put() turns the cast to face this camera
    this.placed.clear();
    this.curT = t;
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t; // the clouds drift
    this.setLook(p.look, cam);
    this.scene.updateMatrixWorld();
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(p.look.clear),
      ink: p.look.ink,
      inkFar: 60,
      bloom: p.look.bloom,
      bloomThreshold: p.look.bloomThreshold,
      focus: p.focus ? p.focus(t) : cam.pos.distanceTo(cam.tgt),
      aperture: p.aperture ?? 0,
    });
  }

  /** The look at t: a plain shot's own; inside a join's move, the two parts' looks blended (numbers, colours,
   *  directions and the sky), so the light never switches in one frame (the detector counts that as a cut). */
  private blendAt(s0: Shot, t: number): { look: Look; aperture: number } {
    const m = s0.mix ? s0.mix(t) : null;
    if (!m) {
      const x = s0.part ? s0.part(t) : s0;
      return { look: x.look, aperture: x.aperture ?? 0 };
    }
    const a = this.blendAt(m.A, t);
    const b = this.blendAt(m.B, t);
    return { look: blendObj(a.look, b.look, m.k) as Look, aperture: lerp(a.aperture, b.aperture, m.k) };
  }

  /** Draw the frame at t seconds. quality 0: one subframe (stills, previews); 1: each shot's motion blur. */
  frame(t: number, fps: number, quality: number) {
    const shots = this.shotsAt(t);
    // a dissolve's two shots go into two accumulators, are graded on their own and mixed on screen (mill round 79)
    const two = shots.length === 2;
    this.core.begin();
    shots.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      let n = quality > 0 ? shot.blur ?? 2 : 1;
      // the adaptive shutter (mill rounds 91 and 109): 0.15 of a frame on slow moves rising to 0.3 on fast ones (25 to
      // 70 px a frame), so drifts stay crisp and whips streak; enough subframes to sit at most 5 px apart (up to 24)
      const fast = shot.shutter === undefined && quality > 0 ? smoothstep(25, 70, this.shutterPx(shot, t - 0.5 / fps, t + 0.5 / fps)) : 0;
      const shutter = Math.min(shot.shutterMax ?? 1, shot.shutter ?? lerp(0.15, 0.3, fast)) / fps;
      if (n > 1) n = Math.max(n, Math.min(24, Math.ceil(this.shutterPx(shot, t - shutter / 2, t + shutter / 2) / 5)));
      for (let s = 0; s < n; s++) {
        this.redraw = s === 0;
        this.renderShot(shot, n > 1 ? t + ((s + 0.5) / n - 0.5) * shutter : t, (two ? 1 : w) / n);
      }
    });
    this.core.setLayer(0);
    const gradeOf = (s0: Shot): Grade => {
      const m = s0.mix ? s0.mix(t) : null;
      if (m) return blendObj(gradeOf(m.A), gradeOf(m.B), m.k) as Grade; // inside a join's move the grade travels too
      const s = s0.part ? s0.part(t) : s0;
      const g: Grade = { ...DEFAULT_GRADE, ...s.look.grade, ...(s.grade ? s.grade(t) : {}) };
      for (const k of ['exposure', 'gamma', 'lift', 'contrast', 'sat'] as const) g[k] = (g[k] ?? 1) * (this.trim[k] ?? 1);
      return g;
    };
    if (two) {
      const [[s0, w0], [s1, w1]] = shots;
      this.core.finish(gradeOf(s0), gradeOf(s1), w1 / Math.max(1e-6, w0 + w1));
    } else this.core.finish(gradeOf(shots[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
