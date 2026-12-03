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
import { easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, MOON_SKY, World, BEDS_MID, BEDS_WARD, BUCKET, LENS, HAND } from './world';
import { EnvKind, Look, Mode, skyLight, TRIM, HOSP, DISSL, DUSK, STREETL, STUDYL, FLAT, SCRUBL } from './looks';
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

const w = (i: number) => WORDS[i].s; // the start of word i (the script is fixed; a re-take only moves the times)
const we = (i: number) => WORDS[i].e;
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;

/** A snap zoom: fov eases from f0 to f1 over d seconds from t0 (theirs: 3 snap zooms a video, fast in, no settle). */
const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const HEADY = (h: number) => 0.82 * h; // an actor's head centre, from his height
/** Lip sync only while the line is spoken (between word a and word b). */
const talkIn = (t: number, a: number, b: number) => (t >= w(a) - 0.05 && t <= we(b) ? mouth(t) : 1);
const BED = (p: THREE.Vector3) => p.clone().add(V(0, -0.14, 0.25)); // a mother sat up in bed: legs inside the mattress
const LANE = 0.75; // where people stand in the ward, in front of the beds

function shots(): Shot[] {
  const S: Shot[] = [
    {
      // HOOK, beat 1 (round 7: v1 held one angle for 5 s; theirs cut 1 to 5 times in the first 5 s): he drags the boss in
      id: 'hook: he drags the boss to the bucket',
      a: W.open, b: w(6), look: HOSP, hand: 1.3,
      cam: (t) => ({ pos: move(t, 0, w(6), g3(9.6, 1.2, 3.7), g3(10.2, 1.15, 3.1), easeOutCubic), tgt: move(t, 0, w(6), g3(10.0, 1.1, 0.0), g3(10.7, 1.0, 0.0), easeOutCubic), fov: 52 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, 0, w(6)));
        f.put('hero', V(lerp(9.6, 10.5, k), 0, 0.5), { face: 'determined', arms: 'point', walk: t * 1.8, turn: 0.5 });
        f.put('boss', V(lerp(10.3, 11.4, k), 0, -0.15), { face: 'shock', arms: 'flail', lean: -0.25, walk: t * 1.8 + 0.4, emanata: 0.7 });
        f.stinkOn(t);
      },
    },
    {
      // beat 2: the dunk, from above the bucket
      id: 'hook: the dunk',
      a: w(6), b: w(12), look: HOSP, hand: 1.1,
      cam: (t) => ({ pos: move(t, w(6), w(12), g3(10.45, 2.1, 1.95), g3(10.6, 1.95, 1.6), easeOutCubic), tgt: g3(11.35, 0.9, -0.1), fov: snap(t, w(6), 52, 44, 0.2) }),
      act: (t, f) => {
        const dip = Math.sin(Math.min(1, remap(t, w(6), w(6) + 0.8)) * Math.PI);
        f.put('boss', V(11.55, -0.2 * dip, -0.3), { face: 'shock', arms: 'grope', lean: 0.3 * dip, emanata: 1, shake: 2 });
        f.put('hero', V(10.6, 0, 0.45), { face: 'smirk', arms: 'point', turn: 0.5 });
        f.stinkOn(t);
      },
    },
    {
      // beat 3: the boss's face as the stink hits him
      id: 'hook: the stink hits the boss',
      a: w(12), b: w(15), look: HOSP, aperture: 3.5, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, w(12), w(15), g3(10.8, 1.55, 0.95), g3(10.95, 1.52, 0.75), easeInOutSine), tgt: g3(11.55, 1.38, -0.3), fov: snap(t, w(12), 44, 34) }),
      act: (t, f) => {
        f.put('boss', V(11.55, 0, -0.3), { face: t < w(13) ? 'shock' : 'angry', arms: 'raise', emanata: 1, shake: 1.5 });
        f.bucketAt(V(11.25, 0, 0.0));
        f.stinkOn(t);
      },
    },
    {
      id: 'close-up: "tumhare haath maut baant rahe hain!"',
      a: w(15), b: w(21), look: HOSP, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, w(15), w(21), g3(9.65, 1.38, 1.55), g3(9.85, 1.36, 1.3), easeInOutSine), tgt: g3(10.55, 1.3, 0.55), fov: snap(t, w(17), 40, 30) }),
      act: (t, f) => f.put('hero', V(10.55, 0, 0.55), { face: 'angry', arms: 'point', turn: -0.35, talk: talkIn(t, 15, 20), emanata: 0.6 }),
    },
    {
      id: 'the doctors laugh',
      a: w(21), b: w(25), look: HOSP,
      cam: (t) => ({ pos: move(t, w(21), w(25), g3(9.4, 1.4, 2.4), g3(8.9, 1.6, 3.4), easeOutCubic), tgt: g3(9.6, 1.2, -0.6), fov: 46 }),
      act: (t, f) => {
        f.put('boss', V(10.4, 0, -0.7), { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('doc2', V(9.4, 0, -1.2), { face: 'laugh', arms: 'point', turn: 0.4 });
        f.put('doc3', V(8.7, 0, -0.3), { face: 'laugh', arms: 'belly' });
        f.put('hero', V(10.7, 0, 0.9), { face: 'worried', arms: 'down', turn: 0.6 });
      },
    },
    {
      // CONTEXT: a crane across the cut-away hospital, the midwives' room, then the doctors'
      id: 'two rooms: the midwives, then the doctors (dissolve)',
      a: w(25), b: w(45), look: HOSP, dissolve: true, hand: 0.5,
      cam: (t) => {
        const k = easeInOutCubic(remap(t, w(41) - 0.1, w(43) + 0.2));
        const x = lerp(-6.4, 6.0, k);
        const push = easeOutCubic(remap(t, w(25), w(36)));
        return { pos: g3(x, lerp(3.6, 2.3, push), lerp(7.5, 3.9, push)), tgt: g3(x, 1.15, -2.8), fov: 52 }; // round 9: people read tiny at z 6.6
      },
      act: (t, f) => {
        BEDS_MID.forEach((p, i) => f.put((['mA', 'mB', 'mC'] as Who[])[i], BED(p), { face: 'smirk', arms: 'down', turn: 0.2 * (i - 1) }));
        f.put('dai', V(-6.0, 0, LANE - 0.4), { face: 'neutral', arms: 'hips', walk: t * 1.2 });
        BEDS_WARD.forEach((p, i) => f.put((['m1', 'm2', 'm3'] as Who[])[i], BED(p), { face: 'worried', arms: 'down', emanata: 0.5 }));
        f.put('doc2', V(5.2, 0, LANE), { face: 'smug', arms: 'hips' });
      },
    },
    {
      id: 'the ward: three times the deaths',
      a: w(45), b: w(57), look: HOSP, aperture: 1.5,
      cam: (t) => ({ pos: move(t, w(45), w(57), g3(3.0, 1.5, 1.6), g3(6.6, 1.6, 0.4), easeInOutSine), tgt: move(t, w(45), w(57), g3(4.2, 1.1, -3.3), g3(7.8, 2.0, -4.2), easeInOutSine), fov: snap(t, w(51), 50, 42, 0.3) }), // round 9: v2 drifted onto an empty wall
      act: (t, f) => BEDS_WARD.forEach((p, i) => f.put((['m1', 'm2', 'm3'] as Who[])[i], BED(p), { face: i === 1 ? 'shock' : 'worried', arms: 'down', emanata: 0.7, shake: 1 })),
    },
    {
      id: 'dissection room: doctors at the covered table',
      a: w(57), b: w(64), look: DISSL, dissolve: true,
      cam: (t) => ({ pos: move(t, w(57), w(64), g3(15.0, 2.0, 1.6), g3(15.6, 1.75, 0.6), easeOutCubic), tgt: g3(16.2, 1.15, -2.4), fov: 48 }),
      act: (t, f) => {
        f.put('boss', V(16.2, 0, -3.25), { face: 'smug', arms: 'hammer', phase: (t * 0.8) % 1 });
        f.put('doc2', V(14.8, 0, -2.7), { face: 'neutral', arms: 'point', turn: 0.5 });
        f.put('doc3', V(17.6, 0, -2.6), { face: 'sleepy', arms: 'cross', turn: -0.5 });
      },
    },
    {
      // they walk straight through the door to the mothers
      id: 'straight from the table to the mothers',
      a: w(64), b: w(71), look: HOSP,
      cam: (t) => ({ pos: move(t, w(64), w(71), g3(10.3, 1.5, 2.4), g3(8.0, 1.55, 2.2), easeInOutSine), tgt: move(t, w(64), w(71), g3(11.8, 1.2, -0.9), g3(7.8, 1.1, -2.6), easeInOutSine), fov: 47 }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, w(64) + 0.2, w(70)));
        const path = (o: number) => V(lerp(12.9, 8.6 - o, k), 0, lerp(-0.9, -1.4 + o * 0.5, smoothstep(0, 0.3, k)));
        f.put('boss', path(0), { face: 'smug', arms: 'down', walk: k < 1 ? t * 1.6 : undefined });
        f.put('doc2', path(-1.0), { face: 'neutral', arms: 'down', walk: k < 1 ? t * 1.6 + 0.3 : undefined });
        f.put('m3', BED(BEDS_WARD[2]), { face: 'worried', arms: 'down' });
        f.put('m2', BED(BEDS_WARD[1]), { face: 'worried', arms: 'down' });
      },
    },
    {
      // the hero sets the bucket at the door and posts the sign
      id: 'he sets the bucket down: "haath dho!"',
      a: w(71), b: w(84), look: HOSP,
      cam: (t) => ({ pos: move(t, w(71), w(84), g3(9.4, 1.4, 3.9), g3(10.3, 1.25, 2.2), easeInOutSine), tgt: move(t, w(71), w(84), g3(10.8, 0.9, 0.0), g3(11.6, 1.6, -0.6), easeInOutSine), fov: snap(t, w(82), 44, 36) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, w(71), w(76)));
        const hp = V(lerp(9.7, 10.6, k), 0, lerp(0.9, 0.55, k)); // round 10: v2 opened on an empty doorway for 0.8 s
        const carried = t < w(76) + 0.1;
        f.bucketAt(carried ? hp.clone().add(V(0.32, 0.25 + 0.03 * Math.sin(t * 9), 0.05)) : BUCKET);
        f.put('hero', hp, { face: t < w(78) ? 'determined' : 'angry', arms: carried ? 'lantern' : 'point', armsFrom: 'down', armsK: smoothstep(w(76), w(77), t), walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.4, talk: talkIn(t, 78, 83) });
        f.stinkOn(t);
      },
    },
    {
      id: 'the boss blows up: "hum shareef log hain!"',
      a: w(84), b: w(97), look: HOSP, aperture: 3.5, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, w(84), w(97), g3(10.3, 1.55, 1.25), g3(10.7, 1.5, 0.8), easeInOutSine), tgt: g3(12.45, 1.4, -0.95), fov: snap(t, w(88), 40, 29) }),
      act: (t, f) => {
        f.put('boss', V(12.5, 0, -0.95), { face: 'angry', arms: t < w(92) ? 'hips' : 'point', armsFrom: 'hips', armsK: smoothstep(w(92), w(92) + 0.3, t), emanata: 1, shake: 1.5, talk: talkIn(t, 88, 96) });
        f.put('doc2', V(13.2, 0, -1.6), { face: 'smug', arms: 'cross' });
      },
    },
    {
      // the turn: where hands are washed, the deaths stop
      id: 'the washed ward: the mothers live',
      a: w(97), b: w(108), look: HOSP, aperture: 1.2,
      cam: (t) => ({ pos: move(t, w(97), w(108), g3(4.2, 1.45, 1.5), g3(6.9, 1.6, 0.5), easeInOutSine), tgt: move(t, w(97), w(108), g3(3.6, 1.0, -3.3), g3(7.8, 2.2, -4.3), easeInOutCubic), fov: 50 }), // round 12: v3 showed an empty wall, not the mothers
      act: (t, f) => {
        f.put('doc3', V(11.6, 0, -0.2), { face: 'sleepy', arms: 'raise', turn: -0.3 });
        BEDS_WARD.forEach((p, i) => f.put((['m1', 'm2', 'm3'] as Who[])[i], BED(p), { face: t > w(103) ? 'laugh' : 'smirk', arms: i === 1 ? 'up' : 'down' }));
      },
    },
    {
      id: 'nobody believes it: "ek baalti paani se?"',
      a: w(108), b: w(122), look: HOSP,
      cam: (t) => ({ pos: move(t, w(108), w(122), g3(8.0, 1.5, 3.0), g3(8.6, 1.5, 2.2), easeOutCubic), tgt: g3(9.4, 1.25, -0.2), fov: snap(t, w(114), 48, 38) }),
      act: (t, f) => {
        f.put('boss', V(9.8, 0, -0.5), { face: 'smug', arms: 'shrug', talk: talkIn(t, 114, 121) });
        f.put('doc2', V(8.7, 0, -0.9), { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('doc3', V(10.8, 0, -1.0), { face: 'laugh', arms: 'point' });
        f.put('hero', V(11.3, 0, 0.7), { face: 'worried', arms: 'down', turn: -0.5 });
      },
    },
    {
      // thrown out into the night, bucket and all
      id: 'thrown out (dissolve to the street at night)',
      a: w(122), b: w(133), look: STREETL, dissolve: true, hand: 1.2,
      cam: (t) => ({ pos: move(t, w(122), w(133), g3(63.8, 1.7, 8.0), g3(62.6, 1.35, 5.6), easeOutCubic), tgt: g3(60.7, 1.2, 0.6), fov: 48 }),
      act: (t, f) => {
        f.doorOpen(1);
        const k = remap(t, w(124), w(126) + 0.1);
        const hp = V(lerp(60.0, 61.6, easeOutCubic(k)), Math.sin(Math.min(k, 1) * Math.PI) * 0.7, lerp(-0.8, 2.4, easeOutCubic(k)));
        f.put('hero', hp, { face: k < 1 ? 'shock' : 'worried', arms: k < 1 ? 'flail' : 'down', squash: k >= 1 && t < w(126) + 0.35 ? 0.85 : 1, turn: 0.2 });
        f.put('boss', V(60.0, 0.15, -0.9), { face: 'angry', arms: t < w(128) ? 'point' : 'hammer', phase: remap(t, w(128), w(129)) });
        const b = remap(t, w(129), w(131));
        f.bucketAt(V(lerp(60.2, 62.4, b), 1.1 * Math.sin(b * Math.PI) + 0.02, lerp(-0.6, 2.0, b)), b * 6 * (b < 1 ? 1 : 0));
      },
    },
    {
      id: 'the ward at dusk: the deaths come back (dissolve)',
      a: w(133), b: w(141), look: DUSK, dissolve: true, aperture: 1.5,
      cam: (t) => ({ pos: move(t, w(133), w(141), g3(5.0, 1.8, 2.6), g3(6.4, 1.7, 1.2), easeInOutSine), tgt: move(t, w(133), w(141), g3(5.0, 1.2, -3.4), g3(7.8, 2.9, -4.9), easeInOutSine), fov: 46 }),
      act: (t, f) => {
        f.bucketAt(V(0, -50, 0));
        BEDS_WARD.forEach((p, i) => f.put((['m1', 'm2', 'm3'] as Who[])[i], BED(p), { face: 'worried', arms: 'down', emanata: 0.8 }));
        f.put('boss', V(4.2, 0, LANE), { face: 'smug', arms: 'hips', turn: 0.4 });
      },
    },
    {
      // years later: a microscope; the camera dives into the eyepiece
      id: 'years later: the microscope (dissolve)',
      a: w(141), b: w(157), look: STUDYL, dissolve: true,
      cam: (t) => {
        const k = easeInOutCubic(remap(t, w(150), we(156)));
        const eye = g3(-59.8, 1.92, -1.66);
        return { pos: move(t, w(141), w(150), g3(-59.5, 1.7, 1.7), g3(-59.7, 1.8, 0.5), easeOutCubic).lerp(eye.clone().add(V(0, 0.18, 0.02)), k), tgt: g3(-60.0, 1.35, -1.9).lerp(eye.clone().add(V(0, -1, 0)), k), fov: lerp(50, 30, k) }; // round 13: v3 never showed the man at the microscope
      },
      act: (t, f) => f.put('sci', V(-60.4, 0, -2.5), { face: t > w(147) ? 'shock' : 'determined', arms: 'point', turn: 0.5, emanata: t > w(147) ? 0.6 : 0 }),
    },
    {
      // STEP 1: tiny germs on the body, too small for the eye
      id: 'down the microscope: germs',
      a: w(157), b: w(168), look: FLAT,
      cam: (t) => ({ pos: move(t, w(157), w(168), LENS.clone().add(V(0, 0, 7.2)), LENS.clone().add(V(0, 0, 5.6)), easeOutCubic), tgt: LENS.clone(), fov: 50 }),
      act: (t, f) => f.germField(t, LENS, 2.4, 14, 0.62, remap(t, w(157), w(161) + 0.3)),
    },
    {
      // STEP 2: they stick to the doctor's hand ...
      id: 'the hand: germs jump on',
      a: w(168), b: w(175), look: FLAT,
      cam: (t) => ({ pos: move(t, w(168), w(175), HAND.clone().add(V(0.2, -0.1, 6.0)), HAND.clone().add(V(0, 0, 4.8)), easeOutCubic), tgt: HAND.clone(), fov: 50 }),
      act: (t, f) => f.germField(t, HAND.clone().add(V(0, 0.2, 0.05)), 1.3, 10, 0.45, remap(t, w(172), w(174))),
    },
    {
      // ... reach the mother and become fever
      id: 'the mother: fever',
      a: w(175), b: w(184), look: DUSK, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, w(175), w(184), g3(5.0, 1.3, -1.0), g3(5.0, 1.25, -1.5), easeInOutSine), tgt: g3(5.0, 1.05, -3.3), fov: snap(t, w(181), 42, 32) }),
      act: (t, f) => {
        f.put('m2', BED(BEDS_WARD[1]), { face: t > w(181) ? 'shock' : 'worried', arms: 'down', emanata: remap(t, w(179), w(181)), shake: t > w(181) ? 2 : 0 });
        const k = remap(t, w(175), w(180));
        f.germSwarm(t, g3(5.0, 1.1, -3.3), k);
      },
    },
    {
      // STEP 3: the lime water kills them where they are
      id: 'the bucket: germs die in it',
      a: w(184), b: w(194), look: HOSP,
      cam: (t) => ({ pos: move(t, w(184), w(194), g3(11.2, 1.5, 1.05), g3(11.2, 1.15, 0.75), easeOutCubic), tgt: BUCKET.clone().add(V(0, 0.38, 0)), fov: 44 }),
      act: (t, f) => {
        f.bucketAt(BUCKET);
        f.germDrop(t, BUCKET.clone().add(V(0, 0.4, 0)), w(186), w(191));
      },
    },
    {
      // PUNCH: today, every doctor washes; the camera pulls back to find our hero watching from the corner (round 4:
      // v1 snapped into the modern doctor's face on the last word)
      id: 'today: every doctor washes (dissolve)',
      a: w(194), b: W.end, look: SCRUBL, dissolve: true,
      cam: (t) => {
        const pull = easeInOutSine(remap(t, w(194), w(206)));
        const fin = easeOutCubic(remap(t, w(208), W.end));
        return { pos: g3(lerp(120.0, 120.7, pull), lerp(1.5, 1.6, pull), lerp(0.6, 3.4, pull)).add(V(lerp(0, 0.5, fin), 0, lerp(0, -0.8, fin))), tgt: g3(lerp(120.0, 120.75, pull), 1.15, -2.2), fov: snap(t, w(209), 50, 42, 0.3) }; // round 5: v1/r4 framed too tight
      },
      act: (t, f) => {
        f.put('modern', V(120.0, 0, -1.85), { face: 'determined', arms: 'raise', shake: 1.2, turn: 0 });
        f.put('hero', V(121.6, 0, -1.0), { face: t > w(206) ? 'laugh' : 'smirk', arms: 'cross', turn: -0.5 });
      },
    },
  ];
  joinAt(S, 'close-up', w(21), 0.8); // the close-up pulls back into the laughing doctors: one move
  // round 11: the dissection-room join flew through the partition wall (v2 0:21.0): a plain cut now
  joinAt(S, 'the boss blows up', w(97), 1.0); // the boss, then the washed ward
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
type Who = 'hero' | 'boss' | 'doc2' | 'doc3' | 'dai' | 'm1' | 'm2' | 'm3' | 'mA' | 'mB' | 'mC' | 'sci' | 'modern'; // YOURS: one name per character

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
    const mom = (body: string, hair: string, seed: number) => new Actor({ body, shirt: '#ffffff', hat: 'none', hatColor: '#000', hair, blush: true, height: 1.45, seed });
    this.cast = {
      hero: new Actor({ body: '#ff6f59', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#2b1d16', waistcoat: true, height: 1.62, seed: 5 }),
      boss: new Actor({ body: '#24335c', shirt: '#ffffff', hat: 'tophat', hatColor: '#1b1b22', hair: '#9aa0a8', mustache: true, belly: 0.6, waistcoat: true, height: 1.72, seed: 6 }),
      doc2: new Actor({ body: '#3e4a5a', shirt: '#f2f2f2', hat: 'tophat', hatColor: '#2a2a2a', hair: '#6b4a2a', mustache: true, height: 1.6, seed: 7 }),
      doc3: new Actor({ body: '#5b3a6b', shirt: '#f2f2f2', hat: 'flatcap', hatColor: '#333333', hair: '#d0a060', height: 1.55, seed: 8 }),
      dai: new Actor({ body: '#7b5ea7', shirt: '#ffffff', hat: 'beanie', hatColor: '#ffffff', hair: '#5a3a22', apron: '#ffffff', blush: true, height: 1.45, seed: 9 }),
      m1: mom('#f4e3c9', '#3a2418', 11), m2: mom('#cde4f5', '#1e1410', 12), m3: mom('#f9d4e4', '#6a3a1a', 13),
      mA: mom('#fff2c4', '#2a1a10', 14), mB: mom('#d6f0d8', '#5a3018', 15), mC: mom('#f4e3c9', '#1a1010', 16),
      sci: new Actor({ body: '#3d7a4a', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#e0e0e0', mustache: true, height: 1.6, seed: 17 }),
      modern: new Actor({ body: '#2fa59a', shirt: '#2fa59a', hat: 'beanie', hatColor: '#2fa59a', hair: '#222222', height: 1.62, seed: 18 }),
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

  /** Three green stink lines rising off the bucket, wherever it is. */
  stinkOn(t: number) {
    const b = this.world.bucket.position;
    this.world.stink.forEach((s, i) => {
      const ph = (t * 0.7 + i / 3) % 1;
      s.visible = true;
      s.position.set(b.x + (i - 1) * 0.13 + 0.04 * Math.sin(t * 3 + i), b.y + 0.75 + ph * 0.6, b.z);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI) * 0.9;
    });
  }
  /** Move the bucket (and spin it, when it's thrown). */
  bucketAt(p: THREE.Vector3, spin = 0) {
    this.world.bucket.position.copy(p);
    this.world.bucket.rotation.set(spin, 0, spin * 0.6);
  }
  doorOpen(k: number) {
    this.world.streetDoor.rotation.y = -1.7 * k;
  }
  private germIx = 0;
  private germ(p: THREE.Vector3, s: number) {
    const g = this.world.germs[this.germIx++ % this.world.germs.length];
    g.visible = s > 0.01;
    g.position.copy(p);
    g.scale.set(s, s, 1);
  }
  /** n germs wriggling over a disc of radius r around c, popping in as k goes 0 to 1. */
  germField(t: number, c: THREE.Vector3, r: number, n: number, size: number, k: number) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + 0.3 * Math.sin(t * 0.9 + i);
      const rr = r * Math.sqrt((i + 0.5) / n);
      const pop = easeSnap(remap(k * n - i * 0.7, 0, 1.2));
      const wob = 1 + 0.08 * Math.sin(t * 9 + i * 2);
      this.germ(c.clone().add(V(Math.cos(a) * rr + 0.05 * Math.sin(t * 4 + i), Math.sin(a) * rr + 0.05 * Math.cos(t * 5 + i), 0.05 + i * 0.002)), size * pop * wob);
    }
  }
  /** Germs drifting in towards a mother's face as k goes 0 to 1. */
  germSwarm(t: number, c: THREE.Vector3, k: number) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996;
      const d = lerp(1.6, 0.25, easeInOutSine(remap(k, i * 0.05, 0.6 + i * 0.05)));
      this.germ(c.clone().add(V(Math.cos(a) * d * 0.8, Math.sin(a) * d * 0.5 + 0.1, 0.4 + 0.1 * Math.sin(t * 3 + i))), 0.16 * (1 - smoothstep(0.85, 1, k)));
    }
  }
  /** Germs falling into the bucket water from a hand above it and shrinking away. */
  germDrop(t: number, c: THREE.Vector3, a: number, b: number) {
    for (let i = 0; i < 8; i++) {
      const t0 = lerp(a, b, i / 8);
      const k = remap(t, t0 - 0.6, t0);
      const die = remap(t, t0, t0 + 0.35);
      if (t < t0 - 0.6) continue;
      const ang = i * 2.39996;
      this.germ(c.clone().add(V(Math.cos(ang) * 0.12, lerp(0.7, 0.02, easeInOutSine(k)), Math.sin(ang) * 0.12)), 0.13 * (1 - die) * (1 + 0.3 * die));
    }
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
    const w = this.world;
    w.lampLight.intensity = 9 * look.lamp;
    w.lampGlass.emissiveIntensity = 2.5 * look.lamp;
    for (const l of w.wardLights) l.intensity = look === DUSK || look.lamp > 0.5 ? 4 * look.lamp : 0; // round 15: 7 turned the mint walls olive
    w.windowGlass.emissiveIntensity = look.lamp > 0.5 ? 0.2 : 0.5;
    for (const m of w.sunShafts) m.visible = false; // round 2: flat hard-edged planes, nothing like light; off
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
    // per-frame state: everything a shot doesn't set goes back to its resting place
    const wd = this.world;
    this.germIx = 0;
    for (const g of wd.germs) g.visible = false;
    for (const st of wd.stink) st.visible = false;
    this.bucketAt(BUCKET);
    this.doorOpen(0);
    wd.doorSign.visible = t >= w(78);
    const washed = t >= w(97) - 0.5 && t < w(133);
    wd.tallyHigh.visible = !washed;
    wd.tallyLow.visible = washed;
    wd.scrubWater.scale.y = 1 + 0.06 * Math.sin(t * 30);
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
      g.warm = (g.warm ?? 0) + 0.06; // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
