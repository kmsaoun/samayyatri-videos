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
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, DOUGH, FACTORY, HOME30, HOME50, MOON_SKY, SCHOOL, World } from './world';
import { BRIGHT, CLASS, EnvKind, Look, LOOKS, Mode, PARLOR, skyLight, SLUMP, TRIM, WORKS } from './looks';
import lineTimes from './lines.json';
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
  if (i < 0 || i + 1 >= L.length) throw new Error(`doh: no shot "${id}" with a shot after it to join`);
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
  if (!hit) throw new Error(`doh: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
const LT = lineTimes as { s: number; e: number }[];
/** line i's start (s) or end (e), from lines.json (voice/words.py writes it with words.json) */
const ln = (i: number) => LT[i].s;
const W = {
  open: 0,
  scrub: at('scrub'),
  thirties: ln(1), turns: at('turns'),
  soap: ln(2), roll: at('Roll'),
  twenty: ln(3),
  gas: ln(4), nobody: at('Nobody'),
  under: ln(5), shelves: at('Shelves'),
  sister: ln(6), runs: at('runs'),
  reads: ln(7), brings: at('brings'),
  kids: ln(8), squish: at('squish'),
  tells: ln(9), sell: at('Sell'),
  colours: ln(10), name: at('Play-Doh'),
  price: ln(11),
  tv: ln(12), explodes: at('explodes'),
  today: ln(13),
  because: ln(14), saw: at('saw'),
  end: WORDS[WORDS.length - 1].e + 1.1,
};
/** skill 8: the last 0.9 s is its own shot that lands exactly on the opening frame */
const LOOP = W.end - 0.9;
export const DURATION = W.end;

/** Lip sync on the words (mill's viseme): a new mouth shape every 2 frames inside a word (1 closed smile, 2 small open,
 *  3 teeth, 4 "O"), a closed smile between. Only for a character saying the words; a narrator off screen needs none. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

// head height of a 1.5 m actor: 1.24 m
const H = (p: THREE.Vector3, dy = 1.24) => p.clone().add(V(0, dy, 0));
const P = (base: THREE.Vector3, x: number, z: number) => base.clone().add(V(x, 0, z));
/** a punchy snap zoom: fov eases fast from f0 to f1 over 0.25 s at time a */
const snap = (t: number, a: number, f0: number, f1: number) => lerp(f0, f1, easeOutCubic(remap(t, a, a + 0.25)));

// the marks
const M30 = P(HOME30, 0.7, -2.2);
const CHEM = P(FACTORY, -0.4, -1.0), BOSS = P(FACTORY, 1.0, -0.2);
const M50 = P(HOME50, 1.4, -0.4), KID50 = P(HOME50, 0.2, -0.2);
const TEACH = P(SCHOOL, 1.6, -0.3), K1 = P(SCHOOL, -0.8, -0.85), K2 = P(SCHOOL, 0.0, -0.95), K3 = P(SCHOOL, 0.8, -0.85);

interface State { tags?: boolean; soot?: number; stripe?: number; chart?: 'up' | 'down' | 'none'; pile?: number; name?: boolean; colour?: number; critters?: number; t?: number }
/** every shot sets the whole world state it can see, so stills and the loop shot always match */
function setState(w: World, o: State) {
  w.sootWall.opacity = o.soot ?? 1;
  const len = o.stripe ?? 0;
  w.cleanStripe.scale.x = Math.max(0.001, len);
  w.cleanStripe.visible = len > 0.01;
  w.dough.position.x = -1.6 + len;
  w.dough.rotation.z = -len * 4;
  w.chartUp.visible = o.chart === 'up';
  w.chartDown.visible = o.chart === 'down';
  w.pile.visible = (o.pile ?? 0) > 0;
  w.pile.scale.setScalar(Math.max(0.001, o.pile ?? 0));
  w.oldCans.visible = (o.pile ?? 0) === 0;
  w.nameSign.visible = !!o.name;
  w.tags.visible = !!o.tags;
  const ci = o.colour ?? -1;
  w.vat.color.set(ci < 0 ? '#e8dcc4' : DOUGH[Math.floor(ci) % DOUGH.length]);
  w.critters.visible = (o.critters ?? 1) > 0.01;
  w.critters.scale.setScalar(Math.max(0.001, o.critters ?? 1));
  const tt = o.t ?? 0;
  w.stoveSmoke.forEach((p, i) => {
    const k = (tt * 0.35 + i / w.stoveSmoke.length) % 1;
    p.position.y = 4.0 + k * 1.2;
    p.scale.setScalar(0.6 + k * 1.4);
    (p.material as THREE.MeshStandardMaterial).opacity = 0.45 * (1 - k);
  });
}

// the opening frame: the dough animals on the classroom table, the kids behind (also the loop's landing frame)
const OPEN_CAM = { pos: P(SCHOOL, 0.2, 2.6).setY(1.2), tgt: P(SCHOOL, 0.0, 0.0).setY(0.75), fov: 46 };
function openAct(t: number, f: Film) {
  setState(f.world, { critters: 1, t });
  f.put('k1', K1, { face: 'laugh', arms: 'up', turn: 0.2, bob: 6 * Math.abs(Math.sin(t * 7)) });
  f.put('k2', K2, { face: 'smug', arms: 'hips', turn: 0 });
  f.put('k3', K3, { face: 'laugh', arms: 'belly', turn: -0.2, shake: 2 });
}

function shots(_L: Look): Shot[] {
  const S: Shot[] = [
    // ---------------- hook: the toy, then what it was really made for
    {
      id: 'open: dough animals on the class table',
      a: W.open, b: W.scrub, look: CLASS, aperture: 3,
      cam: (t) => ({ pos: move(t, W.open, W.scrub, OPEN_CAM.pos, OPEN_CAM.pos.clone().add(V(0, -0.05, -0.35))), tgt: OPEN_CAM.tgt, fov: OPEN_CAM.fov }),
      act: (t, f) => openAct(t, f),
    },
    {
      id: 'close: the dough rolls soot off the wall',
      a: W.scrub, b: W.thirties, look: PARLOR, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: P(HOME30, -0.5, 0.2).setY(1.5), tgt: P(HOME30, -0.5, -3.05).setY(1.45), fov: snap(t, W.scrub, 50, 42) }),
      act: (t, f) => setState(f.world, { soot: 1, stripe: 1.4 * smoothstep(W.scrub, W.thirties, t), t }),
    },
    {
      id: '1930s parlour: coal stove, the wall going grey',
      a: W.thirties, b: W.soap, look: PARLOR, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.thirties, W.soap, P(HOME30, 0.9, 4.0).setY(1.6), P(HOME30, 1.0, 3.3).setY(1.55)), tgt: P(HOME30, 0.9, -2.4).setY(1.35), fov: 48 }),
      act: (t, f) => {
        setState(f.world, { soot: lerp(0.15, 1, smoothstep(W.thirties, W.turns + 1.2, t)), stripe: 0, t });
        f.put('m30', M30, { face: t > W.turns ? 'worried' : 'neutral', arms: t > W.turns ? 'grope' : 'down', turn: -0.3, emanata: t > W.turns ? 0.6 : 0 });
      },
    },
    {
      id: 'soap works: the chemist stirs the dough',
      a: W.soap, b: W.roll, look: WORKS, dissolve: true, hand: 0.7,
      cam: (t) => ({ pos: move(t, W.soap, W.roll, P(FACTORY, 0.6, 3.6).setY(1.8), P(FACTORY, 0.2, 2.8).setY(1.7)), tgt: P(FACTORY, -1.2, -1.4).setY(1.1), fov: 50 }),
      act: (t, f) => {
        setState(f.world, { chart: 'none', t });
        f.put('chem', CHEM, { face: 'determined', arms: 'hammer', phase: (t * 1.4) % 1, turn: -0.4 });
      },
    },
    {
      id: 'parlour: roll it on the wall, the dirt comes off',
      a: W.roll, b: W.twenty, look: PARLOR, hand: 0.5,
      cam: (t) => ({ pos: P(HOME30, 0.0, 2.9).setY(1.5), tgt: P(HOME30, -0.15, -2.6).setY(1.3), fov: 50 }),
      act: (t, f) => {
        const k = smoothstep(W.roll, W.twenty - 0.2, t);
        setState(f.world, { soot: 1, stripe: 0.2 + 1.6 * k, t });
        f.put('m30', M30, { face: k > 0.5 ? 'laugh' : 'determined', arms: 'knock', phase: (t * 1.6) % 1, turn: -0.5 });
      },
    },
    {
      id: 'soap works: twenty good years, the chart goes up',
      a: W.twenty, b: W.gas, look: WORKS, aperture: 2,
      cam: (t) => ({ pos: move(t, W.twenty, W.gas, P(FACTORY, 1.6, 4.2).setY(1.7), P(FACTORY, 1.2, 3.4).setY(1.6)), tgt: P(FACTORY, -0.6, -1.6).setY(1.6), fov: 52 }),
      act: (t, f) => {
        setState(f.world, { chart: 'up', t });
        f.put('chem', CHEM, { face: 'laugh', arms: 'up', turn: 0.1, bob: 7 * Math.abs(Math.sin(t * 8)) });
        f.put('boss', BOSS, { face: 'smug', arms: 'coin', coinMark: '$', turn: -0.3 });
      },
    },
    // ---------------- coal to gas: nobody needs it
    {
      id: '1950s room: gas heat, clean walls',
      a: W.gas, b: W.nobody, look: BRIGHT, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.gas, W.nobody, P(HOME50, 2.2, 4.4).setY(1.6), P(HOME50, 2.0, 3.6).setY(1.5)), tgt: P(HOME50, 2.0, -2.6).setY(0.9), fov: 50 }),
      act: (t, f) => {
        setState(f.world, { t });
        f.put('m50', M50, { face: 'smug', arms: 'hips', turn: -0.2 });
      },
    },
    {
      id: '1950s room: she shrugs at the old can',
      a: W.nobody, b: W.under, look: BRIGHT, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: H(M50).add(V(-0.9, 0.0, 1.9)), tgt: H(M50).add(V(-0.3, -0.35, 0)), fov: snap(t, W.nobody, 48, 40) }),
      act: (t, f) => {
        setState(f.world, { t });
        f.put('m50', M50, { face: 'smirk', arms: 'shrug', turn: -0.4 });
      },
    },
    {
      id: 'soap works, 1954: shelves of cans, the chart falls',
      a: W.under, b: W.sister, look: SLUMP, dissolve: true, hand: 0.5,
      cam: (t) => ({ pos: move(t, W.under, W.sister, P(FACTORY, 2.0, 4.0).setY(1.6), P(FACTORY, 2.2, 2.6).setY(1.4)), tgt: move(t, W.under, W.sister, P(FACTORY, 0.6, -2.0).setY(1.5), P(FACTORY, 2.2, -3.5).setY(1.2)), fov: 50 }),
      act: (t, f) => {
        setState(f.world, { chart: 'down', t });
        f.put('boss', BOSS, { face: 'worried', arms: 'grope', turn: 0.2, emanata: 0.7 });
      },
    },
    // ---------------- the teacher
    {
      id: 'classroom: the teacher has a problem',
      a: W.sister, b: W.reads, look: CLASS, dissolve: true, hand: 0.6,
      cam: (t) => ({ pos: move(t, W.sister, W.reads, P(SCHOOL, 2.6, 4.6).setY(1.7), P(SCHOOL, 2.2, 3.6).setY(1.6)), tgt: P(SCHOOL, 1.0, -0.6).setY(1.2), fov: 50 }),
      act: (t, f) => {
        setState(f.world, { critters: 0, t });
        f.put('teach', TEACH, { face: t > W.runs ? 'worried' : 'neutral', arms: t > W.runs ? 'shrug' : 'hips', turn: -0.2 });
        f.put('k1', K1, { face: 'neutral', arms: 'down', turn: 0.3 });
        f.put('k2', K2, { face: 'worried', arms: 'down', turn: 0.1 });
        f.put('k3', K3, { face: 'neutral', arms: 'down', turn: -0.2 });
      },
    },
    {
      id: 'classroom: she brings a can to class (close)',
      a: W.reads, b: W.kids, look: CLASS, aperture: 3, shutterMax: 0.25,
      cam: (t) => ({ pos: H(TEACH).add(V(-0.8, 0.0, 1.9)), tgt: H(TEACH).add(V(-0.4, -0.35, 0)), fov: snap(t, W.brings, 50, 42) }),
      act: (t, f) => {
        setState(f.world, { critters: 0, t });
        f.put('teach', TEACH, { face: t > W.brings ? 'smug' : 'determined', arms: t > W.brings ? 'point' : 'coin', coinMark: '', turn: -0.4 });
      },
    },
    {
      id: 'classroom: the kids go crazy, animals appear',
      a: W.kids, b: W.tells, look: CLASS, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.kids, W.tells, P(SCHOOL, 0.3, 2.6).setY(1.25), P(SCHOOL, 0.2, 2.0).setY(1.1)), tgt: P(SCHOOL, 0.0, -0.2).setY(0.85), fov: 48 }),
      act: (t, f) => {
        setState(f.world, { critters: smoothstep(W.squish, W.squish + 1.2, t), t });
        const j = (k: number) => 7 * Math.abs(Math.sin(t * 8 + k));
        f.put('k1', K1, { face: 'laugh', arms: 'up', turn: 0.2, bob: j(0) });
        f.put('k2', K2, { face: 'laugh', arms: 'hammer', phase: (t * 2) % 1, turn: 0, bob: j(1) });
        f.put('k3', K3, { face: 'laugh', arms: 'belly', turn: -0.2, bob: j(2) });
      },
    },
    {
      id: 'soap works: "stop selling a cleaner. Sell a toy."',
      a: W.tells, b: W.colours, look: WORKS, aperture: 3,
      cam: (t) => ({ pos: move(t, W.tells, W.colours, P(FACTORY, 1.7, 2.6).setY(1.55), P(FACTORY, 1.6, 2.1).setY(1.5)), tgt: P(FACTORY, 1.4, -0.4).setY(1.25), fov: snap(t, W.sell, 50, 42) }),
      act: (t, f) => {
        setState(f.world, { chart: 'down', t });
        f.put('teach', P(FACTORY, 2.2, -0.5), { face: 'determined', arms: 'point', turn: -0.5 });
        f.put('boss', BOSS, { face: t > W.sell ? 'shock' : 'worried', arms: t > W.sell ? 'flail' : 'down', turn: 0.4 });
      },
    },
    {
      id: 'soap works: bright colours, the new name',
      a: W.colours, b: W.price, look: WORKS, hand: 0.7,
      cam: (t) => ({ pos: move(t, W.colours, W.price, P(FACTORY, -0.6, 3.4).setY(2.0), P(FACTORY, -1.0, 2.8).setY(2.0)), tgt: P(FACTORY, -1.8, -1.6).setY(1.85), fov: 52 }),
      act: (t, f) => {
        setState(f.world, { chart: 'none', name: t > W.name - 0.1, colour: (t - W.colours) * 2.2, t });
        f.put('chem', CHEM, { face: 'laugh', arms: 'hammer', phase: (t * 1.8) % 1, turn: -0.4 });
      },
    },
    {
      id: 'insert: 34 cents vs a dollar fifty',
      a: W.price, b: W.tv, look: WORKS, aperture: 4, shutterMax: 0.25,
      cam: (t) => ({ pos: move(t, W.price, W.tv, P(FACTORY, 2.6, 4.0).setY(1.55), P(FACTORY, 2.6, 3.6).setY(1.5)), tgt: P(FACTORY, 2.6, 1.2).setY(1.2), fov: 42 }),
      act: (t, f) => setState(f.world, { name: true, tags: true, t }),
    },
    {
      id: '1950s room: kids TV, the kid jumps up',
      a: W.tv, b: W.today, look: BRIGHT, dissolve: true, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.tv, W.today, P(HOME50, 0.8, 3.4).setY(1.3), P(HOME50, 0.6, 2.6).setY(1.2)), tgt: P(HOME50, -0.5, -1.6).setY(1.0), fov: snap(t, W.explodes, 52, 44) }),
      act: (t, f) => {
        setState(f.world, { t });
        const up = t > W.explodes;
        f.put('kid50', KID50, { face: up ? 'laugh' : 'smug', arms: up ? 'up' : 'down', turn: -0.6, bob: up ? 9 * Math.abs(Math.sin(t * 9)) : 0 });
      },
    },
    {
      id: 'soap works: three billion cans',
      a: W.today, b: W.because, look: WORKS, hand: 0.8,
      cam: (t) => ({ pos: move(t, W.today, W.because, P(FACTORY, 0.4, 4.6).setY(1.5), P(FACTORY, 0.6, 6.0).setY(3.2), easeInOutCubic), tgt: P(FACTORY, 0.3, 0).setY(0.8), fov: 52 }),
      act: (t, f) => {
        setState(f.world, { name: true, pile: easeOutCubic(remap(t, W.today, W.today + 1.0)), colour: 1, t });
        f.put('boss', P(FACTORY, 2.6, -0.8), { face: 'laugh', arms: 'up', turn: -0.2, bob: 6 * Math.abs(Math.sin(t * 7)) });
        f.put('chem', P(FACTORY, -2.4, -0.6), { face: 'laugh', arms: 'up', turn: 0.2, bob: 6 * Math.abs(Math.sin(t * 7 + 1)) });
      },
    },
    {
      id: 'classroom: the teacher looked at a wall cleaner and saw a toy',
      a: W.because, b: LOOP, look: CLASS, dissolve: true, aperture: 3,
      cam: (t) => ({ pos: move(t, W.because, LOOP, H(TEACH).add(V(-0.6, 0.0, 2.2)), H(TEACH).add(V(-0.5, -0.05, 1.6))), tgt: H(TEACH).add(V(-0.3, -0.3, 0)), fov: 46 }),
      act: (t, f) => {
        setState(f.world, { critters: 1, t });
        f.put('teach', TEACH, { face: t > W.saw ? 'laugh' : 'smug', arms: t > W.saw ? 'hips' : 'down', turn: -0.4 });
      },
    },
    // ---------------- skill 8: the loop shot lands exactly on the opening frame
    {
      id: 'loop: back to the opening frame',
      a: LOOP, b: W.end, look: CLASS, dissolve: true, aperture: 3,
      cam: () => ({ pos: OPEN_CAM.pos.clone(), tgt: OPEN_CAM.tgt.clone(), fov: OPEN_CAM.fov }),
      act: (_t, f) => openAct(W.open, f),
    },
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
type Who = 'boss' | 'chem' | 'm30' | 'm50' | 'teach' | 'k1' | 'k2' | 'k3' | 'kid50';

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
    this.shots = shots(LOOKS[mode]);
    void [PARLOR, WORKS, SLUMP, BRIGHT, CLASS];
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
    // costumes for this story's eras and jobs (skill 9); the hero (boss) is teal, not Ice King's coral
    this.cast = {
      boss: new Actor({ body: '#2a8a8a', shirt: '#ffffff', hat: 'none', hatColor: '#000000', hair: '#4a3020', scarf: '#e8c040', waistcoat: true, height: 1.6, seed: 54 }),
      chem: new Actor({ body: '#f4f2ec', shirt: '#9ab8d8', hat: 'none', hatColor: '#000000', hair: '#c8c4bc', mustache: true, glasses: true, belly: 0.4, height: 1.55, seed: 33 }),
      m30: new Actor({ body: '#6a7ab8', shirt: '#f2ecdc', hat: 'kerchief', hatColor: '#d8505a', hatStripes: '#f2e6c8', hair: '#6a4028', apron: '#f2ecdc', height: 1.5, blush: true, seed: 30 }),
      m50: new Actor({ body: '#f08ab8', shirt: '#ffffff', hat: 'bun', hatColor: '#3a8ad8', hair: '#e8c060', height: 1.52, blush: true, seed: 50 }),
      teach: new Actor({ body: '#e0a83a', shirt: '#ffffff', hat: 'bun', hatColor: '#4ab85a', hair: '#3a2418', scarf: '#ffffff', scarfDots: '#e8402e', height: 1.55, seed: 55 }),
      k1: new Actor({ body: '#e8402e', shirt: '#ffffff', hat: 'beanie', hatColor: '#3a8ad8', hatStripes: '#ffffff', hair: '#2a1a14', height: 1.0, blush: true, seed: 61 }),
      k2: new Actor({ body: '#3a8ad8', shirt: '#ffffff', hat: 'bun', hatColor: '#f08ab8', hair: '#c88a40', height: 0.95, blush: true, seed: 62 }),
      k3: new Actor({ body: '#4ab85a', shirt: '#ffffff', hat: 'cap', hatColor: '#f6c52a', hair: '#1a1210', height: 1.05, blush: true, seed: 63 }),
      kid50: new Actor({ body: '#8a5ad8', shirt: '#ffffff', hat: 'cap', hatColor: '#e8402e', hatStripes: '#ffffff', hair: '#8a5a2a', height: 1.05, blush: true, seed: 57 }),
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
    // the set's practicals (YOURS: whatever your set lights up)
    const w = this.world;
    for (const l of w.lamp) l.intensity = 4 * Math.max(0.4, look.lamp);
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
