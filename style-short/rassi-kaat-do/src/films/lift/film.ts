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
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, MOON_SKY, World, TOP_Y, TOWER } from './world';
import { EnvKind, Look, Mode, skyLight, TRIM, FAIRL, WARL, STREETD, SHOPL, SHOPDIM, CITYL } from './looks';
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`starter: no shot "${id}" with a shot after it to join`);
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
  if (!hit) throw new Error(`starter: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
/** Lip sync on the words (mill's viseme): a new mouth shape every 2 frames inside a word (1 closed smile, 2 small open,
 *  3 teeth, 4 "O"), a closed smile between. Only for a character saying the words; a narrator off screen needs none. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.45 ? 2 : h < 0.75 ? 4 : 1; // ours: no held teeth (3 read as a stitched mouth at phone size, v1 stills)
  }
  return 1;
}

const LINES = [21, 6, 14, 12, 12, 14, 13, 8, 14, 7, 8, 5, 11, 7, 19, 13]; // words per line (lines.json)
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
/** Start of word k of line i (the script is fixed; a re-take only moves the times). */
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;
const CUT = Lw(9, 3); // "kati": the rope is cut at the fair
const SNAP = Lw(14, 4);
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s // "jhatke": the spring lets go in the explanation

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const CROWD: [Who, number, number][] = [['c1', -1.5, 3.6], ['c2', -0.6, 4.6], ['c3', 0.5, 4.2], ['c4', 1.4, 3.4], ['c5', 1.9, 5.0], ['c6', -1.9, 5.2]]; // v0: spread wider than the 9:16 frame

function shots(): Shot[] {
  const S: Shot[] = [
    {
      id: 'hook: a man on a platform three floors up',
      a: W.open, b: Lw(0, 11), look: FAIRL, hand: 1.2,
      cam: (t) => ({ pos: move(t, 0, Lw(0, 11), g3(2.6, 1.3, 10.5), g3(2.0, 1.5, 9.0), easeOutCubic), tgt: move(t, 0, Lw(0, 11), g3(0, 5.2, -2), g3(0, 7.6, -2), easeInOutSine), fov: 58 }),
      act: (t, f) => {
        f.crowd(t, 'shock');
        f.put('axe', V(2.7, 0, 0.9), { face: 'worried', arms: 'hammer', phase: 0, turn: -0.4 });
        f.put('hero', f.onPlatform(), { face: 'determined', arms: 'point', turn: 0.3 }); // v0: the hook's platform was empty
      },
    },
    {
      id: 'hook: the man below with the axe',
      a: Lw(0, 11), b: Lw(0, 15), look: FAIRL, aperture: 3, // round 1: word indexes were one early (v1 lost this shot)
      cam: (t) => ({ pos: move(t, Lw(0, 11), Lw(0, 15), g3(3.9, 1.0, 3.4), g3(3.6, 1.05, 2.9), easeInOutSine), tgt: g3(2.7, 1.35, 0.9), fov: snap(t, Lw(0, 13), 46, 36) }),
      act: (t, f) => f.put('axe', V(2.7, 0, 0.9), { face: 'shock', arms: 'hammer', phase: 0, turn: -0.4, look: -0.6, emanata: 0.8 }),
    },
    {
      id: 'hook: "kulhaadi uthao, meri rassi kaat do!"',
      a: Lw(0, 15), b: L(1), look: FAIRL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 15), L(1), g3(1.4, TOP_Y + 1.45, 1.6), g3(1.2, TOP_Y + 1.4, 1.2), easeInOutSine), tgt: g3(0.1, TOP_Y + 1.2, -1.6), fov: snap(t, Lw(0, 17), 44, 32) }),
      act: (t, f) => f.put('hero', f.onPlatform(), { face: 'determined', arms: 'point', turn: 0.4, look: 0.5, talk: talkIn(t, Lw(0, 15), L(1)) }),
    },
    {
      id: 'the crowd: "ye toh paagal hai!"',
      a: L(1), b: L(2), look: FAIRL, hand: 1.3,
      cam: (t) => ({ pos: move(t, L(1), L(2), g3(0.2, 1.6, 9.0), g3(0.4, 1.55, 8.0), easeOutCubic), tgt: g3(0.0, 1.3, 4.6), fov: 46 }),
      act: (t, f) => f.crowd(t, 'laugh'),
    },
    {
      // CONTEXT, beat 1 (round 4: v1 held one 8.7 s wide on a brick wall): the old hoist up high, crates and a worker
      id: 'the old hoist, high on one rope (dissolve)',
      a: L(2), b: L(3), look: WARL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(2), L(3), g3(61.9, 6.3, 3.2), g3(61.5, 6.5, 2.5), easeInOutSine), tgt: g3(60, 7.0, -2), fov: 50 }),
      act: (t, f) => {
        f.ware(6, true, 0);
        f.put('worker', V(60.2, 6.07, -1.6), { face: 'neutral', arms: 'hips', turn: 0.3 });
      },
    },
    {
      // beat 2: the rope snaps, it falls, dust
      id: 'the rope snaps and it falls',
      a: L(3), b: L(4), look: WARL, hand: 1.3,
      cam: (t) => {
        const sh = t > Lw(3, 6) ? 0.12 * Math.exp(-(t - Lw(3, 6)) * 5) * Math.sin(t * 60) : 0;
        return { pos: g3(62.2, 0.8 + sh, 3.4), tgt: move(t, L(3), Lw(3, 6), g3(60, 5.6, -2), g3(60, 0.9, -2), easeInCubic), fov: 52 };
      },
      act: (t, f) => {
        const fall = easeInCubic(remap(t, Lw(3, 1), Lw(3, 6)));
        const y = lerp(6, 0.3, fall);
        f.ware(y, t < Lw(3, 1), remap(t, Lw(3, 6), Lw(3, 6) + 0.8));
        const landed = fall >= 1;
        f.put('worker', V(60.2, landed ? 0 : y + 0.07, -1.6), { face: landed ? 'sleepy' : t > Lw(3, 1) ? 'shock' : 'neutral', arms: t > Lw(3, 1) && !landed ? 'flail' : 'down', squash: landed && t < Lw(3, 6) + 0.3 ? 0.8 : 1, emanata: landed ? 0.6 : 0 });
      },
    },
    {
      id: 'so people climbed stairs; buildings stayed short',
      a: L(4), b: L(5), look: STREETD, dissolve: true,
      cam: (t) => ({ pos: move(t, L(4), L(5), g3(116.0, 2.0, 7.0), g3(116.6, 4.6, 9.0), easeInOutSine), tgt: move(t, L(4), L(5), g3(118.0, 2.5, -1.6), g3(119.0, 6.0, -3.0), easeInOutSine), fov: 52 }),
      act: (t, f) => {
        const k = remap(t, L(4), L(5));
        f.put('worker', V(118.0, 0.3 + k * 4.5, -1.55), { face: 'worried', arms: 'belly', walk: t * 1.4, emanata: 0.7, lean: 0.12 });
      },
    },
    {
      // the inventor fits his strange thing to the model, then goes out to sell
      id: 'the shop: he fits the strange thing',
      a: L(5), b: L(6), look: SHOPL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(5), L(6), g3(-58.2, 1.6, 2.8), g3(-58.8, 1.5, 1.9), easeInOutSine), tgt: g3(-60.8, 1.5, -2.2), fov: 48 }),
      act: (t, f) => f.put('hero', V(-60.0, 0, -1.3), { face: t > Lw(5, 12) ? 'smirk' : 'determined', arms: t > Lw(5, 12) ? 'coin' : 'hammer', phase: (t * 1.6) % 1, turn: -0.4 }),
    },
    {
      id: 'nobody buys: "maut ka jhoola!"',
      a: L(6), b: L(7), look: SHOPL, hand: 1.2,
      cam: (t) => ({ pos: move(t, L(6), L(7), g3(-57.6, 1.55, 3.2), g3(-57.9, 1.5, 2.4), easeOutCubic), tgt: g3(-59.4, 1.3, -1.4), fov: snap(t, Lw(6, 7), 48, 40) }),
      act: (t, f) => {
        f.put('cust1', V(-58.6, 0, -1.2), { face: t > Lw(6, 4) ? 'laugh' : 'smug', arms: 'belly', talk: talkIn(t, Lw(6, 5), L(7)), shake: 1.5 });
        f.put('cust2', V(-57.6, 0, -1.9), { face: 'laugh', arms: 'point', turn: -0.6 });
        f.put('hero', V(-60.4, 0, -1.4), { face: 'worried', arms: 'down', turn: 0.4 });
      },
    },
    {
      id: 'the empty shop: the money runs out',
      a: L(7), b: L(8), look: SHOPDIM,
      cam: (t) => ({ pos: move(t, L(7), L(8), g3(-59.0, 1.3, 1.4), g3(-59.4, 1.25, 0.8), easeInOutSine), tgt: g3(-60.0, 1.05, -1.3), fov: 44 }),
      act: (t, f) => f.put('hero', V(-60.0, -0.25, -1.3), { face: 'worried', arms: 'coin', turn: 0.1, look: -0.4 }),
    },
    {
      // the fair: he rides the platform up in front of everyone
      id: 'the fair: he goes up (dissolve)',
      a: L(8), b: L(9), look: FAIRL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(8), L(9), g3(4.2, 1.6, 9.5), g3(3.0, 3.2, 8.2), easeInOutSine), tgt: move(t, L(8), L(9), g3(0, 3.0, -2), g3(0, 8.4, -2), easeInOutSine), fov: 54 }),
      act: (t, f) => {
        f.crowd(t, 'shock');
        f.put('axe', V(2.7, 0, 0.9), { face: 'worried', arms: 'hammer', phase: 0, turn: -0.4 });
        f.put('hero', f.onPlatform(), { face: 'smirk', arms: 'up', turn: 0.2 });
      },
    },
    {
      id: 'the axe falls',
      a: L(9), b: Lw(9, 2), look: FAIRL, shutterMax: 0.4,
      cam: (t) => ({ pos: move(t, L(9), Lw(9, 2), g3(4.0, 1.2, 3.4), g3(3.8, 1.15, 3.0), easeOutCubic), tgt: g3(2.5, 1.1, 0.6), fov: 44 }),
      act: (t, f) => f.put('axe', V(2.7, 0, 0.9), { face: 'determined', arms: 'hammer', phase: remap(t, L(9) + 0.1, Lw(9, 1) + 0.2), turn: -0.5 }),
    },
    {
      id: 'the rope parts',
      a: Lw(9, 2), b: Lw(9, 4), look: FAIRL, aperture: 2.5,
      cam: (t) => ({ pos: g3(0.9, TOP_Y + 3.2, 1.6), tgt: g3(0, TOP_Y + 3.0, -2), fov: snap(t, CUT, 40, 30, 0.15) }),
    },
    {
      id: 'the crowd screams',
      a: Lw(9, 4), b: L(10), look: FAIRL, hand: 1.6,
      cam: (t) => ({ pos: g3(0.3, 1.5, 8.6), tgt: g3(0, 1.4, 4.6), fov: snap(t, Lw(9, 4), 50, 42) }),
      act: (t, f) => f.crowd(t, 'shock', 3),
    },
    {
      // the platform drops two fingers and stops
      id: 'the platform drops... and stops',
      a: L(10), b: L(11), look: FAIRL, hand: 1.0,
      cam: (t) => {
        const sh = 0.06 * Math.exp(-(t - Lw(10, 5)) * 6) * Math.sin(t * 70) * (t > Lw(10, 5) ? 1 : 0);
        return { pos: g3(2.6, TOP_Y + 1.0 + sh, 4.4), tgt: g3(0, TOP_Y + 0.6, -2), fov: snap(t, Lw(10, 5), 46, 38) };
      },
      act: (t, f) => f.put('hero', f.onPlatform(), { face: t > Lw(10, 6) ? 'smirk' : 'shock', arms: t > Lw(10, 6) ? 'hips' : 'flail', squash: t > Lw(10, 5) && t < Lw(10, 5) + 0.25 ? 0.85 : 1 }),
    },
    {
      id: '"sab theek hai, bhaiyon!"',
      a: L(11), b: L(12), look: FAIRL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, L(11), L(12), g3(1.3, TOP_Y + 1.4, 1.4), g3(1.1, TOP_Y + 1.35, 1.0), easeInOutSine), tgt: g3(0.1, TOP_Y + 1.15, -1.6), fov: snap(t, Lw(11, 2), 42, 34) }),
      act: (t, f) => f.put('hero', f.onPlatform(), { face: 'laugh', arms: 'up', turn: 0.3, talk: talkIn(t, Lw(11, 2), L(12)) }),
    },
    {
      // EXPLAINER: the bent spring on top of the platform, the rope pulling it
      id: 'the spring, bent by the rope',
      a: L(12), b: L(14), look: FAIRL, aperture: 2,
      cam: (t) => ({ pos: move(t, L(12), L(14), g3(1.2, TOP_Y + 2.7, 2.6), g3(0.7, TOP_Y + 2.6, 1.6), easeInOutSine), tgt: g3(0, TOP_Y + 2.45, -2.6), fov: 46 }),
    },
    {
      id: 'the rope goes: the spring snaps straight into the teeth',
      a: L(14), b: L(15), look: FAIRL, aperture: 2,
      cam: (t) => {
        const k = easeInOutSine(remap(t, Lw(14, 8), Lw(14, 12)));
        return { pos: g3(0.9, TOP_Y + 2.6, 1.6).lerp(g3(0.45, TOP_Y + 2.75, -1.35), k), tgt: g3(0, TOP_Y + 2.45, -2.6).lerp(g3(1.0, TOP_Y + 2.45, -2.65), k), fov: snap(t, Lw(14, 12), 46, 34, 0.3) }; // round 2: v1 pushed into the post
      },
    },
    {
      // PUNCH: today's towers stand on that cut rope
      id: 'today: the city of towers (dissolve)',
      a: L(15), b: LOOP, look: CITYL, dissolve: true, hand: 0.5,
      cam: (t) => {
        const k = easeInOutSine(remap(t, L(15), LOOP));
        return { pos: g3(264, lerp(2.5, 14, k), lerp(62, 58, k)), tgt: g3(260, lerp(22, 66, k), -8.5), fov: 50 }; // v0: the camera sat inside a tower
      },
      act: (t, f) => f.cityLiftAt(lerp(3, 60, easeInOutSine(remap(t, L(15), LOOP)))),
    },
    {
      // LOOP: the last moment dissolves back to the fair, landing on the opening frame exactly, so a replay is seamless
      id: 'loop: back to the opening frame (dissolve)',
      a: LOOP, b: W.end, look: FAIRL, dissolve: true, hand: 0,
      cam: () => ({ pos: g3(2.6, 1.3, 10.5), tgt: g3(0, 5.2, -2), fov: 58 }),
      act: (t, f) => {
        f.crowd(0, 'shock');
        f.put('axe', V(2.7, 0, 0.9), { face: 'worried', arms: 'hammer', phase: 0, turn: -0.4 });
        f.put('hero', f.onPlatform(), { face: 'determined', arms: 'point', turn: 0.3 });
      },
    },
  ];
  // round 1: no join here: theirs cut 1-5 times in the first 5 s, v1 cut once
 // the man with the axe looks up: the camera rises to the hero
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
type Who = 'hero' | 'axe' | 'worker' | 'cust1' | 'cust2' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6'; // YOURS: one name per character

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
    this.shots = shots();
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
    const crowd = (body: string, hat: 'tophat' | 'flatcap' | 'cap' | 'beanie' | 'none', hatColor: string, hair: string, seed: number, extra = {}) => new Actor({ body, shirt: '#ffffff', hat, hatColor, hair, height: 1.5 + (seed % 3) * 0.08, seed, ...extra });
    this.cast = {
      hero: new Actor({ body: '#ff6f59', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#2b1d16', waistcoat: true, mustache: true, height: 1.62, seed: 5 }),
      axe: new Actor({ body: '#3d6b4a', shirt: '#f2f2f2', hat: 'flatcap', hatColor: '#4a3a2a', hair: '#6b4a2a', apron: '#d8c8a8', height: 1.6, seed: 21 }),
      worker: new Actor({ body: '#7a5a3a', shirt: '#f2f2f2', hat: 'cap', hatColor: '#3a3a3a', hair: '#2a1a10', apron: '#c8b898', height: 1.55, seed: 22 }),
      cust1: new Actor({ body: '#2f4a7a', shirt: '#ffffff', hat: 'tophat', hatColor: '#1b1b22', hair: '#888', mustache: true, belly: 0.7, waistcoat: true, height: 1.65, seed: 23 }),
      cust2: new Actor({ body: '#8a4a8a', shirt: '#ffffff', hat: 'beanie', hatColor: '#f2b33c', hair: '#c9844a', blush: true, height: 1.5, seed: 24 }),
      c1: crowd('#3f7fd0', 'tophat', '#222', '#555', 31), c2: crowd('#f2b33c', 'none', '#000', '#3a2418', 32, { blush: true }),
      c3: crowd('#2fa58a', 'flatcap', '#334', '#1a1010', 33), c4: crowd('#8a5ad0', 'beanie', '#f06a8a', '#6a3a1a', 34, { blush: true }),
      c5: crowd('#d0603f', 'cap', '#2a2a40', '#222', 35, { mustache: true }), c6: crowd('#5a6a7a', 'tophat', '#3a2a1a', '#999', 36, { belly: 0.6 }),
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

  /** Where to stand on the fair lift's platform (feet on the boards, in front of the barrels). */
  onPlatform() {
    const p = this.world.platform.position;
    return V(p.x + 0.05, p.y + 0.08, p.z + 0.3);
  }
  /** The crowd at the fair, all reacting the same way (shock or laugh), with a little scatter. */
  crowd(t: number, face: 'shock' | 'laugh', shake = 1.5) {
    for (const [who, x, z] of CROWD) this.put(who, V(x, 0, z), { face, arms: face === 'laugh' ? (x > 0 ? 'point' : 'belly') : x > 0 ? 'flail' : 'up', shake, turn: -x * 0.12, emanata: face === 'shock' ? 0.6 : 0 });
  }
  /** The warehouse platform at height y; the rope only while it holds; a dust puff as it lands (k 0..1). */
  ware(y: number, roped: boolean, puffK: number) {
    const w = this.world;
    w.wPlatform.position.y = y;
    w.wRope.visible = true;
    const top = 10.0;
    const bot = roped ? y + 0.1 : 8.6;
    w.wRope.scale.y = top - bot;
    w.wRope.position.y = (top + bot) / 2;
    w.puff.visible = puffK > 0 && puffK < 1;
    const s = 1 + 3 * puffK;
    w.puff.scale.set(s, s * 0.6, 1);
    (w.puff.material as THREE.SpriteMaterial).opacity = 1 - puffK;
  }
  cityLiftAt(y: number) {
    this.world.cityLift.position.y = y;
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
    for (const l of this.world.lamps) l.intensity = 6 * look.lamp;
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
    // per-frame state from the story's clock: the fair platform's height, the rope, the spring
    const wd = this.world;
    const rising = remap(t, L(8) + 0.3, L(9) - 0.2);
    let py = t < L(8) ? TOP_Y : lerp(0.6, TOP_Y, easeInOutSine(rising));
    const drop = remap(t, CUT, CUT + 0.18);
    if (t >= CUT && t < L(12)) py = TOP_Y - 0.16 * easeInCubic(drop) + (drop >= 1 ? 0.015 * Math.exp(-(t - CUT - 0.18) * 9) * Math.sin((t - CUT) * 50) : 0);
    wd.platform.position.y = py;
    const looping = t >= LOOP; // the loop shot is the opening again: rope whole, spring bent
    const cut = !looping && ((t >= CUT && t < L(12)) || t >= Lw(14, 1));
    const k = looping ? 0 : t >= L(12) ? easeOutCubic(remap(t, SNAP, SNAP + 0.15)) : cut ? 1 : 0;
    wd.setSpring(k);
    const top = 13.8; // the tower is 14 m now (v0: the pulley filled the explainer shots)
    const bot = py + 1.95 + 0.42 * (1 - k);
    wd.rope.visible = !cut;
    wd.rope.scale.y = top - bot;
    wd.rope.position.set(TOWER.x, (top + bot) / 2, TOWER.z - 0.65 + 0.15);
    wd.ropeStub.visible = cut;
    wd.ropeStub.position.set(TOWER.x, top - 0.45, TOWER.z - 0.5);
    wd.wRope.visible = false;
    wd.puff.visible = false;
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
      g.warm = (g.warm ?? 0) + 0.09; // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
