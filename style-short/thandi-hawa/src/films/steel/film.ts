// "Thandi Hawa" (Sachchi Kahaani #17): a man blows cold air through molten iron and says it will get HOTTER;
// everyone laughs. Steel was costly and slow (a whole day in a furnace for a little); he builds a big iron pot with
// holes in the bottom, pours in molten iron, blows air: a fountain of fire, sparks to the roof, and in twenty minutes
// clean hot steel. He sells the method to big ironmasters; in their works the steel breaks like glass; the papers
// attack him, people call him a fraud; he orders clean iron and opens his own works, and the price falls from 50
// pounds to 4. Then the explainer (the air's oxygen burns the carbon hidden in the iron: the burning makes heat) and
// today's trains, bridges and towers. Built from the Dabba Marod Do film's machinery, the bean cast (13 Dec 2026).
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, World, FOUND, FACT, NEWS, WORKS, DIAG, CITY } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, FOUNDL, FACTL, NEWSL, WORKSL, DIAGL, CITYL } from './looks';
import words from './words.json';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30;
export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }

export interface Shot {
  id: string;
  a: number;
  b: number;
  dissolve?: boolean;
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void;
  blur?: number;
  shutter?: number;
  shutterMax?: number;
  grade?: (t: number) => Partial<Grade>;
  snow?: number;
  aperture?: number;
  hand?: number;
  focus?: (t: number) => number;
  part?: (t: number) => Shot;
  mix?: (t: number) => { A: Shot; B: Shot; k: number } | null;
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`steel: no shot "${id}" with a shot after it to join`);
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



const WORDS = words as Word[];
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.45 ? 2 : h < 0.75 ? 4 : 1;
  }
  return 1;
}

const LINES = [17, 10, 14, 13, 14, 12, 11, 12, 11, 10, 12, 12, 15, 15, 18, 18]; // words per line, checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('steel: LINES does not add up to words.json');
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 1.0 };
export const DURATION = W.end;
const LOOP = W.end - 0.9;

const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const shake = (p: THREE.Vector3, t: number, t0: number, amp = 0.08, len = 0.45) => {
  const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / len);
  return p.clone().add(V(Math.sin(t * 71) * amp * k, Math.sin(t * 57 + 1) * amp * k, 0));
};
/** A zoom that never stops: a punch-in over the first 0.25 s, a creep of ~16%, a punch on the key word kw. */
const zoom = (t: number, a: number, b: number, f: number, kw?: number) => {
  let v = f * (1.12 - 0.12 * easeOutCubic(remap(t, a, a + 0.25)));
  v *= 1 - 0.16 * remap(t, a, b);
  if (kw !== undefined) v *= 1 - 0.08 * easeSnap(remap(t, kw, kw + 0.22));
  return v;
};
const ease3 = (t: number, a: number, d = 0.4) => easeInOutCubic(remap(t, a, a + d));
const FO = (x: number, y: number, z: number) => FOUND.clone().add(V(x, y, z));
const FA = (x: number, y: number, z: number) => FACT.clone().add(V(x, y, z));
const NW = (x: number, y: number, z: number) => NEWS.clone().add(V(x, y, z));
const WK = (x: number, y: number, z: number) => WORKS.clone().add(V(x, y, z));
const DG = (x: number, y: number, z: number) => DIAG.clone().add(V(x, y, z));
const CT = (x: number, y: number, z: number) => CITY.clone().add(V(x, y, z));

const HERO = FO(-1.55, 0, -0.95);
const HELP = FO(3.25, 0, -1.05);
const GENT = FO(0.85, 0, 0.6);
const STOUT = FO(-0.55, 0, 1.0);
const LADY = FO(1.85, 0, 0.1);

/** The opening: the hero beside the glowing converter, air going in. Used for the hook and the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 6), FO(-1.05, 1.7, 3.4), FO(-1.05, 1.68, 2.85), easeOutCubic), tgt: FO(-0.85, 1.65, -1.4), fov: zoom(t, 0, Lw(0, 6), 52) });
const openAct = (t: number, f: Film) => {
  f.found(t, { flame: 0.25, puffs: 1 });
  f.put('hero', HERO, { face: 'smug', arms: 'point', turn: 0.35, lean: 0.03 * easeOutCubic(remap(t, 0, 0.6)), flip: true });
  f.put('help', HELP, { face: 'determined', arms: 'raise', turn: -0.4 });
};

function shots(): Shot[] {
  const S: Shot[] = [
    // ---------------- HOOK
    { id: 'hook: by the converter', a: W.open, b: Lw(0, 6), look: FOUNDL, hand: 1.0, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: "thandi hawa phoonk di": air into the bottom',
      a: Lw(0, 6), b: Lw(0, 10), look: FOUNDL, hand: 0.6, aperture: 2.0,
      cam: (t) => ({ pos: move(t, Lw(0, 6), Lw(0, 10), FO(0.55, 0.85, 1.3), FO(0.5, 0.82, 0.9), easeInOutSine), tgt: FO(0.25, 0.6, -1.9), fov: zoom(t, Lw(0, 6), Lw(0, 10), 48, Lw(0, 8)) }),
      act: (t, f) => f.found(t, { flame: 0.25, puffs: 1 + ease3(t, Lw(0, 8)) }),
    },
    {
      id: 'hook: "Ab ye aur garam hoga!"',
      a: Lw(0, 10), b: L(1), look: FOUNDL, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 10), L(1), FO(-1.1, 1.62, 1.35), FO(-1.15, 1.6, 0.95), easeOutCubic), tgt: FO(-1.5, 1.5, -0.95), fov: zoom(t, Lw(0, 10), L(1), 46, Lw(0, 15)) }),
      act: (t, f) => {
        f.found(t, { flame: 0.3, puffs: 1 });
        const k = ease3(t, Lw(0, 12) - 0.2);
        f.put('hero', HERO, { face: t > Lw(0, 14) ? 'excited' : 'proud', arms: 'up', armsFrom: 'point', armsK: k, turn: 0.2, talk: talkIn(t, Lw(0, 12), L(1)), lean: 0.04, flip: true });
      },
    },
    // ---------------- MOCKERY
    {
      id: '"Sab hans pade"',
      a: L(1), b: Lw(1, 3), look: FOUNDL, hand: 1.4,
      cam: (t) => ({ pos: move(t, L(1), Lw(1, 3), FO(0.2, 1.75, 5.4), FO(0.2, 1.7, 4.8), easeOutCubic), tgt: FO(0.1, 1.15, 0.0), fov: zoom(t, L(1), Lw(1, 3), 58, Lw(1, 1)) }),
      act: (t, f) => {
        f.found(t, { flame: 0.25 });
        const lg = t > Lw(1, 1) - 0.1;
        f.put('gent', GENT, { face: lg ? 'laugh' : 'smirk', arms: lg ? 'belly' : 'cross', shake: lg ? 2 : 0, turn: -0.35 });
        f.put('stout', STOUT, { face: lg ? 'laugh' : 'suspicious', arms: lg ? 'belly' : 'hips', shake: lg ? 2 : 0, turn: -0.4 });
        f.put('lady', LADY, { face: lg ? 'laugh' : 'confused', arms: 'point', turn: -0.4, shake: lg ? 1.5 : 0, flip: true });
        f.put('hero', HERO, { face: lg ? 'embarrassed' : 'proud', arms: 'down', turn: 0.3, flip: true });
      },
    },
    {
      id: '"Thandi hawa se toh loha jam jaayega!"',
      a: Lw(1, 3), b: L(2), look: FOUNDL, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(1, 3), L(2), FO(1.35, 1.62, 2.65), FO(1.3, 1.6, 2.25), easeOutCubic), tgt: FO(0.85, 1.42, 0.6), fov: zoom(t, Lw(1, 3), L(2), 46, Lw(1, 8)) }),
      act: (t, f) => {
        f.found(t, { flame: 0.25 });
        f.put('gent', GENT, { face: t > Lw(1, 8) ? 'laugh' : 'smirk', arms: 'point', armsFrom: 'belly', armsK: ease3(t, Lw(1, 3)), turn: -0.25, talk: talkIn(t, Lw(1, 3), L(2)), flip: true });
        f.put('lady', FO(2.05, 0, -0.6), { face: 'smirk', arms: 'cross', turn: -0.4 });
      },
    },
    // ---------------- CONTEXT: steel was dear and slow
    {
      id: '"steel sone jaisa mehenga tha": the counter (dissolve)',
      a: L(2), b: Lw(2, 9), look: FOUNDL, dissolve: true, hand: 0.8, aperture: 1.5,
      cam: (t) => ({ pos: move(t, L(2), Lw(2, 9), FO(3.2, 1.7, 3.2), FO(3.3, 1.65, 2.7), easeInOutSine), tgt: FO(4.1, 1.25, 0.45), fov: zoom(t, L(2), Lw(2, 9), 46, Lw(2, 7)) }),
      act: (t, f) => {
        f.found(t, {});
        f.put('lady', FO(3.7, 0, -0.35), { face: t > Lw(2, 7) ? 'shock' : 'surprised', arms: t > Lw(2, 7) ? 'up' : 'down', armsFrom: 'down', armsK: ease3(t, Lw(2, 7) - 0.1), turn: 0.35 });
      },
    },
    {
      id: '"bahut dheere banta tha": the clock spins',
      a: Lw(2, 9), b: Lw(3, 4), look: FOUNDL, hand: 0.5,
      cam: (t) => ({ pos: move(t, Lw(2, 9), Lw(3, 4), FO(-2.0, 3.5, -1.9), FO(-2.0, 3.6, -2.4), easeInOutSine), tgt: FO(-2.0, 3.85, -4.42), fov: zoom(t, Lw(2, 9), Lw(3, 4), 50, Lw(3, 4)) }),
      act: (t, f) => f.found(t, { clock: (t - Lw(2, 9)) * 3.0 }),
    },
    {
      id: '"poora din lagta tha, bas thoda sa steel": the old furnace',
      a: Lw(3, 4), b: L(4), look: FOUNDL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(3, 4), L(4), FO(-3.3, 1.45, 1.2), FO(-3.45, 1.4, 0.6), easeOutCubic), tgt: FO(-4.2, 1.0, -1.6), fov: zoom(t, Lw(3, 4), L(4), 50, Lw(3, 8)) }),
      act: (t, f) => {
        f.found(t, { clock: 8 });
        f.put('oldw', FO(-4.4, 0, -1.6), { face: t > Lw(3, 8) ? 'sad' : 'tired', arms: 'fan', phase: t * 2.2, turn: 0.4, sweat: 2 });
      },
    },
    // ---------------- THE POT
    {
      id: '"ek bada lohe ka matka banaya": he hammers the converter',
      a: L(4), b: Lw(4, 10), look: FOUNDL, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 10), FO(0.7, 1.35, 2.4), FO(0.5, 1.35, 1.9), easeInOutSine), tgt: FO(-0.85, 1.3, -1.4), fov: zoom(t, L(4), Lw(4, 10), 56, Lw(4, 8)) }),
      act: (t, f) => {
        f.found(t, {});
        f.put('hero', FO(-1.25, 0, -1.25), { face: t > Lw(4, 8) ? 'proud' : 'determined', arms: 'hammer', phase: (t * 1.6) % 1, turn: 0.4, flip: true });
      },
    },
    {
      id: '"neeche chhote chhote chhed": the holes in the bottom',
      a: Lw(4, 10), b: L(5), look: FOUNDL, hand: 0.5, aperture: 1.8,
      cam: (t) => ({ pos: move(t, Lw(4, 10), L(5), FO(0.75, 0.22, -0.7), FO(0.6, 0.25, -1.0), easeInOutSine), tgt: FO(0.0, 0.5, -1.9), fov: zoom(t, Lw(4, 10), L(5), 48, Lw(4, 13)) }),
      act: (t, f) => f.found(t, { holes: 1 }),
    },
    {
      id: '"Andar pighla hua loha daala": the ladle pours (dissolve)',
      a: L(5), b: Lw(5, 5), look: FOUNDL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 5), FO(3.4, 2.5, 1.0), FO(3.0, 2.45, 0.7), easeInOutSine), tgt: FO(0.0, 2.4, -1.0), fov: zoom(t, L(5), Lw(5, 5), 52, Lw(5, 4)) }),
      act: (t, f) => {
        f.found(t, { tilt: 1.15, pour: smoothstep(L(5), L(5) + 0.4, t) });
        f.put('hero', FO(-1.7, 0, 0.3), { face: 'excited', arms: 'hips', turn: 0.4, flip: true });
      },
    },
    {
      id: '"aur neeche se zor se hawa chhodi": the lever',
      a: Lw(5, 5), b: L(6), look: FOUNDL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(5, 5), L(6), FO(2.4, 1.55, 1.2), FO(2.55, 1.5, 0.75), easeOutCubic), tgt: FO(3.5, 1.3, -1.25), fov: zoom(t, Lw(5, 5), L(6), 48, Lw(5, 8)) }),
      act: (t, f) => {
        const k = easeOutCubic(remap(t, Lw(5, 8) - 0.1, Lw(5, 8) + 0.3));
        f.found(t, { lever: k, puffs: k * 2, flame: 0.15 * k });
        f.put('help', HELP, { face: t > Lw(5, 8) ? 'determined' : 'worried', arms: 'down', armsFrom: 'raise', armsK: k, turn: -0.45, lean: -0.06 * k });
      },
    },
    // ---------------- FIRE
    {
      id: '"Aur phir... aag ka phavvara phoot pada!"',
      a: L(6), b: L(7), look: FOUNDL, hand: 1.2, shutterMax: 0.3,
      cam: (t) => ({ pos: shake(move(t, L(6), L(7), FO(0.1, 1.0, 4.6), FO(0.1, 1.05, 3.9), easeInOutSine), t, Lw(6, 6), 0.08, 0.8), tgt: FO(0.0, 2.6, -1.9), fov: zoom(t, L(6), L(7), 60, Lw(6, 6)) }),
      act: (t, f) => {
        const k = easeOutCubic(remap(t, Lw(6, 6) - 0.15, Lw(6, 6) + 0.35));
        f.found(t, { flame: 0.2 + 3.0 * k, puffs: 2, sparks: k, sparkT: t - Lw(6, 6), lever: 1 });
        const sh = t > Lw(6, 6);
        f.put('hero', HERO, { face: sh ? 'shock' : 'worried', arms: sh ? 'up' : 'down', armsFrom: 'down', armsK: k, turn: 0.3, lean: -0.05 * k, flip: true });
        f.put('gent', GENT, { face: sh ? 'shock' : 'smirk', arms: sh ? 'flail' : 'cross', turn: -0.3, lean: -0.08 * k });
        f.put('lady', LADY, { face: sh ? 'scared' : 'suspicious', arms: sh ? 'up' : 'cross', turn: -0.4, flip: true });
      },
    },
    {
      id: '"Chingaariyan chhat tak udi": sparks to the roof',
      a: L(7), b: Lw(7, 4), look: FOUNDL, hand: 1.1,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 4), FO(1.9, 1.1, 1.6), FO(1.7, 1.0, 1.2), easeInOutSine), tgt: FO(0.0, 4.2, -1.9), fov: zoom(t, L(7), Lw(7, 4), 58, Lw(7, 1)) }),
      act: (t, f) => {
        f.found(t, { flame: 3.2, puffs: 2, sparks: 1, sparkT: t - Lw(6, 6), lever: 1 });
        f.put('stout', FO(0.9, 0, -0.2), { face: 'scared', arms: 'up', turn: -0.3, lean: -0.15 * ease3(t, L(7)), sweat: 2 });
      },
    },
    {
      id: '"Bees minute baad... saaf steel tha!": it pours',
      a: Lw(7, 4), b: L(8), look: FOUNDL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(7, 4), L(8), FO(1.55, 1.45, 2.1), FO(1.35, 1.4, 1.6), easeOutCubic), tgt: FO(-0.2, 1.05, -0.6), fov: zoom(t, Lw(7, 4), L(8), 52, Lw(7, 9)) }),
      act: (t, f) => {
        const tk = ease3(t, Lw(7, 4), 0.9);
        const fill = smoothstep(Lw(7, 4) + 0.8, L(8), t);
        f.found(t, { tilt: 1.75 * tk, flame: 0.3 * (1 - tk), pourOut: smoothstep(Lw(7, 4) + 0.7, Lw(7, 4) + 1.0, t), mould: fill });
        f.put('hero', FO(-1.45, 0, -0.15), { face: t > Lw(7, 9) ? 'excited' : 'surprised', arms: 'up', armsFrom: 'hips', armsK: ease3(t, Lw(7, 9) - 0.2), turn: 0.4, flip: true });
      },
    },
    // ---------------- ESCALATION: sold to ironmasters, it breaks
    {
      id: '"maalikon ko bech diya": the licence (dissolve)',
      a: L(8), b: L(9), look: FACTL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(8), L(9), FA(1.9, 1.62, 3.4), FA(2.0, 1.58, 2.8), easeInOutSine), tgt: FA(2.45, 1.25, -0.7), fov: zoom(t, L(8), L(9), 52, Lw(8, 9)) }),
      act: (t, f) => {
        f.fact(t, {});
        f.put('hero', FA(1.75, 0, -0.15), { face: 'happy', arms: 'paper', turn: 0.35, flip: true });
        f.put('iron1', FA(3.35, 0, -0.25), { face: t > Lw(8, 9) ? 'happy' : 'smug', arms: 'coin', turn: -0.35 });
        f.put('iron2', FA(2.6, 0, -1.9), { face: 'smirk', arms: 'cross', turn: -0.1 });
      },
    },
    {
      id: '"Par unke karkhanon mein": hammering the bar',
      a: L(9), b: Lw(9, 5), look: FACTL, hand: 0.9,
      cam: (t) => ({ pos: move(t, L(9), Lw(9, 5), FA(-1.6, 1.55, 2.6), FA(-1.4, 1.5, 2.0), easeOutCubic), tgt: FA(-0.3, 1.0, -1.3), fov: zoom(t, L(9), Lw(9, 5), 54) }),
      act: (t, f) => {
        f.fact(t, {});
        f.put('fw', FA(0.55, 0, -1.3), { face: 'determined', arms: 'hammer', phase: (t * 1.8) % 1, turn: -0.4 });
        f.put('iron1', FA(-1.0, 0, -1.7), { face: 'smug', arms: 'hips', turn: 0.3 });
      },
    },
    {
      id: '"kaanch ki tarah toot gaya": it shatters',
      a: Lw(9, 5), b: L(10), look: FACTL, hand: 1.0, shutterMax: 0.25,
      cam: (t) => ({ pos: shake(move(t, Lw(9, 5), L(10), FA(0.75, 1.05, 0.55), FA(0.7, 1.0, 0.3), easeOutCubic), t, Lw(9, 8), 0.05, 0.5), tgt: FA(-0.05, 0.8, -1.2), fov: zoom(t, Lw(9, 5), L(10), 50, Lw(9, 8)) }),
      act: (t, f) => {
        f.fact(t, { breakT: t - Lw(9, 8) });
        f.put('iron1', FA(-0.85, 0, -2.3), { face: t > Lw(9, 8) ? 'furious' : 'suspicious', arms: t > Lw(9, 8) ? 'flail' : 'cross', turn: 0.3, vein: t > Lw(9, 8) });
      },
    },
    // ---------------- the papers, "fraud"
    {
      id: '"Akhbaaron ne hamla bol diya": FRAUD! (dissolve)',
      a: L(10), b: Lw(10, 7), look: NEWSL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(10), Lw(10, 7), NW(0.55, 2.05, 0.6), NW(0.45, 1.95, 0.25), easeInOutSine), tgt: NW(0.2, 0.95, -1.3), fov: zoom(t, L(10), Lw(10, 7), 50, Lw(10, 4)) }),
      act: (t, f) => {
        f.news();
        f.put('ed', NW(-0.35, 0, -1.85), { face: t > Lw(10, 4) ? 'laugh' : 'smirk', arms: t > Lw(10, 4) ? 'point' : 'paper', turn: 0.2, shake: t > Lw(10, 4) ? 1.5 : 0 });
      },
    },
    {
      id: '"Log bole: Dhokebaaz hai ye!" (dissolve)',
      a: Lw(10, 7), b: L(11), look: FOUNDL, dissolve: true, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(10, 7), L(11), FO(1.7, 1.62, 2.7), FO(1.6, 1.6, 2.3), easeOutCubic), tgt: FO(0.2, 1.35, -0.3), fov: zoom(t, Lw(10, 7), L(11), 48, Lw(10, 9)) }),
      act: (t, f) => {
        f.found(t, {});
        f.put('gent', FO(0.55, 0, 0.1), { face: t > Lw(10, 9) ? 'laugh' : 'smirk', arms: 'point', armsFrom: 'paper', armsK: ease3(t, Lw(10, 9) - 0.2), turn: -0.35, talk: talkIn(t, Lw(10, 8), L(11)), flip: true });
        f.put('hero', FO(-0.75, 0, -0.9), { face: t > Lw(10, 9) ? 'sad' : 'worried', arms: 'down', turn: 0.3, tears: t > Lw(10, 10) ? 0.6 : 0, flip: true });
      },
    },
    // ---------------- TURN: his own works
    {
      id: '"saaf wala loha mangaaya": the cart (dissolve)',
      a: L(11), b: Lw(11, 7), look: WORKSL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 7), WK(4.5, 1.6, 6.5), WK(4.0, 1.6, 5.6), easeInOutSine), tgt: WK(0.2, 1.4, -1.5), fov: zoom(t, L(11), Lw(11, 7), 54, Lw(11, 2)) }),
      act: (t, f) => {
        const k = remap(t, L(11) - 0.3, Lw(11, 7) + 0.3);
        f.works(t, { cartX: lerp(-5.5, 0.6, easeOutCubic(k)), price: 0 });
        f.put('help', WK(lerp(-4.6, 1.5, easeOutCubic(k)), 0, 1.1), { face: 'happy', arms: 'down', walk: t * 1.6, turn: 0.4 });
      },
    },
    {
      id: '"khud apna karkhana khol diya": the gate, pull back',
      a: Lw(11, 7), b: L(12), look: WORKSL, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(11, 7), L(12), WK(0.2, 1.6, 2.2), WK(0.2, 2.4, 7.8), easeInOutSine), tgt: WK(0, lerp(1.4, 3.6, ease3(t, Lw(11, 7), 1.2)), -3), fov: lerp(46, 58, ease3(t, Lw(11, 7), 1.2)) }),
      act: (t, f) => {
        f.works(t, { cartX: 0.6, price: 0 });
        f.put('hero', WK(0, 0, -1.6), { face: t > Lw(11, 9) ? 'proud' : 'determined', arms: 'up', armsFrom: 'hips', armsK: ease3(t, Lw(11, 9) - 0.2), turn: 0 });
      },
    },
    {
      id: '"itna sasta steel becha": buyers',
      a: L(12), b: Lw(12, 6), look: WORKSL, hand: 0.9,
      cam: (t) => ({ pos: move(t, L(12), Lw(12, 6), WK(2.3, 1.55, 5.4), WK(2.4, 1.5, 4.8), easeOutCubic), tgt: WK(2.4, 1.1, 1.2), fov: zoom(t, L(12), Lw(12, 6), 52, Lw(12, 2)) }),
      act: (t, f) => {
        f.works(t, { cartX: 0.6, price: 0 });
        f.put('hero', WK(2.2, 0, 0.9), { face: 'happy', arms: 'point', turn: 0.3, flip: true });
        f.put('lady', WK(3.4, 0, 1.6), { face: 'happy', arms: 'coin', turn: -0.3 });
        f.put('oldw', WK(1.3, 0, 1.9), { face: t > Lw(12, 2) ? 'excited' : 'surprised', arms: 'coin', turn: 0.3 });
      },
    },
    {
      id: '"daam pachaas pound se sirf chaar pound": the price board',
      a: Lw(12, 6), b: L(13), look: WORKSL, hand: 0.7,
      cam: (t) => ({ pos: move(t, Lw(12, 6), L(13), WK(-2.0, 1.75, 4.6), WK(-2.05, 1.75, 4.0), easeInOutSine), tgt: WK(-2.25, 1.5, 0.6), fov: zoom(t, Lw(12, 6), L(13), 50, Lw(12, 11)) }),
      act: (t, f) => {
        f.works(t, { cartX: 0.6, price: t < Lw(12, 10) ? 0 : t < Lw(12, 11) ? 1 : 1 + ease3(t, Lw(12, 11), 0.35) });
        f.put('iron1', WK(-3.0, 0, 1.5), { face: t > Lw(12, 11) ? 'shock' : 'smug', arms: t > Lw(12, 11) ? 'up' : 'cross', turn: 0.35, sweat: t > Lw(12, 11) ? 2 : 0 });
      },
    },
    // ---------------- EXPLANATION
    {
      id: '"Hawa mein oxygen hoti hai": air in (dissolve)',
      a: L(13), b: Lw(13, 7), look: DIAGL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(13), Lw(13, 7), DG(0, 4.4, 13.5), DG(0.2, 4.3, 12.2), easeInOutSine), tgt: DG(0, 4.2, -1.4), fov: zoom(t, L(13), Lw(13, 7), 54, Lw(13, 4)) }),
      act: (t, f) => {
        f.diag(t, { air: remap(t, Lw(13, 2), Lw(13, 2) + 0.5), bubbles: t > Lw(13, 2) ? 1 : 0 });
        f.dlabel('air', t, Lw(13, 2));
        f.dlabel('oxygen', t, Lw(13, 4));
      },
    },
    {
      id: '"pighle lohe mein koyla chhupa": carbon',
      a: Lw(13, 7), b: L(14), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(13, 7), L(14), DG(-0.6, 4.6, 9.0), DG(-0.4, 4.6, 8.2), easeInOutSine), tgt: DG(0, 4.2, -1.4), fov: zoom(t, Lw(13, 7), L(14), 50, Lw(13, 11)) }),
      act: (t, f) => {
        f.diag(t, { air: 1, bubbles: 1, pulse: t > Lw(13, 11) ? t - Lw(13, 11) : -1 });
        f.dlabel('carbon', t, Lw(13, 11));
      },
    },
    {
      id: '"Oxygen koyle ko jalaati hai... garam hota hai": fire and heat',
      a: L(14), b: L(15), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(14), L(15), DG(0.3, 5.0, 12.0), DG(0.6, 5.4, 13.6), easeInOutSine), tgt: DG(0.6, 5.2, -1.4), fov: zoom(t, L(14), L(15), 56, Lw(14, 15)) }),
      act: (t, f) => {
        f.diag(t, { air: 1, bubbles: 1, burn: remap(t, Lw(14, 3) - 0.2, Lw(14, 7) + 0.6), heat: remap(t, Lw(14, 7), Lw(14, 7) + 0.5), thermo: smoothstep(Lw(14, 7), Lw(14, 16), t) });
        f.dlabel('fire', t, Lw(14, 3));
        f.dlabel('heat', t, Lw(14, 7));
        f.dlabel('hotter', t, Lw(14, 15));
      },
    },
    // ---------------- PUNCH
    {
      id: '"Jis thandi hawa pe sab hanse the..." (dissolve)',
      a: L(15), b: Lw(15, 7), look: FOUNDL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(15), Lw(15, 7), FO(0.2, 1.75, 5.4), FO(0.15, 1.72, 4.8), easeInOutSine), tgt: FO(0.1, 1.4, -0.3), fov: zoom(t, L(15), Lw(15, 7), 52, Lw(15, 5)) }),
      act: (t, f) => {
        f.found(t, { flame: 1.4, puffs: 2, sparks: 0.4, sparkT: t, lever: 1 });
        f.put('hero', HERO, { face: 'proud', arms: 'hips', turn: 0.3, flip: true });
        f.put('gent', GENT, { face: t > Lw(15, 5) ? 'embarrassed' : 'shock', arms: 'down', turn: -0.35 });
        f.put('stout', STOUT, { face: 'surprised', arms: 'down', turn: -0.4 });
        f.put('lady', LADY, { face: 'surprised', arms: 'down', turn: -0.4, flip: true });
      },
    },
    {
      id: '"aaj usi se railgaadi, pul aur imaaratein" (dissolve)',
      a: Lw(15, 7), b: LOOP, look: CITYL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(15, 7), LOOP, CT(12, 5.5, 13), CT(8, 7.5, 9), easeInOutSine), tgt: CT(-2, lerp(5.2, 10, ease3(t, Lw(15, 15) - 0.3, 1.0)), -10), fov: zoom(t, Lw(15, 7), LOOP, 56, Lw(15, 13)) }),
      act: (t, f) => {
        f.city(t, lerp(-6, 16, remap(t, Lw(15, 7), LOOP)));
        f.clab(t, Lw(15, 13));
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: FOUNDL, dissolve: true, hand: 0, cam: () => handheld(openCam(0), 0, 1.0), act: (t, f) => openAct(0, f) },
  ];
  joinAt(S, '"bahut dheere banta tha"', Lw(3, 4), 1.0);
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
type Who = 'hero' | 'help' | 'gent' | 'lady' | 'stout' | 'oldw' | 'iron1' | 'iron2' | 'fw' | 'ed';

// seeded spark directions
const SPK = Array.from({ length: 90 }, (_, i) => {
  const r = (k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  const a = r(1) * Math.PI * 2;
  const s = 0.6 + r(2) * 1.6;
  return { vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.7, vy: 4.2 + r(3) * 3.2, ph: r(4) };
});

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
  private lampF = [0, 0, 0, 0];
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
    this.world = buildWorld(s);
    // THE CAST: the bean look for everyone (FACES.md "THE STANDARD LOOK"), dressed for the 1850s. The hero in bright
    // blue with a top hat and mutton chops (not green: #13 was green); a worker in orange with an apron; a gentleman in
    // purple; a lady in pink with a bonnet; a stout worker in green; an old furnace man (bald, white beard); two
    // ironmasters; a factory hand in yellow; the editor in grey. No two alike.
    this.cast = {
      hero: new Actor({ bean: true, body: '#2f7fd8', shirt: '#f6f2ea', hat: 'tophat', hatColor: '#2a2026', hair: '#5a3a22', beard: 'mutton', height: 1.86, seed: 171 }),
      help: new Actor({ bean: true, body: '#f08a2a', shirt: '#f6f2ea', hat: 'flatcap', hatColor: '#4a3a2a', hair: '#3a2418', apron: '#8a5a32', beard: 'stubble', height: 1.66, seed: 172 }),
      gent: new Actor({ bean: true, body: '#9a4ab8', shirt: '#f6f2ea', hat: 'tophat', hatColor: '#4a4a56', hair: '#2a1a10', mustacheStyle: 'handlebar', belly: 0.7, waistcoat: true, height: 1.76, seed: 173 }),
      lady: new Actor({ bean: true, body: '#f0508a', shirt: '#f6f2ea', hat: 'bonnet', hatColor: '#f8e4a0', hair: '#7a4a22', dress: '#f0508a', earrings: '#e8c35a', blush: true, height: 1.6, seed: 174 }),
      stout: new Actor({ bean: true, body: '#3aaa5a', shirt: '#f6f2ea', hat: 'cap', hatColor: '#24402a', hair: '#4a3020', beard: 'full', belly: 0.95, height: 1.68, seed: 175 }),
      oldw: new Actor({ bean: true, body: '#e8b830', shirt: '#f6f2ea', hat: 'bald', hatColor: '#dcd8d0', hair: '#dcd8d0', beard: 'full', glasses: 'round', wrinkles: true, belly: 0.4, height: 1.66, seed: 176 }),
      iron1: new Actor({ bean: true, body: '#6a7a3a', shirt: '#f6f2ea', hat: 'bowler', hatColor: '#2a2a30', hair: '#3a2a20', mustacheStyle: 'walrus', belly: 1.0, waistcoat: true, height: 1.72, seed: 177 }),
      iron2: new Actor({ bean: true, body: '#3a5a9a', shirt: '#f6f2ea', hat: 'tophat', hatColor: '#6a6a74', hair: '#8a8a90', beard: 'goatee', wrinkles: true, height: 1.82, seed: 178 }),
      fw: new Actor({ bean: true, body: '#f4c830', shirt: '#f6f2ea', hat: 'beanie', hatColor: '#3a5ab0', hair: '#2a1a10', apron: '#7a5a3a', height: 1.7, seed: 179 }),
      ed: new Actor({ bean: true, body: '#7a7a86', shirt: '#f6f2ea', hat: 'visor', hatColor: '#3aa060', hair: '#2a1a10', mustacheStyle: 'handlebar', belly: 0.6, nametag: true, height: 1.7, seed: 180 }),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s);
  }

  put(who: Who, p: THREE.Vector3, pose: Pose & { flip?: boolean }, flip = false) {
    const a = this.cast[who];
    const { flip: f2, ...ps } = pose;
    a.place(p.x, p.y, p.z, this.core.camera, flip || !!f2);
    if (this.redraw) a.draw(this.alive(who, ps));
    this.placed.add(who);
  }

  /** The workshop: the converter's tilt, flame size, air puffs, sparks, the lever, the ladle's pour, the clock, the
   *  steel pouring out into the mould. */
  found(t: number, o: { tilt?: number; flame?: number; puffs?: number; sparks?: number; sparkT?: number; lever?: number; pour?: number; pourOut?: number; mould?: number; clock?: number; holes?: number }) {
    const w = this.world;
    this.lampF[0] = 1;
    const c = w.conv;
    c.rotation.set(o.tilt ?? 0, 0, 0);
    c.updateMatrixWorld(true);
    const fl = c.userData.flame as THREE.Group;
    const fk = o.flame ?? 0;
    fl.visible = fk > 0.01;
    const flick = 1 + 0.12 * Math.sin(t * 31) + 0.08 * Math.sin(t * 17 + 1);
    fl.scale.set(0.8 + 0.25 * Math.min(1, fk) + 0.05 * Math.sin(t * 23), Math.max(0.001, fk * flick), 0.8 + 0.25 * Math.min(1, fk));
    // the mouth's glow: brighter with the flame
    const mm = (c.userData.mouth as THREE.Mesh).material as THREE.MeshBasicMaterial;
    mm.color.set('#ffb040').multiplyScalar(1.2 + 0.4 * Math.min(1, fk));
    (c.userData.holes as THREE.Mesh[]).forEach((h) => (((h.material as THREE.MeshBasicMaterial).color.set('#ff9a30').multiplyScalar(0.6 + 0.8 * (o.holes ?? 0.5)))));
    // air puffs: rising along the pipe into the wind box
    const pk = o.puffs ?? 0;
    w.puffs.forEach((p, i) => {
      const ph = (t * 0.9 + i / w.puffs.length) % 1;
      p.visible = pk > 0 && i < w.puffs.length * Math.min(1, pk);
      const sp = pk > 1 ? 1.6 : 1;
      const u = (ph * sp) % 1;
      // along the pipe from the blower (x 4.2) to under the converter (x 0), then up into the bottom
      const x = u < 0.75 ? lerp(3.9, 0.15, u / 0.75) : lerp(0.15, 0.0, (u - 0.75) / 0.25);
      const y = u < 0.75 ? 0.35 + 0.05 * Math.sin(i * 3 + t * 6) : lerp(0.35, 0.5, (u - 0.75) / 0.25);
      p.position.set(x, y, -1.9 + 0.12 * Math.sin(i * 1.7 + t * 4));
      p.scale.setScalar(0.8 + 0.6 * Math.sin(Math.PI * u));
    });
    // sparks: from the mouth, thrown up and falling
    const sk = o.sparks ?? 0;
    const mouth = c.localToWorld(V(0, 1.3, 0)).sub(FOUND);
    w.sparks.forEach((p, i) => {
      const d = SPK[i];
      const life = 1.3;
      const tt = (((o.sparkT ?? t) / life + d.ph) % 1 + 1) % 1;
      const age = tt * life;
      p.visible = sk > 0.01 && i < w.sparks.length * sk && (o.sparkT ?? 0) >= -0.05;
      p.position.set(mouth.x + d.vx * age, mouth.y + d.vy * age - 4.9 * age * age * 0.9, mouth.z + d.vz * age);
      if (p.position.y < 0.05) p.visible = false;
    });
    // the lever
    w.lever.rotation.z = -1.0 * (o.lever ?? 0);
    // the ladle: pours into the tilted mouth
    const pr = o.pour ?? 0;
    w.ladle.position.set(0.0, 3.35, -0.35);
    w.ladle.rotation.set(-0.9 * pr, 0, 0);
    if (pr <= 0.01) {
      w.ladle.position.set(1.6, 2.6, -3.2);
      w.ladle.rotation.set(0, 0, 0);
    }
    w.stream.visible = false;
    if (pr > 0.01) {
      const a = V(0, 3.2, -0.15);
      const b = mouth.clone();
      this.streamAt(a, b);
    }
    if ((o.pourOut ?? 0) > 0.01) {
      const a = mouth.clone();
      const b = V(0, 0.36, -0.2);
      this.streamAt(a, b);
    }
    w.mouldFill.visible = (o.mould ?? 0) > 0.01;
    w.mouldFill.scale.set(1, Math.max(0.01, (o.mould ?? 0) * 10), 1);
    w.mouldFill.position.y = 0.35 + (o.mould ?? 0) * 0.1;
    const ck = o.clock ?? 0;
    w.clockHands[0].rotation.z = -ck * 0.6;
    w.clockHands[1].rotation.z = -ck * 7.2;
  }
  private streamAt(a: THREE.Vector3, b: THREE.Vector3) {
    const s = this.world.stream;
    s.visible = true;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    s.position.copy(mid);
    const d = b.clone().sub(a);
    s.scale.set(1, d.length(), 1);
    s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
  /** The ironmaster's works: the bar breaks breakT seconds after the blow. */
  fact(t: number, o: { breakT?: number }) {
    const w = this.world;
    this.lampF[1] = 1;
    const parts = w.bar.userData.parts as THREE.Mesh[];
    const bt = o.breakT ?? -1;
    parts.forEach((p, i) => {
      if (i < 2) {
        const sd = i ? 1 : -1;
        const k = bt > 0 ? easeOutCubic(Math.min(1, bt / 0.5)) : 0;
        p.position.set(sd * (0.18 + 0.25 * k), 0.12 * Math.sin(Math.PI * Math.min(1, bt / 0.5)) * (bt > 0 ? 1 : 0), 0);
        p.rotation.set(0, 0, sd * 0.5 * k);
      } else {
        p.visible = bt > 0 && bt < 1.2;
        const a = i * 2.1;
        const tt = Math.max(0, bt);
        p.position.set(Math.cos(a) * 0.9 * tt, 0.1 + 2.2 * tt - 4.9 * tt * tt, Math.sin(a) * 0.5 * tt);
        p.rotation.set(tt * 9 + i, tt * 7, 0);
      }
    });
  }
  news() {
    this.lampF[2] = 1;
  }
  /** His works: the cart along x, the price board's stage (0 old, 1 crossed, 2 the new price flipped up), smoke. */
  works(t: number, o: { cartX?: number; price?: number }) {
    const w = this.world;
    w.cart.position.set(o.cartX ?? 1.5, 0, 0.3);
    const pr = o.price ?? 0;
    w.price.cross.visible = pr >= 1;
    w.price.neu.visible = pr > 1;
    const k = clamp(pr - 1);
    w.price.neu.rotation.x = (1 - k) * -1.5;
    w.price.neu.scale.setScalar(0.4 + 0.6 * k);
    w.smoke.forEach((m, i) => {
      const ph = (t * 0.12 + i / w.smoke.length) % 1;
      const x = i % 2 ? 5 : -5;
      m.position.set(x + ph * 3.5, 12.6 + ph * 6, -10 + ph * 1.5);
      m.scale.setScalar(0.6 + ph * 2.4);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.6 * (1 - ph);
    });
    const f2 = w.conv2.userData.flame as THREE.Group;
    f2.visible = true;
    f2.scale.set(1, 1.6 + 0.2 * Math.sin(t * 19), 1);
  }
  /** The board: air arrows (air 0..1), bubbles rising, the carbon specks pulsing, burning (burn 0..1), heat, thermometer. */
  diag(t: number, o: { air?: number; bubbles?: number; pulse?: number; burn?: number; heat?: number; thermo?: number }) {
    const g = this.world.dg;
    this.lampF[3] = 0.5;
    const a = clamp(o.air ?? 0);
    g.airs.forEach((x) => {
      x.visible = a > 0.01;
      x.scale.set(Math.max(0.01, easeOutCubic(a)), 1, 1);
    });
    g.o2.forEach((b, i) => {
      const ph = (t * 0.35 + i / g.o2.length) % 1;
      b.visible = (o.bubbles ?? 0) > 0;
      b.position.set(-1.6 + (i % 5) * 0.8 + 0.15 * Math.sin(t * 3 + i), 4.6 - 1.9 + ph * 2.4, -1.28);
    });
    const burn = clamp(o.burn ?? 0);
    g.dots.forEach((d, i) => {
      const my = clamp(burn * 1.4 - (i / g.dots.length) * 0.4);
      const pul = (o.pulse ?? -1) >= 0 ? 1 + 0.35 * Math.max(0, Math.sin(((o.pulse ?? 0) * 7) - i * 0.4)) : 1;
      d.visible = my < 0.6;
      d.scale.setScalar(pul * (1 - my));
      const f = g.fires[i];
      f.visible = my > 0.05 && my < 0.98;
      f.scale.setScalar(0.6 + 1.2 * Math.sin(Math.PI * my) * (1 + 0.15 * Math.sin(t * 25 + i)));
    });
    const h = clamp(o.heat ?? 0);
    g.heat.forEach((x) => {
      x.visible = h > 0.01;
      x.scale.set(Math.max(0.01, easeOutCubic(h)), 1, 1);
    });
    const th = clamp(o.thermo ?? 0);
    g.thermo.scale.set(1, 0.4 + 3.2 * th, 1);
    g.thermo.position.y = 2.7 + (0.4 + 3.2 * th) / 2;
  }
  dlabel(name: string, t: number, t0: number) {
    const l = this.world.dlabels[name];
    const k = easeOutCubic(remap(t, t0, t0 + 0.45));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  /** Today: the train along the bridge. */
  city(t: number, x: number) {
    this.world.train.position.x = x;
  }
  clab(t: number, t0: number) {
    const l = this.world.clabel;
    const k = easeOutCubic(remap(t, t0, t0 + 0.5));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    this.found(t, {});
    this.fact(t, {});
    this.works(t, {});
    this.diag(t, {});
    for (const l of Object.values(w.dlabels)) l.visible = false;
    w.clabel.visible = false;
    this.city(t, -30);
    this.lampF = [0, 0, 0, 0];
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
    const lt = p.id.startsWith('loop') ? 0 : t; // the loop shot is the opening frame: its clouds, snow and blinks at t = 0
    this.curT = lt;
    this.rest(t);
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = lt; // the clouds drift
    this.setLook(p.look, cam);
    const su = this.snow.mat.uniforms;
    this.snow.points.visible = (p.snow ?? 0) > 0;
    su.uAmount.value = p.snow ?? 0;
    su.uTime.value = lt;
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
      g.warm = (g.warm ?? 0) + 0.09; // dabba round 1: v1 warmth +0.167 at +0.13; // rocket round 1: +0.036 on stills with the blue board at +0.09 // round 3: v2 warmth +0.047, theirs +0.07 to +0.13 // ulcer round 1: v1 warmth +0.241 (yellow lab, pink gut), was +0.09 // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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

