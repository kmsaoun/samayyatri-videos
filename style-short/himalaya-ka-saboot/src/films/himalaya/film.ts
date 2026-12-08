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
import { buildWorld, MOON_SKY, World, setMap, HALL, SEA, COLL, PEAKS, ICE } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, STUDYL, HALLL, ICEL, SEAL, MAPL, PEAKL } from './looks';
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
  snow?: number; // Himalaya: falling snow's amount in this shot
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

const LINES = [18, 3, 19, 15, 11, 13, 13, 13, 15, 12, 10, 18, 14, 16, 10, 19]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('himalaya: LINES does not add up to words.json');
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const Le = (i: number, k = 0) => WORDS[LS[i] + k].e;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s land on the opening frame

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
/** A short camera shake after t0 (impacts), metres. */
const shake = (p: THREE.Vector3, t: number, t0: number, amp = 0.08, len = 0.45) => {
  const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / len);
  return p.clone().add(V(Math.sin(t * 71) * amp * k, Math.sin(t * 57 + 1) * amp * k, 0));
};

const HERO_ST = V(-0.3, 0, -2.6); // the hero behind the map table
const ASST = V(-1.75, 0, -0.95); // the student at the table's left end
const LECT = V(57.4, 0, -2.25); // the hero behind the hall's lectern
const PROF: [Who, number, number][] = [['b1', 60.3, -2.5], ['b2', 61.6, -2.55], ['b3', 62.9, -2.5]]; // behind the long table
const S = (x: number, y: number, z: number) => SEA.clone().add(V(x, y, z));
const C = (x: number, y: number, z: number) => COLL.clone().add(V(x, y, z));
const PK = (x: number, y: number, z: number) => PEAKS.clone().add(V(x, y, z));
const IC = (x: number, y: number, z: number) => ICE.clone().add(V(x, y, z));
const HA = (x: number, y: number, z: number) => HALL.clone().add(V(x, y, z));

/** The opening: the study, the hero cutting the map with scissors, the student watching. Used for the hook and the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 6), g3(0.75, 1.75, 1.0), g3(0.55, 1.7, 0.55), easeOutCubic), tgt: g3(-0.4, 1.2, -2.0), fov: 50 });
const openAct = (t: number, f: Film) => {
  f.put('hero', HERO_ST, { face: 'determined', arms: 'scissors', phase: t * 0.8, turn: 0.2 });
  f.put('asst', ASST, { face: 'worried', arms: 'down', turn: 0.5 });
  f.map(0);
  f.scraps(1);
};

function shots(): Shot[] {
  const S1: Shot[] = [
    { id: 'hook: he cuts the world map with scissors', a: W.open, b: Lw(0, 6), look: STUDYL, hand: 1.1, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: the cut-out pieces slide together on the table',
      a: Lw(0, 6), b: Lw(0, 10), look: STUDYL, hand: 0.25, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(0, 6), Lw(0, 10), g3(-0.45, 2.35, -0.1), g3(-0.5, 2.1, -0.35), easeInOutSine), tgt: g3(-0.55, 0.95, -1.35), fov: snap(t, Lw(0, 6), 52, 46) }),
      act: (t, f) => {
        f.map(easeInOutCubic(remap(t, Lw(0, 7), Lw(0, 10) + 0.1)) * 0.85, ['sam']);
        f.scraps(1);
      },
    },
    {
      id: 'hook: the student, shocked',
      a: Lw(0, 10), b: Lw(0, 12), look: STUDYL, aperture: 2.5,
      cam: (t) => ({ pos: move(t, Lw(0, 10), Lw(0, 12), g3(-1.15, 1.35, 0.9), g3(-1.25, 1.33, 0.65), easeOutCubic), tgt: g3(-1.75, 1.05, -0.95), fov: 44 }),
      act: (t, f) => {
        f.put('asst', ASST, { face: 'shock', arms: 'up', emanata: 0.8, turn: 0.4 });
        f.put('hero', HERO_ST, { face: 'determined', arms: 'down', turn: 0.2 });
        f.map(0.85, ['sam']);
      },
    },
    {
      id: 'hook: "ye saari zameen kabhi ek thi!"',
      a: Lw(0, 12), b: L(1), look: STUDYL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 12), L(1), g3(0.2, 1.5, -0.2), g3(0.1, 1.48, -0.5), easeInOutSine), tgt: g3(-0.3, 1.22, -2.6), fov: snap(t, Lw(0, 12), 50, 40) }),
      act: (t, f) => {
        f.put('hero', HERO_ST, { face: 'determined', arms: t > Lw(0, 14) ? 'up' : 'point', turn: 0.3, talk: talkIn(t, Lw(0, 12), L(1)) });
        f.map(1, ['sam']);
      },
    },
    {
      id: 'the scientists laugh',
      a: L(1), b: L(2), look: HALLL, hand: 1.4,
      cam: (t) => ({ pos: move(t, L(1), L(2), HA(1.7, 1.35, 3.0), HA(1.6, 1.4, 3.5), easeOutCubic), tgt: HA(1.6, 1.25, -2.5), fov: 50 }),
      act: (t, f) => f.profs('laugh', 2.5),
    },
    {
      // CONTEXT: the map: Africa and South America
      id: 'the map: Africa and South America (dissolve)',
      a: L(2), b: Lw(2, 11), look: STUDYL, dissolve: true, hand: 0.25,
      cam: (t) => ({ pos: move(t, L(2), Lw(2, 11), g3(-0.2, 2.7, 0.2), g3(-0.45, 2.15, -0.45), easeInOutSine), tgt: g3(-0.55, 0.95, -1.3), fov: 50 }),
      act: (t, f) => {
        f.map(0);
        f.glow(t, Lw(2, 5), ['afr']);
        f.glow(t, Lw(2, 7), ['sam']);
      },
    },
    {
      id: 'the coasts fit like a puzzle',
      a: Lw(2, 11), b: L(3), look: STUDYL, hand: 0.25, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(2, 11), L(3), g3(-0.55, 2.2, -0.3), g3(-0.58, 2.0, -0.5), easeInOutSine), tgt: g3(-0.6, 0.95, -1.35), fov: snap(t, Lw(2, 11), 50, 44) }),
      act: (t, f) => f.map(easeInOutCubic(remap(t, Lw(2, 13), Lw(2, 17))), ['sam']),
    },
    {
      // the same fossil leaf on India, Africa and Antarctica
      id: 'all the pieces close up',
      a: L(3), b: Lw(3, 8), look: STUDYL, hand: 0.25,
      cam: (t) => ({ pos: move(t, L(3), Lw(3, 8), g3(-0.1, 2.75, 0.1), g3(-0.05, 2.55, -0.25), easeInOutSine), tgt: g3(-0.2, 0.95, -1.4), fov: 48 }),
      act: (t, f) => f.map(easeInOutCubic(remap(t, L(3), Lw(3, 6))), undefined),
    },
    {
      id: 'fossil leaves on India, Africa, Antarctica',
      a: Lw(3, 8), b: L(4), look: STUDYL, hand: 0.25, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(3, 8), L(4), g3(0.1, 2.0, -0.6), g3(0.05, 1.8, -0.8), easeInOutSine), tgt: g3(-0.05, 0.95, -1.55), fov: 46 }),
      act: (t, f) => {
        f.map(1);
        f.leaves(t, [Lw(3, 8), Lw(3, 9), Lw(3, 11)]);
      },
    },
    {
      id: 'hero: "zameen ke ye tukde..."',
      a: L(4), b: Lw(4, 6), look: STUDYL, aperture: 3,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 6), g3(0.5, 1.55, -0.55), g3(0.35, 1.5, -0.85), easeInOutSine), tgt: g3(-0.3, 1.33, -2.6), fov: 38 }),
      act: (t, f) => {
        f.put('hero', HERO_ST, { face: 'determined', arms: 'raise', turn: 0.35, talk: talkIn(t, L(4), Lw(4, 6)) });
        f.map(1);
      },
    },
    {
      id: '"...dheere dheere khisak rahe hain": the pieces drift apart',
      a: Lw(4, 6), b: L(5), look: STUDYL, hand: 0.25,
      cam: (t) => ({ pos: move(t, Lw(4, 6), L(5), g3(-0.1, 2.5, -0.1), g3(-0.15, 2.75, 0.15), easeInOutSine), tgt: g3(-0.2, 0.95, -1.4), fov: 50 }),
      act: (t, f) => f.map(1 - 0.75 * easeInOutSine(remap(t, Lw(4, 6), L(5)))),
    },
    {
      id: 'the hall: the scientists flare up',
      a: L(5), b: Lw(5, 5), look: HALLL, dissolve: true, hand: 1.2,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 5), HA(-1.3, 1.6, 4.4), HA(-1.1, 1.55, 3.8), easeOutCubic), tgt: HA(-0.9, 1.3, -2.3), fov: 56 }),
      act: (t, f) => {
        f.profs('angry', 1);
        f.put('hero', LECT, { face: 'worried', arms: 'down', turn: 0.6 });
      },
    },
    {
      id: 'b2: "bakwaas! itni badi zameen ko dhakka kaun dega?"',
      a: Lw(5, 5), b: L(6), look: HALLL, aperture: 3, hand: 1.3,
      cam: (t) => ({ pos: move(t, Lw(5, 5), L(6), HA(1.75, 1.6, 0.2), HA(1.7, 1.58, -0.3), easeOutCubic), tgt: HA(1.6, 1.42, -2.55), fov: 36 }), // round 3: a snap right after the cut measured as its own 0.13 s shot
      act: (t, f) => {
        f.profs('angry', 0);
        f.put('b2', HA(1.6, 0, -2.55), { face: 'angry', arms: t > Lw(5, 6) ? 'point' : 'up', shake: t < Lw(5, 6) ? 3 : 0, talk: talkIn(t, Lw(5, 5), L(6)) });
      },
    },
    {
      id: 'the hero has no answer',
      a: L(6), b: Lw(6, 6), look: HALLL, aperture: 3,
      cam: (t) => ({ pos: move(t, L(6), Lw(6, 6), HA(-2.1, 1.5, 0.4), HA(-2.2, 1.45, 0.0), easeInOutSine), tgt: HA(-2.6, 1.35, -2.25), fov: 38 }),
      act: (t, f) => f.put('hero', LECT, { face: 'worried', arms: 'shrug', turn: 0.4 }),
    },
    {
      id: 'the weather man: a balloon at the window (dissolve)',
      a: Lw(6, 6), b: L(7), look: STUDYL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(6, 6), L(7), g3(3.5, 1.55, -0.4), g3(3.4, 1.55, -0.8), easeInOutSine), tgt: g3(3.0, 1.45, -2.9), fov: 46 }),
      act: (t, f) => {
        f.put('hero', V(3.0, 0, -2.9), { face: 'smirk', arms: 'raise', turn: 0.3 });
        f.balloonAt(V(2.65, 1.15 + 0.05 * Math.sin(t * 2), -2.85));
        f.map(0.25);
      },
    },
    {
      id: '"pariyon ki kahaani!" the paper held up',
      a: L(7), b: Lw(7, 9), look: HALLL, hand: 1.2,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 9), HA(2.4, 1.6, 2.4), HA(2.4, 1.6, 1.7), easeInOutSine), tgt: HA(2.3, 1.45, -2.4), fov: snap(t, Lw(7, 4), 50, 44) }),
      act: (t, f) => {
        f.profs('laugh', 2);
        f.put('b3', HA(2.9, 0, -2.5), { face: 'laugh', arms: 'up', turn: -0.3 });
        f.paperAt(HA(2.9, 1.95 + 0.03 * Math.sin(t * 9), -2.35), easeSnap(remap(t, Lw(7, 3), Lw(7, 4))));
      },
    },
    {
      id: '"jahan jaata, mazaak udta": he walks past, they point',
      a: Lw(7, 9), b: L(8), look: HALLL, hand: 1.0,
      cam: (t) => ({ pos: HA(1.4, 1.45, 5.6), tgt: HA(1.4, 1.15, -1.0), fov: 54 }),
      act: (t, f) => {
        f.profs('laugh', 2.5, true);
        const k = remap(t, Lw(7, 9), L(8));
        f.put('hero', HA(lerp(-1.4, 2.6, k), 0, 0.6), { face: 'worried', arms: 'down', walk: t * 1.6, turn: 0.7 });
      },
    },
    {
      id: 'Greenland: he walks into the snow (dissolve)',
      a: L(8), b: Lw(8, 9), look: ICEL, dissolve: true, snow: 0.9, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(8), Lw(8, 9), IC(-0.8, 1.55, 3.4), IC(-0.6, 1.5, 2.8), easeInOutSine), tgt: IC(0.4, 1.2, -3.0), fov: 50 }),
      act: (t, f) => {
        const k = remap(t, L(8), Lw(8, 9) + 0.4);
        f.put('heroIce', IC(lerp(-0.6, 1.9, k), 0, lerp(-1.4, -4.2, k)), { face: 'determined', arms: 'down', walk: t * 1.3, turn: 0.6 });
        f.ice(false);
      },
    },
    {
      id: '"aur kabhi laut ke nahi aaya": his skis in the snow',
      a: Lw(8, 9), b: L(9), look: ICEL, snow: 1, hand: 0.5,
      cam: (t) => ({ pos: move(t, Lw(8, 9), L(9), IC(-0.4, 1.25, 1.4), IC(-0.4, 1.2, 0.6), easeInOutSine), tgt: IC(-0.4, 1.05, -2.6), fov: 44 }),
      act: (t, f) => f.ice(true),
    },
    {
      id: 'thirty years later: the survey ship, sailors on deck (dissolve)',
      a: L(9), b: Lw(9, 6), look: SEAL, dissolve: true, hand: 1.0,
      cam: (t) => ({ pos: move(t, L(9), Lw(9, 6), S(-2.0, 8.2, 5.4), S(-2.2, 8.0, 4.4), easeInOutSine), tgt: S(-2.4, 7.4, 0), fov: 46 }),
      act: (t, f) => {
        f.put('s1', S(-3.4, 6.76, 0.25), { face: 'determined', arms: 'point', turn: 0.4 });
        f.put('s2', S(-1.6, 6.76, 0.3), { face: 'neutral', arms: 'hips', turn: -0.3 });
        f.sea(t, 0, 0);
      },
    },
    {
      id: '"jahaazon ne samundar ka farsh naapa": sonar rings go down',
      a: Lw(9, 6), b: L(10), look: SEAL, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(9, 6), L(10), S(-2.0, 4.0, 19), S(-1.6, 3.6, 17), easeInOutSine), tgt: S(-1.6, 3.2, 0), fov: 48 }),
      act: (t, f) => {
        f.put('s1', S(-3.4, 6.76, 0.25), { face: 'determined', arms: 'point', turn: 0.4 });
        f.put('s2', S(-1.6, 6.76, 0.3), { face: 'shock', arms: 'up', turn: -0.3 });
        f.sea(t, 0, 0);
        f.pingsAt(t, Lw(9, 6));
      },
    },
    {
      id: 'down to the floor: a crack in the middle of the sea',
      a: L(10), b: L(11), look: SEAL, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(10), L(11), S(0.2, 4.5, 16), S(0, 1.4, 11.5), easeInOutCubic), tgt: move(t, L(10), L(11), S(0, 3.0, 0), S(0, 0.2, 0), easeInOutCubic), fov: snap(t, Lw(10, 9), 52, 46) }),
      act: (t, f) => {
        f.sea(t, 0, 0);
        f.labels([Lw(10, 9)], t, [3]);
      },
    },
    {
      // EXPLAINER 1: hot melted rock comes up through the crack
      id: 'hot melted rock rises in the crack',
      a: L(11), b: Lw(11, 9), look: SEAL, aperture: 1.5,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 9), S(0.4, -1.4, 10), S(0.3, -0.9, 8.8), easeInOutSine), tgt: S(0, -1.6, 0), fov: 50 }),
      act: (t, f) => {
        f.sea(t, 1, 0);
        f.labels([L(11) - 1], t, [3]);
      },
    },
    {
      // ...and pushes the floor both ways
      id: '"farsh ko donon taraf dhakelta hai": arrows push the plates apart',
      a: Lw(11, 9), b: L(12), look: SEAL, hand: 0.5,
      cam: (t) => ({ pos: move(t, Lw(11, 9), L(12), S(0, 1.2, 15.5), S(0, 1.0, 17.5), easeInOutSine), tgt: S(0, -0.8, 0), fov: 52 }),
      act: (t, f) => {
        f.sea(t, 1, remap(t, Lw(11, 13), Lw(11, 16)));
        f.labels([0, 0, 0], t, [3, 2, 1]);
      },
    },
    {
      // EXPLAINER 2: like a conveyor belt, the land rides away a little every year
      id: 'conveyor belt: Africa rides away',
      a: L(12), b: Lw(12, 8), look: SEAL, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(12), Lw(12, 8), S(6.0, 2.5, 19), S(6.5, 2.5, 17), easeInOutSine), tgt: S(6.5, 1.8, 0), fov: 52 }),
      act: (t, f) => {
        f.sea(t, 1, 1, remap(t, L(12), Le(12, 13)));
        f.labels([0, 0], t, [1, 0]);
      },
    },
    {
      id: '"har saal kuch centimeter": Africa close',
      a: Lw(12, 8), b: L(13), look: SEAL, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(12, 8), L(13), S(6.5, 3.2, 21), S(6.9, 3.1, 19.5), easeInOutSine), tgt: S(7.5, 2.2, 0), fov: snap(t, Lw(12, 8), 52, 46) }),
      act: (t, f) => f.sea(t, 1, 1, remap(t, L(12), Le(12, 13))),
    },
    {
      // EXPLAINER 3: India breaks away and runs north into Asia
      id: 'the big map: India breaks away and runs north (dissolve)',
      a: L(13), b: Lw(13, 10), look: MAPL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(13), Lw(13, 10), C(1.6, 30, 14), C(1.8, 27, 11), easeInOutSine), tgt: C(1.8, 0, -1.5), fov: 52 }),
      act: (t, f) => f.big(easeInOutSine(remap(t, Lw(13, 5), Lw(13, 10) + 1.2)) * 0.8, 0),
    },
    {
      id: '"...aur Asia se ja takraaya": the crash',
      a: Lw(13, 10), b: L(14), look: MAPL, hand: 0.8,
      cam: (t) => ({ pos: shake(move(t, Lw(13, 10), L(14), C(2.8, 9.5, 3.5), C(2.6, 8.5, 2.5), easeInOutSine), t, Lw(13, 15) + 0.15, 0.12), tgt: C(2.6, 0, -4.2), fov: 48 }),
      act: (t, f) => f.big(lerp(0.8, 1, easeInCubic(remap(t, Lw(13, 10), Lw(13, 15) + 0.15))), 0),
    },
    {
      id: '"zameen sikud ke upar uthi: Himalaya"',
      a: L(14), b: L(15), look: MAPL, aperture: 2, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(14), L(15), C(2.8, 4.6, 3.6), C(2.7, 3.6, 1.6), easeInOutSine), tgt: C(2.6, 1.0, -4.6), fov: snap(t, Lw(14, 9), 48, 40) }),
      act: (t, f) => {
        f.big(1, easeOutCubic(remap(t, Lw(14, 4), Lw(14, 9))));
        f.himAt(easeSnap(remap(t, Lw(14, 9), Lw(14, 9) + 0.3)));
      },
    },
    {
      // PUNCH: the proof still rises every year
      id: 'the Himalaya at sunrise, the hero on a hill (dissolve)',
      a: L(15), b: LOOP, look: PEAKL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(15), LOOP, PK(1.2, 1.6, 2.6), PK(0.9, 1.75, 1.8), easeInOutSine), tgt: PK(0.4, 3.4, -12), fov: 56 }),
      act: (t, f) => {
        f.put('hero', PK(0.2, 0.55, -1.5), { face: t > Lw(15, 9) ? 'smirk' : 'determined', arms: t > Lw(15, 15) ? 'hips' : 'down', turn: 0.2 });
        f.peaksRise(easeInOutSine(remap(t, Lw(15, 13), LOOP)), easeSnap(remap(t, Lw(15, 15), Lw(15, 15) + 0.3)));
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: STUDYL, dissolve: true, hand: 0, cam: () => handheld(openCam(0), 0, 1.1), act: (t, f) => openAct(0, f) },
  ];
  // round 3: v2 measured 30 cuts/min (theirs up to 28): three cuts inside one set become camera moves
  joinAt(S1, 'the map: Africa and South America', Lw(2, 11), 1.0);
  joinAt(S1, 'all the pieces close up', Lw(3, 8), 1.0);
  joinAt(S1, 'conveyor belt', Lw(12, 8), 1.1);
  return S1;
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
type Who = 'hero' | 'heroIce' | 'asst' | 'b1' | 'b2' | 'b3' | 's1' | 's2';

export class Film {
  core: Core;
  scene = new THREE.Scene();
  world: World;
  sky = new Sky();
  snow = new Snow(7000, 9);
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
  private t = 0;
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
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh, this.snow.points);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(4096, 4096);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.sky.mat.uniforms.uMoonDir.value.copy(MOON_SKY);
    this.world = buildWorld(s);
    // COSTUMES (Khaled, 7 Dec): each dressed for 1912 Germany, Greenland 1930 or a 1950s survey ship, no two alike,
    // and the hero is NOT the coral coat: an ochre tweed jacket and waistcoat, then a blue parka with a fur hood
    const sci = (body: string, hat: 'tophat' | 'bowler' | 'none', hatColor: string, hair: string, seed: number, extra = {}) => new Actor({ body, shirt: '#ffffff', hat, hatColor, hair, mustache: true, height: 1.62, seed, ...extra });
    this.cast = {
      hero: new Actor({ body: '#c08a34', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#3a2416', mustache: true, waistcoat: true, scarf: '#2f5f8a', height: 1.7, seed: 51 }),
      heroIce: new Actor({ body: '#2f6ab8', shirt: '#e8e0d0', hat: 'fur', hatColor: '#2f6ab8', hair: '#3a2416', mustache: true, coat: '#2f6ab8', fur: '#f2ead8', height: 1.7, seed: 52 }),
      asst: new Actor({ body: '#7a5ab8', shirt: '#ffffff', hat: 'flatcap', hatColor: '#8a7a5a', hatStripes: '#6a5a3a', hair: '#c9844a', blush: true, height: 1.5, seed: 53 }),
      b1: sci('#26262e', 'tophat', '#1a1a20', '#b8bcc4', 54, { belly: 0.6, coat: '#26262e' }),
      b2: sci('#6a3a5a', 'bowler', '#3a2a1a', '#e8e8e8', 55, { belly: 0.85, height: 1.72, waistcoat: true }),
      b3: sci('#7a8a6a', 'none', '#000', '#f0f0f0', 56, { height: 1.56, coat: '#7a8a6a', scarf: '#e8c35a' }),
      s1: new Actor({ body: '#1f3a6a', shirt: '#ffffff', hat: 'sailor', hatColor: '#1f2a4a', hair: '#2a1a10', height: 1.66, seed: 57, scarf: '#ffffff' }),
      s2: new Actor({ body: '#2f9a8a', shirt: '#f2f2f2', hat: 'beanie', hatColor: '#e8743a', hair: '#1a1010', height: 1.6, seed: 58, apron: '#f4f4ee' }),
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
    if (this.redraw) a.draw(this.alive(who, pose));
    this.placed.add(who);
  }

  /** The study's map, k of the way from today's (0) to joined (1); `only` limits which pieces move. */
  map(k: number, only?: string[]) {
    setMap(this.world.table, k, only);
  }
  /** The offcuts on the table (0 hidden, 1 there). */
  scraps(k: number) {
    for (const s of this.world.scrap) s.visible = k > 0.5;
  }
  /** A piece of the study map lifts a little on its word (attention). */
  glow(t: number, t0: number, names: string[]) {
    const k = Math.sin(Math.PI * remap(t, t0, t0 + 0.6));
    for (const n of names) this.world.table.pieces[n].position.y = 0.03 * k;
  }
  /** The fossil-leaf stones pop on India, Africa and Antarctica at their words. */
  leaves(t: number, at3: number[]) {
    this.world.table.leaves.forEach((l, i) => {
      const k = easeSnap(remap(t, at3[i] - 0.05, at3[i] + 0.25));
      l.visible = k > 0.01;
      l.scale.setScalar(Math.max(0.01, k));
    });
  }
  /** The professors behind the long table. walkBy: they point at someone passing in front. */
  profs(face: 'laugh' | 'angry', shake: number, walkBy = false) {
    for (const [who, x, z] of PROF) this.put(who, V(x, 0, z), { face, arms: walkBy ? 'point' : face === 'laugh' ? (x > 61 ? 'belly' : 'point') : 'cross', shake, turn: (61.6 - x) * 0.3 });
  }
  paperAt(p: THREE.Vector3, k: number) {
    const pa = this.world.paper;
    pa.visible = k > 0.01;
    pa.position.copy(p.clone().sub(HALL));
    pa.scale.setScalar(Math.max(0.01, k));
  }
  balloonAt(p: THREE.Vector3) {
    const b = this.world.balloon;
    b.visible = true;
    b.position.copy(p);
  }
  /** Greenland: the tent always, the skis only after he's gone. */
  ice(skis: boolean) {
    this.world.skis.visible = skis;
  }
  /** The sea cross-section: magma rising (0..1), the push arrows (0..1), how far the plates have carried the land (0..1). */
  sea(t: number, magma: number, arrows: number, ride = 0) {
    const w = this.world;
    w.magma.forEach((m, i) => {
      const ph = (t * 0.45 + i / w.magma.length) % 1;
      m.visible = magma > 0.01;
      m.position.set(Math.sin(i * 2.1 + t) * 0.08, lerp(-4.2, -0.1, ph), 2.05);
      m.scale.setScalar(magma * (0.7 + 0.5 * Math.sin(ph * Math.PI)));
    });
    (w.crackGlow.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9 + 0.4 * Math.sin(t * 5);
    w.arrows.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.visible = arrows > 0.01;
      a.scale.setScalar(Math.max(0.01, easeSnap(arrows)));
      a.position.x = s * (3.2 + 1.2 * ((t * 0.8) % 1));
    });
    // the plates' stripes slide outward (a conveyor), the land rides on them
    const slide = t * 0.05;
    w.plateTex[0].offset.x = slide;
    w.plateTex[1].offset.x = -slide;
    w.conts.forEach((c, i) => (c.position.x = (i ? 1 : -1) * (9 + 2.2 * easeInOutSine(ride))));
  }
  /** Sonar rings leaving the ship's keel downward every 0.5 s from t0. */
  pingsAt(t: number, t0: number) {
    this.world.pings.forEach((r, i) => {
      const k = (t - t0 - i * 0.5) / 1.6;
      r.visible = k > 0 && k < 1;
      if (!r.visible) return;
      const p = this.world.ship.position;
      r.position.set(p.x, p.y - 0.6 - k * 5.8, 0);
      r.scale.setScalar(0.6 + k * 3.2);
      (r.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
    });
  }
  /** Labels of the cross-section: SAMUNDAR, FARSH, GARAM PIGHLA PATTHAR, DARAAR. which = indexes shown, each popping at its time. */
  labels(times: number[], t: number, which: number[]) {
    which.forEach((li, j) => {
      const l = this.world.xlabels[li];
      const k = easeSnap(remap(t, times[j] ?? 0, (times[j] ?? 0) + 0.3));
      l.visible = k > 0.01;
      l.scale.setScalar(Math.max(0.01, k));
    });
  }
  /** The big map: India's run north (0 joined, 1 against Asia), the mountains' rise (0..1). */
  big(run: number, rise: number) {
    setMap(this.world.big, 1, undefined, run);
    this.world.peaks.forEach((p, i) => {
      const k = remap(rise, i * 0.03, i * 0.03 + 0.55);
      p.visible = k > 0.01;
      p.scale.set(1, Math.max(0.01, easeOutCubic(k)), 1);
    });
  }
  himAt(k: number) {
    const h = this.world.himSign;
    h.visible = k > 0.01;
    h.scale.setScalar(Math.max(0.01, k));
  }
  /** The sunrise range grows a touch; the yellow arrow pops on "upar". */
  peaksRise(k: number, arrow: number) {
    this.world.bigPeaks.scale.y = 1 + 0.06 * k;
    const a = this.world.upArrow;
    a.visible = arrow > 0.01;
    a.scale.setScalar(Math.max(0.01, arrow));
    a.position.y = 18 + 1.2 * k;
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    setMap(w.table, 0);
    for (const n of Object.keys(w.table.pieces)) w.table.pieces[n].position.y = 0;
    for (const l of w.table.leaves) l.visible = false;
    this.scraps(0);
    w.balloon.visible = false;
    w.paper.visible = false;
    w.skis.visible = false;
    for (const r of w.pings) r.visible = false;
    for (const m of w.magma) m.visible = false;
    for (const a of w.arrows) a.visible = false;
    for (const l of w.xlabels) l.visible = false;
    w.conts.forEach((c, i) => (c.position.x = (i ? 1 : -1) * 9));
    this.big(0, 0);
    this.himAt(0);
    this.peaksRise(0, 0);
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
    this.rest(t);
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t; // the clouds drift
    this.setLook(p.look, cam);
    const su = this.snow.mat.uniforms;
    this.snow.points.visible = (p.snow ?? 0) > 0;
    su.uAmount.value = p.snow ?? 0;
    su.uTime.value = t;
    su.uCenter.value.copy(cam.pos).lerp(cam.tgt, 0.3);
    su.uScale.value = this.core.H * 0.9;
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
      g.warm = (g.warm ?? 0) + 0.09; // round 3: v2 warmth +0.047, theirs +0.07 to +0.13 // ulcer round 1: v1 warmth +0.241 (yellow lab, pink gut), was +0.09 // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
