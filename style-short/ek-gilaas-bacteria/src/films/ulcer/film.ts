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
import { buildWorld, MOON_SKY, World, GUT, LENS } from './world';
import { EnvKind, Look, Mode, skyLight, TRIM, FLAT, LABL, DAWNL, MEETL, CLINICL, PENL, HOMEL, GUTL, STAGEL } from './looks';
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

const LINES = [20, 4, 18, 18, 15, 12, 18, 13, 10, 9, 14, 18, 15, 13, 18]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s land on the opening frame

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const HERO_LAB = V(-0.4, 0, -0.9); // the hero in front of the bench, by the beaker
const MIC = V(1.3, 0, -3.05); // the hero behind the bench, at the microscope
const BOARD: [Who, number, number][] = [['b1', -1.2, -2.35], ['b2', 0.0, -2.45], ['b3', 1.2, -2.35]]; // seated behind the table
const G = (x: number, y: number, z: number) => GUT.clone().add(V(x, y, z));

/** The opening: lab, hero lifting the glass, the tech shocked. Used for the hook and again for the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 7), g3(1.6, 1.45, 3.4), g3(1.1, 1.45, 2.6), easeOutCubic), tgt: g3(-0.3, 1.3, -1.2), fov: 50 });
const openAct = (t: number, f: Film) => {
  f.put('hero', HERO_LAB, { face: 'determined', arms: 'up', turn: 0.3 });
  f.drink(HERO_LAB.clone().add(V(0.32, 1.42, 0.12)), 0, 0);
  f.put('tech', V(0.9, 0, -0.7), { face: 'shock', arms: 'flail', emanata: 0.8, turn: -0.4 });
};

function shots(): Shot[] {
  const S: Shot[] = [
    { id: 'hook: he lifts the glass of bacteria', a: W.open, b: Lw(0, 7), look: LABL, hand: 1.2, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: he drinks it in one breath',
      a: Lw(0, 7), b: Lw(0, 12), look: LABL, aperture: 3, shutterMax: 0.3,
      cam: (t) => ({ pos: move(t, Lw(0, 7), Lw(0, 12), g3(0.6, 1.55, 1.2), g3(0.45, 1.5, 0.9), easeInOutSine), tgt: g3(-0.3, 1.45, -0.9), fov: snap(t, Lw(0, 7), 44, 34) }),
      act: (t, f) => {
        const k = remap(t, Lw(0, 8), Lw(0, 11) + 0.2);
        f.put('hero', HERO_LAB, { face: 'sleepy', arms: 'up', lean: -0.12, turn: 0.3 });
        f.drink(HERO_LAB.clone().add(V(0.1, 1.12 + 0.06 * Math.sin(k * Math.PI), 0.2)), k, 1.2 * Math.min(1, k * 3)); // v0: the glass covered his eye
      },
    },
    {
      id: 'hook: "ab mera pet khud saboot dega!"',
      a: Lw(0, 12), b: L(1), look: LABL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 12), L(1), g3(0.6, 1.4, 1.0), g3(0.45, 1.38, 0.7), easeInOutSine), tgt: g3(-0.4, 1.3, -0.9), fov: snap(t, Lw(0, 14), 42, 32) }),
      act: (t, f) => {
        f.put('hero', HERO_LAB, { face: 'determined', arms: 'point', turn: 0.4, talk: talkIn(t, Lw(0, 14), L(1)) });
        f.drink(HERO_LAB.clone().add(V(-0.35, 1.0, 0.1)), 1, 0);
      },
    },
    {
      id: 'the senior doctors laugh',
      a: L(1), b: L(2), look: MEETL, hand: 1.3,
      cam: (t) => ({ pos: move(t, L(1), L(2), g3(60.4, 1.5, 3.2), g3(60.2, 1.6, 4.0), easeOutCubic), tgt: g3(60, 1.25, -2.3), fov: 46 }),
      act: (t, f) => f.board('laugh', 2),
    },
    {
      // CONTEXT: the old cure: no tension, no chilli, drink milk
      id: 'the clinic: tension mat lo, mirchi mat khao, doodh piyo (dissolve)',
      a: L(2), b: L(3), look: CLINICL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(2), L(3), g3(120.6, 1.6, 3.6), g3(120.4, 1.75, 2.8), easeInOutSine), tgt: move(t, L(2), L(3), g3(120.3, 1.2, -1.6), g3(120.0, 2.0, -3.0), easeInOutSine), fov: 52 }),
      act: (t, f) => {
        f.put('patient', V(119.6, 0, -1.1), { face: 'worried', arms: 'belly', emanata: 0.6 });
        f.put('cdoc', V(121.4, 0, -1.4), { face: 'smug', arms: t < Lw(2, 16) ? 'point' : 'hips', turn: -0.4, talk: talkIn(t, Lw(2, 10), L(3)) });
        f.signs(t, Lw(2, 10), Lw(2, 13));
        if (t > Lw(2, 16)) f.milkAt(V(119.95, 1.05, -0.95));
      },
    },
    {
      id: 'inside the stomach: acid, no germ can live',
      a: L(3), b: L(4), look: GUTL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(3), L(4), G(3.0, 2.8, 10), G(2.8, 2.4, 8.0), easeInOutSine), tgt: G(2.0, 1.6, 0), fov: 50 }),
      act: (t, f) => {
        f.layer(1, 0, 0);
        f.acid(t, 0.5);
        // a germ falls into the acid and fizzes away on "zinda nahi reh sakta"
        const k = remap(t, Lw(3, 11), Lw(3, 14));
        const die = remap(t, Lw(3, 14), Lw(3, 16));
        f.germ(0, G(2.0, lerp(4.5, 0.4, easeInCubic(k)), 1.6), t * 4, 1 - die, 0.4 * die);
      },
    },
    {
      // but this doctor saw the same corkscrew germ in every sick stomach
      id: 'the microscope',
      a: L(4), b: Lw(4, 12), look: LABL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 12), g3(2.6, 1.6, 0.6), g3(2.2, 1.6, 0.0), easeInOutSine), tgt: g3(1.3, 1.4, -2.7), fov: 46 }),
      act: (t, f) => f.put('hero', MIC, { face: t > Lw(4, 10) ? 'shock' : 'determined', arms: 'point', turn: -0.3 }),
    },
    {
      id: 'the lens: a corkscrew germ',
      a: Lw(4, 12), b: L(5), look: FLAT,
      cam: (t) => ({ pos: move(t, Lw(4, 12), L(5), LENS.clone().add(V(0, 0, 7.2)), LENS.clone().add(V(0, 0, 5.6)), easeOutCubic), tgt: LENS.clone(), fov: snap(t, Lw(4, 13), 54, 46) }),
      act: (t, f) => f.lensGerms(t, 3),
    },
    {
      id: 'the board: "tezaab mein keeda? ghar jaao!"',
      a: L(5), b: L(6), look: MEETL, hand: 1.1,
      cam: (t) => ({ pos: move(t, L(5), L(6), g3(61.6, 1.5, 2.8), g3(61.2, 1.45, 2.1), easeInOutSine), tgt: g3(60.4, 1.3, -1.8), fov: snap(t, Lw(5, 10), 46, 36) }),
      act: (t, f) => {
        f.board(t > Lw(5, 6) ? 'laugh' : 'smug', 1.5);
        f.put('b2', V(60.0, 0, -2.45), { face: t > Lw(5, 9) ? 'angry' : 'laugh', arms: t > Lw(5, 10) ? 'point' : 'belly', talk: talkIn(t, Lw(5, 7), L(6)) });
        f.put('hero', V(61.9, 0, -0.6), { face: 'worried', arms: 'down', turn: -0.6 });
      },
    },
    {
      id: 'his report thrown away',
      a: L(6), b: Lw(6, 5), look: MEETL,
      cam: (t) => ({ pos: g3(62.0, 1.7, 3.0), tgt: g3(61.0, 1.0, -0.9), fov: 48 }), // v0: report and bin out of frame
      act: (t, f) => {
        f.board('smug', 0);
        f.put('b3', V(61.2, 0, -2.35), { face: 'smug', arms: 'point', turn: -0.3 });
        f.reportFly(remap(t, L(6) + 0.2, Lw(6, 4)));
      },
    },
    {
      id: 'he tries it on pigs',
      a: Lw(6, 5), b: Lw(6, 15), look: PENL, dissolve: true, hand: 0.9,
      cam: (t) => ({ pos: move(t, Lw(6, 5), Lw(6, 15), g3(-59.0, 1.4, 3.9), g3(-59.4, 1.35, 3.0), easeInOutSine), tgt: g3(-60.6, 0.8, -1.2), fov: 52 }), // v0: hero off-frame
      act: (t, f) => {
        f.put('hero', V(-61.4, 0, -0.4), { face: t > Lw(6, 12) ? 'worried' : 'determined', arms: 'point', turn: 0.5 });
        f.drink(V(-60.95, 0.95, -0.2), 0, 0);
      },
    },
    {
      id: 'they laugh harder',
      a: Lw(6, 15), b: L(7), look: MEETL, hand: 1.6,
      cam: (t) => ({ pos: g3(60.2, 1.5, 3.0), tgt: g3(60, 1.25, -2.3), fov: snap(t, Lw(6, 15), 50, 40) }),
      act: (t, f) => f.board('laugh', 3),
    },
    {
      // one morning, telling no one, he drinks it himself
      id: 'dawn: he drinks it himself (dissolve)',
      a: L(7), b: L(8), look: DAWNL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(7), L(8), g3(1.4, 1.5, 3.0), g3(0.5, 1.45, 1.2), easeInOutSine), tgt: g3(-0.4, 1.3, -1.0), fov: 48 }),
      act: (t, f) => {
        const k = remap(t, Lw(7, 9), Lw(7, 12) + 0.2);
        f.put('hero', HERO_LAB, { face: k > 0 && k < 1 ? 'sleepy' : 'determined', arms: 'up', lean: k > 0 && k < 1 ? -0.12 : 0, turn: 0.3 });
        f.drink(HERO_LAB.clone().add(V(k > 0 ? 0.12 : 0.32, 1.38, 0.15)), k, 1.2 * Math.min(1, k * 3));
      },
    },
    {
      id: 'days later: sick in bed',
      a: L(8), b: L(9), look: HOMEL, dissolve: true, hand: 1.1,
      cam: (t) => ({ pos: move(t, L(8), L(9), g3(-118.6, 1.5, 1.6), g3(-118.9, 1.4, 1.0), easeInOutSine), tgt: g3(-120.4, 1.0, -2.4), fov: snap(t, Lw(8, 3), 50, 42) }),
      act: (t, f) => f.put('hero', V(-120.4, 0.05, -2.75), { face: t > Lw(8, 8) ? 'shock' : 'worried', arms: 'belly', emanata: 1, shake: 1.5 }),
    },
    {
      id: 'the test: the same germ',
      a: L(9), b: L(10), look: FLAT,
      cam: (t) => ({ pos: move(t, L(9), L(10), LENS.clone().add(V(0, 0, 6.4)), LENS.clone().add(V(0, 0, 5.2)), easeOutCubic), tgt: LENS.clone(), fov: snap(t, Lw(9, 6), 54, 44) }),
      act: (t, f) => f.lensGerms(t, 2),
    },
    {
      // EXPLAINER 1: the slimy layer keeps the acid off the wall
      id: 'the stomach wall and its slimy layer',
      a: L(10), b: L(11), look: GUTL, dissolve: true,
      cam: (t) => ({ pos: move(t, L(10), L(11), G(-0.4, 3.4, 12.5), G(-0.6, 3.3, 11.0), easeInOutSine), tgt: G(-0.6, 3.1, 0), fov: 44 }),
      act: (t, f) => {
        f.layer(1, 0, 0);
        f.acid(t, 1);
      },
    },
    {
      // EXPLAINER 2: the germ screws itself into the layer, where acid can't reach
      id: 'the germ drills into the layer',
      a: L(11), b: L(12), look: GUTL, aperture: 2,
      cam: (t) => ({ pos: move(t, L(11), L(12), G(1.6, 3.3, 9.0), G(0.9, 3.2, 7.0), easeInOutSine), tgt: G(0.2, 3.0, 0.2), fov: snap(t, Lw(11, 2), 46, 38) }),
      act: (t, f) => {
        f.layer(1, 0, 0);
        f.acid(t, 0.5);
        const k = easeInOutSine(remap(t, Lw(11, 2), Lw(11, 10)));
        f.germ(0, G(lerp(2.6, -0.55, k), 3.0, 0.6), t * 9, 1, 0, true);
      },
    },
    {
      // EXPLAINER 3: it eats the layer; the acid burns the wall: an ulcer
      id: 'the layer eaten, the wall burns',
      a: L(12), b: L(13), look: GUTL, aperture: 2, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(12), L(13), G(-0.3, 3.2, 8.4), G(-0.5, 3.1, 7.0), easeInOutSine), tgt: G(-0.9, 3.0, 0.2), fov: snap(t, Lw(12, 14), 44, 34) }),
      act: (t, f) => {
        const eat = easeOutCubic(remap(t, L(12), Lw(12, 6)));
        const burn = remap(t, Lw(12, 10), Lw(12, 14));
        f.layer(1, eat, burn);
        f.acid(t, 1, true);
        f.germ(0, G(-0.55, 3.0 + 0.25 * Math.sin(t * 2), 0.6), t * 9, 1, 0, true);
      },
    },
    {
      // today: a course of pills, the germ gone, the wall heals
      id: 'the cure: pills',
      a: L(13), b: L(14), look: GUTL,
      cam: (t) => ({ pos: move(t, L(13), L(14), G(0.0, 3.4, 12.5), G(-0.2, 3.2, 10.5), easeInOutSine), tgt: G(-0.3, 2.8, 0), fov: 46 }),
      act: (t, f) => {
        const heal = remap(t, Lw(13, 9), L(14) - 0.2);
        f.layer(1, 1 - heal, 1 - heal);
        f.pills(t, L(13) + 0.2, Lw(13, 8));
        const pop = remap(t, Lw(13, 7), Lw(13, 9));
        f.germ(0, G(-0.55, 3.0, 0.6), t * 9, 1 - pop, 0.5 * pop, true);
      },
    },
    {
      // PUNCH: the man they laughed at gets the world's biggest prize, the same doctors clapping
      id: 'the award (dissolve)',
      a: L(14), b: LOOP, look: STAGEL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(14), LOOP, g3(801.0, 1.9, 4.6), g3(800.6, 1.9, 3.0), easeInOutSine), tgt: g3(800.2, 1.7, -1.4), fov: snap(t, Lw(14, 16), 50, 40) }), // v0: hero tiny behind the audience
      act: (t, f) => {
        f.put('hero', V(800.2, 0.6, -1.4), { face: t > Lw(14, 15) ? 'laugh' : 'smirk', arms: t > Lw(14, 16) ? 'up' : 'down', turn: 0.1 });
        f.medalAt(V(800.2, lerp(2.4, 1.5, easeOutCubic(remap(t, Lw(14, 14), Lw(14, 16)))), -1.25));
        f.put('b1', V(798.8, 0, 1.0), { face: 'shock', arms: 'up', turn: 0.3 });
        f.put('b2', V(801.7, 0, 0.9), { face: t > Lw(14, 12) ? 'smirk' : 'shock', arms: 'up', turn: -0.3 });
        f.put('b3', V(797.6, 0, -0.6), { face: 'worried', arms: 'up', turn: 0.2 });
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: LABL, dissolve: true, hand: 0, cam: () => openCam(0), act: (t, f) => openAct(0, f) },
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
type Who = 'hero' | 'tech' | 'b1' | 'b2' | 'b3' | 'patient' | 'cdoc'; // YOURS: one name per character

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
    const senior = (body: string, hair: string, seed: number, extra = {}) => new Actor({ body, shirt: '#ffffff', hat: 'none', hatColor: '#000', hair, mustache: true, waistcoat: true, height: 1.62, seed, ...extra });
    this.cast = {
      hero: new Actor({ body: '#ff6f59', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#2b1d16', height: 1.64, seed: 41 }),
      tech: new Actor({ body: '#2fa58a', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#c9844a', blush: true, height: 1.52, seed: 42 }),
      b1: senior('#2f4a7a', '#b8bcc4', 43, { belly: 0.6 }),
      b2: senior('#5a3a6b', '#e0e0e0', 44, { belly: 0.8, height: 1.7 }),
      b3: senior('#3e4a3a', '#8a8a8a', 45),
      patient: new Actor({ body: '#f2c23a', shirt: '#ffffff', hat: 'none', hatColor: '#000', hair: '#1a1010', height: 1.58, seed: 46 }),
      cdoc: new Actor({ body: '#f4f4f4', shirt: '#9fd4f0', hat: 'none', hatColor: '#000', hair: '#3a2418', mustache: true, height: 1.62, seed: 47 }),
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

  /** The glass of bacteria at p, emptied by k (0 full, 1 empty), tilted by tilt radians toward the mouth. */
  drink(p: THREE.Vector3, k: number, tilt: number) {
    const b = this.world.beaker;
    b.visible = true;
    b.position.copy(p);
    b.rotation.set(tilt, 0, 0);
    this.world.setDrink(k);
  }
  /** The three senior doctors behind the meeting table, all reacting the same way. */
  board(face: 'laugh' | 'smug', shake: number) {
    for (const [who, x, z] of BOARD) this.put(who, V(60 + x, 0, z), { face, arms: face === 'laugh' ? (x > 0 ? 'point' : 'belly') : 'cross', shake, turn: -x * 0.2 });
  }
  /** The clinic's no-tension and no-chilli signs pop in on their words. */
  signs(t: number, tTension: number, tChilli: number) {
    const s = this.world.noSigns;
    const pop = (t0: number) => easeSnap(remap(t, t0, t0 + 0.25));
    const a = pop(tTension), b = pop(tChilli);
    s[1].scale.setScalar(Math.max(0.001, a));
    s[0].scale.setScalar(Math.max(0.001, b));
  }
  milkAt(p: THREE.Vector3) {
    this.world.milk.position.copy(p.clone().sub(this.world.milk.parent!.position));
  }
  /** A paper report sliding off the table into the bin (k 0..1). */
  reportFly(k: number) {
    const r = this.world.report;
    const e = easeInOutSine(k);
    r.position.set(lerp(0.4, 2.0, e), 1.02 + 0.6 * Math.sin(Math.min(k, 1) * Math.PI) - (k >= 1 ? 0.75 : 0), lerp(-1.0, 0.1, e));
    r.rotation.set(k * 3, k * 2, 0);
  }
  /** The slimy layer (always there), the hole eaten in it (0..1) and the burn behind it (0..1). */
  layer(on: number, hole: number, burn: number) {
    const w = this.world;
    w.layer.visible = on > 0;
    w.hole.visible = hole > 0.02;
    w.hole.scale.setScalar(Math.max(0.01, hole));
    w.burn.visible = burn > 0.02;
    w.burn.scale.setScalar(Math.max(0.01, burn));
    (w.burn.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + 0.6 * burn * (0.8 + 0.2 * Math.sin(this.t * 12));
  }
  private t = 0;
  /** Acid drops flying at the wall (along -x). They stop at the slime coat, unless through=true (some go through the hole and hit the wall). */
  acid(t: number, amount: number, through = false) {
    this.world.drops.forEach((d, i) => {
      if (i >= Math.round(10 * amount)) return;
      const ph = (t * 0.55 + i * 0.137) % 1;
      const thru = through && i % 2 === 0;
      const y = thru ? 2.75 + 0.5 * ((i * 0.37) % 1) : 0.8 + ((i * 0.91) % 4.6);
      const z = -1.2 + ((i * 0.77) % 2.4);
      const stop = thru ? -0.95 : -0.3;
      d.visible = true;
      d.position.copy(GUT).add(V(lerp(5.0, stop, ph), y, z));
      const squash = ph > 0.9 ? 1 - (ph - 0.9) * 7 : 1;
      d.scale.set(1.35 * Math.max(0.3, squash), 1 / Math.max(0.4, squash), 1);
    });
  }
  /** Germ i at p, spinning by spin, scaled by s, shrinking/fizzing by fizz; lying (drilling into the wall along -z) if drill. */
  germ(i: number, p: THREE.Vector3, spin: number, s: number, fizz: number, drill = false) {
    const g = this.world.germs[i];
    g.visible = s > 0.02;
    g.position.copy(p);
    const sc = Math.max(0.01, s) * (1 + fizz * Math.sin(this.t * 40) * 0.2);
    g.scale.setScalar(sc);
    g.rotation.order = 'ZYX';
    g.rotation.set(0, spin, drill ? Math.PI / 2 : 0); // drilling: head toward -x, spinning on its own axis
  }
  /** Corkscrew germs wriggling in the microscope's circle. */
  lensGerms(t: number, n: number) {
    this.world.lensGerms.forEach((g, i) => {
      g.visible = i < n;
      const a = i * 2.1 + 0.2 * Math.sin(t + i);
      g.position.copy(LENS).add(V(Math.cos(a) * 1.3 * (i ? 1 : 0.2), Math.sin(a) * 1.0 * (i ? 1 : 0.2) + 0.4, 0.3));
      g.rotation.set(0.3 * Math.sin(t * 3 + i), t * 3 + i, 0.4 * Math.sin(t * 2 + i));
      g.scale.setScalar(1.6);
    });
  }
  /** Capsules falling into the stomach between t0 and t1. */
  pills(t: number, t0: number, t1: number) {
    this.world.pills.forEach((p, i) => {
      const k = remap(t, t0 + i * 0.25, t0 + i * 0.25 + 1.0);
      p.visible = k > 0;
      p.position.copy(GUT).add(V(0.8 + i * 0.6, lerp(7, 0.4 + (i % 2) * 0.3, easeInCubic(Math.min(1, k * 1.0))), 0.4 + (i % 3) * 0.4));
      p.rotation.set(t * 2 + i, i, t * 1.5);
      void t1;
    });
  }
  medalAt(p: THREE.Vector3) {
    this.world.medal.visible = true;
    this.world.medal.position.copy(p.clone().sub(this.world.medal.parent!.position));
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
    // per-frame state: everything a shot doesn't set goes back to rest
    const wd = this.world;
    this.t = t;
    wd.beaker.visible = false;
    for (const g of wd.germs) g.visible = false;
    for (const g of wd.lensGerms) g.visible = false;
    for (const d of wd.drops) d.visible = false;
    for (const pl of wd.pills) pl.visible = false;
    wd.medal.visible = false;
    for (const s of wd.noSigns) s.scale.setScalar(0.001);
    wd.milk.position.set(0.5, 0.84, -1.6);
    wd.report.position.set(0.4, 1.02, -1.0);
    wd.report.rotation.set(0, 0, 0);
    this.layer(1, 0, 0);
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
      g.warm = (g.warm ?? 0) + 0.0; // ulcer round 1: v1 warmth +0.241 (yellow lab, pink gut), was +0.09 // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
