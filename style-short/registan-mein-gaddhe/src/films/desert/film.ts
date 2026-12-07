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
import { buildWorld, World, HOOK_PIT, NPITS, pitPos, SUN_DIR, SECT } from './world';
import { EnvKind, Look, Mode, skyLight, TRIM, FIELDL, RAINL, GREENL, VILL, DUSKL, SECTL } from './looks';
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

const LINES = [19, 10, 13, 14, 9, 16, 8, 14, 11, 16, 11, 11, 14, 17, 15, 13]; // words per line (voice/lines.json)
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
/** Start of word k of line i (the script is fixed; a re-take only moves the times). */
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const S3 = (x: number, y: number, z: number) => V(SECT.x + x, y, z); // a point in the cross-section
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const HP = V(-0.45, 0, 0.75); // where the hero stands to dig the hook pit
const NB = V(10.2, 0, 1.2); // the neighbour on his own hard plot
const digPh = (t: number) => (t * 1.35) % 1;
// the crowd at the field's edge, front left (packed into the 9:16 frame)
const CROWD: [Who, number, number][] = [['v1', -2.5, 3.5], ['v2', -1.7, 4.3], ['v3', -0.9, 3.7], ['v4', -0.1, 4.4], ['v5', 0.5, 3.4], ['v6', -3.1, 4.6]];
const SUNP = SUN_DIR.clone().multiplyScalar(160).add(V(0, 0, -20));
const PIT5 = pitPos(5);
const PIT14 = pitPos(14);

function shots(): Shot[] {
  const S: Shot[] = [
    // ------------------------------------------------ HOOK: a man digging holes in dry ground in the hard sun
    {
      id: 'hook: digging in the hard sun',
      a: W.open, b: Lw(0, 5), look: FIELDL, hand: 1.1,
      cam: (t) => ({ pos: move(t, 0, Lw(0, 5), g3(1.9, 0.7, 4.2), g3(1.6, 0.75, 3.5), easeOutCubic), tgt: g3(-0.3, 1.05, 0.7), fov: 50 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'hook: the hoe bites the hard earth',
      a: Lw(0, 5), b: Lw(0, 12), look: FIELDL, aperture: 2.5, shutterMax: 0.3,
      cam: (t) => ({ pos: move(t, Lw(0, 5), Lw(0, 12), g3(1.25, 0.95, 3.1), g3(1.05, 0.9, 2.7), easeInOutSine), tgt: g3(-0.25, 0.75, 0.7), fov: 46 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'hook: "isi gaddhe se jungle ugega!"',
      a: Lw(0, 12), b: L(1), look: FIELDL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 12), L(1), g3(0.35, 1.45, 2.7), g3(0.25, 1.45, 2.4), easeInOutSine), tgt: g3(-0.45, 1.3, 0.75), fov: snap(t, Lw(0, 14), 40, 30) }),
      act: (t, f) => f.put('hero', HP, { face: 'determined', arms: 'point', turn: 0.3, look: 0.4, talk: talkIn(t, Lw(0, 13), L(1)) }),
    },
    {
      id: 'the village laughs: "ye toh paagal ho gaya hai!"',
      a: L(1), b: L(2), look: FIELDL, hand: 1.3,
      cam: (t) => ({ pos: move(t, L(1), L(2), g3(-0.5, 1.55, 8.4), g3(-0.6, 1.5, 7.6), easeOutCubic), tgt: g3(-1.0, 1.25, 3.6), fov: 46 }),
      act: (t, f) => {
        f.crowd(t, 'laugh');
        f.put('v3', V(-0.9, 0, 3.7), { face: 'laugh', arms: 'point', turn: -0.3, talk: talkIn(t, Lw(1, 4), L(2)), shake: 1.5 });
        f.digger(t, true);
      },
    },
    // ------------------------------------------------ CONTEXT: the edge of the desert, hardly any rain
    {
      id: 'the village at the desert edge (dissolve)',
      a: L(2), b: Lw(2, 7), look: FIELDL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(2), Lw(2, 7), g3(3.5, 2.6, 3.0), g3(2.5, 5.0, 5.0), easeInOutSine), tgt: move(t, L(2), Lw(2, 7), g3(-12, 1.6, -24), g3(-10, 0.5, -40), easeInOutSine), fov: 50 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'the sun, no rain for years',
      a: Lw(2, 7), b: L(3), look: FIELDL, hand: 0.6,
      cam: (t) => ({ pos: g3(2.5, 5.0, 5.0), tgt: move(t, Lw(2, 7), L(3), g3(-8, 2, -30), SUNP, easeInOutSine), fov: 50 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'hard as stone: the hoe bounces',
      a: L(3), b: Lw(3, 5), look: FIELDL, aperture: 2.5, shutterMax: 0.3,
      cam: (t) => {
        const sh = t > Lw(3, 1) ? 0.05 * Math.exp(-(t - Lw(3, 1)) * 8) * Math.sin(t * 70) : 0;
        return { pos: g3(NB.x + 1.3, 0.75 + sh, NB.z + 1.9), tgt: g3(NB.x + 0.2, 0.55, NB.z), fov: 44 };
      },
      act: (t, f) => f.put('nb', NB, { face: t > Lw(3, 1) ? 'angry' : 'determined', arms: 'dig', phase: lerp(0.25, 0.85, remap(t, L(3), Lw(3, 1))) - (t > Lw(3, 1) ? 0.25 * easeOutCubic(remap(t, Lw(3, 1), Lw(3, 1) + 0.3)) : 0), turn: 0.3, shake: t > Lw(3, 1) && t < Lw(3, 1) + 0.4 ? 3 : 0, emanata: t > Lw(3, 1) ? 0.7 : 0 }),
    },
    {
      id: 'the rain runs off the top',
      a: Lw(3, 5), b: L(4), look: RAINL, hand: 1.2,
      cam: (t) => ({ pos: move(t, Lw(3, 5), L(4), g3(16.8, 1.7, 4.4), g3(16.2, 1.6, 3.4), easeInOutSine), tgt: g3(12.0, 0.3, -4.0), fov: 50 }),
      act: (t, f) => {
        f.rain(t, V(12, 0, -3));
        f.runoff(remap(t, Lw(3, 5), Lw(3, 9)), t);
        f.put('nb', V(NB.x + 1.6, 0, NB.z - 0.4), { face: 'worried', arms: 'shrug', turn: -0.3 });
      },
    },
    {
      id: 'hungry evening: the empty pot (dissolve)',
      a: L(4), b: L(5), look: DUSKL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(4), L(5), g3(63.6, 1.15, 5.6), g3(62.9, 1.1, 4.5), easeInOutSine), tgt: g3(59.6, 0.9, -1.2), fov: 48 }),
      act: (t, f) => {
        f.put('v4', V(58.9, 0, -1.0), { face: 'worried', arms: 'belly', turn: 0.3 });
        f.put('kid', V(59.9, 0, -0.5), { face: 'worried', arms: 'belly', turn: 0.1, look: -0.5 });
        f.put('v6', V(58.0, 0, -2.0), { face: 'sleepy', arms: 'cross', turn: 0.4 });
      },
    },
    // ------------------------------------------------ ESCALATION: everyone waits for rain; he digs anyway
    {
      id: 'waiting under the acacia, eyes on the sky (dissolve)',
      a: L(5), b: Lw(5, 6), look: VILL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 6), g3(61.8, 0.9, 6.6), g3(61.8, 1.0, 5.6), easeInOutSine), tgt: g3(61.2, 2.2, -1.0), fov: 52 }),
      act: (t, f) => {
        f.put('v1', V(60.2, 0, 0.6), { face: 'worried', arms: 'cross', turn: 0.2, look: 0.3 });
        f.put('v2', V(61.1, 0, 1.4), { face: 'sleepy', arms: 'hips', turn: -0.1 });
        f.put('v5', V(62.2, 0, 0.4), { face: 'worried', arms: 'shrug', turn: -0.3 });
        f.put('v6', V(63.0, 0, 1.2), { face: 'neutral', arms: 'cross', turn: -0.4 });
      },
    },
    {
      id: 'he digs in the dry season',
      a: Lw(5, 6), b: Lw(5, 12), look: FIELDL, hand: 1.0,
      cam: (t) => ({ pos: move(t, Lw(5, 6), Lw(5, 12), g3(1.7, 1.1, 4.3), g3(1.4, 1.2, 3.7), easeInOutSine), tgt: g3(-0.4, 0.95, 0.5), fov: 48 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'thousands of pits',
      a: Lw(5, 12), b: L(6), look: FIELDL, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(5, 12), L(6), g3(1.0, 3.2, 5.2), g3(0.6, 11.0, 8.0), easeInOutSine), tgt: move(t, Lw(5, 12), L(6), g3(-0.2, 0.3, -2.0), g3(0, 0, -6.0), easeInOutSine), fov: 50 }),
      act: (t, f) => f.digger(t),
    },
    {
      id: 'dung in every pit',
      a: L(6), b: Lw(6, 5), look: FIELDL, aperture: 2, hand: 1.0,
      cam: (t) => ({ pos: move(t, L(6), Lw(6, 5), g3(0.5, 1.25, 2.4), g3(0.3, 1.2, 1.8), easeInOutSine), tgt: g3(-0.75, 0.75, -0.45), fov: 46 }),
      act: (t, f) => f.put('hero', V(PIT5.x - 0.55, 0, PIT5.z + 0.25), { face: 'determined', arms: 'basket', phase: easeInOutSine(remap(t, Lw(6, 2), Lw(6, 5))), turn: 0.2 }),
    },
    {
      id: 'plop: the dung lands',
      a: Lw(6, 5), b: L(7), look: FIELDL, aperture: 2, shutterMax: 0.3,
      cam: (t) => ({ pos: g3(PIT5.x + 0.35, 0.62, PIT5.z + 1.05), tgt: g3(PIT5.x, 0.02, PIT5.z), fov: snap(t, Lw(6, 5) + 0.1, 46, 34) }),
      act: (t, f) => f.put('hero', V(PIT5.x - 0.55, 0, PIT5.z + 0.25), { face: 'smirk', arms: 'basket', phase: 1, turn: 0.2 }),
    },
    {
      id: 'nobody talks to him',
      a: L(7), b: Lw(7, 8), look: FIELDL, hand: 1.1,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 8), g3(-1.0, 1.55, 9.2), g3(-0.8, 1.5, 8.4), easeOutCubic), tgt: g3(-1.0, 1.15, 3.6), fov: 46 }),
      act: (t, f) => {
        const k = remap(t, L(7), Lw(7, 8));
        f.put('hero', V(lerp(-3.6, 0.8, k), 0, 5.6), { face: 'worried', arms: 'basket', phase: 0, walk: t * 1.5, turn: 0.6 });
        for (const [who, x, z] of CROWD) if (who !== 'v5') f.put(who, V(x, 0, z + 0.4), { face: x < -1.5 ? 'smug' : 'angry', arms: 'cross', turn: -0.8, look: -1 });
      },
    },
    {
      id: '"gobar mein kheti karega, paagal!"',
      a: Lw(7, 8), b: L(8), look: FIELDL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(7, 8), L(8), g3(-1.2, 1.35, 7.6), g3(-1.3, 1.33, 7.2), easeInOutSine), tgt: g3(-1.7, 1.1, 4.7), fov: snap(t, Lw(7, 9), 42, 35) }),
      act: (t, f) => f.put('v2', V(-1.7, 0, 4.7), { face: 'laugh', arms: 'fan', phase: (t * 0.8) % 1, turn: 0.2, talk: talkIn(t, Lw(7, 8), L(8)), shake: 1.2 }),
    },
    // ------------------------------------------------ TURN: the rain
    {
      id: 'the rain comes (dissolve)',
      a: L(8), b: Lw(8, 3), look: RAINL, dissolve: true, hand: 1.0,
      cam: (t) => ({ pos: g3(1.0, 1.0, 5.6), tgt: move(t, L(8), Lw(8, 3), g3(0, 6.5, -10), g3(-0.45, 1.3, 0.75), easeInOutSine), fov: 52 }), // v3: the hero sat on the frame's left edge
      act: (t, f) => {
        f.rain(t, V(0, 0, 0));
        f.put('hero', HP, { face: 'laugh', arms: 'up', turn: 0.2 });
      },
    },
    {
      id: 'everyone else\'s water runs away',
      a: Lw(8, 3), b: L(9), look: RAINL, hand: 1.3,
      cam: (t) => ({ pos: move(t, Lw(8, 3), L(9), g3(16.6, 1.5, 3.8), g3(16.0, 1.4, 2.9), easeOutCubic), tgt: g3(12.4, 0.35, -3.5), fov: 50 }),
      act: (t, f) => {
        f.rain(t, V(12, 0, -3));
        f.runoff(remap(t, Lw(8, 3), Lw(8, 6)), t);
        f.put('nb', V(NB.x + 1.6, 0, NB.z - 0.2), { face: 'shock', arms: 'flail', phase: t % 1, turn: -0.3, emanata: 0.7 });
      },
    },
    {
      id: 'but every pit holds its water',
      a: L(9), b: Lw(9, 8), look: RAINL, aperture: 2.2, shutterMax: 0.3,
      cam: (t) => ({ pos: g3(PIT14.x + 0.8, 1.05, PIT14.z + 2.1), tgt: g3(PIT14.x, 0.05, PIT14.z - 0.3), fov: snap(t, Lw(9, 5), 48, 38) }),
      act: (t, f) => f.rain(t, PIT14),
    },
    {
      id: 'weeks later: his field is green (dissolve)',
      a: Lw(9, 8), b: L(10), look: GREENL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(9, 8), L(10), g3(4.6, 3.3, 8.8), g3(4.1, 3.0, 8.0), easeInOutSine), tgt: g3(0.6, 0.6, -2.0), fov: 50 }),
      act: (t, f) => {
        f.put('hero', V(-0.4, 0, -0.2), { face: 'smirk', arms: 'hips', turn: 0.3 });
        f.put('v1', V(2.6, 0, 3.4), { face: 'shock', arms: 'up', turn: -0.4, emanata: 0.6 });
        f.put('v5', V(3.5, 0, 4.2), { face: 'shock', arms: 'flail', phase: t % 1, turn: -0.4 });
        f.put('nb', V(4.4, 0, 3.1), { face: 'shock', arms: 'up', turn: -0.5 });
      },
    },
    {
      id: 'little trees come up in the pits',
      a: L(10), b: Lw(10, 6), look: GREENL, aperture: 1.5, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(10), Lw(10, 6), g3(-0.9, 0.5, 0.2), g3(-0.9, 0.55, -0.9), easeInOutSine), tgt: g3(-1.35, 0.3, -5.0), fov: 46 }),
    },
    {
      id: 'the village stares',
      a: Lw(10, 6), b: L(11), look: GREENL, aperture: 2.5, hand: 1.2,
      cam: (t) => ({ pos: move(t, Lw(10, 6), L(11), g3(6.2, 1.45, 6.6), g3(6.3, 1.45, 6.0), easeOutCubic), tgt: g3(6.8, 1.3, 3.0), fov: 42 }), // v1: a snap right after the cut measured as a 0.17 s shot
      act: (t, f) => {
        f.put('v1', V(6.3, 0, 3.0), { face: 'shock', arms: 'up', turn: -0.3, emanata: 0.7 });
        f.put('v2', V(7.2, 0, 2.6), { face: 'shock', arms: 'flail', phase: t % 1, turn: -0.4 });
        f.put('v4', V(5.5, 0, 2.5), { face: 'shock', arms: 'belly', turn: -0.2 });
      },
    },
    {
      id: 'years later: a whole forest (dissolve)',
      a: L(11), b: L(12), look: GREENL, dissolve: true, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(11), L(12), g3(0.9, 1.5, 6.4), g3(1.0, 8.5, 19.0), easeInOutSine), tgt: move(t, L(11), L(12), g3(0.3, 1.35, 3.6), g3(0, 2.0, -10.0), easeInOutSine), fov: 50 }),
      act: (t, f) => f.put('old', V(0.3, 0, 3.6), { face: 'smirk', arms: 'hips', turn: 0.2 }),
    },
    // ------------------------------------------------ EXPLAINER: the cross-section
    {
      id: 'one: the bowl catches the rain (dissolve)',
      a: L(12), b: Lw(12, 9), look: SECTL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(12), Lw(12, 9), S3(0, -0.2, 7.0), S3(0, -0.3, 6.0), easeInOutSine), tgt: S3(0, -0.5, 0), fov: 46 }),
    },
    {
      id: 'the bowl fills',
      a: Lw(12, 9), b: L(13), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(12, 9), L(13), S3(0, -0.1, 3.6), S3(0, -0.15, 3.0), easeInOutSine), tgt: S3(0, -0.35, 0), fov: snap(t, Lw(12, 9), 44, 38) }),
    },
    {
      id: 'two: termites come for the dung',
      a: L(13), b: Lw(13, 5), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(13), Lw(13, 5), S3(0, -0.5, 2.9), S3(0, -0.55, 2.4), easeInOutSine), tgt: S3(0, -0.55, 0), fov: snap(t, Lw(13, 3), 46, 38) }),
    },
    {
      id: 'they dig tunnels down',
      a: Lw(13, 5), b: Lw(13, 11), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(13, 5), Lw(13, 11), S3(0, -0.9, 5.5), S3(0, -3.0, 8.6), easeInOutSine), tgt: move(t, Lw(13, 5), Lw(13, 11), S3(0, -0.9, 0), S3(0, -3.1, 0), easeInOutSine), fov: 46 }),
    },
    {
      id: 'the water follows them deep',
      a: Lw(13, 11), b: L(14), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(13, 11), L(14), S3(0, -3.0, 8.6), S3(0, -2.6, 9.6), easeInOutSine), tgt: S3(0, -3.0, 0), fov: 46 }),
    },
    {
      id: 'three: the seed in the dung wakes',
      a: L(14), b: Lw(14, 9), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(14), Lw(14, 9), S3(0.12, -0.3, 2.8), S3(0.12, -0.32, 2.3), easeInOutSine), tgt: S3(0.12, -0.42, 0), fov: 40 }),
    },
    {
      id: 'and becomes a tree',
      a: Lw(14, 9), b: L(15), look: SECTL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(14, 9), L(15), S3(0.12, -0.32, 2.3), S3(0.12, 0.9, 10.5), easeInOutCubic), tgt: move(t, Lw(14, 9), L(15), S3(0.12, -0.42, 0), S3(0.12, 0.6, 0), easeInOutCubic), fov: 46 }),
    },
    // ------------------------------------------------ PUNCH
    {
      id: 'the ones who laughed, in the shade (dissolve)',
      a: L(15), b: Lw(15, 6), look: GREENL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(15), Lw(15, 6), g3(2.2, 1.5, 8.0), g3(1.8, 1.5, 7.0), easeInOutSine), tgt: g3(0.4, 1.35, 3.0), fov: 48 }),
      act: (t, f) => {
        f.put('old', V(0.3, 0, 3.4), { face: 'smirk', arms: 'hips', turn: 0.2 });
        f.put('v1', V(-0.7, 0, 2.6), { face: 'smug', arms: 'cross', turn: 0.4 });
        f.put('v3', V(1.3, 0, 2.5), { face: 'neutral', arms: 'belly', turn: -0.4 });
      },
    },
    {
      id: 'the forest holds back the desert',
      a: Lw(15, 6), b: LOOP, look: GREENL, hand: 0.4,
      cam: (t) => {
        const k = easeInOutSine(remap(t, Lw(15, 6), LOOP));
        return { pos: g3(lerp(10, 18, k), lerp(9, 30, k), lerp(16, 30, k)), tgt: g3(0, 0, lerp(-8, -14, k)), fov: 50 };
      },
    },
    {
      // LOOP: the last 0.9 s dissolves back to the opening frame, so a replay is seamless
      id: 'loop: back to the opening frame (dissolve)',
      a: LOOP, b: W.end, look: FIELDL, dissolve: true, hand: 0,
      cam: () => ({ pos: g3(1.9, 0.7, 4.2), tgt: g3(-0.3, 1.05, 0.7), fov: 50 }),
      act: (t, f) => f.digger(0),
    },
  ];
  joinAt(S, 'the village at the desert edge', Lw(2, 7), 1.0);
  joinAt(S, 'he digs in the dry season', Lw(5, 12), 1.0);
  joinAt(S, 'one: the bowl', Lw(12, 9), 0.9);
  joinAt(S, 'they dig tunnels', Lw(13, 11), 0.9);
  joinAt(S, 'three: the seed', Lw(14, 9), 0.9);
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
type Who = 'hero' | 'old' | 'nb' | 'kid' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6';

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
  private raining = false;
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
    this.world = buildWorld(s);
    // YOURS: the cast. Design your own (engine.md, "The cast"): colours, hat, hair, height, extras and a seed
    const crowd = (body: string, hat: 'tophat' | 'flatcap' | 'cap' | 'beanie' | 'none', hatColor: string, hair: string, seed: number, extra = {}) => new Actor({ body, shirt: '#ffffff', hat, hatColor, hair, height: 1.5 + (seed % 3) * 0.08, seed, ...extra });
    this.cast = {
      hero: new Actor({ body: '#ff6f59', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#1e1612', height: 1.62, seed: 5 }),
      old: new Actor({ body: '#ff6f59', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#d8d4cc', mustache: true, height: 1.6, seed: 6 }),
      nb: new Actor({ body: '#3d6b9a', shirt: '#f2f2f2', hat: 'cap', hatColor: '#e9c46a', hair: '#2a1a10', height: 1.6, seed: 21 }),
      kid: new Actor({ body: '#2fa58a', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#1a1010', blush: true, height: 1.12, seed: 22 }),
      v1: crowd('#3f7fd0', 'cap', '#f2f2f2', '#222', 31, { mustache: true }), v2: crowd('#7a5ad0', 'beanie', '#f2b33c', '#3a2418', 32, { blush: true }),
      v3: crowd('#2f9a7a', 'none', '#000', '#1a1010', 33, { belly: 0.6 }), v4: crowd('#c9a227', 'flatcap', '#5a3a6a', '#6a3a1a', 34, { blush: true }),
      v5: crowd('#4a5a8a', 'cap', '#2fa58a', '#222', 35, { mustache: true }), v6: crowd('#8a4a8a', 'none', '#000', '#999', 36, { belly: 0.5 }),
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

  /** The hero digging the hook pit (or standing still at it), a dust puff on each blow. */
  digger(t: number, small = false) {
    const ph = digPh(t);
    this.put('hero', HP, { face: 'determined', arms: 'dig', phase: ph, turn: 0.3, lean: small ? 0 : 0.04 });
    const d = this.world.hookDust;
    const k = remap(ph, 0.7, 0.98);
    d.visible = k > 0 && k < 1;
    const s = 0.4 + 0.9 * k;
    d.scale.set(s, s * 0.6, 1);
    (d.material as THREE.SpriteMaterial).opacity = 0.9 * (1 - k);
  }
  /** The village at the field's edge, all reacting the same way, with a little scatter. */
  crowd(t: number, face: 'shock' | 'laugh', shake = 1.5) {
    for (const [who, x, z] of CROWD) this.put(who, V(x, 0, z), { face, arms: face === 'laugh' ? (x > -1 ? 'point' : 'belly') : x > -1 ? 'flail' : 'up', phase: t % 1, shake, turn: 0.25 - x * 0.08, emanata: face === 'shock' ? 0.6 : 0 });
  }
  rain(t: number, c: THREE.Vector3) {
    this.raining = true;
    this.world.setRain(true, t, c);
  }
  runoff(k: number, t: number) {
    this.world.setRunoff(k, t, V(13.2, 0, -5.4));
  }

  /** The cross-section's state from the clock: water, rain drops, termites, tunnels, wet soil, the seed and the tree. */
  private section(t: number) {
    const s = this.world.sect;
    const fill = t < L(13) ? easeInOutSine(remap(t, Lw(12, 3), Lw(12, 13))) : t < Lw(13, 11) ? 1 - 0.6 * easeInOutSine(remap(t, L(13), L(13) + 0.5)) : 0.4 - 0.25 * remap(t, Lw(13, 11), L(14));
    s.water(fill);
    const drops = t >= L(12) - 0.3 && t < L(13);
    s.rainDrops.visible = drops;
    if (drops) {
      const seeds = (s.rainDrops as unknown as { seedXY: [number, number][] }).seedXY;
      const arr = (s.rainDrops.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      seeds.forEach(([x, y0], i) => {
        const y = 0.2 + ((((y0 - t * 7) % 6) + 6) % 6);
        arr.set([x, y, 0.05, x, y + 0.3, 0.05], i * 6);
      });
      s.rainDrops.geometry.attributes.position.needsUpdate = true;
    }
    const dig = remap(t, Lw(13, 5), Lw(13, 11));
    s.tunnels.forEach((m, i) => m.geometry.setDrawRange(0, Math.floor(easeInOutSine(remap(dig, i * 0.08, 0.76 + i * 0.08)) * 120 * 6 * 6)));
    const wetK = remap(t, Lw(13, 11), Lw(13, 16) + 0.3);
    s.wetTunnels.forEach((m, i) => m.geometry.setDrawRange(0, Math.floor(easeInOutSine(remap(wetK, i * 0.05, 0.85 + i * 0.05)) * 120 * 6 * 6)));
    s.wet.visible = wetK > 0.01;
    s.wet.scale.set(2 + 6 * wetK, 2 + 7 * wetK, 1);
    // termites: walk in from both sides to the dung, then down the tunnels' heads
    s.termites.forEach((m, i) => {
      const side = i % 2 ? 1 : -1;
      const tp = s.tunnelPath[i % 4];
      m.visible = t >= L(13) && t < L(14);
      if (!m.visible) return;
      const walk = easeOutCubic(remap(t, L(13) + i * 0.08, Lw(13, 4) + i * 0.05));
      let p: THREE.Vector3;
      if (t < Lw(13, 5)) {
        p = V(side * lerp(2.6 + i * 0.25, 0.35 + 0.1 * i, walk), -0.3 - 0.12 * walk - 0.05 * (i % 3), 0.06);
        m.rotation.z = side > 0 ? Math.PI : 0;
      } else {
        const u = Math.min(1, easeInOutSine(remap(dig, Math.floor(i / 2) * 0.08, 0.76 + Math.floor(i / 2) * 0.08)) - (i >= 4 ? 0.15 : 0));
        p = tp.getPointAt(Math.max(0, u));
        const tg = tp.getTangentAt(Math.max(0.001, Math.min(0.999, u)));
        m.rotation.z = Math.atan2(tg.y, tg.x);
      }
      m.position.set(p.x, p.y, 0.06);
      m.position.x += 0.02 * Math.sin(t * 30 + i);
    });
    const pulse = t >= L(14) && t < Lw(14, 9) ? 1 + 0.25 * Math.max(0, Math.sin(t * 9)) : 1;
    s.seed.scale.set(1.4 * pulse, 0.9 * pulse, 1);
    s.seed.visible = t < Lw(14, 11);
    s.sprout(t < L(14) ? 0 : easeOutCubic(remap(t, Lw(14, 7), Lw(14, 11))), easeInOutSine(remap(t, Lw(14, 9), Lw(14, 14))), easeOutCubic(remap(t, Lw(14, 11), Lw(14, 14) + 0.3)));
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
    const cam = tc ? { pos: V(tc.pos[0], tc.pos[1], tc.pos[2]), tgt: V(tc.tgt[0], tc.tgt[1], tc.tgt[2]), fov: tc.fov } : handheld(shot.cam(t), t >= LOOP ? 0 : t, p.hand ?? 1);
    this.aim(this.core.camera, cam); // before act: put() turns the cast to face this camera
    this.placed.clear();
    this.curT = t >= LOOP ? 0 : t;
    // per-frame state from the story's clock: the pits dug, dung, water, millet, trees; the loop is the opening again
    const wd = this.world;
    const T = t >= LOOP ? 0 : t;
    let n = 0;
    if (T >= Lw(5, 6)) n = T < Lw(5, 12) ? lerp(6, 30, remap(T, Lw(5, 6), Lw(5, 12))) : T < L(6) ? lerp(30, NPITS, easeInOutSine(remap(T, Lw(5, 12), L(6) - 0.2))) : NPITS;
    let dung = 0;
    if (T >= L(6)) dung = T < Lw(6, 5) + 0.12 ? 5 : T < L(7) ? 6 : NPITS;
    let water = 0;
    if (T >= Lw(8, 3) && T < Lw(9, 8)) water = T < L(9) ? 0.35 * remap(T, Lw(8, 3), L(9)) : lerp(0.35, 1, easeOutCubic(remap(T, L(9) + 0.2, Lw(9, 6))));
    wd.setPits(n, dung, water);
    wd.setMillet(T < Lw(9, 8) ? 0 : easeOutCubic(remap(T, Lw(9, 8), Lw(9, 14))));
    wd.setTrees(T < L(10) ? 0 : T < L(11) ? 0.2 * easeOutCubic(remap(T, L(10) + 0.2, Lw(10, 10))) : 1, T < L(11) ? 0 : 1);
    wd.hookPit.visible = T < L(10) || T >= L(15) ? true : true;
    wd.hookDust.visible = false;
    this.raining = false;
    wd.setRain(false, t, V(0, 0, 0));
    wd.setRunoff(0, t, V(0, 0, 0));
    this.section(T);
    p.act?.(t >= LOOP ? 0 : t, this);
    wd.sun.visible = !this.raining;
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t >= LOOP ? 0 : t; // the clouds drift (v2: the loop's last frame had drifted clouds)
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
      g.warm = (g.warm ?? 0) + 0.03; // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
