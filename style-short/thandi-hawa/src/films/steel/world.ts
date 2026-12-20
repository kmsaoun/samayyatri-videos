// "Thandi Hawa" (Sachchi Kahaani #17): the sets. A London workshop of the 1850s with the converter (x 0), a big
// ironmaster's works (x 80), a newsroom (x 160), his own steelworks in the yard by day (x 240), an explainer board
// (x 320) and a city today with a steel bridge and a train (x 400). Units metres, y up, front +z.
// Signs use short English words and numbers only (one picture for the Hindi and the English versions).
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1856);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.45, 0.78, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();

export const FOUND = V(0, 0, 0);
export const FACT = V(80, 0, 0);
export const NEWS = V(160, 0, 0);
export const WORKS = V(240, 0, 0);
export const DIAG = V(320, 0, 0);
export const CITY = V(400, 0, 0);

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, R);
  return mesh(g, m, parent, x, y, z);
}
const flat = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const glow = (color: string, k = 1.2) => {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  m.color.multiplyScalar(k);
  return m;
};
function floor(parent: THREE.Object3D, w: number, d: number, m: THREE.Material, z = 0) {
  const g = new THREE.PlaneGeometry(w, d);
  planeUVs(g, w, d);
  g.rotateX(-Math.PI / 2);
  return mesh(g, m, parent, 0, 0, z, false);
}
export function signTex(lines: string[], bg: string, ink: string, w = 1024, h = 512, border = true) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    if (border) {
      c.strokeStyle = 'rgba(40,24,16,0.7)';
      c.lineWidth = 14;
      c.strokeRect(7, 7, w - 14, h - 14);
    }
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let fs = Math.floor((h * 0.72) / lines.length);
    c.font = `900 ${fs}px Inter`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    if (widest > w * 0.86) {
      fs = Math.floor((fs * w * 0.86) / widest);
      c.font = `900 ${fs}px Inter`;
    }
    lines.forEach((l, i) => c.fillText(l, w / 2, (h * (i + 0.5)) / lines.length + fs * 0.04));
  });
}
function sign(lines: string[], bg: string, ink: string, wM: number, hM: number, parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: signTex(lines, bg, ink, 1024, Math.round((1024 * hM) / wM)), roughness: 0.8 }));
  s.position.set(x, y, z);
  s.rotation.y = rotY;
  parent.add(s);
  return s;
}
function labelTex(txt: string, fill = '#ffffff', w = 1024, h = 200) {
  return canvasTexture(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let fs = Math.floor(h * 0.72);
    c.font = `900 ${fs}px Inter`;
    const tw = c.measureText(txt).width;
    if (tw > w * 0.9) {
      fs = Math.floor((fs * w * 0.9) / tw);
      c.font = `900 ${fs}px Inter`;
    }
    c.lineJoin = 'round';
    c.lineWidth = fs * 0.22;
    c.strokeStyle = '#2a1c18';
    c.strokeText(txt, w / 2, h / 2);
    c.fillStyle = fill;
    c.fillText(txt, w / 2, h / 2);
  });
}
/** A floating label; wM is about the width of the text itself (the canvas is sized to the word). */
function label(txt: string, wM: number, parent: THREE.Object3D, x: number, y: number, z: number, fill = '#ffffff') {
  const cw = Math.round(118 * txt.length + 90);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, (wM * 200) / cw), new THREE.MeshBasicMaterial({ map: labelTex(txt, fill, cw, 200), transparent: true, depthWrite: false }));
  m.position.set(x, y, z);
  m.renderOrder = 4;
  m.layers.set(1); // no ink outline round the label's plane
  m.visible = false;
  parent.add(m);
  return m;
}
/** A flat arrow pointing +x, length L; origin at the tail. */
function arrow(L: number, col: string, parent: THREE.Object3D, x: number, y: number, z: number, rotZ = 0, w = 0.22) {
  const s = new THREE.Shape();
  s.moveTo(0, -w / 2);
  s.lineTo(L - w * 1.4, -w / 2);
  s.lineTo(L - w * 1.4, -w * 1.2);
  s.lineTo(L, 0);
  s.lineTo(L - w * 1.4, w * 1.2);
  s.lineTo(L - w * 1.4, w / 2);
  s.lineTo(0, w / 2);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  const m = mesh(g, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3, roughness: 0.6 }), parent, x, y, z, false);
  m.rotation.z = rotZ;
  return m;
}
/** A newspaper page: masthead, date, headline, columns. */
function pageTex(date: string, head: string[], ink = '#2a1c18') {
  return canvasTexture(1024, 1400, (c) => {
    c.fillStyle = '#f2ead6';
    c.fillRect(0, 0, 1024, 1400);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 130px Inter';
    c.fillText('THE NEWS', 512, 120);
    c.fillRect(40, 210, 944, 8);
    c.font = '700 44px Inter';
    c.fillText(date, 512, 250);
    c.fillRect(40, 285, 944, 4);
    let fs = 190;
    c.font = `900 ${fs}px Inter`;
    const widest = Math.max(...head.map((l) => c.measureText(l).width));
    if (widest > 930) {
      fs = Math.floor((fs * 930) / widest);
      c.font = `900 ${fs}px Inter`;
    }
    c.fillStyle = '#b8282a';
    head.forEach((l, i) => c.fillText(l, 512, 420 + i * fs * 1.08));
    const y0 = 420 + head.length * fs * 1.08 + 10;
    c.fillStyle = '#8a8478';
    for (let col = 0; col < 3; col++) for (let r = 0; y0 + r * 34 < 1360; r++) c.fillRect(50 + col * 316, y0 + r * 34, r % 5 === 4 ? 180 : 290, 14);
  });
}

// ---------------------------------------------------------------- the converter: a pear-shaped iron pot on two
// trunnions; the group's origin is on the axle, tilt rotates it about x (positive: the mouth tips toward +z)
function converter(parent: THREE.Object3D, s = 1) {
  const g = new THREE.Group();
  parent.add(g);
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [[0.0, -1.05], [0.5, -1.05], [0.66, -0.85], [0.78, -0.4], [0.8, 0.05], [0.72, 0.45], [0.5, 0.85], [0.36, 1.1], [0.34, 1.25], [0.3, 1.25]];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r * s, y * s));
  const iron = new THREE.MeshStandardMaterial({ color: '#8a9cc0', roughness: 0.5, metalness: 0.12, side: THREE.DoubleSide });
  const body = mesh(new THREE.LatheGeometry(pts, 40), iron, g);
  void body;
  for (const y of [-0.7, -0.1, 0.5]) mesh(new THREE.TorusGeometry(((y < 0 ? 0.74 : 0.7) + 0.03) * s, 0.035 * s, 8, 40), flat('#56607a', 0.5, 0.2), g, 0, y * s, 0).rotation.x = Math.PI / 2;
  // the trunnions (stubs on the axle) and a ring around the belly
  for (const sd of [-1, 1]) mesh(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 0.4 * s, 16), flat('#3a3c48', 0.4, 0.6), g, sd * 0.95 * s, 0, 0).rotation.z = Math.PI / 2;
  // the glowing mouth
  const mouth = mesh(new THREE.CircleGeometry(0.3 * s, 24), glow('#ffb040', 1.5), g, 0, 1.24 * s, 0, false);
  mouth.rotation.x = -Math.PI / 2;
  // the wind box under the bottom and its tuyere holes
  mesh(new THREE.CylinderGeometry(0.42 * s, 0.42 * s, 0.18 * s, 24), flat('#3a3c48', 0.5, 0.5), g, 0, -1.14 * s, 0);
  const holes: THREE.Mesh[] = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const r = k === 0 ? 0 : 0.26;
    const h = mesh(new THREE.CircleGeometry(0.045 * s, 12), glow('#ff9a30', 1.1), g, Math.cos(a) * r * s, -1.235 * s, Math.sin(a) * r * s, false);
    h.rotation.x = Math.PI / 2;
    holes.push(h);
  }
  // the flame: nested additive cones at the mouth (scaled by the film)
  const flame = new THREE.Group();
  flame.position.set(0, 1.25 * s, 0);
  g.add(flame);
  const cols = ['#ff7a20', '#ffb030', '#fff0a0'];
  cols.forEach((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 - i * 0.1, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    m.color.multiplyScalar(1.3);
    const cone = mesh(new THREE.ConeGeometry((0.34 - i * 0.09) * s, (1 - i * 0.2) * s, 20, 1, true), m, flame, 0, ((1 - i * 0.2) * s) / 2, 0, false);
    cone.renderOrder = 5;
    cone.layers.set(1);
  });
  flame.scale.set(1, 0.001, 1);
  flame.visible = false;
  g.userData = { flame, mouth, holes };
  return g;
}

export interface World {
  conv: THREE.Group; // the converter in the workshop
  conv2: THREE.Group; // the converters in his own works
  sparks: THREE.Mesh[];
  puffs: THREE.Mesh[]; // air going into the bottom
  ladle: THREE.Group;
  stream: THREE.Mesh; // molten iron or steel, pouring
  mouldFill: THREE.Mesh;
  lever: THREE.Object3D;
  clockHands: THREE.Object3D[];
  crucible: THREE.Group;
  // factory
  bar: THREE.Group; // the steel bar on the anvil, which breaks: userData.parts
  licence: THREE.Mesh;
  bag: THREE.Mesh;
  // news
  page: THREE.Mesh;
  // works
  cart: THREE.Group;
  price: { old: THREE.Mesh; neu: THREE.Mesh; cross: THREE.Mesh };
  smoke: THREE.Mesh[];
  // diagram
  dg: { dots: THREE.Mesh[]; fires: THREE.Mesh[]; airs: THREE.Object3D[]; heat: THREE.Object3D[]; thermo: THREE.Mesh; o2: THREE.Mesh[] };
  dlabels: Record<string, THREE.Object3D>;
  // city
  train: THREE.Group;
  clabel: THREE.Object3D;
  lamps: THREE.PointLight[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#4a2e1a', seed: 4, grime: 0 });
  const iron = flat('#3a3a42', 0.5, 0.4);

  // ================================================================ the workshop (London, 1856): cream walls with a teal
  // dado, tall windows of blue sky, a stone floor; the converter in the middle, the old furnace and its clock on the
  // left, the counter with the price on the right, a crane with a ladle
  const fo = new THREE.Group();
  fo.position.copy(FOUND);
  root.add(fo);
  floor(fo, 20, 16, paint('slabs', { base: '#c8b898', seed: 11 }));
  const wallM = flat('#f4e6c4', 0.95);
  const teal = flat('#2f8a92', 0.8);
  box(20, 6, 0.3, wallM, fo, 0, 3, -4.6);
  box(0.3, 6, 14, wallM, fo, -6.2, 3, 0);
  box(0.3, 6, 14, wallM, fo, 6.2, 3, 0);
  box(20, 1.2, 0.06, teal, fo, 0, 0.6, -4.43);
  box(0.06, 1.2, 14, teal, fo, -6.03, 0.6, 0);
  box(0.06, 1.2, 14, teal, fo, 6.03, 0.6, 0);
  box(20, 0.14, 0.1, woodDark, fo, 0, 1.22, -4.42);
  // roof beams
  for (let k = -3; k <= 3; k++) box(0.25, 0.3, 14, woodDark, fo, k * 2.0, 5.7, -0.5);
  const skyWin = new THREE.MeshStandardMaterial({ color: '#9fd8f4', emissive: '#90d0f0', emissiveIntensity: 0.6 });
  for (const x of [-2.6, 2.6]) {
    box(1.6, 2.6, 0.05, skyWin, fo, x, 3.4, -4.44);
    for (const [w, h, dx, y] of [[1.8, 0.12, 0, 4.75], [1.8, 0.12, 0, 2.05], [0.1, 2.6, 0, 3.4], [1.8, 0.08, 0, 3.4]] as number[][]) box(w, h, 0.12, woodDark, fo, x + dx, y, -4.4);
  }
  // the converter on its stands, the blower pipe and lever
  const conv = converter(fo, 1);
  conv.position.set(0, 1.75, -1.9);
  for (const sd of [-1, 1]) {
    box(0.4, 1.75, 0.6, paint('brick', { base: '#b86a48', seed: 12 }), fo, sd * 1.25, 0.875, -1.9);
    box(0.5, 0.12, 0.7, iron, fo, sd * 1.25, 1.8, -1.9);
  }
  const pipe = mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 12), flat('#6a6c78', 0.4, 0.6), fo, 2.9, 0.35, -1.9);
  pipe.rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 12), flat('#6a6c78', 0.4, 0.6), fo, 1.3, 0.6, -1.9);
  // the blowing engine: a box with a big wheel and the lever
  box(1.1, 1.4, 1.0, flat('#2f6aa8', 0.6, 0.2), fo, 4.4, 0.7, -2.0);
  const wheel = mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 32), flat('#3a3c48', 0.4, 0.6), fo, 4.4, 1.6, -1.45);
  void wheel;
  const lever = new THREE.Group();
  lever.position.set(3.7, 1.0, -1.45);
  fo.add(lever);
  box(0.07, 0.9, 0.07, flat('#c8a03a', 0.4, 0.6), lever, 0, 0.45, 0);
  mesh(new THREE.SphereGeometry(0.09, 12, 8), flat('#b8282a', 0.5), lever, 0, 0.92, 0);
  sign(['AIR'], '#fff6dc', '#2f6aa8', 0.8, 0.4, fo, 4.4, 1.15, -1.49);
  // air puffs going into the wind box (moved by the film)
  const puffM = new THREE.MeshStandardMaterial({ color: '#e8f6ff', emissive: '#bfe4ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.8, depthWrite: false });
  const puffs = Array.from({ length: 14 }, () => mesh(new THREE.SphereGeometry(0.07, 10, 8), puffM.clone(), fo, 0, -5, 0, false));
  // sparks (positions set by the film, world space under the workshop group)
  const sparks = Array.from({ length: 90 }, (_, i) => mesh(new THREE.SphereGeometry(0.025 + (i % 3) * 0.012, 6, 5), glow(['#ffd060', '#ff9a30', '#fff2b0'][i % 3], 1.6), fo, 0, -5, 0, false));
  for (const s of sparks) s.layers.set(1);
  // the crane and ladle (front right of the converter)
  box(0.25, 5.4, 0.25, woodDark, fo, 2.8, 2.7, -3.6);
  box(3.6, 0.25, 0.25, woodDark, fo, 1.2, 5.3, -3.6);
  const ladle = new THREE.Group();
  fo.add(ladle);
  mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#4a4c58', roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }), ladle, 0, 0, 0);
  mesh(new THREE.CircleGeometry(0.28, 20), flat('#3a3c48', 0.5, 0.5), ladle, 0, -0.25, 0).rotation.x = Math.PI / 2;
  const molten = mesh(new THREE.CircleGeometry(0.34, 20), glow('#ff9a30', 1.4), ladle, 0, 0.2, 0, false);
  molten.rotation.x = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.38, 0.03, 6, 24, Math.PI), iron, ladle, 0, 0.25, 0);
  ladle.position.set(1.6, 2.2, -0.9);
  const stream = mesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 10), glow('#ffb040', 1.5), fo, 0, -5, 0, false);
  // the mould in front (steel pours in, glowing)
  box(1.0, 0.35, 0.6, flat('#8a8ea0', 0.6, 0.1), fo, 0, 0.175, -0.2);
  const mouldFill = box(0.86, 0.02, 0.46, glow('#ffd070', 1.5), fo, 0, 0.36, -0.2);
  mouldFill.visible = false;
  // the old furnace on the left: brick, a glowing door, a chimney; the clock above it; a small crucible
  box(1.8, 1.5, 1.4, paint('brick', { base: '#a85a3e', seed: 13 }), fo, -4.4, 0.75, -3.2);
  box(0.7, 0.5, 0.05, glow('#ff8a30', 1.2), fo, -4.4, 0.7, -2.48);
  box(0.6, 4.4, 0.6, paint('brick', { base: '#a85a3e', seed: 14 }), fo, -4.4, 3.7, -3.6);
  sign(['1 DAY'], '#fff6dc', '#2a1c18', 0.9, 0.45, fo, -4.4, 1.75, -2.49);
  const clock = new THREE.Group();
  clock.position.set(-2.0, 3.9, -4.42);
  fo.add(clock);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32), flat('#fbf6e8', 0.6), clock, 0, 0, 0.03).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), woodDark, clock, 0, 0, 0.06);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    box(0.03, k % 3 ? 0.06 : 0.1, 0.01, flat('#2a1c18'), clock, Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0.07).rotation.z = -a;
  }
  const clockHands: THREE.Object3D[] = [];
  for (const [L, w] of [[0.28, 0.05], [0.4, 0.03]]) {
    const hg = new THREE.Group();
    hg.position.set(0, 0, 0.08);
    clock.add(hg);
    box(w, L, 0.01, flat('#2a1c18'), hg, 0, L / 2, 0);
    clockHands.push(hg);
  }
  const crucible = new THREE.Group();
  fo.add(crucible);
  mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 14), flat('#8a6a5a', 0.8), crucible, 0, 0.12, 0);
  const cf = mesh(new THREE.CircleGeometry(0.12, 14), glow('#ffb040', 1.3), crucible, 0, 0.245, 0, false);
  cf.rotation.x = -Math.PI / 2;
  crucible.position.set(-3.7, 0, -1.9);
  // the counter on the right: a cushion with a small steel bar and a gold bar, both "£50"
  box(1.6, 0.08, 0.8, paint('wood', { base: '#7a4a28', seed: 15 }), fo, 4.4, 1.0, 0.4);
  box(1.5, 0.96, 0.7, paint('wood', { base: '#5a3820', seed: 16 }), fo, 4.4, 0.48, 0.4);
  box(1.0, 0.08, 0.5, flat('#3a5ac8', 0.9), fo, 4.4, 1.08, 0.4);
  box(0.32, 0.07, 0.1, flat('#c8ccd8', 0.25, 0.85), fo, 4.2, 1.155, 0.45);
  box(0.32, 0.1, 0.12, flat('#f0c030', 0.3, 0.8), fo, 4.65, 1.17, 0.45);
  sign(['£50'], '#fff6dc', '#b8282a', 0.34, 0.2, fo, 4.2, 1.3, 0.55);
  sign(['£50'], '#fff6dc', '#b8282a', 0.34, 0.2, fo, 4.65, 1.32, 0.55);
  sign(['STEEL', '£50 / TON'], '#2f8a92', '#fff2a8', 2.0, 1.0, fo, 4.3, 3.0, -4.43);
  // barrels, scrap, a coal heap
  for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 16), paint('wood', { base: '#8a5a32', seed: 17 + k }), fo, -5.4 + k * 0.1, 0.4, -0.4 + k * 0.7);
  const coal = mesh(new THREE.ConeGeometry(0.9, 0.6, 12), flat('#2a2a30', 1), fo, -2.6, 0.3, -3.6, false);
  void coal;
  const lampF = new THREE.PointLight('#ffb060', 0, 9, 1.6);
  lampF.position.set(0, 3.4, -0.8);
  fo.add(lampF);

  // ================================================================ the ironmaster's big works: sage-green walls,
  // high windows, an anvil with the steel bar that breaks, a furnace glow behind, a desk with a money bag
  const fa = new THREE.Group();
  fa.position.copy(FACT);
  root.add(fa);
  floor(fa, 20, 16, paint('slabs', { base: '#a89a88', seed: 21 }));
  const sage = flat('#8ab898', 0.95);
  box(20, 6.5, 0.3, sage, fa, 0, 3.25, -4.2);
  box(0.3, 6.5, 14, sage, fa, -6, 3.25, 0);
  box(0.3, 6.5, 14, sage, fa, 6, 3.25, 0);
  box(20, 1.0, 0.06, flat('#3a6a52', 0.8), fa, 0, 0.5, -4.03);
  for (let k = -2; k <= 2; k++) {
    box(1.0, 1.6, 0.05, skyWin, fa, k * 2.2, 4.6, -4.04);
    box(1.1, 0.1, 0.1, woodDark, fa, k * 2.2, 3.75, -4.0);
  }
  sign(['IRON WORKS'], '#3a6a52', '#ffe6a0', 3.2, 0.7, fa, 0, 3.2, -4.03);
  box(2.4, 2.2, 1.4, paint('brick', { base: '#9a6a52', seed: 22 }), fa, -3.6, 1.1, -3.3);
  box(1.0, 0.7, 0.05, glow('#ff8a30', 1.2), fa, -3.6, 0.9, -2.58);
  // the anvil
  box(0.5, 0.55, 0.4, iron, fa, 0, 0.275, -1.2);
  box(0.9, 0.22, 0.36, flat('#4a4c58', 0.35, 0.7), fa, 0, 0.66, -1.2);
  const bar = new THREE.Group();
  bar.position.set(0, 0.8, -1.2);
  fa.add(bar);
  const steelM = flat('#c8ccd8', 0.25, 0.85);
  const parts: THREE.Mesh[] = [];
  for (let k = 0; k < 2; k++) parts.push(box(0.36, 0.06, 0.08, steelM, bar, (k ? 1 : -1) * 0.18, 0, 0));
  for (let k = 0; k < 8; k++) {
    const sh = mesh(new THREE.TetrahedronGeometry(0.035 + R() * 0.02), steelM, bar, 0, 0, 0, false);
    sh.visible = false;
    parts.push(sh);
  }
  bar.userData = { parts };
  // a desk with the licence paper and a money bag
  box(1.6, 0.08, 0.8, paint('wood', { base: '#6a4224', seed: 23 }), fa, 2.6, 0.95, -0.9);
  box(1.5, 0.9, 0.7, paint('wood', { base: '#5a3820', seed: 24 }), fa, 2.6, 0.45, -0.9);
  const licence = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: signTex(['LICENCE', '£'], '#fbf6e8', '#2a1c18', 600, 800), roughness: 0.9 }));
  licence.rotation.x = -Math.PI / 2;
  licence.position.set(2.4, 1.0, -0.85);
  fa.add(licence);
  const bag = mesh(new THREE.SphereGeometry(0.2, 14, 10), flat('#c8a060', 0.9), fa, 3.0, 1.15, -0.95);
  bag.scale.set(1, 1.1, 1);
  sign(['£'], '#c8a060', '#5a3820', 0.18, 0.18, fa, 3.0, 1.17, -0.74);
  for (let k = 0; k < 6; k++) box(1.2, 0.08, 0.1, steelM, fa, 4.4, 0.06 + k * 0.09, -2.4 + (k % 2) * 0.12);
  const lampA = new THREE.PointLight('#ffb060', 0, 8, 1.6);
  lampA.position.set(-2.4, 2.2, -1.6);
  fa.add(lampA);

  // ================================================================ the newsroom: soft violet walls, a desk, the paper
  const nw = new THREE.Group();
  nw.position.copy(NEWS);
  root.add(nw);
  floor(nw, 14, 12, paint('wood', { base: '#6a4628', seed: 31 }));
  const nwall = flat('#c8a0d8', 0.95);
  box(14, 4.5, 0.3, nwall, nw, 0, 2.25, -3.2);
  box(0.3, 4.5, 10, nwall, nw, -4.5, 2.25, 0);
  box(14, 1.0, 0.06, paint('wood', { base: '#5a3a22', seed: 32 }), nw, 0, 0.5, -3.03);
  box(2.6, 1.7, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd0ec', emissive: '#8fc4e4', emissiveIntensity: 0.45 }), nw, 1.6, 2.4, -3.02);
  for (const [w, h, y] of [[2.8, 0.1, 3.3], [2.8, 0.1, 1.52], [0.08, 1.7, 2.4]] as number[][]) box(w, h, 0.12, woodDark, nw, 1.6, y, -2.97);
  for (let k = 0; k < 3; k++) {
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.68), new THREE.MeshStandardMaterial({ map: pageTex('1857', ['NEWS']) }));
    pp.position.set(-3.2 + k * 0.6, 2.2 + (k % 2) * 0.1, -3.03);
    pp.rotation.z = (k - 1) * 0.05;
    nw.add(pp);
  }
  box(2.2, 0.08, 0.95, paint('wood', { base: '#5a3a22', seed: 33 }), nw, 0, 0.78, -1.0);
  box(2.1, 0.74, 0.06, paint('wood', { base: '#4a2e1a', seed: 34 }), nw, 0, 0.39, -0.55);
  for (const dx of [-1.0, 1.0]) box(0.08, 0.74, 0.9, woodDark, nw, dx, 0.39, -1.0);
  for (let k = 0; k < 4; k++) box(0.34, 0.03, 0.25, flat('#ece4d0', 0.9), nw, -0.7, 0.835 + k * 0.035, -1.1).rotation.y = k * 0.15;
  const lampG = new THREE.Group();
  lampG.position.set(-0.95, 0.82, -1.2);
  nw.add(lampG);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), flat('#c8a03a', 0.4, 0.6), lampG, 0, 0.15, 0);
  mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2a8a4a', emissive: '#1a6a3a', emissiveIntensity: 0.4, side: THREE.DoubleSide }), lampG, 0, 0.33, 0).rotation.z = 0.15;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.85), new THREE.MeshStandardMaterial({ map: pageTex('1857', ['FRAUD!']), roughness: 0.9 }));
  page.position.set(0.3, 0.83, -0.85);
  page.rotation.x = -Math.PI / 2;
  nw.add(page);
  const lampN = new THREE.PointLight('#ffe0a0', 0, 8, 1.5);
  lampN.position.set(-0.6, 2.0, 0.2);
  nw.add(lampN);

  // ================================================================ his own steelworks, by day: yellow-brick sheds, tall
  // chimneys, a gate with the sign, cobbles, a cart of clean ore, the price board, stacked rails
  const wk = new THREE.Group();
  wk.position.copy(WORKS);
  root.add(wk);
  floor(wk, 80, 60, paint('cobbles', { base: '#b8a890', seed: 41 }), -10);
  const ybrick = paint('brick', { base: '#e0b860', seed: 42 });
  box(16, 5, 4, ybrick, wk, 0, 2.5, -9);
  box(16.4, 0.4, 4.4, flat('#5a6a8a', 0.8), wk, 0, 5.2, -9);
  for (const x of [-5, 5]) {
    mesh(new THREE.CylinderGeometry(0.5, 0.7, 12, 16), ybrick, wk, x, 6, -10);
    box(1.6, 0.4, 1.6, flat('#4a4a56', 0.6), wk, x, 12.1, -10);
  }
  const smokeM = new THREE.MeshStandardMaterial({ color: '#e8e8f0', transparent: true, opacity: 0.6, depthWrite: false, roughness: 1 });
  const smoke = Array.from({ length: 12 }, () => mesh(new THREE.SphereGeometry(0.6, 10, 8), smokeM.clone(), wk, 0, -20, 0, false));
  // big doors and windows on the shed
  for (const x of [-4.5, 4.5]) box(2.6, 1.6, 0.05, skyWin, wk, x, 3.0, -6.98);
  box(3.4, 3.4, 0.05, glow('#ff9a40', 0.9), wk, 0, 1.7, -6.98);
  // two converters glowing inside the door
  const conv2 = converter(wk, 0.8);
  conv2.position.set(0, 1.6, -7.8);
  // the gate with the sign
  for (const x of [-3.0, 3.0]) box(0.5, 4.2, 0.5, ybrick, wk, x, 2.1, -3.0);
  sign(['STEEL WORKS'], '#2f6aa8', '#ffe680', 5.4, 1.0, wk, 0, 4.0, -2.95);
  // the price board on a stand at the front left: old price, a red cross, the new price that flips up
  const stand = new THREE.Group();
  stand.position.set(-2.0, 0, 0.6);
  wk.add(stand);
  box(0.1, 1.6, 0.1, woodDark, stand, -0.7, 0.8, 0);
  box(0.1, 1.6, 0.1, woodDark, stand, 0.7, 0.8, 0);
  box(1.7, 1.2, 0.06, flat('#2a3a2a', 0.9), stand, 0, 1.9, 0);
  sign(['STEEL / TON'], '#2a3a2a', '#ffffff', 1.5, 0.3, stand, 0, 2.3, 0.04);
  const old = sign(['£50'], '#2a3a2a', '#ffffff', 1.4, 0.7, stand, 0, 1.75, 0.04);
  const cross = box(1.4, 0.12, 0.02, flat('#e03a3a', 0.6), stand, 0, 1.75, 0.08);
  cross.rotation.z = 0.35;
  cross.visible = false;
  const neu = sign(['£4'], '#f0c030', '#2a1c18', 1.4, 0.75, stand, 0, 1.75, 0.1);
  neu.visible = false;
  // stacked rails and bars, barrels
  for (let k = 0; k < 6; k++) box(3.0, 0.1, 0.12, flat('#c0c4d0', 0.3, 0.8), wk, 3.6, 0.06 + k * 0.11, 0.2 + (k % 2) * 0.15);
  for (let k = 0; k < 6; k++) box(3.0, 0.1, 0.12, flat('#c0c4d0', 0.3, 0.8), wk, 3.6, 0.06 + k * 0.11, -0.6 + (k % 2) * 0.15);
  // the cart with clean ore
  const cart = new THREE.Group();
  wk.add(cart);
  box(1.6, 0.5, 1.0, paint('wood', { base: '#8a5a32', seed: 43 }), cart, 0, 0.7, 0);
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), woodDark, cart, sx, 0.3, sz);
  const ore = mesh(new THREE.SphereGeometry(0.6, 12, 8), flat('#8a8ea0', 0.9), cart, 0, 0.95, 0);
  ore.scale.set(1.2, 0.5, 0.75);
  sign(['CLEAN IRON'], '#fff6dc', '#2a1c18', 1.4, 0.32, cart, 0, 0.72, 0.52);
  cart.position.set(1.5, 0, 0.0);
  // a tree or two, a fence
  for (const [x, z] of [[-9, -5], [9, -4], [-12, -12]]) {
    mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.4, 8), woodDark, wk, x, 1.2, z);
    mesh(new THREE.SphereGeometry(1.4, 12, 10), flat('#5aa040', 0.9), wk, x, 3.4, z, false);
  }

  // ================================================================ the explainer board: soft blue, flat; a big cutaway
  // converter with molten iron, black specks of "carbon", blue air bubbles from the bottom, flames, heat arrows, a
  // thermometer
  const dg = new THREE.Group();
  dg.position.copy(DIAG);
  root.add(dg);
  mesh(new THREE.PlaneGeometry(40, 24), flat('#bfe0f4', 1), dg, 0, 6, -2, false);
  floor(dg, 60, 50, flat('#b4d8f0', 1), 14);
  const potS = new THREE.Shape();
  potS.moveTo(-1.6, -2.2);
  potS.lineTo(1.6, -2.2);
  potS.quadraticCurveTo(2.6, -1.6, 2.6, 0.2);
  potS.quadraticCurveTo(2.6, 1.6, 1.2, 2.6);
  potS.lineTo(0.8, 3.2);
  potS.lineTo(-0.8, 3.2);
  potS.lineTo(-1.2, 2.6);
  potS.quadraticCurveTo(-2.6, 1.6, -2.6, 0.2);
  potS.quadraticCurveTo(-2.6, -1.6, -1.6, -2.2);
  const pot = mesh(new THREE.ExtrudeGeometry(potS, { depth: 0.1, bevelEnabled: false }), flat('#8a9ab8', 0.5, 0.1), dg, 0, 4.6, -1.6, false);
  void pot;
  const fillS = new THREE.Shape();
  fillS.moveTo(-1.4, -1.95);
  fillS.lineTo(1.4, -1.95);
  fillS.quadraticCurveTo(2.3, -1.4, 2.3, 0.2);
  fillS.lineTo(2.25, 0.6);
  fillS.lineTo(-2.25, 0.6);
  fillS.lineTo(-2.3, 0.2);
  fillS.quadraticCurveTo(-2.3, -1.4, -1.4, -1.95);
  mesh(new THREE.ExtrudeGeometry(fillS, { depth: 0.05, bevelEnabled: false }), glow('#ff8a30', 1.1), dg, 0, 4.6, -1.45, false);
  const dots: THREE.Mesh[] = [];
  const fires: THREE.Mesh[] = [];
  const fireM = new THREE.MeshBasicMaterial({ color: '#ffe060', toneMapped: false, transparent: true });
  for (let k = 0; k < 16; k++) {
    const x = -1.9 + (k % 6) * 0.75 + (Math.floor(k / 6) % 2) * 0.35;
    const y = 4.6 - 1.5 + Math.floor(k / 6) * 0.65 + R() * 0.2;
    dots.push(mesh(new THREE.CircleGeometry(0.11, 12), flat('#1e1a1c', 0.9), dg, x, y, -1.32, false));
    const f = new THREE.Shape();
    f.moveTo(-0.14, 0);
    f.quadraticCurveTo(-0.16, 0.22, 0, 0.42);
    f.quadraticCurveTo(0.16, 0.22, 0.14, 0);
    f.quadraticCurveTo(0, -0.08, -0.14, 0);
    const fm = mesh(new THREE.ShapeGeometry(f), fireM.clone(), dg, x, y - 0.08, -1.3, false);
    fm.visible = false;
    fires.push(fm);
  }
  // air: blue arrows up through the bottom, small "O" bubbles rising
  const airs: THREE.Object3D[] = [-1.0, 0, 1.0].map((x) => arrow(1.6, '#3a8ae8', dg, x, 1.2, -1.2, Math.PI / 2, 0.3));
  for (const a of airs) a.visible = false;
  const o2: THREE.Mesh[] = [];
  for (let k = 0; k < 14; k++) {
    const b = mesh(new THREE.RingGeometry(0.07, 0.12, 16), flat('#e8f4ff', 0.5), dg, 0, -10, -1.28, false);
    o2.push(b);
  }
  // heat arrows out of the mouth and a thermometer on the right
  const heat: THREE.Object3D[] = [-0.5, 0.5].map((x, i) => arrow(1.8, '#e83a3a', dg, x + (i ? 0.1 : -0.1), 8.0, -1.2, Math.PI / 2 + (i ? -0.25 : 0.25), 0.3));
  for (const h of heat) h.visible = false;
  box(0.5, 4.2, 0.08, flat('#ffffff', 0.6), dg, 3.4, 4.6, -1.5);
  mesh(new THREE.CircleGeometry(0.45, 20), glow('#e83a3a', 1.0), dg, 3.4, 2.4, -1.42, false);
  const thermo = box(0.26, 1, 0.04, glow('#e83a3a', 1.0), dg, 3.4, 2.9, -1.42);
  const dlabels: Record<string, THREE.Object3D> = {
    air: label('AIR', 1.6, dg, -2.4, 2.3, -1.0, '#ffffff'),
    oxygen: label('OXYGEN', 3.2, dg, 0.0, 0.9, -1.0, '#9fd8ff'),
    carbon: label('CARBON', 3.0, dg, 0.0, 6.1, -1.0, '#ffffff'),
    fire: label('FIRE!', 2.2, dg, -1.9, 6.9, -1.0, '#ffe23a'),
    heat: label('HEAT', 2.2, dg, 1.9, 9.4, -1.0, '#ffb0a0'),
    hotter: label('HOTTER!', 2.8, dg, 2.4, 7.7, -1.0, '#ffe23a'),
  };
  const dlamp = new THREE.PointLight('#fff0d8', 0, 24, 1.2);
  dlamp.position.set(0, 6, 8);
  dg.add(dlamp);

  // ================================================================ the city today: a river, a steel truss bridge in
  // bright blue, a train crossing, tall towers behind, a crane, a blue sky
  const ct = new THREE.Group();
  ct.position.copy(CITY);
  root.add(ct);
  floor(ct, 200, 160, paint('grass', { base: '#7ab84a', seed: 51 }), -40);
  const river = mesh(new THREE.PlaneGeometry(200, 14), new THREE.MeshStandardMaterial({ color: '#3a9ad8', roughness: 0.25, metalness: 0.1 }), ct, 0, 0.05, -6, false);
  river.rotation.x = -Math.PI / 2;
  const blue = flat('#2f7ad8', 0.45, 0.4);
  const deckY = 4.2;
  box(60, 0.4, 3.2, flat('#6a7080', 0.6, 0.3), ct, 0, deckY, -6);
  for (const x of [-12, 0, 12]) box(1.4, deckY, 2.6, paint('stone', { base: '#c8c0b0', seed: 52 }), ct, x, deckY / 2, -6);
  for (const z of [-7.5, -4.5]) {
    box(60, 0.3, 0.3, blue, ct, 0, deckY + 3.0, z);
    box(60, 0.3, 0.3, blue, ct, 0, deckY + 0.3, z);
    for (let k = -14; k <= 14; k++) {
      box(0.22, 3.0, 0.22, blue, ct, k * 2.0, deckY + 1.6, z);
      const d = box(0.18, 3.6, 0.18, blue, ct, k * 2.0 + 1.0, deckY + 1.6, z);
      d.rotation.z = (k % 2 ? 1 : -1) * 0.6;
    }
  }
  for (let k = -14; k <= 14; k += 2) box(0.18, 0.18, 3.2, blue, ct, k * 2.0, deckY + 3.0, -6);
  // the train
  const train = new THREE.Group();
  ct.add(train);
  const carCols = ['#e8b030', '#e05a3a', '#3aa060', '#e8b030', '#7a4ab0'];
  carCols.forEach((c, i) => {
    const car = box(3.4, 1.5, 1.7, flat(c, 0.5, 0.2), train, -i * 3.6, 1.0, 0);
    void car;
    for (let w = 0; w < 4; w++) box(0.5, 0.45, 0.02, flat('#cfe8f8', 0.2, 0.3), train, -i * 3.6 - 1.2 + w * 0.8, 1.25, 0.86);
  });
  box(1.0, 0.3, 1.5, flat('#2a2a30', 0.5), train, 1.6, 1.6, 0);
  train.position.set(0, deckY + 0.2, -6);
  // towers behind
  const winTex = canvasTexture(256, 512, (c) => {
    c.fillStyle = '#8ab8e0';
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = '#e8f4ff';
    for (let y = 8; y < 512; y += 28) for (let x = 10; x < 256; x += 40) c.fillRect(x, y, 26, 16);
  });
  for (let k = 0; k < 12; k++) {
    const h = 14 + R() * 26;
    const w = 4 + R() * 4;
    const m = new THREE.MeshStandardMaterial({ map: winTex, color: ['#ffffff', '#f4e8d8', '#dce8f8', '#f8f0f8'][k % 4], roughness: 0.4, metalness: 0.2 });
    box(w, h, w, m, ct, -40 + k * 7 + R() * 2, h / 2, -26 - R() * 14);
  }
  // a crane
  box(0.6, 30, 0.6, flat('#f0c030', 0.5), ct, 18, 15, -24);
  box(18, 0.6, 0.6, flat('#f0c030', 0.5), ct, 14, 30, -24);
  const clabel = label('STEEL', 6.0, ct, 0, deckY + 5.2, -4.2, '#ffe23a');

  const lamps = [lampF, lampA, lampN, dlamp];
  return { conv, conv2, sparks, puffs, ladle, stream, mouldFill, lever, clockHands, crucible, bar, licence, bag, page, cart, price: { old, neu, cross }, smoke, dg: { dots, fires, airs, heat, thermo, o2 }, dlabels, train, clabel, lamps };
}
