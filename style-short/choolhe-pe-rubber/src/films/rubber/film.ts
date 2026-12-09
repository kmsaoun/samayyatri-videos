// "Choolhe Pe Rubber" (Sachchi Kahaani #9): an 1830s man cooks rubber in his kitchen, is laughed at, jailed for debt,
// and one winter night a lump of rubber and sulfur falls on his hot stove and does not melt. Built from the Himalaya
// Ka Saboot film (machinery unchanged): the kitchen, the street, the winter porch, the jail, the threads diagram, the road.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, MOON_SKY, World, STOVE, POT_TOP, STREET, WINTER, JAIL, DIAG, ROAD } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, KITL, NIGHTK, DUSKK, STREETL, WINL, JAILL, DIAGL, ROADL } from './looks';
import words from './words.json';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`rubber: no shot "${id}" with a shot after it to join`);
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
  if (!hit) throw new Error(`rubber: "${w}" (#${n}) is not in words.json: update W in film.ts`);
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


const LINES = [18, 3, 17, 10, 14, 18, 12, 15, 18, 10, 18, 18, 14, 14, 16]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('rubber: LINES does not add up to words.json');
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const Le = (i: number, k = 0) => WORDS[LS[i] + k].e;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 0.45 };
export const DURATION = W.end;
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s land on the opening frame

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const shake = (p: THREE.Vector3, t: number, t0: number, amp = 0.08, len = 0.45) => {
  const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / len);
  return p.clone().add(V(Math.sin(t * 71) * amp * k, Math.sin(t * 57 + 1) * amp * k, 0));
};
const ST = (x: number, y: number, z: number) => STREET.clone().add(V(x, y, z));
const WN = (x: number, y: number, z: number) => WINTER.clone().add(V(x, y, z));
const JL = (x: number, y: number, z: number) => JAIL.clone().add(V(x, y, z));
const DG = (x: number, y: number, z: number) => DIAG.clone().add(V(x, y, z));
const RD = (x: number, y: number, z: number) => ROAD.clone().add(V(x, y, z));

const HERO_K = V(0.75, 0, -2.5); // the hero behind the stove
const WIFE = V(-2.2, 0, -1.2);
const BALL_HAND = V(0.92, 1.12, -2.2); // the lump in his hands over the stove
const BALL_LAND = V(0.6, 0.93, -1.8); // where it lands on the stove's top plate

/** The opening: the hero behind the stove stirring the pot of rubber. Used for the hook and the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 6), g3(1.55, 1.62, 1.0), g3(1.38, 1.58, 0.35), easeOutCubic), tgt: g3(0.93, 1.18, -2.2), fov: 50 });
const openAct = (t: number, f: Film) => {
  f.kitchen(t, {});
  f.put('hero', HERO_K, { face: 'determined', arms: 'stir', phase: t * 0.55, turn: -0.2 });
  f.put('wife', WIFE, { face: 'worried', arms: 'cough', turn: 0.5 });
};

function shots(): Shot[] {
  const S1: Shot[] = [
    // ---------------- HOOK
    { id: 'hook: he stirs a pot of rubber on the stove', a: W.open, b: Lw(0, 6), look: KITL, hand: 1.1, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: the brown rubber bubbles in the pot',
      a: Lw(0, 6), b: Lw(0, 9), look: KITL, hand: 0.5, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(0, 6), Lw(0, 9), g3(1.35, 1.65, -1.3), g3(1.3, 1.55, -1.42), easeInOutSine), tgt: g3(1.08, 1.05, -1.9), fov: snap(t, Lw(0, 6), 46, 40) }),
      act: (t, f) => f.kitchen(t, { boil: 1.6 }),
    },
    {
      id: 'hook: his wife holds her nose',
      a: Lw(0, 9), b: Lw(0, 11), look: KITL, aperture: 2.5,
      cam: (t) => ({ pos: move(t, Lw(0, 9), Lw(0, 11), g3(-1.3, 1.45, 1.05), g3(-1.4, 1.43, 0.75), easeOutCubic), tgt: g3(-2.2, 1.15, -1.2), fov: 44 }),
      act: (t, f) => {
        f.kitchen(t, {});
        f.put('wife', WIFE, { face: 'shock', arms: 'cough', emanata: 0.8, turn: 0.4 });
      },
    },
    {
      id: 'hook: "ek din poori duniya isi par chalegi!"',
      a: Lw(0, 11), b: L(1), look: KITL, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 11), L(1), g3(0.95, 1.55, -0.6), g3(0.91, 1.53, -0.95), easeInOutSine), tgt: g3(0.75, 1.38, -2.5), fov: lerp(46, 40, easeOutCubic(remap(t, Lw(0, 11), L(1)))) }),
      act: (t, f) => {
        f.kitchen(t, {});
        f.put('hero', HERO_K, { face: 'determined', arms: t > Lw(0, 13) ? 'up' : 'stir', phase: t * 0.55, turn: -0.15, talk: talkIn(t, Lw(0, 11), L(1)) });
      },
    },
    // ---------------- MOCKERY
    {
      id: 'the neighbours laugh in the street',
      a: L(1), b: L(2), look: STREETL, hand: 1.4,
      cam: (t) => ({ pos: move(t, L(1), L(2), ST(0.25, 1.45, 3.0), ST(0.2, 1.48, 2.5), easeOutCubic), tgt: ST(0.15, 1.2, -2.5), fov: 50 }),
      act: (t, f) => {
        f.street(t, 0, 0);
        f.put('n1', ST(-0.7, 0, -2.4), { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('n2', ST(0.35, 0, -2.7), { face: 'laugh', arms: 'point', turn: -0.3, shake: 2 });
        f.put('pm', ST(1.05, 0, -2.2), { face: 'laugh', arms: 'belly', turn: -0.4, shake: 2 });
      },
    },
    // ---------------- CONTEXT: summer melts it
    {
      id: '"Dekho, garmi mein": the sun on the rubber shop',
      a: L(2), b: Lw(2, 7), look: STREETL, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(2), Lw(2, 7), ST(-1.9, 1.7, 2.2), ST(-2.4, 1.55, 0.9), easeInOutSine), tgt: ST(-3.3, 1.35, -4.1), fov: 50 }),
      act: (t, f) => f.street(t, 0.35 * remap(t, Lw(2, 5), Lw(2, 7) + 0.5), 0, 0, t > Lw(2, 5)),
    },
    {
      id: '"pighal ke chipchipa... badbu": the boots melt, the smell',
      a: Lw(2, 7), b: L(3), look: STREETL, hand: 0.5, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(2, 7), L(3), ST(-3.05, 1.35, -1.5), ST(-3.1, 1.3, -1.8), easeInOutSine), tgt: ST(-3.3, 0.92, -4.05), fov: 44 }),
      act: (t, f) => {
        f.street(t, lerp(0.35, 0.6, easeOutCubic(remap(t, Lw(2, 7), Lw(2, 12)))), 0, remap(t, Lw(2, 14), Lw(2, 14) + 0.4), false);
        f.put('n2', ST(-2.05, 0, -3.75), { face: t > Lw(2, 14) ? 'shock' : 'worried', arms: t > Lw(2, 14) ? 'cough' : 'down', turn: -0.5 });
      },
    },
    // ---------------- winter cracks it
    {
      id: 'winter: a stiff rubber boot on the snowy step (dissolve)',
      a: L(3), b: Lw(3, 5), look: WINL, dissolve: true, snow: 0.9, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(3), Lw(3, 5), WN(0.8, 1.5, 2.4), WN(0.5, 1.35, 1.4), easeInOutSine), tgt: WN(-0.35, 0.8, -2.2), fov: 50 }),
      act: (t, f) => {
        f.winter(0, t);
        f.put('n2', WN(0.2, 0, -2.05), { face: 'worried', arms: 'knock', phase: 0.25, turn: -0.5, breath: t });
      },
    },
    {
      id: '"toot jaata tha": the boot cracks',
      a: Lw(3, 5), b: L(4), look: WINL, snow: 0.9, hand: 0.4, aperture: 2,
      cam: (t) => ({ pos: shake(move(t, Lw(3, 5), L(4), WN(-1.35, 0.95, -0.4), WN(-1.25, 0.9, -0.6), easeInOutSine), t, Lw(3, 7), 0.03), tgt: WN(-0.5, 0.5, -2.2), fov: 44 }),
      act: (t, f) => {
        f.winter(remap(t, Lw(3, 7), Lw(3, 7) + 0.5), t);
        const u = remap(t, Lw(3, 5), Lw(3, 7));
        f.put('n2', WN(0.05, 0, -2.0), { face: t > Lw(3, 7) ? 'shock' : 'worried', arms: 'knock', phase: lerp(0.25, 0.75, easeInCubic(u)), turn: -0.5, breath: t });
      },
    },
    // ---------------- ESCALATION
    {
      id: '"par ye aadmi ruka nahi": back at the stove (dissolve)',
      a: L(4), b: Lw(4, 5), look: KITL, dissolve: true, aperture: 2.5,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 5), g3(0.18, 1.5, -0.4), g3(0.33, 1.48, -0.7), easeInOutSine), tgt: g3(0.83, 1.25, -2.5), fov: 44 }),
      act: (t, f) => {
        f.kitchen(t, {});
        f.put('hero', HERO_K, { face: 'determined', arms: 'stir', phase: t * 0.7, turn: 0.2 });
      },
    },
    {
      id: '"sar se pair tak rubber": he walks down the street in rubber',
      a: Lw(4, 5), b: L(5), look: STREETL, hand: 1.0,
      cam: (t) => ({ pos: move(t, Lw(4, 5), L(5), ST(-0.6, 1.5, 3.2), ST(0.4, 1.5, 3.0), easeInOutSine), tgt: ST(0.2, 1.15, -1.8), fov: 50 }),
      act: (t, f) => {
        f.street(t, 1, 0);
        const k = remap(t, Lw(4, 5), L(5));
        f.put('hero', ST(lerp(-2.2, 1.6, k), 0, -1.4), { face: 'smirk', arms: 'down', walk: t * 1.5, turn: 0.6 });
        f.put('n1', ST(-0.6, 0, -3.2), { face: 'shock', arms: 'cross', turn: 0.3 });
        f.put('n2', ST(1.0, 0, -3.4), { face: 'smug', arms: 'hips', turn: -0.3 });
      },
    },
    {
      id: 'the plump neighbour: "jo rubber ka coat pehne ho..."',
      a: L(5), b: Lw(5, 8), look: STREETL, aperture: 3, hand: 1.1,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 8), ST(-0.45, 1.58, -0.2), ST(-0.55, 1.56, -0.6), easeOutCubic), tgt: ST(-0.9, 1.35, -2.4), fov: 40 }),
      act: (t, f) => {
        f.street(t, 1, 0);
        f.put('n1', ST(-0.9, 0, -2.4), { face: 'smug', arms: 'point', turn: 0.4, talk: talkIn(t, L(5), Lw(5, 8)) });
        f.put('hero', ST(1.4, 0, -2.6), { face: 'neutral', arms: 'down', turn: -0.3 });
      },
    },
    {
      id: '"...jeb mein ek paisa na ho": empty pockets',
      a: Lw(5, 8), b: Lw(5, 15), look: STREETL, aperture: 3,
      cam: (t) => ({ pos: move(t, Lw(5, 8), Lw(5, 15), ST(1.55, 1.55, -0.85), ST(1.5, 1.52, -1.1), easeInOutSine), tgt: ST(1.4, 1.3, -2.6), fov: 40 }),
      act: (t, f) => {
        f.street(t, 1, 0);
        f.put('hero', ST(1.4, 0, -2.6), { face: 'worried', arms: 'shrug', turn: -0.2 });
      },
    },
    {
      id: '"wahi hai woh!" they laugh and point',
      a: Lw(5, 15), b: L(6), look: STREETL, hand: 1.3,
      cam: (t) => ({ pos: move(t, Lw(5, 15), L(6), ST(0.3, 1.6, 2.6), ST(0.3, 1.58, 2.1), easeOutCubic), tgt: ST(0.3, 1.2, -2.4), fov: 50 }),
      act: (t, f) => {
        f.street(t, 1, 0);
        f.put('hero', ST(1.4, 0, -2.6), { face: 'worried', arms: 'shrug', turn: -0.2 });
        f.put('n1', ST(-0.9, 0, -2.4), { face: 'laugh', arms: 'point', shake: 2.5 });
        f.put('n2', ST(-0.1, 0, -3.1), { face: 'laugh', arms: 'belly', shake: 2.5 });
      },
    },
    {
      id: '"daak ke thaile banaye": the mailbags at the post office',
      a: L(6), b: Lw(6, 5), look: STREETL, hand: 0.9,
      cam: (t) => ({ pos: move(t, L(6), Lw(6, 5), ST(3.3, 1.6, 2.8), ST(3.35, 1.58, 2.2), easeInOutSine), tgt: ST(3.3, 1.25, -3.8), fov: 50 }),
      act: (t, f) => {
        f.street(t, 1, 0);
        f.put('hero', ST(2.1, 0, -3.3), { face: 'smirk', arms: 'point', turn: 0.4 });
        f.put('pm', ST(4.6, 0, -3.3), { face: 'neutral', arms: 'hips', turn: -0.4 });
      },
    },
    {
      id: '"garmi aayi": the sun blazes',
      a: Lw(6, 5), b: Lw(6, 8), look: STREETL, hand: 0.6,
      cam: (t) => ({ pos: ST(-1.0, 1.4, 4.0), tgt: ST(-6, 22, -40), fov: lerp(36, 30, easeInOutSine(remap(t, Lw(6, 5), Lw(6, 8)))) }),
      act: (t, f) => f.street(t, 1, 0, 0, true),
    },
    {
      id: '"saare thaile pighal gaye": the bags sag, the postmaster shouts',
      a: Lw(6, 8), b: L(7), look: STREETL, hand: 1.0,
      cam: (t) => ({ pos: move(t, Lw(6, 8), L(7), ST(3.35, 1.55, 2.4), ST(3.35, 1.5, 1.9), easeOutCubic), tgt: ST(3.3, 1.1, -4.0), fov: 54 }),
      act: (t, f) => {
        f.street(t, 1, easeOutCubic(remap(t, Lw(6, 8), Lw(6, 11) + 0.2)), 0, false);
        f.put('pm', ST(4.4, 0, -3.3), { face: 'angry', arms: 'up', shake: t > Lw(6, 10) ? 3 : 0, turn: -0.4 });
        f.put('hero', ST(2.2, 0, -3.3), { face: 'shock', arms: 'up', emanata: 0.7, turn: 0.4 });
      },
    },
    {
      id: '"karze ki wajah se woh jail gaya": behind bars (dissolve)',
      a: L(7), b: Lw(7, 7), look: JAILL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 7), JL(0.9, 1.5, 2.6), JL(0.7, 1.48, 1.7), easeInOutSine), tgt: JL(-0.2, 1.25, -1.6), fov: 48 }),
      act: (t, f) => {
        f.jail();
        f.put('hero', JL(-0.4, 0, -1.6), { face: 'worried', arms: 'down', turn: 0.3 });
        f.put('jailer', JL(1.55, 0, 0.35), { face: 'smug', arms: 'cross', turn: -0.5 });
      },
    },
    {
      id: '"bachchon ki kitaabein tak bik gayin": the books go',
      a: Lw(7, 7), b: L(8), look: KITL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(7, 7), L(8), g3(-1.25, 1.5, 2.9), g3(-1.3, 1.48, 2.4), easeInOutSine), tgt: g3(-1.35, 1.0, -1.0), fov: 50 }),
      act: (t, f) => {
        f.kitchen(t, { cold: true });
        const k = easeInOutCubic(remap(t, Lw(7, 11), Lw(7, 13)));
        f.put('wife', V(-2.15, 0, -1.25), { face: 'worried', arms: k < 0.5 ? 'coin' : 'down', turn: 0.4 });
        f.put('n1', V(-0.55, 0, -1.15), { face: 'neutral', arms: k > 0.5 ? 'coin' : 'down', turn: -0.4 });
        f.put('k1', V(-1.75, 0, -0.35), { face: 'worried', arms: 'down', turn: 0.2 });
        f.put('k2', V(-1.15, 0, -0.3), { face: 'worried', arms: 'down', turn: -0.1 });
        f.booksAt(V(lerp(-1.88, -0.82, k), 1.0, lerp(-1.05, -0.95, k)));
      },
    },
    // ---------------- TURN
    {
      id: '"phir ek sardi ki raat": kneading the lump by lamplight (dissolve)',
      a: L(8), b: Lw(8, 10), look: NIGHTK, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(8), Lw(8, 10), g3(1.5, 1.5, 0.7), g3(1.35, 1.48, 0.1), easeInOutSine), tgt: g3(0.85, 1.12, -2.3), fov: 48 }),
      act: (t, f) => {
        f.kitchen(t, { night: true });
        f.put('hero', HERO_K, { face: 'sleepy', arms: 'stretch', phase: 0.12 + 0.08 * Math.sin(t * 3), turn: 0.1 });
        f.ballAt(BALL_HAND.clone().add(V(0, 0.02 * Math.sin(t * 3), 0.05)));
      },
    },
    {
      id: '"haath se phisla": the lump slips',
      a: Lw(8, 10), b: Lw(8, 13), look: NIGHTK, hand: 0.4, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(8, 10), Lw(8, 13), g3(-0.3, 1.4, -0.3), g3(-0.2, 1.36, -0.5), easeInOutSine), tgt: g3(0.7, 1.02, -2.05), fov: 44 }),
      act: (t, f) => {
        f.kitchen(t, { night: true });
        const k = easeInCubic(remap(t, Lw(8, 11), Lw(8, 13) + 0.35));
        f.ballAt(BALL_HAND.clone().lerp(BALL_LAND, k).add(V(0, 0.06 * Math.sin(Math.PI * k), 0)));
        f.put('hero', HERO_K, { face: 'shock', arms: 'stretch', phase: 0.12, turn: 0.1 });
      },
    },
    {
      id: '"garam choolhe pe gira": it lands, it sizzles',
      a: Lw(8, 13), b: L(9), look: NIGHTK, hand: 0.5, aperture: 2.5,
      cam: (t) => ({ pos: shake(move(t, Lw(8, 13), L(9), g3(0.25, 1.32, -1.1), g3(0.28, 1.28, -1.22), easeOutCubic), t, Lw(8, 13) + 0.35, 0.025), tgt: BALL_LAND, fov: 40 }),
      act: (t, f) => {
        f.kitchen(t, { night: true });
        const k = easeInCubic(remap(t, Lw(8, 13) - 0.6, Lw(8, 13) + 0.35));
        if (k < 1) f.ballAt(BALL_HAND.clone().lerp(BALL_LAND, k));
        else f.landed(t - (Lw(8, 13) + 0.35));
      },
    },
    {
      id: '"woh pighla nahi!" his face',
      a: L(9), b: Lw(9, 3), look: NIGHTK, aperture: 3,
      cam: (t) => ({ pos: move(t, L(9), Lw(9, 3), g3(0.88, 1.52, -0.85), g3(0.85, 1.5, -1.1), easeOutCubic), tgt: g3(0.75, 1.36, -2.5), fov: snap(t, L(9), 46, 38) }),
      act: (t, f) => {
        f.kitchen(t, { night: true });
        f.landed(2);
        f.put('hero', HERO_K, { face: 'shock', arms: 'up', emanata: 1, turn: 0 });
      },
    },
    {
      id: '"chamde jaisa majboot aur lachiila": he stretches it, it springs back',
      a: Lw(9, 3), b: L(10), look: NIGHTK, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(9, 3), L(10), g3(0.3, 1.5, -0.45), g3(0.33, 1.48, -0.75), easeInOutSine), tgt: g3(0.75, 1.28, -2.5), fov: 46 }),
      act: (t, f) => {
        f.kitchen(t, { night: true });
        const ph = remap(t, Lw(9, 3), L(10));
        const pull = ph < 0.55 ? easeInOutSine(remap(ph, 0, 0.45)) : 1 - easeOutCubic(remap(ph, 0.55, 0.68)) * 0.8;
        f.put('hero', HERO_K, { face: ph > 0.6 ? 'laugh' : 'determined', arms: 'stretch', phase: 0.15 + 0.85 * pull, emanata: ph > 0.6 ? 0.8 : 0, turn: 0 });
      },
    },
    // ---------------- EXPLANATION 1: threads slide apart in the heat
    {
      id: '"hua kya? rubber ke andar lambe dhaage" (dissolve)',
      a: L(10), b: Lw(10, 9), look: DIAGL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(10), Lw(10, 9), DG(0, 2.5, 10.2), DG(0, 2.4, 9.2), easeInOutSine), tgt: DG(0, 2.2, 0), fov: 52 }),
      act: (t, f) => {
        f.diag(t, { show: easeSnap(remap(t, Lw(10, 2), Lw(10, 2) + 0.5)) });
        f.dlabel('dhaage', t, Lw(10, 5));
      },
    },
    {
      id: '"garmi mein ek doosre se phisal jaate": they slide apart and sag',
      a: Lw(10, 9), b: L(11), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(10, 9), L(11), DG(0.5, 2.1, 8.0), DG(0.6, 2.0, 7.4), easeInOutSine), tgt: DG(0.4, 1.8, 0), fov: 50 }),
      act: (t, f) => {
        const h = remap(t, Lw(10, 10), Lw(10, 11));
        f.diag(t, { show: 1, heat: h, slide: easeInOutSine(remap(t, Lw(10, 13), Lw(10, 17))) });
        f.dlabel('garmi', t, Lw(10, 10));
      },
    },
    // ---------------- EXPLANATION 2: sulfur ties them
    {
      id: '"gandhak aur aanch ne... gaanthon se baandh diya"',
      a: L(11), b: Lw(11, 13), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 13), DG(0, 2.4, 9.8), DG(0.1, 2.3, 8.8), easeInOutSine), tgt: DG(0, 2.1, 0), fov: 52 }),
      act: (t, f) => {
        const knots = remap(t, Lw(11, 7), Lw(11, 12));
        f.diag(t, { show: 1, heat: remap(t, Lw(11, 2), Lw(11, 2) + 0.4), sulfur: remap(t, L(11), Lw(11, 1)) * (1 - knots), knots, slide: 1 - easeInOutSine(remap(t, Lw(11, 7), Lw(11, 12))) });
        f.dlabel(t < Lw(11, 9) ? 'gandhak' : 'gaanth', t, t < Lw(11, 9) ? L(11) : Lw(11, 9));
      },
    },
    {
      id: '"chaarpai ki bunaai ki tarah": the charpai',
      a: Lw(11, 13), b: L(12), look: DIAGL, hand: 0.5,
      cam: (t) => ({ pos: move(t, Lw(11, 13), L(12), DG(6.5, 2.4, 4.9), DG(6.7, 2.25, 4.4), easeInOutSine), tgt: DG(7.4, 0.75, 0.3), fov: 48 }),
      act: (t, f) => {
        f.diag(t, { show: 1, knots: 1 });
        f.dlabel('charpai', t, Lw(11, 13));
      },
    },
    // ---------------- EXPLANATION 3: it springs back, hot or cold
    {
      id: '"ab kheencho toh waapas aata hai": the net stretches and snaps back',
      a: L(12), b: Lw(12, 6), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(12), Lw(12, 6), DG(0, 2.4, 11.5), DG(0, 2.4, 11.0), easeInOutSine), tgt: DG(0, 2.1, 0), fov: 54 }),
      act: (t, f) => {
        const pull = easeInOutSine(remap(t, Lw(12, 1), Lw(12, 3))) * (1 - easeOutCubic(remap(t, Lw(12, 3), Lw(12, 3) + 0.35)));
        f.diag(t, { show: 1, knots: 1, stretch: pull });
      },
    },
    {
      id: '"garmi mein pighalta nahi, sardi mein tootta nahi"',
      a: Lw(12, 6), b: L(13), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(12, 6), L(13), DG(-0.3, 2.3, 9.4), DG(-0.4, 2.2, 8.6), easeInOutSine), tgt: DG(0, 1.8, 0), fov: 52 }),
      act: (t, f) => {
        const cold = remap(t, Lw(12, 10), Lw(12, 10) + 0.4);
        f.diag(t, { show: 1, knots: 1, heat: remap(t, Lw(12, 6), Lw(12, 6) + 0.3) * (1 - cold), cold });
        f.dlabel(t < Lw(12, 10) ? 'ok1' : 'ok2', t, t < Lw(12, 10) ? Lw(12, 8) : Lw(12, 12));
      },
    },
    // ---------------- TODAY
    {
      id: '"aaj har gaadi ka tyre" (dissolve)',
      a: L(13), b: Lw(13, 5), look: ROADL, dissolve: true, hand: 0.6, aperture: 1.5,
      cam: (t) => ({ pos: move(t, L(13), Lw(13, 5), RD(31.9, 1.15, 11.6), RD(31.6, 1.1, 11.1), easeInOutSine), tgt: RD(30, 0.9, 8), fov: 46 }),
      act: (t, f) => {
        f.road(t);
        f.rlabel('tyre', t, Lw(13, 4));
      },
    },
    {
      id: '"har rubber ki chappal"',
      a: Lw(13, 5), b: Lw(13, 9), look: ROADL, hand: 0.5, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(13, 5), Lw(13, 9), RD(40.6, 1.15, 9.7), RD(40.5, 1.05, 9.4), easeInOutSine), tgt: RD(40, 0.38, 8), fov: 42 }),
      act: (t, f) => {
        f.road(t);
        f.rlabel('chappal', t, Lw(13, 8));
      },
    },
    {
      id: '"isi tarike se banti hai": the busy road',
      a: Lw(13, 9), b: L(14), look: ROADL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(13, 9), L(14), RD(-0.6, 1.6, 3.2), RD(0.2, 1.6, 2.9), easeInOutSine), tgt: RD(0.2, 1.1, -3.8), fov: 52 }),
      act: (t, f) => {
        f.road(t);
        f.put('p1', RD(-1.2, 0.18, -3.7), { face: 'neutral', arms: 'down', walk: t * 1.4, turn: 0.6 });
        f.put('p2', RD(1.6, 0.18, -3.9), { face: 'smirk', arms: 'down', walk: t * 1.3, turn: -0.6 }, true);
      },
    },
    // ---------------- PUNCH
    {
      id: '"woh aadmi karze mein hi mar gaya": the empty chair (dissolve)',
      a: L(14), b: Lw(14, 7), look: DUSKK, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(14), Lw(14, 7), g3(0.75, 1.35, 1.2), g3(0.55, 1.3, 0.6), easeInOutSine), tgt: g3(-0.15, 0.8, -1.35), fov: 46 }),
      act: (t, f) => f.kitchen(t, { dusk: true }),
    },
    {
      id: '"par aaj duniya uske rubber par chal rahi hai": he watches the traffic (dissolve)',
      a: Lw(14, 7), b: LOOP, look: ROADL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(14, 7), LOOP, RD(5.6, 1.5, -4.5), RD(5.0, 1.5, -4.45), easeInOutSine), tgt: RD(0.8, 1.15, -2.7), fov: 50 }),
      act: (t, f) => {
        f.road(t);
        f.put('hero', RD(1.9, 0.18, -3.55), { face: t > Lw(14, 10) ? 'smirk' : 'neutral', arms: t > Lw(14, 12) ? 'hips' : 'down', turn: -0.5 });
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: KITL, dissolve: true, hand: 0, cam: () => handheld(openCam(0), 0, 1.1), act: (t, f) => openAct(0, f) },
  ];
  // the cut rate: shots inside one set become camera moves
  joinAt(S1, '"Dekho, garmi mein"', Lw(2, 7), 1.0);
  joinAt(S1, 'winter: a stiff rubber boot', Lw(3, 5), 0.9);
  joinAt(S1, 'the plump neighbour', Lw(5, 8), 1.0);
  joinAt(S1, '"woh pighla nahi!"', Lw(9, 3), 0.9);
  joinAt(S1, '"hua kya?', Lw(10, 9), 1.0);
  joinAt(S1, '"ab kheencho', Lw(12, 6), 1.0);
  // round 1: v1 measured 32.3 cuts/min (theirs 5.5-28): four more cuts inside one set become camera moves
  joinAt(S1, 'the plump neighbour', Lw(5, 15), 0.9);
  joinAt(S1, '"haath se phisla"', Lw(8, 13), 0.8);
  joinAt(S1, '"gandhak aur aanch', Lw(11, 13), 1.1, 0.6);
  joinAt(S1, '"aaj har gaadi', Lw(13, 5), 1.0, 0.8);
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
type Who = 'hero' | 'wife' | 'n1' | 'n2' | 'pm' | 'jailer' | 'k1' | 'k2' | 'p1' | 'p2';
interface DiagState { show?: number; heat?: number; slide?: number; sulfur?: number; knots?: number; stretch?: number; cold?: number }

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
  private lampF = [0, 0, 0, 0]; // per lamp: kitchen lantern, stove fire, jail lamp, diagram fill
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
    // COSTUMES (Khaled, 7 Dec): dressed for 1830s New England and for an Indian street today, no two alike. The hero is
    // NOT the coral coat: a long teal rubber coat, a mustard stock (neck cloth) and a brown rubber cap.
    this.cast = {
      hero: new Actor({ body: '#2a7a7a', coat: '#2a7a7a', shirt: '#ffffff', hat: 'flatcap', hatColor: '#4a3020', hair: '#2a1a10', scarf: '#e8b84a', height: 1.7, seed: 61 }),
      wife: new Actor({ body: '#9a7ac8', coat: '#9a7ac8', shirt: '#ffffff', hat: 'bonnet', hatColor: '#f4ead0', hatStripes: '#4a7ad0', hair: '#6a3a1a', apron: '#f6f2e8', blush: true, height: 1.56, seed: 62 }),
      n1: new Actor({ body: '#6a8a3a', shirt: '#ffffff', hat: 'tophat', hatColor: '#55555e', hair: '#e8e8e8', mustache: true, waistcoat: true, belly: 0.85, height: 1.66, seed: 63 }),
      n2: new Actor({ body: '#d8a03a', shirt: '#ffffff', hat: 'beanie', hatColor: '#3a6ab0', hatStripes: '#f4f4f4', hair: '#c9844a', blush: true, height: 1.58, seed: 64 }),
      pm: new Actor({ body: '#34447a', coat: '#34447a', shirt: '#ffffff', hat: 'cap', hatColor: '#24243a', hair: '#9a9a9a', mustache: true, belly: 0.4, height: 1.74, seed: 65 }),
      jailer: new Actor({ body: '#5a5a62', shirt: '#d8d8d0', hat: 'none', hatColor: '#000', hair: '#1a1a1a', mustache: true, belly: 0.6, height: 1.8, seed: 66 }),
      k1: new Actor({ body: '#f08a3a', shirt: '#ffffff', hat: 'flatcap', hatColor: '#7a5a3a', hair: '#6a3a1a', blush: true, height: 1.08, seed: 67 }),
      k2: new Actor({ body: '#e07aa0', coat: '#e07aa0', shirt: '#ffffff', hat: 'bonnet', hatColor: '#fff4e0', hatStripes: '#e8b84a', hair: '#6a3a1a', blush: true, height: 1.0, seed: 68 }),
      p1: new Actor({ body: '#f4f0e8', coat: '#f4f0e8', shirt: '#f4f0e8', hat: 'none', hatColor: '#000', hair: '#1a1010', mustache: true, scarf: '#e8743a', height: 1.68, seed: 69 }),
      p2: new Actor({ body: '#c85aa0', coat: '#c85aa0', shirt: '#f0c83a', hat: 'none', hatColor: '#000', hair: '#1a1010', scarf: '#f0c83a', blush: true, height: 1.55, seed: 70 }),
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

  /** The kitchen's state: day (default), night (lantern, navy window), dusk (cold stove, the empty chair), cold (no boiling). */
  kitchen(t: number, o: { night?: boolean; dusk?: boolean; cold?: boolean; boil?: number }) {
    const w = this.world;
    const dark = !!(o.night || o.dusk);
    w.windowDay.visible = !dark;
    w.windowNight.visible = dark;
    w.lantern.visible = !!o.night;
    this.lampF[0] = o.night ? 1 : 0;
    this.lampF[1] = o.dusk || o.cold ? 0 : o.night ? 0.6 : 0.25;
    w.fireGlow.emissiveIntensity = o.dusk || o.cold ? 0 : 1.2 + 0.3 * Math.sin(t * 9);
    w.chairCoat.visible = !!o.dusk;
    const hot = !(o.dusk || o.cold);
    const b = o.boil ?? 1;
    w.bubbles.forEach((m, i) => {
      const ph = (t * 1.3 * b + i * 0.37) % 1;
      const a = i * 2.4;
      m.visible = hot;
      m.position.set(0.18 + Math.cos(a) * 0.15 * ((i % 3) / 3 + 0.3), 1.32, 0.1 + Math.sin(a) * 0.15 * ((i % 3) / 3 + 0.3));
      m.scale.setScalar(Math.max(0.01, Math.sin(Math.PI * ph) * (0.7 + 0.5 * b)));
    });
    w.steam.forEach((m, i) => {
      const ph = (t * 0.35 + i / w.steam.length) % 1;
      m.visible = hot;
      m.position.set(POT_TOP.x + Math.sin(i * 1.7 + t) * 0.06 + ph * 0.12, POT_TOP.y + 0.05 + ph * 0.8, POT_TOP.z + Math.cos(i * 2.3) * 0.06);
      m.scale.setScalar(0.5 + ph * 1.2);
      (m.material as THREE.MeshStandardMaterial).opacity = (o.night ? 0.2 : 0.4) * Math.sin(Math.PI * ph);
    });
  }
  ballAt(p: THREE.Vector3) {
    const b = this.world.ball;
    b.visible = true;
    b.position.copy(p);
  }
  /** The lump has landed (dt seconds ago): it flattens into a dark sheet, a puff of smoke rises. */
  landed(dt: number) {
    const w = this.world;
    w.stripK.visible = true;
    w.stripK.scale.setScalar(lerp(0.5, 1, easeOutCubic(remap(dt, 0, 0.25))));
    w.smoke.forEach((m, i) => {
      const ph = remap(dt, i * 0.12, i * 0.12 + 1.4);
      m.visible = dt >= 0 && ph > 0 && ph < 1;
      m.position.set(w.stripK.position.x + Math.sin(i * 2.1) * 0.08, w.stripK.position.y + 0.05 + ph * 0.6, w.stripK.position.z + Math.cos(i * 1.3) * 0.06);
      m.scale.setScalar(0.6 + ph * 1.8);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.45 * (1 - ph);
    });
  }
  booksAt(p: THREE.Vector3) {
    const b = this.world.books;
    b.visible = true;
    b.position.copy(p);
  }
  /** The street: the shop's goods melting (0..1), the mailbags sagging (0..1), the smell (0..1), the heat shimmer. */
  street(t: number, melt: number, bags: number, stink = 0, heat = false) {
    const w = this.world;
    w.shopBoots.forEach((b, i) => {
      const m = clamp(melt * (1.15 - i * 0.12));
      b.scale.set(1.7 * (1 + 0.5 * m), 1.7 * Math.max(0.12, 1 - 0.85 * m), 1.7 * (1 + 0.5 * m));
      b.rotation.z = 0.5 * m * (i % 2 ? 1 : -1);
    });
    w.shopCoat.scale.set(1 + 0.25 * melt, 1, 1 + 0.25 * melt);
    w.puddles[0].visible = melt > 0.05;
    w.puddles[0].scale.set(Math.max(0.01, melt), 0.45 * Math.max(0.01, melt), 1);
    w.bags.forEach((b, i) => {
      const m = clamp(bags * (1.1 - i * 0.1));
      b.scale.set(1 + 0.45 * m, Math.max(0.2, 1 - 0.7 * m) + 0.25 * m, 1 + 0.3 * m);
      b.rotation.z = 0.12 * m * (i - 1);
    });
    w.puddles[1].visible = bags > 0.05;
    w.puddles[1].scale.set(Math.max(0.01, bags), 0.6 * Math.max(0.01, bags), 1);
    w.stink.forEach((s, i) => {
      s.visible = stink > 0.01;
      s.scale.setScalar(Math.max(0.01, easeSnap(stink)));
      s.position.y = 1.4 + 0.08 * Math.sin(t * 4 + i * 2);
    });
    w.heat.visible = heat;
    w.heat.position.y = 1.2 + 0.05 * Math.sin(t * 6);
    (w.sunDisc.children[0] as THREE.Mesh).scale.setScalar(1 + 0.08 * Math.sin(t * 7));
  }
  /** The winter boot: whole (0) to cracked (1), the top half tipping off. */
  winter(crack: number, t: number) {
    const [a, b] = this.world.wBoot;
    const base = WINTER.clone().sub(WINTER).add(V(-0.6, 0.28, -2.2));
    a.position.copy(base);
    const k = easeOutCubic(clamp(crack));
    b.position.copy(base).add(V(0.35 * k, 0.45 - 0.42 * k * k + 0.18 * Math.sin(Math.PI * k), 0.12 * k));
    b.rotation.set(0.3 * k, 0, -1.5 * k);
    void t;
  }
  jail() {
    this.lampF[2] = 1;
  }
  /** The threads diagram. */
  diag(t: number, o: DiagState) {
    const w = this.world;
    this.lampF[3] = 0.5;
    const show = o.show ?? 0;
    const heat = clamp(o.heat ?? 0);
    const slide = clamp(o.slide ?? 0);
    const cold = clamp(o.cold ?? 0);
    w.strands.forEach((g, i) => {
      g.visible = show > 0.01;
      const k = clamp(show * 1.6 - i * 0.12);
      g.scale.set(Math.max(0.01, k), 1, 1);
      const sgn = i % 2 ? 1 : -1;
      g.position.x = sgn * 0.9 * slide + Math.sin(t * 2 + i) * 0.04 * heat;
      g.position.y = (g.userData.y0 as number) - 0.35 * slide * (1 - i / 6) + Math.sin(t * 3 + i * 1.7) * 0.05 * heat;
      g.rotation.z = sgn * 0.08 * slide;
    });
    const stretch = clamp(o.stretch ?? 0);
    w.strandRoot.scale.set(1 + 0.4 * stretch, 1 - 0.12 * stretch, 1);
    w.knots.forEach((k) => {
      const i = k.userData.i as number;
      const x = k.userData.x as number;
      const e = easeSnap(clamp((o.knots ?? 0) * 1.4 - (i * 0.05 + (x + 3) * 0.04)));
      k.visible = e > 0.01;
      k.scale.setScalar(Math.max(0.01, e));
    });
    w.sulfur.forEach((s) => {
      const i = s.userData.i as number;
      const e = easeSnap(clamp((o.sulfur ?? 0) * 1.5 - i * 0.02));
      s.visible = e > 0.01;
      s.scale.setScalar(Math.max(0.01, e));
      s.position.copy(s.userData.p as THREE.Vector3).add(V(0, 0.05 * Math.sin(t * 4 + i), 0));
    });
    w.plate.emissiveIntensity = 1.3 * heat * (0.85 + 0.15 * Math.sin(t * 8));
    w.coldPlate.opacity = 0.9 * cold;
    w.coldPlate.emissiveIntensity = 0.6 * cold;
  }
  dlabel(name: string, t: number, t0: number) {
    const l = this.world.dlabels[name];
    const k = easeSnap(remap(t, t0, t0 + 0.3));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  rlabel(name: string, t: number, t0: number) {
    const l = this.world.rlabels[name];
    const k = easeSnap(remap(t, t0, t0 + 0.3));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  /** The road: traffic moves, every wheel turns. */
  road(t: number) {
    const w = this.world;
    const [bus, auto, car] = w.cars;
    bus.position.x = -14 + ((t * 5.5) % 40) - 10;
    auto.position.x = 22 - ((t * 6.5 + 13) % 44);
    car.position.x = 18 - ((t * 8 + 31) % 44);
    for (const wh of w.wheels) wh.rotation.y = t * 9;
    (w.bigTyre.children[0] as THREE.Mesh).rotation.z = -t * 4;
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    this.lampF = [0, 0, 0, 0];
    w.ball.visible = false;
    for (const m of w.smoke) m.visible = false;
    w.stripK.visible = false;
    w.chairCoat.visible = false;
    w.books.visible = false;
    w.lantern.visible = false;
    w.windowDay.visible = true;
    w.windowNight.visible = false;
    this.street(t, 0, 0, 0, false);
    this.winter(0, t);
    this.diag(t, {});
    this.lampF[3] = 0;
    for (const l of Object.values(w.dlabels)) l.visible = false;
    for (const l of Object.values(w.rlabels)) l.visible = false;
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
    this.world.lamps.forEach((l, i) => (l.intensity = 6 * look.lamp * this.lampF[i]));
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
