// "Dabba Marod Do" (Sachchi Kahaani #13): a bicycle-shop man twists an empty cardboard box and says it will make
// people fly; everyone laughs. Gliders of the time flipped in the wind; he watched a kite bend its wing tip, twisted
// cloth wings like the box, flew 12 seconds on the sand, the papers wouldn't print it, people called them liars;
// then over the sea, before a huge crowd, he circled in the air and the fliers there said "we are beaten". Then the
// explainer (a twisted tip lifts that side, the machine banks and turns) and today's ailerons. Built on the
// Chaand Wali Rocket film's machinery, with the Ricks-Clips-style bean cast (13 Dec 2026).
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInCubic, easeInOutCubic, easeInOutSine, easeOutCubic, easeSnap, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, World, warp, SHOP, DUNES, NEWS, FIELD, DIAG, JET } from './world';
import { Snow } from '../../engine/fx2';
import { EnvKind, Look, Mode, skyLight, TRIM, SHOPL, DUNEL, NEWSL, FIELDL, DIAGL, JETL } from './looks';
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`dabba: no shot "${id}" with a shot after it to join`);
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
  if (!hit) throw new Error(`dabba: "${w}" (#${n}) is not in words.json: update W in film.ts`);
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


const LINES = [14, 7, 11, 13, 12, 13, 12, 13, 12, 8, 10, 13, 8, 13, 15, 14, 10]; // words per line (lines.json), checked
const LS: number[] = [];
LINES.reduce((acc, n) => (LS.push(acc), acc + n), 0);
if (LINES.reduce((a, b) => a + b, 0) !== WORDS.length) throw new Error('dabba: LINES does not add up to words.json');
const Lw = (i: number, k = 0) => WORDS[LS[i] + k].s;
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
/** A zoom that never stops (Khaled's look rule 3): a punch-in over the first 0.25 s, a creep of ~18% over the shot,
 *  another punch on the key word kw. */
const zoom = (t: number, a: number, b: number, f: number, kw?: number) => {
  let v = f * (1.12 - 0.12 * easeOutCubic(remap(t, a, a + 0.25))); // punch-in
  v *= 1 - 0.16 * remap(t, a, b); // creep
  if (kw !== undefined) v *= 1 - 0.08 * easeSnap(remap(t, kw, kw + 0.22));
  return v;
};
const SH = (x: number, y: number, z: number) => SHOP.clone().add(V(x, y, z));
const DN = (x: number, y: number, z: number) => DUNES.clone().add(V(x, y, z));
const NW = (x: number, y: number, z: number) => NEWS.clone().add(V(x, y, z));
const FD = (x: number, y: number, z: number) => FIELD.clone().add(V(x, y, z));
const DG = (x: number, y: number, z: number) => DIAG.clone().add(V(x, y, z));
const JT = (x: number, y: number, z: number) => JET.clone().add(V(x, y, z));

const HERO_S = SH(0.0, 0, -0.55); // the hero in front of the counter
const BRO_S = SH(-0.8, 0, -1.25);
const C1 = SH(-0.62, 0, 0.25);
const C2 = SH(0.72, 0, 0.1);
const C3 = SH(1.1, 0, -1.05);
const ED_AT = NW(0.05, 0, -1.8);
const FR1 = FD(-1.2, 0, -3.0);
const FR2 = FD(0.4, 0, -3.4);

/** The opening: the hero holds the long box in both hands, about to twist it. Used for the hook and the loop. */
const openCam = (t: number) => ({ pos: move(t, 0, Lw(0, 3), SH(0.2, 1.5, 2.6), SH(0.15, 1.48, 2.15), easeOutCubic), tgt: SH(0.0, 1.22, -0.6), fov: zoom(t, 0, Lw(0, 3), 48) });
const openAct = (t: number, f: Film) => {
  f.shop({ twist: 0 });
  f.put('hero', HERO_S, { face: 'smug', arms: 'stretch', phase: 0.45, turn: 0.15, lean: 0.03 * easeOutCubic(remap(t, 0, 0.6)) });
  f.holdBox('hero', HERO_S, 0);
  f.put('c1', C1, { face: 'neutral', arms: 'cross', turn: 0.4 });
  f.put('c2', C2, { face: 'suspicious', arms: 'hips', turn: -0.4 });
};

/** The 1903 flight on the sand, u 0..1: along the rail, lifting, a low glide. */
function flight(u: number) {
  const z = lerp(-11, -0.5, u);
  const y = 0.1 + 1.5 * smoothstep(0.12, 0.45, u) - 0.25 * smoothstep(0.85, 1, u);
  return DN(0, y, z);
}

function shots(): Shot[] {
  const S: Shot[] = [
    // ---------------- HOOK: the box, the twist, the claim
    { id: 'hook: he holds the long box', a: W.open, b: Lw(0, 3), look: SHOPL, hand: 1.0, cam: openCam, act: (t, f) => openAct(t, f) },
    {
      id: 'hook: "khaali gatte ka dabba marod diya": the twist',
      a: Lw(0, 3), b: Lw(0, 9), look: SHOPL, hand: 0.6, aperture: 2.5,
      cam: (t) => ({ pos: move(t, Lw(0, 3), Lw(0, 9), SH(0.35, 1.45, 1.9), SH(0.3, 1.42, 1.6), easeInOutSine), tgt: SH(0.0, 1.28, -0.55), fov: zoom(t, Lw(0, 3), Lw(0, 9), 50, Lw(0, 7)) }),
      act: (t, f) => {
        f.shop({});
        const k = easeInOutCubic(remap(t, Lw(0, 7) - 0.1, Lw(0, 8) + 0.3));
        f.put('hero', HERO_S, { face: t > Lw(0, 7) ? 'determined' : 'smug', arms: 'stretch', phase: 0.45, turn: 0.15, tilt: -0.08 * k });
        f.holdBox('hero', HERO_S, k * 0.9);
      },
    },
    {
      id: 'hook: "Isse insaan udega!"',
      a: Lw(0, 9), b: L(1), look: SHOPL, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, Lw(0, 9), L(1), SH(-0.25, 1.6, 2.3), SH(-0.2, 1.58, 1.85), easeOutCubic), tgt: SH(0.05, 1.55, -0.6), fov: zoom(t, Lw(0, 9), L(1), 46, Lw(0, 13)) }),
      act: (t, f) => {
        f.shop({});
        f.put('hero', HERO_S, { face: t > Lw(0, 11) ? 'excited' : 'proud', arms: 'up', armsFrom: 'stretch', armsK: easeOutCubic(remap(t, Lw(0, 11) - 0.2, Lw(0, 11) + 0.25)), turn: 0.1, talk: talkIn(t, Lw(0, 11), L(1)), lean: 0.04 });
        f.holdBox('hero', HERO_S, 0.9, 0.62 * easeOutCubic(remap(t, Lw(0, 11) - 0.2, Lw(0, 11) + 0.25)));
      },
    },
    // ---------------- MOCKERY
    {
      id: '"Dukaan mein khade sab log hans pade"',
      a: L(1), b: L(2), look: SHOPL, hand: 1.4,
      cam: (t) => ({ pos: move(t, L(1), L(2), SH(0.15, 1.6, 3.9), SH(0.15, 1.55, 3.3), easeOutCubic), tgt: SH(0.05, 1.15, -0.3), fov: zoom(t, L(1), L(2), 60, Lw(1, 5)) }),
      act: (t, f) => {
        f.shop({});
        const lg = t > Lw(1, 5) - 0.1;
        f.put('c1', C1, { face: lg ? 'laugh' : 'smirk', arms: lg ? 'belly' : 'cross', shake: lg ? 2 : 0, turn: 0.4 });
        f.put('c2', C2, { face: lg ? 'laugh' : 'suspicious', arms: 'point', turn: -0.4, shake: lg ? 2 : 0, flip: true });
        f.put('c3', C3, { face: lg ? 'laugh' : 'confused', arms: lg ? 'belly' : 'down', turn: -0.3, shake: lg ? 1.5 : 0 });
        f.put('hero', HERO_S, { face: lg ? 'embarrassed' : 'proud', arms: 'stretch', phase: 0.45, turn: 0.1 });
        f.holdBox('hero', HERO_S, 0.9);
      },
    },
    // ---------------- CONTEXT: a small bicycle shop
    {
      id: '"Dekho, ye aadmi cycle ki": the shop',
      a: L(2), b: Lw(2, 5), look: SHOPL, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(2), Lw(2, 5), SH(-0.6, 2.1, 4.4), SH(-0.7, 2.0, 3.7), easeInOutSine), tgt: SH(-1.7, 1.5, -1.6), fov: zoom(t, L(2), Lw(2, 5), 58) }),
      act: (t, f) => {
        f.shop({});
        f.put('hero', SH(-2.6, 0, -0.9), { face: 'happy', arms: 'knock', phase: t * 1.6, turn: 0.4 });
      },
    },
    {
      id: '"ek chhoti si dukaan chalata tha": he hammers a wheel',
      a: Lw(2, 5), b: L(3), look: SHOPL, hand: 0.8,
      cam: (t) => ({ pos: move(t, Lw(2, 5), L(3), SH(-2.3, 1.55, 1.8), SH(-2.35, 1.52, 1.3), easeOutCubic), tgt: SH(-2.6, 1.25, -0.9), fov: zoom(t, Lw(2, 5), L(3), 50, Lw(2, 9)) }),
      act: (t, f) => {
        f.shop({});
        f.put('hero', SH(-2.6, 0, -0.9), { face: 'happy', arms: 'knock', phase: t * 1.6, turn: 0.4 });
      },
    },
    // ---------------- ESCALATION 1: the gliders of the time flip in the wind
    {
      id: '"Us zamaane mein jo bhi udne ki koshish karta": a glider off the dune (dissolve)',
      a: L(3), b: Lw(3, 9), look: DUNEL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(3), Lw(3, 9), DN(-1.5, 2.4, 2.0), DN(-2.0, 2.6, 1.0), easeInOutSine), tgt: f_glider(t).clone().add(V(0, -0.5, 0)), fov: zoom(t, L(3), Lw(3, 9), 50) }),
      act: (t, f) => f.glide(t, f_glider(t), 0.05 * Math.sin(t * 3), 'determined'),
    },
    {
      id: '"hawa use palat deti": the wind flips it',
      a: Lw(3, 9), b: L(4), look: DUNEL, hand: 1.4,
      cam: (t) => ({ pos: shake(move(t, Lw(3, 9), L(4), DN(-3.2, 2.2, -0.5), DN(-3.4, 2.1, -1.0), easeOutCubic), t, Lw(3, 11), 0.05, 0.8), tgt: f_glider(t).clone().add(V(0, -0.6, 0)), fov: zoom(t, Lw(3, 9), L(4), 48, Lw(3, 11)) }),
      act: (t, f) => f.glide(t, f_glider(t), lerp(0.05, 1.1, easeInCubic(remap(t, Lw(3, 10), L(4) + 0.3))), 'scared'),
    },
    {
      id: '"Kyunki pankh seedhe the": the flat wing rocks in the gusts',
      a: L(4), b: Lw(4, 7), look: DUNEL, hand: 1.2,
      cam: (t) => ({ pos: move(t, L(4), Lw(4, 7), DN(-0.6, 3.2, 3.8), DN(-0.5, 3.1, 3.0), easeInOutSine), tgt: DN(-3.0, 3.0, -6.5), fov: zoom(t, L(4), Lw(4, 7), 46, Lw(4, 2)) }),
      act: (t, f) => f.glide(t, DN(-3.0, 3.4 + 0.15 * Math.sin(t * 2.2), -6.5), 0.45 * Math.sin((t - L(4)) * 3.2), 'worried'),
    },
    {
      id: '"machine udhar hi gir jaati": it falls into the sand',
      a: Lw(4, 7), b: L(5), look: DUNEL, hand: 0.9,
      cam: (t) => ({ pos: shake(move(t, Lw(4, 7), L(5), DN(0.6, 2.0, 1.8), DN(0.5, 1.9, 1.2), easeOutCubic), t, Lw(4, 10), 0.07, 0.6), tgt: DN(-3.6, 1.0, -6.5), fov: zoom(t, Lw(4, 7), L(5), 54, Lw(4, 10)) }),
      act: (t, f) => {
        const k = easeInCubic(remap(t, Lw(4, 7), Lw(4, 10)));
        f.glide(t, DN(-3.0 - 0.8 * k, lerp(3.4, 0.5, k), -6.5), lerp(0.45, 1.0, k), t > Lw(4, 10) ? 'shock' : 'scared');
        f.puffs(DN(-3.6, 0, -6.5), t - Lw(4, 10));
      },
    },
    // ---------------- THE IDEA: a kite bends its wing tip
    {
      id: '"Usne aasmaan mein cheel ko dekha": he looks up (dissolve)',
      a: L(5), b: Lw(5, 3), look: DUNEL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(5), Lw(5, 3), DN(1.1, 1.25, 1.5), DN(0.95, 1.28, 1.0), easeOutCubic), tgt: DN(0.4, 1.3, -1.6), fov: zoom(t, L(5), Lw(5, 3), 50, Lw(5, 1)) }),
      act: (t, f) => {
        f.dunes(t, {});
        f.put('hero', DN(0.4, 0, -1.6), { face: t > Lw(5, 1) ? 'surprised' : 'thinking', arms: 'hips', turn: -0.3, tilt: -0.12 });
      },
    },
    {
      id: '"cheel ko dekha": kites wheel over the dunes',
      a: Lw(5, 3), b: Lw(5, 6), look: DUNEL, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(5, 3), Lw(5, 6), DN(0.6, 1.4, 1.0), DN(0.5, 1.6, 0.4), easeInOutSine), tgt: DN(-1.0, 8.2, -8.5), fov: zoom(t, Lw(5, 3), Lw(5, 6), 56) }),
      act: (t, f) => f.dunes(t, { birdTip: 0 }),
    },
    {
      id: '"apne pankh ka kona modti thi": the wing tip turns',
      a: Lw(5, 6), b: L(6), look: DUNEL, hand: 0.5, aperture: 1.5,
      cam: (t) => ({ pos: move(t, Lw(5, 6), L(6), f_bird(t).clone().add(V(1.6, -0.3, 2.2)), f_bird(t).clone().add(V(1.3, -0.25, 1.7)), easeInOutSine), tgt: f_bird(t).clone().add(V(0.2, 0, 0)), fov: zoom(t, Lw(5, 6), L(6), 44, Lw(5, 11)) }),
      act: (t, f) => f.dunes(t, { birdTip: easeInOutCubic(remap(t, Lw(5, 10), Lw(5, 11) + 0.4)), birdAt: f_bird(t) }),
    },
    // ---------------- the box again, then cloth wings
    {
      id: '"Toh usne socha, dabbe ki tarah": the box again (dissolve)',
      a: L(6), b: Lw(6, 6), look: SHOPL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(6), Lw(6, 6), SH(-0.6, 1.45, 1.6), SH(-0.55, 1.42, 1.15), easeOutCubic), tgt: SH(-0.2, 1.3, -0.6), fov: zoom(t, L(6), Lw(6, 6), 46, Lw(6, 3)) }),
      act: (t, f) => {
        f.shop({});
        const k = 0.5 + 0.4 * Math.sin((t - L(6)) * 2.4);
        f.put('hero', HERO_S, { face: t > Lw(6, 3) ? 'excited' : 'thinking', arms: 'stretch', phase: 0.45, turn: -0.15, tilt: 0.06 });
        f.holdBox('hero', HERO_S, k, -0.14);
      },
    },
    {
      id: '"kapde ke pankh bhi marod do": the kite\'s wings twist',
      a: Lw(6, 6), b: L(7), look: SHOPL, hand: 0.6, aperture: 1.8,
      cam: (t) => ({ pos: move(t, Lw(6, 6), L(7), SH(-2.0, 2.0, 2.4), SH(-2.15, 1.95, 1.9), easeInOutSine), tgt: SH(-3.0, 1.35, -0.3), fov: zoom(t, Lw(6, 6), L(7), 46, Lw(6, 10)) }),
      act: (t, f) => {
        f.shop({ kiteWarp: 0.35 * Math.sin(easeInOutCubic(remap(t, Lw(6, 9), L(7))) * Math.PI * 1.5) });
        f.put('hero', SH(-2.1, 0, -1.2), { face: 'excited', arms: 'point', turn: 0.4, flip: true });
      },
    },
    // ---------------- the brothers take it to the sand
    {
      id: '"Apne bhai ke saath woh machine samandar kinare": they push it on the sand (dissolve)',
      a: L(7), b: L(8), look: DUNEL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(7), L(8), DN(3.6, 1.75, 0.2), DN(3.2, 1.7, -1.2), easeInOutSine), tgt: DN(-0.1, 1.0, -8.2), fov: zoom(t, L(7), L(8), 60, Lw(7, 6)) }),
      act: (t, f) => {
        const k = remap(t, L(7) - 0.4, L(8));
        f.dunes(t, { machine: DN(0, 0.1, lerp(-6.5, -9.8, k)) });
        f.put('hero', DN(1.6, 0, lerp(-6.0, -9.3, k)), { face: 'determined', arms: 'up', walk: t * 1.5, turn: -0.5 });
        f.put('bro', DN(-1.8, 0, lerp(-6.2, -9.5, k)), { face: 'happy', arms: 'up', walk: t * 1.5 + 0.5, turn: -0.5 });
      },
    },
    // ---------------- 12 seconds in the air
    {
      id: '"Machine baarah second hawa mein rahi": it lifts off the rail',
      a: L(8), b: Lw(8, 6), look: DUNEL, hand: 1.1,
      cam: (t) => {
        const p = flight(remap(t, L(8) - 0.2, Lw(8, 6) + 0.6));
        return { pos: move(t, L(8), Lw(8, 6), DN(8.5, 1.4, -3.5), DN(7.5, 1.5, -1.5), easeInOutSine), tgt: p.clone().add(V(0, 0.8, 0)), fov: zoom(t, L(8), Lw(8, 6), 54, Lw(8, 1)) };
      },
      act: (t, f) => {
        const u = remap(t, L(8) - 0.2, Lw(8, 6) + 0.6);
        f.dunes(t, { machine: flight(u), props: t * 40 });
        f.put('bro', DN(3.4, 0, lerp(-9.0, -3.6, u)), { face: 'excited', arms: 'up', walk: t * 2.2, turn: 0.4 });
      },
    },
    {
      id: '"par akhbaaron ne chhapa hi nahi": the editor reads the letter (dissolve)',
      a: Lw(8, 6), b: L(9), look: NEWSL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, Lw(8, 6), L(9), NW(0.9, 1.6, 1.9), NW(0.75, 1.55, 1.4), easeInOutSine), tgt: NW(0.0, 1.2, -1.5), fov: zoom(t, Lw(8, 6), L(9), 48, Lw(8, 11)) }),
      act: (t, f) => {
        f.news(easeInOutCubic(remap(t, Lw(8, 10), L(9))));
        f.put('ed', ED_AT, { face: t > Lw(8, 10) ? 'disgusted' : 'suspicious', arms: t > Lw(8, 10) ? 'shrug' : 'paper', turn: -0.2 });
      },
    },
    {
      id: '"Aisi bakwaas hum kyun chhaapein?"',
      a: L(9), b: L(10), look: NEWSL, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, L(9), L(10), NW(0.3, 1.6, 0.7), NW(0.25, 1.58, 0.35), easeOutCubic), tgt: NW(0.05, 1.4, -1.8), fov: zoom(t, L(9), L(10), 46, Lw(9, 4)) }),
      act: (t, f) => {
        f.news(1);
        f.put('ed', ED_AT, { face: t > Lw(9, 3) ? 'laugh' : 'smirk', arms: t > Lw(9, 3) ? 'belly' : 'shrug', shake: t > Lw(9, 5) ? 2 : 0, turn: -0.15, talk: talkIn(t, Lw(9, 3), L(10)) });
      },
    },
    // ---------------- liars
    {
      id: '"Saalon tak log kehte rahe": customers laugh over the paper (dissolve)',
      a: L(10), b: Lw(10, 5), look: SHOPL, dissolve: true, hand: 1.2,
      cam: (t) => ({ pos: move(t, L(10), Lw(10, 5), SH(1.55, 1.6, 3.4), SH(1.5, 1.55, 2.8), easeOutCubic), tgt: SH(1.55, 1.2, -0.3), fov: zoom(t, L(10), Lw(10, 5), 50) }),
      act: (t, f) => {
        f.shop({});
        f.put('c1', SH(1.05, 0, -0.1), { face: 'laugh', arms: 'paper', shake: 2, turn: -0.3 });
        f.put('c2', SH(2.05, 0, -0.35), { face: 'smirk', arms: 'point', turn: -0.4, flip: true });
      },
    },
    {
      id: '"ye dono jhooth bolte hain": the brothers, sad',
      a: Lw(10, 5), b: L(11), look: SHOPL, hand: 0.6,
      cam: (t) => ({ pos: move(t, Lw(10, 5), L(11), SH(-0.5, 1.55, 2.9), SH(-0.5, 1.5, 2.4), easeInOutSine), tgt: SH(-0.5, 1.2, -0.9), fov: zoom(t, Lw(10, 5), L(11), 50, Lw(10, 7)) }),
      act: (t, f) => {
        f.shop({});
        f.put('hero', SH(-0.1, 0, -0.6), { face: 'sad', arms: 'down', turn: -0.2, lean: -0.03 });
        f.put('bro', SH(-0.85, 0, -1.2), { face: 'tired', arms: 'cross', turn: 0.3 });
      },
    },
    // ---------------- TURN: France, 1908
    {
      id: '"Phir usne samandar paar, ek badi bheed ke saamne": the crowd at Le Mans (dissolve)',
      a: L(11), b: Lw(11, 9), look: FIELDL, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, L(11), Lw(11, 9), FD(3.5, 1.6, 6.0), FD(3.0, 1.7, 4.8), easeInOutSine), tgt: FD(-3.5, 2.8, -14), fov: zoom(t, L(11), Lw(11, 9), 56, Lw(11, 6)) }),
      act: (t, f) => {
        f.field(t, f_circle(t));
        f.put('fr1', FR1, { face: 'suspicious', arms: 'cross', turn: -0.3 });
        f.put('fr2', FR2, { face: 'smirk', arms: 'hips', turn: -0.4 });
        f.put('c2', FD(-2.6, 0, -4.0), { face: 'surprised', arms: 'down', turn: 0.2 });
        f.put('c3', FD(1.9, 0, -4.3), { face: 'confused', arms: 'down', turn: -0.2 });
      },
    },
    {
      id: '"machine hawa mein ghumaai": it banks over the crowd',
      a: Lw(11, 9), b: L(12), look: FIELDL, hand: 0.9,
      cam: (t) => ({ pos: move(t, Lw(11, 9), L(12), FD(2.6, 1.6, 2.6), FD(2.2, 1.55, 1.9), easeInOutSine), tgt: f_circle(t).clone().lerp(FD(-0.4, 1.4, -3.2), 0.35), fov: zoom(t, Lw(11, 9), L(12), 54, Lw(11, 12)) }),
      act: (t, f) => {
        f.field(t, f_circle(t));
        f.put('fr1', FR1, { face: 'shock', arms: 'up', turn: -0.3, tilt: -0.1 });
        f.put('fr2', FR2, { face: 'surprised', arms: 'down', turn: -0.4, tilt: -0.1 });
      },
    },
    {
      id: '"Wahan ke udne waale bole: Hum haar gaye"',
      a: L(12), b: L(13), look: FIELDL, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, L(12), L(13), FD(-0.3, 1.55, 0.4), FD(-0.3, 1.52, -0.1), easeOutCubic), tgt: FD(-0.3, 1.35, -3.2), fov: zoom(t, L(12), L(13), 50, Lw(12, 6)) }),
      act: (t, f) => {
        f.field(t, f_circle(t));
        f.put('fr1', FD(-0.7, 0, -2.9), { face: t > Lw(12, 5) ? 'sad' : 'shock', arms: t > Lw(12, 5) ? 'shrug' : 'down', turn: 0.2, talk: talkIn(t, Lw(12, 5), L(13)) });
        f.put('fr2', FD(0.2, 0, -3.6), { face: 'shock', arms: 'cross', turn: -0.3 });
      },
    },
    // ---------------- EXPLANATION
    {
      id: '"Pankh ka ek kona mudta hai": the tip twists (dissolve)',
      a: L(13), b: L(14), look: DIAGL, dissolve: true, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(13), L(14), DG(0.6, 4.4, 16.5), DG(0.8, 4.4, 15.0), easeInOutSine), tgt: DG(0.5, 4.2, 0), fov: zoom(t, L(13), L(14), 52, Lw(13, 4)) }),
      act: (t, f) => {
        f.diag({ warp: 0.32 * easeInOutCubic(remap(t, Lw(13, 3), Lw(13, 5))), air: remap(t, Lw(13, 9), Lw(13, 9) + 0.55) });
        f.dlabel('kona', t, Lw(13, 4));
        f.dlabel('zyada', t, Lw(13, 10));
      },
    },
    {
      id: '"Woh pankh upar uthta hai, toh machine jhukti hai, aur aaram se mud jaati hai"',
      a: L(14), b: L(15), look: DIAGL, hand: 0.4,
      cam: (t) => ({ pos: move(t, L(14), L(15), DG(0.5, 4.8, 16.0), DG(-0.3, 5.0, 14.8), easeInOutSine), tgt: DG(0.0, 4.6, 0), fov: zoom(t, L(14), L(15), 54, Lw(14, 12)) }),
      act: (t, f) => {
        f.diag({ warp: 0.32, air: 1, roll: 0.35 * easeInOutCubic(remap(t, Lw(14, 2), Lw(14, 7) + 0.3)), yaw: 0.75 * easeInOutCubic(remap(t, Lw(14, 10), Lw(14, 14))) });
        f.dlabel('upar', t, Lw(14, 2));
        f.dlabel('jhuki', t, Lw(14, 7));
        f.dlabel('mudi', t, Lw(14, 12));
      },
    },
    // ---------------- TODAY
    {
      id: '"Aaj har hawaai jahaaz ke pankh par": the aileron (dissolve)',
      a: L(15), b: L(16), look: JETL, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, L(15), L(16), JT(4.5, 4.0, 5.0), JT(6.5, 3.4, 3.2), easeInOutSine), tgt: JT(10.2, -0.3, -5.0), fov: zoom(t, L(15), L(16), 54, Lw(15, 8)) }),
      act: (t, f) => {
        f.jet(0.38 * Math.sin((t - Lw(15, 5)) * 2.6) * smoothstep(Lw(15, 5), Lw(15, 7), t));
        f.jlab(t, Lw(15, 8));
      },
    },
    // ---------------- PUNCH
    {
      id: '"Ek gatte ka dabba... jisne insaan ko aasmaan de diya" (dissolve)',
      a: L(16), b: LOOP, look: SHOPL, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, L(16), LOOP, SH(-0.1, 1.55, 2.7), SH(-0.05, 1.52, 2.15), easeInOutSine), tgt: SH(-0.35, 1.3, -0.8), fov: zoom(t, L(16), LOOP, 50, Lw(16, 7)) }),
      act: (t, f) => {
        f.shop({ kiteWarp: 0.2 });
        f.put('hero', HERO_S, { face: t > Lw(16, 4) ? 'happy' : 'proud', arms: 'stretch', phase: 0.45, turn: 0.15 });
        f.holdBox('hero', HERO_S, 0.9);
        f.put('bro', BRO_S, { face: 'proud', arms: 'hips', turn: 0.3 });
      },
    },
    { id: 'loop: back to the opening frame (dissolve)', a: LOOP, b: W.end, look: SHOPL, dissolve: true, hand: 0, cam: () => handheld(openCam(0), 0, 1.0), act: (t, f) => openAct(0, f) },
  ];
  // shots inside one set become camera moves (the cut rate)
  joinAt(S, '"Dekho, ye aadmi', Lw(2, 5), 1.0);
  joinAt(S, '"cheel ko dekha"', Lw(5, 6), 0.9);
  joinAt(S, '"Phir usne samandar paar', Lw(11, 9), 1.0);
  return S;
}
/** The 1890s glider's path off the big dune (falls by the shots' own act). */
function f_glider(t: number) {
  const k = remap(t, L(3) - 0.3, L(4) + 0.4);
  return DN(lerp(-7.5, -3.0, k), lerp(4.4, 3.4, k), lerp(-12, -6.5, k));
}
/** The kite in close-up: a slow glide across the sky. */
function f_bird(t: number) {
  return DN(-1.5 + 0.3 * (t - Lw(5, 6)), 7.5 + 0.1 * Math.sin(t * 1.3), -6);
}
/** The 1908 machine circling over the field (centre FD(0, 6, -16), radius 9). */
function f_circle(t: number) {
  const a = (t - L(11)) * 0.55 + 0.6;
  return FD(Math.cos(a) * 9, 6 + 0.4 * Math.sin(a * 2), -16 + Math.sin(a) * 6);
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
type Who = 'hero' | 'bro' | 'c1' | 'c2' | 'c3' | 'pilot' | 'ed' | 'fr1' | 'fr2';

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
  private lampF = [0, 0, 0]; // per lamp: the shop, the newsroom, the board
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
    // THE CAST (Khaled, 13 Dec 2026): the Ricks-Clips-style bean look for everyone (FACES.md "THE STANDARD LOOK"),
    // dressed for 1899-1908. The hero (a bicycle-shop man) in green, not coral; his brother in brown with a bowler and
    // a big mustache; customers, a glider pilot, an editor and two French fliers, no two alike; a woman and an old man.
    this.cast = {
      hero: new Actor({ bean: true, body: '#3f8a6a', shirt: '#f6f2ea', hat: 'flatcap', hatColor: '#5a4636', hair: '#4a3020', height: 1.86, seed: 131 }),
      bro: new Actor({ bean: true, body: '#9a6a3a', shirt: '#f6f2ea', hat: 'bowler', hatColor: '#3a2a22', hair: '#4a3020', mustacheStyle: 'walrus', bowtie: '#2a2a30', height: 1.66, seed: 132 }),
      c1: new Actor({ bean: true, body: '#e0a83a', shirt: '#f6f2ea', hat: 'straw', hatColor: '#e8d090', hair: '#6a4a2a', belly: 0.8, mustacheStyle: 'handlebar', suspenders: '#7a3a2a', height: 1.7, seed: 133 }),
      c2: new Actor({ bean: true, body: '#b84a86', shirt: '#f6f2ea', hat: 'gibson', hatColor: '#7a4a22', hair: '#7a4a22', earrings: '#e8c35a', blush: true, height: 1.6, seed: 134 }),
      c3: new Actor({ bean: true, body: '#4a6aa8', shirt: '#f6f2ea', hat: 'bald', hatColor: '#d8d4cc', hair: '#d8d4cc', beard: 'full', glasses: 'round', wrinkles: true, belly: 0.4, height: 1.68, seed: 135 }),
      pilot: new Actor({ bean: true, body: '#e07a3a', shirt: '#f6f2ea', hat: 'spiky', hatColor: '#3a2418', hair: '#3a2418', glasses: 'round', height: 1.7, seed: 136 }),
      ed: new Actor({ bean: true, body: '#7a7a86', shirt: '#f6f2ea', hat: 'visor', hatColor: '#3aa060', hair: '#2a1a10', mustacheStyle: 'handlebar', belly: 0.6, nametag: true, height: 1.7, seed: 137 }),
      fr1: new Actor({ bean: true, body: '#2f4fa8', shirt: '#f6f2ea', hat: 'beanie', hatColor: '#6a4a2a', hair: '#2a1a10', glasses: 'round', mustache: true, belt: '#3a2418', height: 1.72, seed: 138 }),
      fr2: new Actor({ bean: true, body: '#3a3a4a', shirt: '#f6f2ea', hat: 'cap', hatColor: '#c84a3a', hair: '#2a1a10', beard: 'goatee', height: 1.64, seed: 139 }),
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


  /** The shop: the box back on the counter (holdBox moves it), the kite's wings warped by kiteWarp. */
  shop(o: { twist?: number; kiteWarp?: number }) {
    const w = this.world;
    this.lampF[0] = 1;
    const k = o.kiteWarp ?? 0;
    warp(w.kite.userData.lower as THREE.Mesh, k);
    warp(w.kite.userData.upper as THREE.Mesh, k);
    if (o.twist !== undefined) warp(w.box, o.twist);
  }
  /** The box in a character's hands at chest height, between the camera and him, twisted by `twist`; lift raises it. */
  holdBox(who: Who, p: THREE.Vector3, twist: number, lift = 0) {
    const w = this.world;
    const h = this.cast[who].spec.height ?? 1.55;
    const c = this.core.camera.position;
    const d = V(c.x - p.x, 0, c.z - p.z).normalize();
    w.box.position.copy(p).add(V(0, 0.6 * h + lift, 0)).addScaledVector(d, 0.14);
    w.box.rotation.set(0, Math.atan2(d.x, d.z), 0);
    warp(w.box, twist);
  }
  /** The dunes: the birds wheel (bird 0 at birdAt, its right tip turned by birdTip), the 1903 machine where told. */
  dunes(t: number, o: { machine?: THREE.Vector3; props?: number; birdTip?: number; birdAt?: THREE.Vector3 }) {
    const w = this.world;
    w.birds.forEach((b, i) => {
      const a = t * (0.25 + i * 0.07) + i * 2.1;
      b.position.set(-1 + Math.cos(a) * (2.5 + i * 2.5), 7.8 + i * 1.0 + 0.3 * Math.sin(t + i), -8 - i * 2 + Math.sin(a) * 2.5);
      b.rotation.set(0, -a, 0.25);
      const tips = b.userData.tips as THREE.Group[];
      tips.forEach((tp, j) => (tp.rotation.z = (j ? 1 : -1) * 0.12 * Math.sin(t * 2 + i)));
    });
    if (o.birdAt) {
      const b = w.birds[0];
      b.position.copy(o.birdAt).sub(DUNES);
      b.rotation.set(0.1, Math.PI / 2 + 0.25, 0.05);
      const tips = b.userData.tips as THREE.Group[];
      tips[0].rotation.set(0, 0, 0);
      tips[1].rotation.set(0.9 * (o.birdTip ?? 0), 0, 0.15 * (o.birdTip ?? 0)); // the tip's angle changes: the bird banks
      b.rotation.z = 0.05 + 0.3 * (o.birdTip ?? 0);
    }
    if (o.machine) {
      w.machine.visible = true;
      w.machine.position.copy(o.machine).sub(DUNES);
      const props = w.machine.userData.props as THREE.Mesh[];
      props.forEach((p, i) => (p.rotation.z = (o.props ?? 0) * (i ? 1 : -1)));
    }
  }
  /** The 1890s glider at p (world), rolled by `roll`, its pilot hanging under it. */
  glide(t: number, p: THREE.Vector3, roll: number, face: Pose['face']) {
    const w = this.world;
    this.dunes(t, {});
    w.glider.visible = true;
    w.glider.position.copy(p).sub(DUNES);
    w.glider.rotation.set(0.08, 0.5, roll);
    this.put('pilot', p.clone().add(V(-Math.sin(roll) * 1.0, -1.62 - 0.15 * Math.abs(Math.sin(roll)), 0.3)), { face, arms: 'up', tilt: -roll * 0.6, shake: Math.abs(roll) > 0.3 ? 2 : 0 });
  }
  /** Sand thrown up where something lands, tt seconds after. */
  puffs(at: THREE.Vector3, tt: number) {
    const w = this.world;
    w.sandPuffs.forEach((m, i) => {
      const ph = remap(tt, i * 0.03, i * 0.03 + 0.9);
      m.visible = tt >= 0 && ph > 0 && ph < 1;
      const a = i * 2.39;
      m.position.copy(at).sub(DUNES).add(V(Math.cos(a) * ph * 1.4, 0.2 + Math.sin(Math.PI * ph) * (0.5 + (i % 3) * 0.3), Math.sin(a) * ph * 1.0));
      m.scale.setScalar(0.8 + ph * 2.2);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - ph);
    });
  }
  /** The newsroom: toss 0..1 moves the letter from the desk into the basket. */
  news(toss: number) {
    const w = this.world;
    this.lampF[1] = 1;
    const k = clamp(toss);
    const a = V(0.35, 0.83, -0.75);
    const b = V(1.35, 0.42, -0.2);
    const p = a.clone().lerp(b, k);
    p.y += Math.sin(Math.PI * k) * 0.5;
    w.letter.position.copy(p);
    w.letter.rotation.set(-Math.PI / 2 + k * 2.4, 0, k * 3.0);
    w.letter.scale.setScalar(1 - 0.55 * k);
  }
  /** Le Mans: the machine at p, banked into its turn, the flags waving. */
  field(t: number, p: THREE.Vector3) {
    const w = this.world;
    const m = w.machine2;
    m.position.copy(p).sub(FIELD);
    const a = (t - L(11)) * 0.55 + 0.6;
    m.rotation.order = 'YXZ';
    m.rotation.set(0, Math.atan2(-Math.sin(a) * 9, Math.cos(a) * 6), -0.38);
    warp(m.userData.lower as THREE.Mesh, 0.12);
    warp(m.userData.upper as THREE.Mesh, 0.12);
    (m.userData.props as THREE.Mesh[]).forEach((pr, i) => (pr.rotation.z = t * 40 * (i ? 1 : -1)));
    for (const f of w.flags) {
      const base = f.userData.base as Float32Array;
      const pos = f.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < base.length; i += 3) {
        const u = base[i] + 0.75;
        pos[i + 2] = base[i + 2] + Math.sin(t * 5 + u * 4) * 0.12 * u;
      }
      f.geometry.attributes.position.needsUpdate = true;
    }
  }
  /** The board: the machine front-on, its wings warped, rolled and turned; the lift arrow under the raised side. */
  diag(o: { warp?: number; air?: number; roll?: number; yaw?: number }) {
    const w = this.world;
    this.lampF[2] = 0.5;
    const m = w.dflyer;
    warp(m.userData.lower as THREE.Mesh, o.warp ?? 0);
    warp(m.userData.upper as THREE.Mesh, o.warp ?? 0);
    m.rotation.order = 'YXZ';
    m.rotation.set(0, o.yaw ?? 0, o.roll ?? 0);
    const a = clamp(o.air ?? 0);
    w.airUp[0].visible = a > 0.01;
    w.airUp[0].scale.set(Math.max(0.01, easeOutCubic(a)), 1, 1);
    w.airUp[1].visible = false;
  }
  dlabel(name: string, t: number, t0: number) {
    const l = this.world.dlabels[name];
    const k = easeOutCubic(remap(t, t0, t0 + 0.55)); // labels ease in (a snap counted as a cut on the plain board)
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }
  jet(a: number) {
    const ail = this.world.aileron;
    ail.rotation.order = 'YXZ';
    ail.rotation.set(a, 0.36, 0);
  }
  jlab(t: number, t0: number) {
    const l = this.world.jlabel;
    const k = easeOutCubic(remap(t, t0, t0 + 0.5));
    l.visible = k > 0.01;
    l.scale.setScalar(Math.max(0.01, k));
  }

  /** Everything a shot doesn't set goes back to rest, every frame. */
  private rest(t: number) {
    const w = this.world;
    this.t = t;
    this.lampF = [0, 0, 0];
    w.box.position.set(0, 1.12, -1.3);
    w.box.rotation.set(0, 0, 0);
    this.shop({ twist: 0, kiteWarp: 0 });
    w.machine.visible = false;
    w.glider.visible = false;
    for (const m of w.sandPuffs) m.visible = false;
    this.dunes(t, {});
    this.news(0);
    this.field(t, FD(0, 6, -16));
    this.diag({});
    for (const l of Object.values(w.dlabels)) l.visible = false;
    this.jet(0);
    w.jlabel.visible = false;
    this.lampF = [0, 0, 0];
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
