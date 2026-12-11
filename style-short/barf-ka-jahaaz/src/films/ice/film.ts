// "Barf Ka Jahaaz" (Sachchi Kahaani #11): a young man loads a whole ship with lake ice and says it will sell in hot
// countries; a paper jokes the deal will slip; the ice melts on a hot island, he loses his money, is called mad and
// jailed for debt; he keeps cutting ice and trying ways to stop it melting; 27 years later his ice ship reaches Calcutta
// with the ice still there; then the blocks packed like bricks, the sawdust round them, the heat held off. Built from
// the Chaand Wali Rocket film (machinery unchanged).
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, World, DOCK, LAKE, NEWS, TROP, JAIL, SEA, GHAT, DIAG } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, DOCKL, LAKEL, NEWSL, TROPL, JAILL, SEAL, GHATL, DIAGL } from './looks';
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


const LINES = [17, 3, 15, 14, 14, 11, 13, 18, 14, 9, 13, 9, 16, 16, 14, 16]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('ice: LINES does not add up to words.json');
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
};const DK = (x: number, y: number, z: number) => DOCK.clone().add(V(x, y, z));
const LK = (x: number, y: number, z: number) => LAKE.clone().add(V(x, y, z));
const NW = (x: number, y: number, z: number) => NEWS.clone().add(V(x, y, z));
const TP = (x: number, y: number, z: number) => TROP.clone().add(V(x, y, z));
const JL = (x: number, y: number, z: number) => JAIL.clone().add(V(x, y, z));
const SE = (x: number, y: number, z: number) => SEA.clone().add(V(x, y, z));
const GH = (x: number, y: number, z: number) => GHAT.clone().add(V(x, y, z));
const DG = (x: number, y: number, z: number) => DIAG.clone().add(V(x, y, z));
void g3;
void snap;

const HERO_D = DK(0.35, 0, 0.7); // the hero on the wharf beside the ice stack
const CROWD = [DK(-3.0, 0, 1.3), DK(-4.0, 0, 0.6), DK(-2.2, 0, 0.3)];
const ED_AT = NW(0.05, 0, -1.8);
const PAPER = NW(3.0, 0.835, 0.3);
const HATCH_G = GH(1.7, 0.05, -8.5); // the moored brig's hatch at the ghat
const CAL = [GH(-0.9, 0, 0.9), GH(0.0, 0, 1.5), GH(0.8, 0, 1.0), GH(1.7, 0, 1.6)];

/** The opening: the hero on the snowy wharf beside the ice, the derrick swinging a block over the brig. Hook and loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 5), DK(1.0, 1.7, 4.3), DK(0.9, 1.68, 3.7), easeOutCubic), tgt: DK(-0.4, 1.65, -4.0), fov: 54 });
const openAct = (t: number, f: Film) => {
  f.dock(t, { hook: 0.1 + 0.25 * remap(t, 0, Lw(0, 5)) });
  f.put('hero', HERO_D, { face: 'determined', arms: 'point', turn: -0.35, flip: true });
};

function shots(): Shot[] {
  const S1: Shot[] = [
    // ---------------- HOOK
    { id: 'hook: the hero on the wharf, the derrick swings a block of ice', a: W.open, b: Lw(0, 5), look: DOCKL, hand: 1.1, snow: 0.3, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: the block goes down into a hold full of ice',
      a: Lw(0, 5), b: Lw(0, 9), look: DOCKL, hand: 0.7, snow: 0.3,
      cam: (t) => ({ pos: move(t, Lw(0, 5), Lw(0, 9), DK(2.6, 4.6, -3.6), DK(2.2, 4.0, -4.4), easeInOutSine), tgt: DK(0.3, 1.2, -7.5), fov: 48 }),
      act: (t, f) => f.dock(t, { hook: 0.35 + 0.65 * easeInOutSine(remap(t, Lw(0, 5), Lw(0, 9))) }),
    },
    {
      id: 'hook: the dockers stare',
      a: Lw(0, 9), b: Lw(0, 11), look: DOCKL, hand: 1.0, snow: 0.3,
      cam: (t) => ({ pos: move(t, Lw(0, 9), Lw(0, 11), DK(-0.6, 1.55, 4.6), DK(-0.9, 1.5, 4.0), easeOutCubic), tgt: DK(-3.0, 1.2, 0.8), fov: 52 }),
      act: (t, f) => {
        f.dock(t, { hook: 1 });
        f.put('s1', CROWD[0], { face: 'shock', arms: 'down', turn: 0.4 });
        f.put('s2', CROWD[1], { face: 'worried', arms: 'cross', turn: 0.3 });
        f.put('s3', CROWD[2], { face: 'shock', arms: 'cough', turn: 0.5 });
      },
    },
    {
      id: 'hook: "Ye barf garam deshon mein bikegi!"',
      a: Lw(0, 11), b: L(1), look: DOCKL, aperture: 3, shutterMax: 0.25, snow: 0.3,
      cam: (t) => ({ pos: move(t, Lw(0, 11), L(1), DK(0.45, 1.6, 3.4), DK(0.42, 1.57, 2.9), easeInOutSine), tgt: DK(0.35, 1.32, 0.7), fov: lerp(50, 42, easeOutCubic(remap(t, Lw(0, 11), L(1)))) }),
      act: (t, f) => {
        f.dock(t, { hook: 1 });
        f.put('hero', HERO_D, { face: 'determined', arms: t > Lw(0, 13) ? 'raise' : 'point', turn: 0.15, talk: talkIn(t, Lw(0, 11), L(1)) });
      },
    },
    // ---------------- MOCKERY
    {
      id: '"Sab hans pade": the dockers laugh',
      a: L(1), b: L(2), look: DOCKL, hand: 1.4, snow: 0.3,
      cam: (t) => ({ pos: move(t, L(1), L(2), DK(-1.0, 1.55, 3.9), DK(-1.3, 1.5, 3.2), easeOutCubic), tgt: DK(-3.0, 1.2, 0.8), fov: 52 }),
      act: (t, f) => {
        f.dock(t, { hook: 1 });
        f.put('s1', CROWD[0], { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('s2', CROWD[1], { face: 'laugh', arms: 'point', turn: 0.4, shake: 2 });
        f.put('s3', CROWD[2], { face: 'laugh', arms: 'cough', turn: 0.5, shake: 2 });
      },
    },
    // ---------------- CONTEXT: ice only froze on lakes in winter
    {
      id: '"Dekho, us zamaane mein fridge nahi tha": the frozen lake (dissolve)',
      a: L(2), b: L(3), look: LAKEL, dissolve: true, hand: 0.6, snow: 0.25,
      cam: (t) => ({ pos: move(t, L(2), L(3), LK(4.0, 4.2, 7.5), LK(3.0, 2.4, 3.6), easeInOutSine), tgt: LK(0.5, 0.6, -6), fov: 56 }),
      act: (t, f) => {
        f.lake({ cut: 0 });
        f.put('s2', LK(-1.0, 0, -4.2), { face: 'neutral', arms: 'hammer', phase: t * 1.4, turn: 0.4 });
      },
    },
    // ---------------- ESCALATION 1: the newspaper
    {
      id: '"Ek akhbaar ne likha": the editor writes with a quill (dissolve)',
      a: L(3), b: Lw(3, 4), look: NEWSL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(3), Lw(3, 4), NW(0.9, 1.55, 2.0), NW(0.7, 1.5, 1.3), easeInOutSine), tgt: NW(-0.1, 1.15, -1.6), fov: 48 }),
      act: (t, f) => f.put('ed', ED_AT, { face: 'smug', arms: 'grope', phase: t * 3, turn: -0.2 }),
    },
    {
      id: '"Ye mazaak nahi hai... sauda zaroor phisal jaayega!": the front page',
      a: Lw(3, 4), b: L(4), look: NEWSL, hand: 0.4,
      cam: (t) => ({ pos: move(t, Lw(3, 4), L(4), PAPER.clone().add(V(0.05, 1.95, 0.55)), PAPER.clone().add(V(0.02, 1.7, 0.4)), easeOutCubic), tgt: PAPER.clone().add(V(0, 0, -0.02)), fov: 46 }),
      act: (_t, f) => f.put('ed', ED_AT, { face: 'laugh', arms: 'belly', shake: 2, turn: -0.2 }),
    },
    // ---------------- ESCALATION 2: the hot island
    {
      id: '"Jahaaz garam desh pahuncha": the brig at the palm quay (dissolve)',
      a: L(4), b: Lw(4, 4), look: TROPL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 4), TP(3.6, 2.2, 6.2), TP(2.8, 1.9, 4.8), easeInOutSine), tgt: TP(0.0, 1.5, -4), fov: 56 }),
      act: (t, f) => {
        f.trop(t, { melt: 0 });
        f.put('hero', TP(1.8, 0, 0.6), { face: 'determined', arms: 'raise', turn: -0.3 });
        f.put('m1', TP(-1.7, 0, 0.9), { face: 'neutral', arms: 'down', turn: 0.3 });
        f.put('m2', TP(-0.6, 0, 1.5), { face: 'neutral', arms: 'hips', turn: 0.2 });
      },
    },
    {
      id: '"par wahan barf rakhne ki koi jagah hi nahi thi": the islanders shrug',
      a: Lw(4, 4), b: L(5), look: TROPL, hand: 0.9,
      cam: (t) => ({ pos: move(t, Lw(4, 4), L(5), TP(-0.6, 1.55, 4.4), TP(-0.7, 1.5, 3.7), easeOutCubic), tgt: TP(-1.0, 1.15, 0.6), fov: 50 }),
      act: (t, f) => {
        f.trop(t, { melt: 0.15 * remap(t, Lw(4, 4), L(5)) });
        f.put('m1', TP(-1.7, 0, 0.9), { face: 'worried', arms: 'shrug', turn: 0.3 });
        f.put('m2', TP(-0.6, 0, 1.5), { face: 'shock', arms: 'shrug', turn: -0.2 });
      },
    },
    {
      id: '"Zyaadatar barf paani ban gayi": the blocks melt into puddles',
      a: L(5), b: Lw(5, 5), look: TROPL, hand: 0.5,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 5), TP(0.2, 1.1, 2.8), TP(0.1, 0.9, 2.2), easeInOutSine), tgt: TP(0.0, 0.2, -0.3), fov: 48 }),
      act: (t, f) => f.trop(t, { melt: 0.15 + 0.75 * easeInOutSine(remap(t, L(5), Lw(5, 5))) }),
    },
    {
      id: '"aur uska bahut paisa doob gaya": the hero, empty-handed',
      a: Lw(5, 5), b: L(6), look: TROPL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(5, 5), L(6), TP(1.9, 1.55, 3.4), TP(1.85, 1.52, 2.8), easeOutCubic), tgt: TP(1.8, 1.25, 0.6), fov: 48 }),
      act: (t, f) => {
        f.trop(t, { melt: 0.95 });
        f.put('hero', TP(1.8, 0, 0.6), { face: 'worried', arms: 'shrug', turn: -0.2 });
      },
    },
    // ---------------- ESCALATION 3: "paagal", debt, jail
    {
      id: '"Log use paagal bulaane lage": the wharf points at him (dissolve)',
      a: L(6), b: Lw(6, 5), look: DOCKL, dissolve: true, hand: 1.2, snow: 0.3,
      cam: (t) => ({ pos: move(t, L(6), Lw(6, 5), DK(1.6, 1.6, 5.4), DK(1.4, 1.58, 5.0), easeOutCubic), tgt: DK(-2.8, 1.2, 0.8), fov: 52 }),
      act: (t, f) => {
        f.dock(t, { hook: 1 });
        f.put('hero', DK(-0.2, 0, 2.9), { face: 'worried', arms: 'down', turn: -0.6, flip: true });
        f.put('s1', CROWD[0], { face: 'laugh', arms: 'point', shake: 2, turn: 0.4 });
        f.put('s2', CROWD[1], { face: 'laugh', arms: 'belly', shake: 2, turn: 0.4 });
        f.put('s3', CROWD[2], { face: 'smirk', arms: 'point', turn: 0.5 });
      },
    },
    {
      id: '"karz itna badha ki use jail jaana pada": behind bars (dissolve)',
      a: Lw(6, 5), b: L(7), look: JAILL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(6, 5), L(7), JL(-0.6, 1.6, 6.2), JL(-0.5, 1.55, 5.4), easeInOutSine), tgt: JL(0.4, 1.15, 0.4), fov: 50 }),
      act: (t, f) => {
        f.jail();
        f.put('hero', JL(-0.2, 0, -0.5), { face: 'worried', arms: 'down', turn: 0.2 });
        f.put('jl', JL(0.5, 0, 1.6), { face: 'smug', arms: 'lantern', lanternLit: true, turn: -0.4 });
      },
    },
    // ---------------- ESCALATION 4: he keeps at it, winter after winter
    {
      id: '"Phir bhi har sardi woh jheel par barf kaatta raha": cutting ice (dissolve)',
      a: L(7), b: Lw(7, 10), look: LAKEL, dissolve: true, hand: 0.8, snow: 0.3,
      cam: (t) => ({ pos: move(t, L(7), Lw(7, 10), LK(2.2, 1.5, 1.6), LK(1.8, 1.45, 0.9), easeInOutSine), tgt: LK(0.4, 0.95, -2.8), fov: 52 }),
      act: (t, f) => {
        f.lake({ cut: remap(t, Lw(7, 7), Lw(7, 9)) });
        f.put('hero', LK(0.2, 0, -2.4), { face: 'determined', arms: 'hammer', phase: t * 1.6, turn: 0.3, breath: t });
      },
    },
    {
      id: '"aur pighalne se rokne ke tareeke dhoondhta raha": sawdust at the ice house',
      a: Lw(7, 10), b: L(8), look: LAKEL, hand: 0.8, snow: 0.3,
      cam: (t) => ({ pos: move(t, Lw(7, 10), L(8), LK(-3.6, 1.6, 4.4), LK(-4.0, 1.55, 3.6), easeInOutSine), tgt: LK(-6.0, 1.3, -1.4), fov: 52 }),
      act: (t, f) => {
        f.lake({ cut: 1 });
        f.put('hero', LK(-4.9, 0, 0.6), { face: 'determined', arms: 'stir', phase: t * 1.2, turn: -0.4, flip: true, breath: t });
      },
    },
    // ---------------- TURN: 27 years later, Calcutta
    {
      id: '"Phir sattaais saal baad": older, the derrick loads ice again (dissolve)',
      a: L(8), b: Lw(8, 9), look: DOCKL, dissolve: true, hand: 0.9, snow: 0.3,
      cam: (t) => ({ pos: move(t, L(8), Lw(8, 9), DK(1.6, 1.8, 5.6), DK(1.2, 1.9, 4.6), easeInOutSine), tgt: DK(-0.2, 1.9, -4.0), fov: 54 }),
      act: (t, f) => {
        f.dock(t, { hook: 0.2 + 0.8 * remap(t, L(8), Lw(8, 9)) });
        f.put('old', HERO_D, { face: 'smirk', arms: 'point', turn: -0.35, flip: true });
      },
    },
    {
      id: '"aadhi duniya door bheja... Calcutta!": the brig at sea, then the sun (dissolve)',
      a: Lw(8, 9), b: L(10), look: SEAL, dissolve: true, hand: 0.7,
      cam: (t) => {
        const k = remap(t, Lw(8, 9), L(10));
        return { pos: move(t, Lw(8, 9), L(10), SE(-12, 2.4, 9), SE(-7, 1.6, 12), easeInOutSine), tgt: SE(lerp(0, 3, easeInOutSine(k)), lerp(6, 10, easeInOutSine(k)), -12), fov: 58 };
      },
      act: (t, f) => {
        f.sea(t, { heat: remap(t, Lw(9, 4), Lw(9, 8)) });
        f.slabel('calc', t, Lw(8, 13));
        f.slabel('mahine', t, Lw(9, 1));
        f.slabel('garmi', t, Lw(9, 8));
      },
    },
    // ---------------- the Calcutta ghat
    {
      id: '"Calcutta mein log bole: Ye zaroor koi mazaak hai" (dissolve)',
      a: L(10), b: L(11), look: GHATL, dissolve: true, hand: 1.0,
      cam: (t) => ({ pos: move(t, L(10), L(11), GH(0.0, 1.7, 7.6), GH(0.1, 1.65, 6.8), easeOutCubic), tgt: GH(0.4, 1.3, -1.0), fov: 54 }),
      act: (t, f) => {
        f.ghat({ lid: 0 });
        f.put('c1', CAL[0], { face: 'laugh', arms: 'point', turn: 0.4, talk: talkIn(t, Lw(10, 4), L(11)) });
        f.put('c2', CAL[1], { face: 'smirk', arms: 'cross', turn: 0.2 });
        f.put('k1', CAL[2], { face: 'neutral', arms: 'down', turn: -0.2 });
        f.put('c3', CAL[3], { face: 'smug', arms: 'hips', turn: -0.4 });
      },
    },
    {
      id: '"Par jab jahaaz khula... andar chamakti hui barf": the hatch opens on glowing ice',
      a: L(11), b: Lw(11, 5), look: GHATL, hand: 0.6, aperture: 1.5,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 5), HATCH_G.clone().add(V(0.6, 3.2, 3.4)), HATCH_G.clone().add(V(0.3, 2.6, 2.4)), easeInOutSine), tgt: HATCH_G.clone().add(V(0, 0, 0)), fov: 46 }),
      act: (t, f) => f.ghat({ lid: easeOutCubic(remap(t, Lw(11, 2), Lw(11, 4))) }),
    },
    {
      id: '"chamakti hui barf thi!": Calcutta gasps',
      a: Lw(11, 5), b: L(12), look: GHATL, hand: 1.1,
      cam: (t) => ({ pos: move(t, Lw(11, 5), L(12), GH(0.4, 1.6, 6.2), GH(0.4, 1.55, 5.5), easeOutCubic), tgt: GH(0.4, 1.3, 0.9), fov: 52 }),
      act: (_t, f) => {
        f.ghat({ lid: 1 });
        f.put('c1', CAL[0], { face: 'shock', arms: 'up', turn: 0.3 });
        f.put('c2', CAL[1], { face: 'shock', arms: 'cough', turn: 0.1 });
        f.put('k1', CAL[2], { face: 'laugh', arms: 'raise', turn: -0.2 });
        f.put('c3', CAL[3], { face: 'shock', arms: 'down', turn: -0.3 });
      },
    },
    // ---------------- EXPLANATION 1: blocks packed like bricks
    {
      id: '"Dekho, usne barf ke bade bade tukde kaate": the hold in cross-section (dissolve)',
      a: L(12), b: L(13), look: DIAGL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(12), L(13), DG(0.3, 4.4, 12.8), DG(0.3, 4.3, 11.8), easeInOutSine), tgt: DG(0.3, 4.3, 0), fov: 60 }),
      act: (t, f) => {
        f.diag(t, { ice: remap(t, Lw(12, 2), Lw(12, 14)) });
        f.dlabel('eent', t, Lw(12, 10));
      },
    },
    // ---------------- EXPLANATION 2: sawdust all round, the heat stops at it
    {
      id: '"Barf ke chaaron taraf lakdi ka buraada bhara"',
      a: L(13), b: L(14), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(13), L(14), DG(0.5, 5.2, 12.4), DG(0.6, 5.4, 11.8), easeInOutSine), tgt: DG(0.5, 5.2, 0), fov: 60 }),
      act: (t, f) => {
        f.diag(t, { ice: 1, dust: remap(t, Lw(13, 4), Lw(13, 7)), rays: remap(t, Lw(13, 9), Lw(13, 12)) });
        f.dlabel('eent', t, -9);
        f.dlabel('dust', t, Lw(13, 4));
        f.dlabel('garmi', t, Lw(13, 9));
        f.dlabel('rok', t, Lw(13, 13));
      },
    },
    // ---------------- EXPLANATION 3: it melts slowly, it lasts months
    {
      id: '"Garmi andar nahi aayi, toh barf dheere pighli"',
      a: L(14), b: L(15), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(14), L(15), DG(-0.9, 4.7, 8.8), DG(-0.8, 4.5, 7.8), easeInOutSine), tgt: DG(-0.8, 4.6, 0), fov: 58 }),
      act: (t, f) => {
        f.diag(t, { ice: 1, dust: 1, rays: 1, shrink: remap(t, Lw(14, 5), Lw(14, 8)) * 0.08 });
        f.dlabel('bachi', t, Lw(14, 12)); // round 2: on the cut-in only this one label shows (the others ran off the edge)
      },
    },
    // ---------------- PUNCH
    {
      id: '"Jis barf pe sab hanse the": the wharf laughing (dissolve)',
      a: L(15), b: Lw(15, 6), look: DOCKL, dissolve: true, hand: 1.2, snow: 0.3,
      cam: (t) => ({ pos: move(t, L(15), Lw(15, 6), DK(-1.2, 1.55, 3.6), DK(-1.4, 1.5, 3.1), easeOutCubic), tgt: DK(-3.0, 1.2, 0.8), fov: 52 }),
      act: (t, f) => {
        f.dock(t, { hook: 1 });
        f.put('s1', CROWD[0], { face: 'laugh', arms: 'belly', shake: 2 });
        f.put('s2', CROWD[1], { face: 'laugh', arms: 'point', turn: 0.4, shake: 2 });
        f.put('s3', CROWD[2], { face: 'laugh', arms: 'cough', turn: 0.5, shake: 2 });
      },
    },
    {
      id: '"wahi Calcutta ki garmi mein sharbat thanda kar rahi thi": the sharbat table (dissolve)',
      a: Lw(15, 6), b: LOOP, look: GHATL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(15, 6), LOOP, GH(-2.2, 1.45, 6.6), GH(-2.6, 1.3, 5.6), easeInOutSine), tgt: GH(-3.2, 0.95, 3.0), fov: 50 }),
      act: (_t, f) => {
        f.ghat({ lid: 1 });
        f.put('k1', GH(-3.75, 0, 2.6), { face: 'laugh', arms: 'raise', turn: 0.4 });
        f.put('c2', GH(-2.55, 0, 2.5), { face: 'smirk', arms: 'hips', turn: -0.3 });
        f.put('c1', GH(-4.4, 0, 2.2), { face: 'smirk', arms: 'cross', turn: 0.5 });
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: DOCKL, dissolve: true, hand: 0, snow: 0.3, cam: () => handheld(openCam(0), 0, 1.1), act: (_t, f) => openAct(0, f) },
  ];
  // the cut rate: shots inside one set become camera moves
  joinAt(S1, '"Ek akhbaar ne likha"', Lw(3, 4), 0.9);
  joinAt(S1, '"Jahaaz garam desh pahuncha"', Lw(4, 4), 1.0);
  joinAt(S1, '"Zyaadatar barf paani', Lw(5, 5), 0.9);
  joinAt(S1, '"Phir bhi har sardi', Lw(7, 10), 1.1, 0.6);
  joinAt(S1, '"Dekho, usne barf', L(13), 1.0);
  // round 1: v1's board ran 14 s in one move: "Garmi andar nahi aayi" is a cut in to the blocks now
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
type Who = 'hero' | 'old' | 's1' | 's2' | 's3' | 'ed' | 'm1' | 'm2' | 'jl' | 'c1' | 'c2' | 'c3' | 'k1';
interface DiagState { ice?: number; dust?: number; rays?: number; shrink?: number }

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
  private lampF = [0, 0, 0]; // per lamp: newsroom candle, jail lantern, the board's fill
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
    // COSTUMES (Khaled, 7 Dec): dressed for 1806 Boston, a Caribbean quay, a jail and 1833 Calcutta, no two alike.
    // The hero is a young Boston merchant of 1806: a bottle-green tailcoat (not the coral coat, not the last episodes'
    // plum, teal or ochre), a black top hat, a white cravat; 27 years later the same coat with grey hair and a mustache.
    this.cast = {
      hero: new Actor({ body: '#2f6a4a', coat: '#2f6a4a', shirt: '#ffffff', hat: 'tophat', hatColor: '#2a2a32', hair: '#3a2418', scarf: '#ffffff', height: 1.76, seed: 91 }),
      old: new Actor({ body: '#2a5a40', coat: '#2a5a40', shirt: '#ffffff', hat: 'tophat', hatColor: '#2a2a32', hair: '#d8d8d8', mustache: true, scarf: '#ffffff', belly: 0.35, height: 1.74, seed: 92 }),
      s1: new Actor({ body: '#24407a', shirt: '#ffffff', hat: 'sailor', hatColor: '#1a2a50', hair: '#2a1a10', scarf: '#e8c040', height: 1.7, seed: 93 }),
      s2: new Actor({ body: '#d8a040', coat: '#d8a040', shirt: '#e8e0d0', hat: 'beanie', hatColor: '#8a3a3a', hair: '#c9844a', mustache: true, belly: 0.6, height: 1.64, seed: 94 }),
      s3: new Actor({ body: '#7a5aa8', coat: '#7a5aa8', shirt: '#ffffff', hat: 'bonnet', hatColor: '#f0e0c0', hatStripes: '#5a8ad0', hair: '#6a3a1a', blush: true, height: 1.55, seed: 95 }),
      ed: new Actor({ body: '#4a4a6a', shirt: '#ffffff', hat: 'hair', hatColor: '#ececec', hair: '#ececec', waistcoat: true, scarf: '#ffffff', belly: 0.7, height: 1.68, seed: 96 }),
      m1: new Actor({ body: '#f4f0e0', shirt: '#f4f0e0', hat: 'straw', hatColor: '#e8d088', hatStripes: '#3a6a3a', hair: '#1a1010', height: 1.82, seed: 97 }),
      m2: new Actor({ body: '#f08a3a', coat: '#f08a3a', shirt: '#ffffff', hat: 'wrap', hatColor: '#e8c838', hatStripes: '#3a8ad8', hair: '#1a1010', apron: '#ffffff', blush: true, height: 1.6, seed: 98 }),
      jl: new Actor({ body: '#5a4a3a', coat: '#5a4a3a', shirt: '#c8c0b0', hat: 'cap', hatColor: '#2a2a2a', hair: '#3a2a1a', mustache: true, belly: 0.8, height: 1.78, seed: 99 }),
      c1: new Actor({ body: '#f4f0e8', coat: '#f4f0e8', shirt: '#f4f0e8', hat: 'pagdi', hatColor: '#f0b030', hair: '#1a1010', mustache: true, scarf: '#3a8a5a', height: 1.72, seed: 100 }),
      c2: new Actor({ body: '#2a9a8a', coat: '#2a9a8a', shirt: '#f0c83a', hat: 'bun', hatColor: '#1a1010', hair: '#1a1010', scarf: '#f0c83a', blush: true, height: 1.56, seed: 101 }),
      c3: new Actor({ body: '#f2f0e6', coat: '#f2f0e6', shirt: '#ffffff', hat: 'tophat', hatColor: '#d8ccb0', hair: '#c88a4a', mustache: true, scarf: '#3a4a8a', belly: 0.6, height: 1.82, seed: 102 }),
      k1: new Actor({ body: '#e85a9a', shirt: '#ffffff', hat: 'hair', hatColor: '#1a1010', hair: '#1a1010', blush: true, height: 1.12, seed: 103 }),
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

  /** The wharf: the derrick's block from over the pier (hook 0) down into the hold (1); the hatch is open. */
  dock(t: number, o: { hook: number }) {
    const w = this.world;
    const k = clamp(o.hook);
    const p0 = V(1.6, 3.3, -3.0);
    const p1 = V(0.2, 0.75, -7.5);
    const mid = V(0.9, 3.6, -5.6);
    const u = 1 - k;
    w.hook.position.copy(p0.clone().multiplyScalar(u * u).add(mid.clone().multiplyScalar(2 * u * k)).add(p1.clone().multiplyScalar(k * k))).add(DOCK);
    w.hook.rotation.y = Math.sin(t * 1.3) * 0.15;
    w.dockShip.lid.rotation.z = 1.9;
  }
  lake(o: { cut: number }) {
    const k = clamp(o.cut);
    this.world.lakeBlocks.forEach((b, i) => (b.position.y = -0.25 + 0.55 * easeOutCubic(clamp(k * 3 - i))));
  }
  trop(_t: number, o: { melt: number }) {
    const w = this.world;
    const m = clamp(o.melt);
    w.melt.forEach((b, i) => {
      const k = clamp(m * (1.1 - i * 0.05));
      const s = Math.max(0.02, 1 - k * 0.95);
      b.scale.set(0.9 + 0.1 * s, s, 0.9 + 0.1 * s);
      b.position.y = 0.3 * s;
      b.visible = s > 0.03;
      w.puddles[i].scale.setScalar(0.3 + 1.2 * k);
    });
    w.tropShip.lid.rotation.z = 1.9;
  }
  jail() {
    this.lampF[1] = 1;
  }
  sea(t: number, o: { heat: number }) {
    const w = this.world;
    w.seaShip.g.position.set(0, Math.sin(t * 1.2) * 0.12, -6);
    w.seaShip.g.rotation.x = Math.sin(t * 0.9) * 0.04;
    w.seaShip.g.rotation.z = Math.sin(t * 0.7) * 0.02;
    const h = clamp(o.heat);
    w.heat.forEach((m, i) => {
      const ph = (t * 0.5 + i / w.heat.length) % 1;
      (m.material as THREE.MeshStandardMaterial).opacity = h * 0.7 * (1 - ph);
      m.scale.setScalar(1 + ph * 0.6);
      m.visible = h > 0.01;
    });
    w.sun.scale.setScalar(1 + 0.25 * h + 0.03 * Math.sin(t * 6));
  }
  slabel(name: string, t: number, t0: number) {
    const l = this.world.slabels[name];
    const k = easeOutCubic(remap(t, t0, t0 + 0.45));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  ghat(o: { lid: number }) {
    this.world.ghatShip.lid.rotation.z = 1.9 * clamp(o.lid);
  }
  /** The board: ice blocks appear row by row (ice 0..1), the sawdust (dust 0..1), the heat arrows grow (rays 0..1). */
  diag(t: number, o: DiagState) {
    const w = this.world;
    this.lampF[2] = 0.5;
    const n = w.dIce.length;
    const ice = clamp(o.ice ?? 0);
    w.dIce.forEach((b, i) => {
      const k = easeOutCubic(clamp(ice * n - i));
      b.visible = k > 0.01;
      b.scale.setScalar(Math.max(0.01, k) * (1 - (o.shrink ?? 0)));
    });
    const d = clamp(o.dust ?? 0);
    w.dDust.forEach((b, i) => {
      const k = easeOutCubic(clamp(d * w.dDust.length - i));
      b.visible = k > 0.01;
      b.scale.set(1, Math.max(0.01, k), 1);
    });
    const r = clamp(o.rays ?? 0);
    w.dRays.forEach((a, i) => {
      const k = easeOutCubic(clamp(r * 1.4 - i * 0.2));
      a.visible = k > 0.01;
      // the arrows stop at the sawdust and wobble there, held off
      a.scale.set(Math.max(0.01, k) * (1 + 0.04 * Math.sin(t * 7 + i)), 1, 1);
    });
  }
  dlabel(name: string, t: number, t0: number) {
    const l = this.world.dlabels[name];
    const k = easeOutCubic(remap(t, t0, t0 + 0.55));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    this.lampF = [0, 0, 0];
    this.dock(t, { hook: 1 });
    this.lake({ cut: 0 });
    this.trop(t, { melt: 0 });
    this.sea(t, { heat: 0 });
    this.ghat({ lid: 0 });
    this.diag(t, {});
    this.lampF[2] = 0;
    this.lampF[0] = 1;
    for (const l of Object.values(w.dlabels)) l.visible = false;
    for (const l of Object.values(w.slabels)) l.visible = false;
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
