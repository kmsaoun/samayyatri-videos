// "Chaand Wali Rocket" (Sachchi Kahaani #10): a man lights a thin rocket in a snowy field and says it will reach the Moon;
// a big newspaper mocks him (a rocket can't push on empty space), his rockets crash and are banned, he dies; 24 years
// later men fly to the Moon and the paper says sorry; then the balloon, the rocket's gas and empty space. Built from
// the Choolhe Pe Rubber film (machinery unchanged).
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, MOON_SKY, World, RK, CAB, HOUSE, NEWS, DESERT, PAD, DIAG, SPACE, ROOF } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, FARMW, FARMS, NEWSL, NEWS69, DESL, DESD, PADL, DIAGL, SPACEL, ROOFL } from './looks';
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`rocket: no shot "${id}" with a shot after it to join`);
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
  if (!hit) throw new Error(`rocket: "${w}" (#${n}) is not in words.json: update W in film.ts`);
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


const LINES = [20, 3, 12, 13, 14, 15, 13, 14, 13, 14, 14, 14, 13, 17, 14, 13]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('rocket: LINES does not add up to words.json');
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
const Le = (i: number, k = 0) => WORDS[LS[i] + k].e;
const L = (i: number) => Lw(i, 0);
const W = { open: 0, end: WORDS[WORDS.length - 1].e + 1.0 }; // the loop dissolve starts after the last word
export const DURATION = W.end;
const LOOP = W.end - 0.9; // the loop shot: the last 0.9 s land on the opening frame

const snap = (t: number, t0: number, f0: number, f1: number, d = 0.22) => lerp(f0, f1, easeSnap(remap(t, t0, t0 + d)));
const g3 = (x: number, y: number, z: number) => V(x, y, z);
const talkIn = (t: number, a: number, b: number) => (t >= a - 0.05 && t <= b ? mouth(t) : 1);
const shake = (p: THREE.Vector3, t: number, t0: number, amp = 0.08, len = 0.45) => {
  const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / len);
  return p.clone().add(V(Math.sin(t * 71) * amp * k, Math.sin(t * 57 + 1) * amp * k, 0));
};
const FM = (x: number, y: number, z: number) => V(x, y, z); // the farm is at the origin
const NW = (x: number, y: number, z: number) => NEWS.clone().add(V(x, y, z));
const DS = (x: number, y: number, z: number) => DESERT.clone().add(V(x, y, z));
const PD = (x: number, y: number, z: number) => PAD.clone().add(V(x, y, z));
const DG = (x: number, y: number, z: number) => DIAG.clone().add(V(x, y, z));
const SP = (x: number, y: number, z: number) => SPACE.clone().add(V(x, y, z));
const RF = (x: number, y: number, z: number) => ROOF.clone().add(V(x, y, z));
void HOUSE;

const HERO_F = FM(0.05, 0, -2.0); // the hero beside the frame
const CROWD = [FM(-2.3, 0, -6.4), FM(-1.4, 0, -6.9), FM(-3.1, 0, -7.1)];
const PORCH = FM(-6.3, 0.45, -8.9); // the neighbour on the farmhouse porch
const ED_AT = NW(0.05, 0, -1.8); // the editor behind his desk
const PAPER = NW(3.0, 0.835, 0.3);
/** The rocket's flight, u 0..1: straight up out of the frame, over, down into the cabbages. */
function flight(u: number) {
  const p0 = RK.clone();
  const p1 = FM(2.2, 15, -5.5);
  const p2 = CAB.clone().add(V(-0.5, 0.15, 0.5));
  const k = 1 - u;
  return p0.clone().multiplyScalar(k * k).add(p1.clone().multiplyScalar(2 * k * u)).add(p2.clone().multiplyScalar(u * u));
}

/** The opening: the hero beside the thin rocket in the snow, the pole raised to light it. Used for the hook and the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 8), g3(-0.25, 1.6, 2.4), g3(-0.1, 1.62, 1.6), easeOutCubic), tgt: g3(0.6, 1.55, -2.3), fov: 52 });
const openAct = (t: number, f: Film) => {
  f.farm(t, { winter: true });
  f.put('hero', HERO_F, { face: 'determined', arms: 'torch', phase: lerp(0.4, 1, easeInOutSine(remap(t, 0, 1.6))), turn: 0.45 });
};

function shots(): Shot[] {
  const IGN = Lw(0, 10); // the flame catches on "rocket"
  const FLY0 = L(5) + 0.25; // the 1926 flight: up on "udi", down in the cabbages on "giri"
  const FLY1 = Lw(5, 14) + 0.1;
  const fu = (t: number) => clamp((t - FLY0) / (FLY1 - FLY0));
  const S1: Shot[] = [
    // ---------------- HOOK
    { id: 'hook: he lifts the burning pole to the thin rocket', a: W.open, b: Lw(0, 8), look: FARMW, hand: 1.1, snow: 0.35, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: the motor at the top catches fire',
      a: Lw(0, 8), b: Lw(0, 12), look: FARMW, hand: 0.6, snow: 0.35, aperture: 2,
      cam: (t) => ({ pos: move(t, Lw(0, 8), Lw(0, 12), g3(0.35, 2.3, 0.2), g3(0.45, 2.35, -0.3), easeInOutSine), tgt: g3(1.0, 2.35, -2.4), fov: snap(t, IGN, 50, 42) }),
      act: (t, f) => {
        f.farm(t, { winter: true, fire: remap(t, IGN, IGN + 0.3) * 0.7, puffs: t - IGN });
        f.put('hero', HERO_F, { face: 'determined', arms: 'torch', phase: 1, turn: 0.45 });
      },
    },
    {
      id: 'hook: the farmers stare from the fence',
      a: Lw(0, 12), b: Lw(0, 14), look: FARMW, hand: 1.0, snow: 0.35,
      cam: (t) => ({ pos: move(t, Lw(0, 12), Lw(0, 14), g3(-1.0, 1.5, -2.6), g3(-1.2, 1.48, -3.1), easeOutCubic), tgt: g3(-2.3, 1.25, -6.8), fov: 54 }),
      act: (t, f) => {
        f.farm(t, { winter: true, fire: 0.7 });
        f.put('f1', CROWD[0], { face: 'shock', arms: 'down', turn: 0.4 });
        f.put('f2', CROWD[1], { face: 'worried', arms: 'cross', turn: 0.2 });
        f.put('f3', CROWD[2], { face: 'shock', arms: 'cough', turn: 0.5 });
      },
    },
    {
      id: 'hook: "Ek din ye chaand tak jaayegi!"',
      a: Lw(0, 14), b: L(1), look: FARMW, aperture: 3, shutterMax: 0.25, snow: 0.35,
      cam: (t) => ({ pos: move(t, Lw(0, 14), L(1), g3(-0.1, 1.5, -0.15), g3(-0.05, 1.48, -0.45), easeInOutSine), tgt: g3(0.12, 1.3, -2.0), fov: lerp(50, 42, easeOutCubic(remap(t, Lw(0, 14), L(1)))) }), // round 2: a snap right after the cut counted twice
      act: (t, f) => {
        f.farm(t, { winter: true, fire: 0.7 });
        f.put('hero', HERO_F, { face: 'determined', arms: t > Lw(0, 16) ? 'raise' : 'point', turn: 0.2, talk: talkIn(t, Lw(0, 14), L(1)), flip: true });
      },
    },
    // ---------------- MOCKERY
    {
      id: '"Sab hans pade": the farmers laugh',
      a: L(1), b: L(2), look: FARMW, hand: 1.4, snow: 0.35,
      cam: (t) => ({ pos: move(t, L(1), L(2), g3(-0.5, 1.55, -1.6), g3(-0.6, 1.55, -2.3), easeOutCubic), tgt: g3(-2.2, 1.2, -6.9), fov: 54 }),
      act: (t, f) => {
        f.farm(t, { winter: true, fire: 0.7 });
        f.put('f1', CROWD[0], { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('f2', CROWD[1], { face: 'laugh', arms: 'point', turn: 0.4, shake: 2 });
        f.put('f3', CROWD[2], { face: 'laugh', arms: 'cough', turn: 0.5, shake: 2 });
      },
    },
    // ---------------- CONTEXT: a rocket pushes on the air?
    {
      id: '"Dekho, log maante the": the rocket pushing on the air (dissolve)',
      a: L(2), b: L(3), look: SPACEL, dissolve: true, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(2), L(3), SP(-2.6, 0.6, 3.6), SP(-2.2, 0.5, 2.6), easeInOutSine), tgt: SP(-0.7, 0.1, -2), fov: 50 }),
      act: (t, f) => {
        f.space(t, { rocket: SP(-0.6, -0.15 + 0.25 * remap(t, L(2), L(3)), -2), fire: 1, puffs: t - Lw(2, 6) });
        f.slabel('hawa', t, Lw(2, 6));
        f.slabel('dhakka', t, Lw(2, 8));
      },
    },
    {
      id: '"chaand ke raaste mein hawa hai hi nahi"',
      a: L(3), b: L(4), look: SPACEL, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(3), L(4), SP(-2.2, 1.0, 3.5), SP(-1.6, 1.6, 2.6), easeInOutSine), tgt: SP(1.6, 7.5, -14), fov: 56 }),
      act: (t, f) => {
        f.space(t, { rocket: SP(-0.6, 0.1, -2), fire: 1 });
        f.slabel('nahi', t, Lw(3, 5));
        f.slabel('q', t, Lw(3, 10));
      },
    },
    // ---------------- ESCALATION 1: the newspaper
    {
      id: '"Ek bade akhbaar ne likha": the editor types (dissolve)',
      a: L(4), b: Lw(4, 5), look: NEWSL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 5), NW(0.9, 1.55, 2.0), NW(0.7, 1.5, 1.3), easeInOutSine), tgt: NW(-0.1, 1.15, -1.6), fov: 48 }),
      act: (t, f) => {
        f.news(1920);
        f.put('ed', ED_AT, { face: 'smug', arms: 'grope', phase: t * 3, turn: -0.2 });
      },
    },
    {
      id: '"Is professor ko school ki padhaai bhi nahi aati!": the front page',
      a: Lw(4, 5), b: L(5), look: NEWSL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(4, 5), L(5), PAPER.clone().add(V(0.05, 1.95, 0.55)), PAPER.clone().add(V(0.02, 1.7, 0.4)), easeOutCubic), tgt: PAPER.clone().add(V(0, 0, -0.02)), fov: 46 }),
      act: (t, f) => {
        f.news(1920, 0);
        f.put('ed', ED_AT, { face: 'laugh', arms: 'belly', shake: 2, turn: -0.2 });
      },
    },
    // ---------------- ESCALATION 2: 2.5 seconds, into the cabbages
    {
      id: '"Jab uski rocket udi": it rises from the frame (dissolve)',
      a: L(5), b: Lw(5, 9), look: FARMW, dissolve: true, hand: 1.0, snow: 0.3,
      cam: (t) => {
        const p = flight(fu(t));
        return { pos: move(t, L(5), Lw(5, 9), g3(-2.6, 1.2, 3.6), g3(-2.4, 1.25, 3.0), easeInOutSine), tgt: g3(lerp(0.6, p.x, 0.85), lerp(1.8, p.y + 1.2, 0.85), lerp(-2.4, p.z, 0.85)), fov: 56 };
      },
      act: (t, f) => {
        f.farm(t, { winter: true, fire: 1, fly: fu(t), puffs: t - FLY0 });
        f.put('hero', HERO_F.clone().add(V(-1.0, 0, 0.6)), { face: t > Lw(5, 4) ? 'shock' : 'determined', arms: 'up', turn: 0.4 });
        f.put('f1', CROWD[0], { face: 'shock', arms: 'down', turn: 0.4 });
        f.put('f2', CROWD[1], { face: 'shock', arms: 'up', turn: 0.2 });
      },
    },
    {
      id: '"gobhi ke khet mein ja giri": the crash in the cabbages',
      a: Lw(5, 9), b: L(6), look: FARMW, hand: 0.7, snow: 0.3,
      cam: (t) => ({ pos: shake(move(t, Lw(5, 9), L(6), CAB.clone().add(V(-3.6, 2.3, 5.6)), CAB.clone().add(V(-3.3, 2.1, 4.9)), easeOutCubic), t, FLY1, 0.05), tgt: CAB.clone().add(V(-0.5, 0.4, 0.5)), fov: 48 }),
      act: (t, f) => f.farm(t, { winter: true, fire: t < FLY1 ? 1 : 0, fly: fu(t), crash: t - FLY1 }),
    },
    // ---------------- ESCALATION 3: 1929, the noise, the police
    {
      id: '"Phir ek rocket ne itna shor machaaya": the 1929 launch (dissolve)',
      a: L(6), b: Lw(6, 7), look: FARMS, dissolve: true, hand: 1.3,
      cam: (t) => ({ pos: shake(move(t, L(6), Lw(6, 7), g3(-2.2, 1.3, 4.0), g3(-2.0, 1.35, 3.2), easeInOutSine), t, Lw(6, 4), 0.06, 1.2), tgt: g3(0.8, 2.6, -2.4), fov: 56 }),
      act: (t, f) => {
        const u = clamp((t - Lw(6, 3)) / 2.2) * 0.35;
        f.farm(t, { winter: false, fire: t > Lw(6, 2) ? 1 : 0, fly: u, puffs: (t - Lw(6, 2)) * 0.8, bigPuffs: true });
        f.put('hero', HERO_F.clone().add(V(-1.0, 0, 0.6)), { face: 'determined', arms: 'up', turn: 0.4 });
      },
    },
    {
      id: '"padosiyon ne": the neighbour on her porch phones',
      a: Lw(6, 7), b: Lw(6, 10), look: FARMS, hand: 1.0,
      cam: (t) => ({ pos: move(t, Lw(6, 7), Lw(6, 10), PORCH.clone().add(V(0.8, 1.25, 2.6)), PORCH.clone().add(V(0.7, 1.2, 2.2)), easeOutCubic), tgt: PORCH.clone().add(V(0, 1.0, 0)), fov: 46 }),
      act: (t, f) => {
        f.farm(t, { winter: false });
        f.put('nb', PORCH, { face: 'angry', arms: 'phone', emanata: 0.8, turn: 0.3, talk: talkIn(t, Lw(6, 7), Lw(6, 10)) });
      },
    },
    {
      id: '"police bula li": the policeman marches in',
      a: Lw(6, 10), b: L(7), look: FARMS, hand: 1.0,
      cam: (t) => ({ pos: move(t, Lw(6, 10), L(7), g3(-0.5, 1.55, 2.2), g3(-0.5, 1.5, 1.6), easeOutCubic), tgt: g3(-0.5, 1.2, -2.6), fov: 56 }),
      act: (t, f) => {
        f.farm(t, { winter: false });
        const k = easeOutCubic(remap(t, Lw(6, 10), Lw(6, 10) + 0.6));
        f.put('cop', FM(lerp(-2.6, -1.1, k), 0, -2.9), { face: 'angry', arms: 'point', walk: k < 1 ? t * 1.6 : undefined, turn: 0.5 });
        f.put('hero', HERO_F.clone().add(V(0.2, 0, -0.4)), { face: 'worried', arms: 'shrug', turn: -0.4 });
      },
    },
    // ---------------- ESCALATION 4: the headline about missing the Moon
    {
      id: '"Akhbaaron ne mazaak udaaya": the 1929 front page',
      a: L(7), b: Lw(7, 7), look: NEWSL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 7), PAPER.clone().add(V(0.05, 1.95, 0.55)), PAPER.clone().add(V(0.02, 1.7, 0.4)), easeOutCubic), tgt: PAPER.clone().add(V(0, 0, -0.02)), fov: 46 }),
      act: (t, f) => f.news(1929, 1),
    },
    {
      id: '"chaand se dhaai lakh meel chook gayi!": they read it and laugh',
      a: Lw(7, 7), b: L(8), look: FARMS, hand: 1.2,
      cam: (t) => ({ pos: move(t, Lw(7, 7), L(8), g3(-1.4, 1.55, -0.2), g3(-1.45, 1.52, -0.8), easeOutCubic), tgt: g3(-1.5, 1.25, -4.0), fov: 52 }),
      act: (t, f) => {
        f.farm(t, { winter: false });
        f.put('f1', FM(-2.0, 0, -3.8), { face: 'laugh', arms: 'paper', shake: 2, turn: 0.3 });
        f.put('nb', FM(-1.1, 0, -4.1), { face: 'laugh', arms: 'belly', shake: 2, turn: -0.3 });
        f.put('hero', FM(0.4, 0, -6.2), { face: 'worried', arms: 'down', turn: -0.4 });
      },
    },
    // ---------------- ESCALATION 5: banned, off to the desert
    {
      id: '"rocket band karwa diye gaye": the policeman nails up the sign',
      a: L(8), b: Lw(8, 8), look: FARMS, hand: 0.9,
      cam: (t) => ({ pos: move(t, L(8), Lw(8, 8), g3(-1.3, 1.5, 2.2), g3(-1.35, 1.48, 1.5), easeInOutSine), tgt: g3(-1.4, 1.2, -3.2), fov: 56 }),
      act: (t, f) => {
        f.farm(t, { winter: false, ban: easeSnap(remap(t, Lw(8, 3), Lw(8, 3) + 0.35)) });
        f.put('cop', FM(-2.3, 0, -3.2), { face: 'angry', arms: 'knock', phase: t * 2.2, turn: 0.4 });
        f.put('hero', FM(-0.5, 0, -2.9), { face: 'worried', arms: 'down', turn: -0.4 });
      },
    },
    {
      id: '"toh woh registaan chala gaya": he walks into the desert (dissolve)',
      a: Lw(8, 8), b: L(9), look: DESL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, Lw(8, 8), L(9), DS(-0.6, 1.5, 6.2), DS(0.0, 1.5, 5.6), easeInOutSine), tgt: DS(0.1, 2.5, -3), fov: 58 }),
      act: (t, f) => {
        f.desert({});
        const k = remap(t, Lw(8, 8) - 0.3, L(9) + 1.2);
        f.put('hero', DS(lerp(-1.7, 1.0, k), 0, -0.4), { face: 'determined', arms: 'down', walk: t * 1.5, turn: 0.6 });
      },
    },
    {
      id: '"saalon tak wahan rocket banata raha": hammering at the bench',
      a: L(9), b: Lw(9, 6), look: DESL, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(9), Lw(9, 6), DS(-1.5, 1.6, 1.5), DS(-1.7, 1.55, 0.9), easeInOutSine), tgt: DS(-2.6, 1.2, -3.0), fov: 50 }),
      act: (t, f) => {
        f.desert({});
        f.put('hero', DS(-2.5, 0, -3.25), { face: 'determined', arms: 'knock', phase: t * 1.4, turn: 0.2 });
      },
    },
    {
      id: '"saboot dekhne se pehle hi mar gaya": the empty chair at dusk (dissolve)',
      a: Lw(9, 6), b: L(10), look: DESD, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(9, 6), L(10), DS(1.4, 1.1, 1.6), DS(1.1, 1.05, 0.9), easeInOutSine), tgt: DS(0.5, 1.7, -4.0), fov: 52 }),
      act: (_t, f) => f.desert({ dusk: true }),
    },
    // ---------------- TURN: 1969
    {
      id: '"Phir chaubees saal baad": the giant rocket on the pad (dissolve)',
      a: L(10), b: Lw(10, 6), look: PADL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(10), Lw(10, 6), PD(16, 3, 20), PD(12, 2.6, 13), easeInOutSine), tgt: PD(0, 12, -20), fov: 50 }),
      act: (t, f) => f.pad(t, { fire: remap(t, Lw(10, 4), Lw(10, 5)), rise: 0, clouds: t - Lw(10, 4) }),
    },
    {
      id: '"teen aadmiyon ko lekar": it lifts off',
      a: Lw(10, 6), b: Lw(10, 10), look: PADL, hand: 1.2,
      cam: (t) => {
        const r = f_rise(t - Lw(10, 6) + 1.0);
        return { pos: shake(PD(14, 2.2, 6), t, Lw(10, 6), 0.05, 2.5), tgt: PD(0, 9 + r * 0.8, -20), fov: 54 };
      },
      act: (t, f) => f.pad(t, { fire: 1, rise: f_rise(t - Lw(10, 6) + 1.0), clouds: t - Lw(10, 4) }),
    },
    {
      id: '"chaand ki taraf nikla": out in space towards the Moon',
      a: Lw(10, 10), b: L(11), look: SPACEL, hand: 0.5,
      cam: (t) => ({ pos: move(t, Lw(10, 10), L(11), SP(-2.0, 2.4, 4.0), SP(-1.6, 3.2, 3.0), easeInOutSine), tgt: SP(1.4, 6.5, -12), fov: 54 }),
      act: (t, f) => {
        const k = remap(t, Lw(10, 10), L(11) + 0.5);
        f.space(t, { rocket: SP(lerp(-0.6, 1.4, k), lerp(1.5, 5.5, k), lerp(-2, -9, k)), fire: 1, tilt: -0.3 });
      },
    },
    // ---------------- the apology
    {
      id: '"Aur agle hi din, usi akhbaar ne": the 1969 editor types, the launch on TV (dissolve)',
      a: L(11), b: Lw(11, 8), look: NEWS69, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 8), NW(0.9, 1.55, 2.2), NW(0.6, 1.5, 1.4), easeInOutSine), tgt: NW(-0.6, 1.15, -1.7), fov: 50 }),
      act: (t, f) => {
        f.news(1969);
        f.put('ed2', ED_AT, { face: 'worried', arms: 'grope', phase: t * 3, turn: -0.3 });
      },
    },
    {
      id: '"Humein apni galti ka afsos hai": the 1969 front page',
      a: Lw(11, 8), b: L(12), look: NEWS69, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(11, 8), L(12), PAPER.clone().add(V(0.05, 1.95, 0.55)), PAPER.clone().add(V(0.02, 1.7, 0.4)), easeOutCubic), tgt: PAPER.clone().add(V(0, 0, -0.02)), fov: 46 }),
      act: (t, f) => {
        f.news(1969, 2);
        f.put('ed2', ED_AT, { face: 'worried', arms: 'down', turn: -0.3 });
      },
    },
    // ---------------- EXPLANATION 1: the balloon
    {
      id: '"Dekho, gubbaara phulaakar chhodo" (dissolve)',
      a: L(12), b: L(13), look: DIAGL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(12), L(13), DG(-5.6, 3.0, 11.2), DG(-5.6, 2.9, 10.6), easeInOutSine), tgt: DG(-5.6, 2.8, 0), fov: 60 }),
      act: (t, f) => {
        const go = Lw(12, 4);
        f.diag(t, { inflate: easeOutCubic(remap(t, L(12) + 0.3, Lw(12, 3) + 0.2)), go: t - go, rocket: false });
        f.dlabel('hawaP', t, Lw(12, 5));
        f.dlabel('hawaArr', t, Lw(12, 5));
        f.dlabel('gubA', t, Lw(12, 9));
        f.dlabel('gubArr', t, Lw(12, 9));
      },
    },
    // ---------------- EXPLANATION 2: the rocket throws gas back
    {
      id: '"Rocket bhi jalti gas ko zor se peeche phenkta hai"',
      a: L(13), b: L(14), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(13), L(14), DG(5.5, 4.6, 11.0), DG(5.5, 4.9, 10.3), easeInOutSine), tgt: DG(5.5, 4.5, 0), fov: 58 }),
      act: (t, f) => {
        f.diag(t, { inflate: 1, go: 9, rocket: true, fire: remap(t, Lw(13, 2), Lw(13, 2) + 0.3), gas: t - Lw(13, 5), rise: easeInOutCubic(remap(t, Lw(13, 13), Lw(13, 16))) });
        f.dlabel('fuel', t, Lw(13, 0) + 0.2);
        f.dlabel('aag', t, Lw(13, 2));
        f.dlabel('gasP', t, Lw(13, 7));
        f.dlabel('gasArr', t, Lw(13, 7));
        f.dlabel('rocA', t, Lw(13, 14));
        f.dlabel('rocArr', t, Lw(13, 14));
      },
    },
    // ---------------- EXPLANATION 3: no air needed
    {
      id: '"Ismein hawa ki zaroorat hi nahi": empty space (dissolve)',
      a: L(14), b: L(15), look: SPACEL, dissolve: true, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(14), L(15), SP(-1.4, 5.0, -1.0), SP(-1.0, 5.8, -2.6), easeInOutSine), tgt: SP(1.0, 7.0, -10), fov: 54 }),
      act: (t, f) => {
        const k = remap(t, L(14), L(15) + 0.4);
        f.space(t, { rocket: SP(lerp(-0.2, 2.2, k), lerp(5.2, 8.4, k), lerp(-8.5, -10.5, k)), fire: 1, tilt: -0.5, gasTrail: t - L(14) });
        f.slabel('nahi2', t, Lw(14, 1)); // round 2: swapping the labels counted as a cut: both stay
        f.slabel('khaali', t, Lw(14, 8));
      },
    },
    // ---------------- PUNCH
    {
      id: '"Jis tareeke par akhbaar hansa tha": the old 1920 page (dissolve)',
      a: L(15), b: Lw(15, 6), look: NEWSL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(15), Lw(15, 6), PAPER.clone().add(V(0.3, 1.1, 0.75)), PAPER.clone().add(V(0.15, 1.45, 0.75)), easeInOutSine), tgt: PAPER.clone().add(V(0, 0, -0.05)), fov: 48 }),
      act: (t, f) => f.news(1920, 0),
    },
    {
      id: '"usi se aaj Chandrayaan chaand tak pahuncha": the family on the roof (dissolve)',
      a: Lw(15, 6), b: LOOP, look: ROOFL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(15, 6), LOOP, RF(0.3, 1.05, 3.9), RF(0.4, 0.95, 3.3), easeInOutSine), tgt: RF(0.5, 4.2, -8), fov: 62 }),
      act: (t, f) => {
        f.roof(remap(t, Lw(15, 6) - 0.4, LOOP + 0.3));
        f.rlab(t, Lw(15, 9));
        f.put('p1', RF(-0.55, 0, -0.5), { face: 'smirk', arms: 'down', turn: 0.4 });
        f.put('p2', RF(0.1, 0, -0.8), { face: 'shock', arms: 'cough', turn: 0.5 });
        f.put('k1', RF(0.85, 0, 0.1), { face: 'laugh', arms: 'raise', turn: 0.6, flip: true });
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: FARMW, dissolve: true, hand: 0, snow: 0.35, cam: () => handheld(openCam(0), 0, 1.1), act: (t, f) => openAct(0, f) },
  ];
  // the cut rate: shots inside one set become camera moves
  joinAt(S1, '"Dekho, log maante the"', L(3), 1.0);
  joinAt(S1, '"Ek bade akhbaar ne likha"', Lw(4, 5), 0.9);
  joinAt(S1, '"Jab uski rocket udi"', Lw(5, 9), 0.9);
  joinAt(S1, '"Aur agle hi din', Lw(11, 8), 0.9);
  joinAt(S1, '"Dekho, gubbaara', L(13), 1.0, 0.5);
  // round 1: v1 measured 33.5 cuts/min (theirs 5.5-28): four more cuts inside one set become camera moves
  joinAt(S1, '"padosiyon ne"', Lw(6, 10), 1.0, 0.8);
  joinAt(S1, '"chaand se dhaai lakh meel', L(8), 0.9);
  joinAt(S1, '"toh woh registaan', L(9), 1.0);
  joinAt(S1, '"Phir chaubees saal baad"', Lw(10, 6), 1.0);
  return S1;
}
/** The 1969 rocket's height above the pad, t seconds after it starts rising: slow, then faster. */
function f_rise(t: number) {
  return t <= 0 ? 0 : 1.2 * t * t;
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
type Who = 'hero' | 'f1' | 'f2' | 'f3' | 'ed' | 'nb' | 'cop' | 'ed2' | 'p1' | 'p2' | 'k1';
interface FarmState { winter: boolean; fire?: number; fly?: number; puffs?: number; bigPuffs?: boolean; crash?: number; ban?: number }
interface DiagState { inflate?: number; go?: number; rocket?: boolean; fire?: number; gas?: number; rise?: number }
interface SpaceState { rocket: THREE.Vector3; fire?: number; puffs?: number; tilt?: number; gasTrail?: number }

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
  private lampF = [0, 0, 0]; // per lamp: newsroom, the rocket's fire, the diagram fill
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
    // COSTUMES (Khaled, 7 Dec): dressed for 1920s New England, a 1920s and a 1969 newsroom, and an Indian rooftop
    // today, no two alike. The hero is a 1920s professor: a long plum overcoat (not the coral coat, not the last
    // episodes' teal or ochre), a grey felt fedora with a black band, a pale blue scarf, a mustache.
    this.cast = {
      hero: new Actor({ body: '#6a3d78', coat: '#6a3d78', shirt: '#ffffff', hat: 'fedora', hatColor: '#6a6a74', hatStripes: '#1e1a20', hair: '#4a3020', mustache: true, scarf: '#9ab0d0', height: 1.74, seed: 71 }),
      f1: new Actor({ body: '#3a6ab0', shirt: '#e8d8b0', hat: 'flatcap', hatColor: '#8a6a3a', hair: '#c9844a', belly: 0.5, height: 1.66, seed: 72 }),
      f2: new Actor({ body: '#8a6a3a', coat: '#8a6a3a', shirt: '#ffffff', hat: 'cap', hatColor: '#6a4a2a', hair: '#e8e8e8', mustache: true, height: 1.8, seed: 73 }),
      f3: new Actor({ body: '#e8a040', coat: '#e8a040', shirt: '#ffffff', hat: 'beanie', hatColor: '#f4f4f4', hatStripes: '#3aa0a0', hair: '#6a3a1a', blush: true, height: 1.55, seed: 74 }),
      ed: new Actor({ body: '#7a6a5a', shirt: '#ffffff', hat: 'visor', hatColor: '#3aa060', hair: '#2a1a10', mustache: true, waistcoat: true, belly: 0.7, height: 1.68, seed: 75 }),
      nb: new Actor({ body: '#f0a0b8', coat: '#f0a0b8', shirt: '#ffffff', hat: 'bun', hatColor: '#8a5a2a', hair: '#8a5a2a', apron: '#ffffff', blush: true, height: 1.58, seed: 76 }),
      cop: new Actor({ body: '#24305a', coat: '#24305a', shirt: '#d8d8e8', hat: 'cap', hatColor: '#1a2040', hair: '#1a1a1a', mustache: true, belly: 0.5, height: 1.84, seed: 77 }),
      ed2: new Actor({ body: '#e8e4d8', shirt: '#ffffff', hat: 'hair', hatColor: '#3a2a1a', hair: '#3a2a1a', scarf: '#3a6ab0', height: 1.72, seed: 78 }),
      p1: new Actor({ body: '#f4f0e8', coat: '#f4f0e8', shirt: '#f4f0e8', hat: 'hair', hatColor: '#1a1010', hair: '#1a1010', mustache: true, scarf: '#e8743a', height: 1.7, seed: 79 }),
      p2: new Actor({ body: '#2f9a8a', coat: '#2f9a8a', shirt: '#f0c83a', hat: 'bun', hatColor: '#1a1010', hair: '#1a1010', scarf: '#f0c83a', blush: true, height: 1.56, seed: 80 }),
      k1: new Actor({ body: '#f08a3a', shirt: '#ffffff', hat: 'hair', hatColor: '#2a1a10', hair: '#2a1a10', blush: true, height: 1.12, seed: 81 }),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s); // last: every mesh built so far gets its normal material for the ink pass
  }

  /** Place a character with its feet at p, facing the camera, in a Pose (engine/cast.ts); flip mirrors the drawing. */
  put(who: Who, p: THREE.Vector3, pose: Pose & { flip?: boolean }, flip = false) {
    const a = this.cast[who];
    const { flip: f2, ...ps } = pose;
    a.place(p.x, p.y, p.z, this.core.camera, flip || !!f2);
    if (this.redraw) a.draw(this.alive(who, ps));
    this.placed.add(who);
  }

  /** The farm: winter (snow) or summer (grass); the rocket's fire, flight (0..1), smoke, the crash in the cabbages, the ban sign. */
  farm(t: number, o: FarmState) {
    const w = this.world;
    w.ground.material = o.winter ? w.snowMat : w.grassMat;
    for (const m of w.winterOnly) m.visible = o.winter;
    const fire = clamp(o.fire ?? 0);
    w.flame.visible = fire > 0.01;
    w.flame.scale.set(fire, fire * (0.9 + 0.2 * Math.sin(t * 37)), fire);
    this.lampF[1] = fire;
    const fly = clamp(o.fly ?? 0);
    const big = o.bigPuffs ? 1.35 : 1;
    w.nell.scale.setScalar(o.winter ? 1 : 1.35);
    if (fly > 0) {
      const p = flight(fly);
      const q = flight(Math.min(1, fly + 0.01));
      const pr = flight(Math.max(0, fly - 0.01));
      w.nell.position.copy(p);
      const dir = q.sub(pr).normalize();
      w.nell.quaternion.setFromUnitVectors(V(0, 1, 0), dir.lengthSq() > 0 ? dir : V(0, 1, 0));
      (w.lamps[1].position as THREE.Vector3).copy(p).add(V(0, 2, 0.5));
    } else {
      w.nell.position.copy(RK);
      w.nell.quaternion.identity();
      (w.lamps[1].position as THREE.Vector3).copy(RK).add(V(0, 2.2, 0.4));
    }
    // smoke from the launch: puffs rise from the frame's foot and spread
    const pt = o.puffs ?? -1;
    w.puffs.forEach((m, i) => {
      const ph = remap(pt, i * 0.12, i * 0.12 + 1.6);
      m.visible = pt >= 0 && ph > 0 && ph < 1;
      const a = i * 2.39;
      m.position.copy(RK).add(V(Math.cos(a) * (0.2 + ph * 1.2) * big, 0.15 + ph * 0.6 + (i % 3) * 0.1, Math.sin(a) * (0.2 + ph * 0.9) * big));
      m.scale.setScalar((0.8 + ph * 3) * big);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.65 * (1 - ph);
    });
    // the crash: snow and leaves burst up where it lands; the rocket lies on its side
    const cr = o.crash ?? -1;
    if (cr >= 0) {
      const land = flight(1);
      w.nell.position.copy(land).add(V(0, 0.05, 0));
      w.nell.quaternion.setFromEuler(new THREE.Euler(0, 0.4, -1.35));
      w.puffs.forEach((m, i) => {
        const ph = remap(cr, i * 0.04, i * 0.04 + 1.0);
        m.visible = ph > 0 && ph < 1;
        const a = i * 2.39;
        m.position.copy(land).add(V(Math.cos(a) * ph * 1.0, 0.2 + Math.sin(Math.PI * ph) * (0.8 + (i % 3) * 0.3), Math.sin(a) * ph * 0.8));
        m.scale.setScalar(0.8 + ph * 2.2);
        (m.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - ph);
      });
      w.cabbages.forEach((c, i) => {
        const d = c.position.distanceTo(land);
        const k = d < 1.3 ? Math.max(0, Math.sin(Math.PI * clamp(cr * 1.6))) : 0;
        c.position.y = 0.4 * k;
        c.rotation.z = i % 2 ? 0.8 * k : -0.8 * k;
      });
    }
    const ban = clamp(o.ban ?? 0);
    w.banSign.visible = ban > 0.01;
    w.banSign.scale.set(1, Math.max(0.01, ban), 1);
  }
  /** The newsroom in 1920/1929 or 1969; page = which front page lies on the side table (-1 none). */
  news(year: number, page = -1) {
    const w = this.world;
    for (const o of w.room1969) o.visible = year === 1969;
    for (const o of w.room1920) o.visible = year !== 1969;
    w.papers.forEach((p, i) => (p.visible = i === page));
    this.lampF[0] = 1;
  }
  desert(o: { dusk?: boolean }) {
    const w = this.world;
    w.chairHat.visible = !!o.dusk;
    w.workRocket.visible = !o.dusk;
  }
  /** The 1969 pad: fire 0..1, rise (metres), clouds (seconds since ignition). */
  pad(t: number, o: { fire: number; rise: number; clouds: number }) {
    const w = this.world;
    const f = clamp(o.fire);
    w.saturn.position.set(0, 0.6 + o.rise, -20);
    w.bigFlame.forEach((m, i) => {
      m.visible = f > 0.01;
      m.scale.set(f, f * (0.9 + 0.15 * Math.sin(t * (29 + i * 7))) * (1 + Math.min(1.5, o.rise * 0.05)), f);
    });
    w.clouds.forEach((m, i) => {
      const ph = clamp((o.clouds - i * 0.05) / 3.5);
      m.visible = o.clouds > 0 && ph > 0;
      const a = (i / w.clouds.length) * Math.PI * 2 + (i % 3) * 0.3;
      const r = 2 + easeOutCubic(ph) * (5 + (i % 4) * 1.8);
      m.position.set(Math.cos(a) * r, 1.2 + easeOutCubic(ph) * (1.5 + (i % 5) * 0.9), -20 + Math.sin(a) * r * 0.7);
      m.scale.setScalar(1 + easeOutCubic(ph) * (2 + (i % 3) * 0.7));
    });
  }
  /** The board: the balloon blows up (inflate) and goes (go: seconds since release); the cross-section rocket fires. */
  diag(t: number, o: DiagState) {
    const w = this.world;
    this.lampF[2] = 0.5;
    const inf = clamp(o.inflate ?? 0);
    const go = o.go ?? -1;
    w.balloon.scale.setScalar(Math.max(0.05, 0.35 + 0.65 * inf) * (go > 0 ? Math.max(0.55, 1 - go * 0.25) : 1));
    w.balloon.position.set(-6 + (go > 0 ? easeOutCubic(clamp(go / 2.2)) * 2.2 : 0), 2.6 + (go > 0 ? Math.sin(go * 9) * 0.08 : 0), 0);
    w.airPuffs.forEach((m, i) => {
      const ph = ((go > 0 ? go : 0) * 1.4 + i / w.airPuffs.length) % 1;
      m.visible = go > 0 && go < 2.6;
      const nx = w.balloon.position.x - 1.3 * w.balloon.scale.x;
      m.position.set(nx - ph * 2.2, 2.6 + Math.sin(i * 2.1) * 0.2 * ph, 0.3);
      m.scale.setScalar(0.6 + ph * 1.2);
    });
    w.xrocket.visible = true;
    const fire = clamp(o.fire ?? 0);
    w.xflame.visible = fire > 0.01;
    w.xflame.scale.set(fire, fire * (0.9 + 0.15 * Math.sin(t * 31)), fire);
    const rise = clamp(o.rise ?? 0) * 1.3;
    w.xrocket.position.set(6, 2.5 + rise, 0);
    const g = o.gas ?? -1;
    w.gasBalls.forEach((m, i) => {
      const ph = ((g > 0 ? g : 0) * 1.1 + i / w.gasBalls.length) % 1;
      m.visible = g > 0;
      m.position.set(6 + Math.sin(i * 2.7) * 0.35 * ph, 2.5 + rise - 0.9 - ph * 2.6, 0.25);
      m.scale.setScalar(0.7 + ph);
    });
  }
  dlabel(name: string, t: number, t0: number) {
    const l = this.world.dlabels[name];
    const k = easeOutCubic(remap(t, t0, t0 + 0.55)); // round 1: a 0.3 s snap counted as 3 cuts on the plain board
    l.visible = k > 0.01;
    if (name.endsWith('Arr')) l.scale.set(Math.max(0.01, k), 1, 1);
    else l.scale.setScalar(Math.max(0.01, k));
  }
  /** Space: the small rocket where it is, its flame, exhaust puffs pushing down on the air. */
  space(t: number, o: SpaceState) {
    const w = this.world;
    w.srocket.position.copy(o.rocket).sub(SPACE).add(SPACE.clone().sub(SPACE));
    w.srocket.position.copy(o.rocket.clone().sub(SPACE));
    w.srocket.rotation.set(0, 0, o.tilt ?? 0);
    const f = clamp(o.fire ?? 0);
    w.sflame.visible = f > 0.01;
    w.sflame.scale.set(f, f * (0.9 + 0.2 * Math.sin(t * 33)), f);
    const pt = o.puffs ?? o.gasTrail ?? -1;
    const tail = o.rocket.clone().sub(SPACE).add(V(Math.sin(o.tilt ?? 0) * 0.5, -0.5 * Math.cos(o.tilt ?? 0), 0));
    w.spuffs.forEach((m, i) => {
      const ph = ((pt > 0 ? pt : 0) * 0.9 + i / w.spuffs.length) % 1;
      m.visible = pt > 0;
      const a = i * 2.39;
      m.position.copy(tail).add(V(Math.cos(a) * ph * 0.5 + Math.sin(o.tilt ?? 0) * ph * 1.2, -ph * 1.2, Math.sin(a) * ph * 0.4));
      m.scale.setScalar(0.5 + ph * 1.8);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.8 * (1 - ph);
    });
  }
  slabel(name: string, t: number, t0: number) {
    const l = this.world.slabels[name];
    const k = easeSnap(remap(t, t0, t0 + 0.3));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  /** The rooftop: the rocket's trail grows up the sky (u 0..1). */
  roof(u: number) {
    const w = this.world;
    const k = clamp(u);
    const curve = w.trail.userData.curve as THREE.CatmullRomCurve3;
    const n = (w.trail.geometry as THREE.BufferGeometry).index!.count;
    w.trail.geometry.setDrawRange(0, Math.max(6, Math.floor((n * Math.max(0.05, k)) / 6) * 6));
    w.trailHead.position.copy(curve.getPoint(Math.max(0.05, k)));
  }
  rlab(t: number, t0: number) {
    const l = this.world.rlabel;
    const k = easeSnap(remap(t, t0, t0 + 0.3));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    this.lampF = [0, 0, 0];
    this.farm(t, { winter: true });
    for (const c of w.cabbages) {
      c.position.y = 0;
      c.rotation.z = 0;
    }
    this.news(1920);
    this.desert({});
    this.pad(t, { fire: 0, rise: 0, clouds: -1 });
    this.diag(t, {});
    this.lampF[2] = 0;
    this.space(t, { rocket: SP(-0.6, -0.2, -2) });
    for (const l of Object.values(w.dlabels)) l.visible = false;
    for (const l of Object.values(w.slabels)) l.visible = false;
    this.roof(1);
    w.rlabel.visible = false;
    this.lampF[1] = 0;
    this.lampF[0] = 0;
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
      g.warm = (g.warm ?? 0) + 0.13; // rocket round 1: +0.036 on stills with the blue board at +0.09 // round 3: v2 warmth +0.047, theirs +0.07 to +0.13 // ulcer round 1: v1 warmth +0.241 (yellow lab, pink gut), was +0.09 // lift round 3: v1 measured +0.015 // round 14: v3 measured +0.039 // round 8: v2 warmth -0.001, theirs +0.07 to +0.13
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
