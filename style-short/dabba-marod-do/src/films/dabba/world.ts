// "Dabba Marod Do" (Sachchi Kahaani #13): the sets. A 1899 bicycle shop (x 0), sand dunes by the sea (x 80), a
// newsroom (x 160), the field at Le Mans with a crowd and flags (x 240), an explainer board (x 320) and a modern
// airliner's wing in the sky (x 400). Units metres, y up, front +z.
// The flying machine's wings and the cardboard box really twist: warp() bends their vertices about the long axis.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1899);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.45, 0.78, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();

export const SHOP = V(0, 0, 0);
export const DUNES = V(80, 0, 0);
export const NEWS = V(160, 0, 0);
export const FIELD = V(240, 0, 0);
export const DIAG = V(320, 0, 0);
export const JET = V(400, 0, 0);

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
      c.strokeStyle = 'rgba(0,0,0,0.6)';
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
function labelTex(txt: string, fill = '#ffffff', w = 1024, h = 200) {
  return canvasTexture(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let fs = Math.floor(h * 0.7);
    c.font = `900 ${fs}px Inter`;
    const tw = c.measureText(txt).width;
    if (tw > w * 0.92) {
      fs = Math.floor((fs * w * 0.92) / tw);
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
function label(txt: string, wM: number, parent: THREE.Object3D, x: number, y: number, z: number, fill = '#ffffff') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, wM * 0.195), new THREE.MeshBasicMaterial({ map: labelTex(txt, fill), transparent: true, depthWrite: false }));
  m.position.set(x, y, z);
  m.renderOrder = 4;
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

// ---------------------------------------------------------------- things that twist
/** A long box along x with many segments, its base positions kept: warp() twists it about the x axis. */
function twistBox(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number, segs = 24) {
  const g = new THREE.BoxGeometry(w, h, d, segs, 1, 1);
  boxUVs(g, w, h, d, R);
  const o = mesh(g, m, parent, x, y, z);
  o.userData.base = (g.attributes.position.array as Float32Array).slice();
  o.userData.half = w / 2;
  return o;
}
/** Twist a twistBox: each slice turns about the x axis by k * (x / half) radians (k > 0: the +x end tips up at the
 *  front). sym: both ends turn the same way (false: opposite, like a wrung box or warped wings). */
export function warp(o: THREE.Mesh, k: number) {
  const base = o.userData.base as Float32Array;
  const half = o.userData.half as number;
  const g = o.geometry as THREE.BufferGeometry;
  const p = g.attributes.position.array as Float32Array;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i];
    const y = base[i + 1];
    const z = base[i + 2];
    const a = (k * x) / half;
    const c = Math.cos(a);
    const s = Math.sin(a);
    p[i] = x;
    p[i + 1] = y * c - z * s;
    p[i + 2] = y * s + z * c;
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
}

/** The flying machine (a 1900s biplane): two cloth wings on wooden struts, a front elevator, twin rudders behind.
 *  Origin under the middle of the lower wing; span s metres. Its wings are twistBoxes (warp them together). */
function flyer(parent: THREE.Object3D, s: number) {
  const g = new THREE.Group();
  parent.add(g);
  const cloth = flat('#f4ecd8', 0.85);
  const wood = flat('#8a5a32', 0.7);
  const gap = s * 0.16;
  const chord = s * 0.17;
  const lower = twistBox(s, 0.03, chord, cloth, g, 0, gap * 0.35, 0, 32);
  const upper = twistBox(s, 0.03, chord, cloth, g, 0, gap * 1.35, 0, 32);
  // ribs on the cloth (thin dark lines along the chord)
  for (let k = -6; k <= 6; k++) {
    for (const y of [gap * 0.35 + 0.02, gap * 1.35 + 0.02]) {
      const r = box(0.012, 0.006, chord * 0.98, flat('#c8b088', 0.8), g, (k * s) / 13, y, 0);
      r.castShadow = false;
    }
  }
  for (let k = -3; k <= 3; k++) {
    for (const z of [-chord * 0.42, chord * 0.42]) mesh(new THREE.CylinderGeometry(0.012, 0.012, gap, 6), wood, g, (k * s) / 7, gap * 0.85, z);
  }
  // front elevator on two booms, twin rudders behind
  for (const x of [-0.12, 0.12]) {
    const b = box(0.02, 0.02, s * 0.32, wood, g, x * s, gap * 0.35, chord * 0.5 + s * 0.16);
    b.castShadow = false;
  }
  box(s * 0.32, 0.02, chord * 0.5, cloth, g, 0, gap * 0.45, chord * 0.5 + s * 0.3);
  for (const x of [-0.1, 0.1]) box(0.02, 0.02, s * 0.26, wood, g, x * s, gap * 0.85, -chord * 0.5 - s * 0.13);
  for (const x of [-0.05, 0.05]) box(0.015, gap * 1.0, chord * 0.45, cloth, g, x * s, gap * 0.85, -chord * 0.5 - s * 0.25);
  // skids, an engine box and two propellers
  for (const x of [-0.08, 0.08]) box(0.02, 0.02, s * 0.5, wood, g, x * s, 0.0, chord * 0.2);
  box(s * 0.06, s * 0.04, s * 0.05, flat('#3a3a42', 0.5, 0.4), g, s * 0.05, gap * 0.45, -chord * 0.05);
  const props: THREE.Mesh[] = [];
  for (const x of [-0.14, 0.14]) {
    const pr = box(0.015, s * 0.2, 0.03, wood, g, x * s, gap * 0.85, -chord * 0.55);
    props.push(pr);
  }
  g.userData = { lower, upper, props };
  return g;
}

/** A small hang glider of the 1890s: one flat wing, a short tail, the pilot hangs below (drawn by the cast). */
function glider(parent: THREE.Object3D, s: number) {
  const g = new THREE.Group();
  parent.add(g);
  const cloth = flat('#efe2c4', 0.85);
  const wood = flat('#7a4a2a', 0.7);
  const w = box(s, 0.03, s * 0.28, cloth, g, 0, 0, 0);
  w.castShadow = true;
  for (let k = -4; k <= 4; k++) box(0.012, 0.01, s * 0.28, wood, g, (k * s) / 9, 0.02, 0).castShadow = false;
  box(0.03, 0.03, s * 0.55, wood, g, 0, 0, -s * 0.38);
  box(s * 0.28, 0.02, s * 0.12, cloth, g, 0, 0.0, -s * 0.62);
  box(0.02, s * 0.12, s * 0.1, cloth, g, 0, s * 0.06, -s * 0.62);
  return g;
}

/** A kite / buzzard: a dark body, two long wings whose tips (separate meshes) can turn. */
function bird(parent: THREE.Object3D, s: number) {
  const g = new THREE.Group();
  parent.add(g);
  const col = flat('#5a3a26', 0.8);
  const body = mesh(new THREE.SphereGeometry(s * 0.1, 12, 8), col, g, 0, 0, 0);
  body.scale.set(0.7, 0.6, 2.4);
  mesh(new THREE.SphereGeometry(s * 0.07, 10, 8), flat('#e8dcc4', 0.8), g, 0, s * 0.02, s * 0.24);
  mesh(new THREE.ConeGeometry(s * 0.025, s * 0.08, 6), flat('#e8b030', 0.6), g, 0, s * 0.01, s * 0.32).rotation.x = Math.PI / 2;
  const tail = box(s * 0.18, 0.01, s * 0.2, col, g, 0, 0, -s * 0.3);
  tail.castShadow = false;
  const tips: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const inner = box(s * 0.42, 0.012, s * 0.2, col, g, sd * s * 0.24, 0, 0);
    inner.castShadow = false;
    const tp = new THREE.Group();
    tp.position.set(sd * s * 0.45, 0, 0);
    g.add(tp);
    const outer = box(s * 0.36, 0.012, s * 0.16, flat('#3a2418', 0.8), tp, sd * s * 0.18, 0, -s * 0.02);
    outer.castShadow = false;
    tips.push(tp);
  }
  g.userData = { tips };
  return g;
}

/** A bicycle side on: two wheels, a frame, handlebars, a saddle. Front along +x. */
function bicycle(parent: THREE.Object3D, x: number, z: number, rotY = 0, col = '#2a5a8a') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);
  const tyre = flat('#1e1a1c', 0.7);
  const steel = flat(col, 0.4, 0.4);
  const spoke = flat('#b8bcc4', 0.3, 0.7);
  for (const wx of [-0.52, 0.52]) {
    const t = mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 36), tyre, g, wx, 0.36, 0);
    void t;
    for (let k = 0; k < 6; k++) {
      const sp = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.66, 4), spoke, g, wx, 0.36, 0, false);
      sp.rotation.z = (k * Math.PI) / 6;
    }
  }
  const bar = (x0: number, y0: number, x1: number, y1: number, m = steel) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const b = mesh(new THREE.CylinderGeometry(0.018, 0.018, L, 8), m, g, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    b.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
  };
  bar(-0.52, 0.36, -0.05, 0.36);
  bar(-0.05, 0.36, -0.15, 0.82);
  bar(-0.15, 0.82, 0.42, 0.8);
  bar(-0.05, 0.36, 0.42, 0.8);
  bar(0.42, 0.8, 0.52, 0.36);
  bar(0.42, 0.8, 0.36, 1.0);
  box(0.06, 0.02, 0.5, steel, g, 0.36, 1.0, 0);
  box(0.24, 0.05, 0.1, flat('#4a2a1a', 0.6), g, -0.16, 0.86, 0);
  return g;
}

/** A newspaper page: masthead, date, headline, columns. */
function pageTex(date: string, head: string[], ink = '#2a1c18') {
  return canvasTexture(1024, 1400, (c) => {
    c.fillStyle = '#f2ead6';
    c.fillRect(0, 0, 1024, 1400);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 150px Inter';
    c.fillText('AKHBAAR', 512, 120);
    c.fillRect(40, 210, 944, 8);
    c.font = '700 44px Inter';
    c.fillText(date, 512, 250);
    c.fillRect(40, 285, 944, 4);
    let fs = 118;
    c.font = `900 ${fs}px Inter`;
    const widest = Math.max(...head.map((l) => c.measureText(l).width));
    if (widest > 930) {
      fs = Math.floor((fs * 930) / widest);
      c.font = `900 ${fs}px Inter`;
    }
    head.forEach((l, i) => c.fillText(l, 512, 370 + i * fs * 1.08));
    const y0 = 370 + head.length * fs * 1.08 + 20;
    c.fillStyle = '#8a8478';
    for (let col = 0; col < 3; col++) for (let r = 0; y0 + r * 34 < 1360; r++) c.fillRect(50 + col * 316, y0 + r * 34, r % 5 === 4 ? 180 : 290, 14);
  });
}

export interface World {
  // shop
  box: THREE.Mesh; // the twisted cardboard box (moved to the hero's hands by the film)
  kite: THREE.Group; // the 1899 biplane kite on the workbench
  shopDoor: THREE.Object3D;
  // dunes
  machine: THREE.Group; // the 1903 flyer
  glider: THREE.Group;
  birds: THREE.Group[];
  sandPuffs: THREE.Mesh[];
  // newsroom
  letter: THREE.Mesh;
  page: THREE.Mesh;
  // field
  machine2: THREE.Group; // the 1908 flyer at Le Mans
  flags: THREE.Mesh[];
  // diagram
  dflyer: THREE.Group; // the big front-on machine on the board
  airUp: THREE.Object3D[]; // the lift arrows
  dlabels: Record<string, THREE.Object3D>;
  // jet
  aileron: THREE.Group;
  jlabel: THREE.Object3D;
  lamps: THREE.PointLight[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#4a2e1a', seed: 4, grime: 0 });
  const iron = flat('#3a3a42', 0.5, 0.4);

  // ================================================================ the bicycle shop (1899): cream walls, a deep green
  // dado, a long wooden counter, bicycles, wheels on hooks, a sign and a joke sign; the street through the window
  const sh = new THREE.Group();
  sh.position.copy(SHOP);
  root.add(sh);
  floor(sh, 16, 14, paint('wood', { base: '#9a6a3e', seed: 11 }));
  const wallM = flat('#f2e2bc', 0.95);
  const green = flat('#2f6a52', 0.8);
  box(16, 4.6, 0.3, wallM, sh, 0, 2.3, -3.6);
  box(0.3, 4.6, 12, wallM, sh, -5.0, 2.3, 0);
  box(0.3, 4.6, 12, wallM, sh, 5.0, 2.3, 0);
  box(16, 1.1, 0.06, green, sh, 0, 0.55, -3.43);
  box(0.06, 1.1, 12, green, sh, -4.83, 0.55, 0);
  box(16, 0.12, 0.1, woodDark, sh, 0, 1.12, -3.42);
  box(16, 0.25, 0.3, woodDark, sh, 0, 4.5, -3.4);
  // the window onto a sunny street, and the door (right wall)
  const skyWin = new THREE.MeshStandardMaterial({ color: '#a8d8f0', emissive: '#98d0ec', emissiveIntensity: 0.55 });
  box(2.8, 1.9, 0.05, skyWin, sh, -2.0, 2.45, -3.44);
  for (let k = 0; k < 4; k++) box(0.5, 0.5 + R() * 0.8, 0.02, flat(['#c88a6a', '#e8c890', '#9ab0c8', '#d89a7a'][k], 1), sh, -3.0 + k * 0.62, 1.85, -3.42);
  for (const [w, h, x, y] of [[3.0, 0.12, -2.0, 3.45], [3.0, 0.14, -2.0, 1.48], [0.1, 1.9, -2.0, 2.45], [3.0, 0.06, -2.0, 2.45]] as number[][]) box(w, h, 0.12, woodDark, sh, x, y, -3.4);
  const shopDoor = box(0.06, 2.4, 1.2, paint('wood', { base: '#2f6a52', seed: 12 }), sh, 4.83, 1.2, -1.0);
  box(0.04, 0.9, 0.8, skyWin, sh, 4.8, 1.85, -1.0);
  // the sign over the counter and the joke sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.8), new THREE.MeshStandardMaterial({ map: signTex(['CYCLES · REPAIR'], '#2f6a52', '#f4d68a', 1024, 240) }));
  sign.position.set(1.9, 3.55, -3.44);
  sh.add(sign);
  const joke = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ map: signTex(['ANDAR UDNA', 'MANA HAI!'], '#fff6dc', '#a83a2a', 800, 400) }));
  joke.position.set(3.9, 2.4, -3.44);
  joke.rotation.z = -0.05;
  sh.add(joke);
  // wheels on hooks along the back wall, tyres stacked, two bicycles
  for (let k = 0; k < 4; k++) {
    const wx = 0.9 + k * 0.85;
    mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 32), flat('#1e1a1c', 0.7), sh, wx, 2.5, -3.35);
    for (let j = 0; j < 4; j++) mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.58, 4), flat('#b8bcc4', 0.3, 0.7), sh, wx, 2.5, -3.35, false).rotation.z = (j * Math.PI) / 4;
    box(0.04, 0.12, 0.1, iron, sh, wx, 2.83, -3.4);
  }
  for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 28), flat('#2a2426', 0.8), sh, -4.2, 0.08 + k * 0.12, -2.6, false).rotation.x = Math.PI / 2;
  bicycle(sh, -3.6, -2.6, 0.25, '#2a5a8a');
  bicycle(sh, 3.6, -2.7, -0.2, '#8a2a3a');
  // the counter (people stand behind and in front), a cash register, a few tools
  box(3.4, 0.1, 0.9, paint('wood', { base: '#6a4224', seed: 13 }), sh, 0.3, 1.0, -1.6);
  box(3.3, 0.95, 0.8, paint('wood', { base: '#5a3820', seed: 14 }), sh, 0.3, 0.48, -1.6);
  box(0.45, 0.3, 0.35, flat('#b88a3a', 0.4, 0.6), sh, 1.5, 1.2, -1.75);
  box(0.45, 0.12, 0.2, flat('#3a3a42', 0.5, 0.4), sh, -0.9, 1.08, -1.7);
  // the cardboard box (the inner tube's carton): long and thin, brown, a printed label
  const card = paint('burlap', { base: '#c89a5a', seed: 15 });
  const boxM = twistBox(0.62, 0.11, 0.13, card, sh, 0, 1.12, -1.3, 28);
  // the workbench with the 1899 kite (a small biplane) on the left
  box(2.2, 0.08, 0.8, paint('wood', { base: '#7a5230', seed: 16 }), sh, -3.2, 0.92, -0.2);
  for (const [dx, dz] of [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35]]) box(0.07, 0.9, 0.07, woodDark, sh, -3.2 + dx, 0.45, -0.2 + dz);
  const kite = flyer(sh, 1.5);
  kite.position.set(-3.2, 1.35, -0.25);
  kite.rotation.set(0.35, 0.75, 0.1);
  mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.45, 6), woodDark, sh, -3.2, 1.15, -0.25);
  // a hanging lamp
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 6), iron, sh, 0.3, 4.0, -1.2, false);
  mesh(new THREE.ConeGeometry(0.3, 0.25, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2f6a52', side: THREE.DoubleSide }), sh, 0.3, 3.45, -1.2, false);
  mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffe0a0', emissiveIntensity: 1.2 }), sh, 0.3, 3.38, -1.2, false);
  const lampS = new THREE.PointLight('#ffe2b0', 0, 9, 1.4);
  lampS.position.set(0.3, 3.2, -0.6);
  sh.add(lampS);

  // ================================================================ the dunes by the sea: pale sand, grass tufts, the
  // blue sea behind, the wooden launch rail, the 1903 flyer, a hang glider (the 1890s), kites wheeling overhead
  const dn = new THREE.Group();
  dn.position.copy(DUNES);
  root.add(dn);
  const sand = paint('slabs', { base: '#ecd6a4', seed: 31 });
  const sandFlat = flat('#e8d2a0', 1);
  floor(dn, 70, 70, sandFlat, -12);
  for (let i = 0; i < 16; i++) {
    const d = mesh(new THREE.SphereGeometry(2 + R() * 3, 16, 10), sand, dn, (R() - 0.5) * 50, -0.6, -10 - R() * 18, false);
    d.scale.set(1.6, 0.35 + R() * 0.25, 1);
  }
  // the big dune behind (the hill the glider jumps from)
  const hill = mesh(new THREE.SphereGeometry(8, 24, 14), sand, dn, -9, -3.2, -16, false);
  hill.scale.set(1.5, 0.75, 1);
  const sea = mesh(new THREE.PlaneGeometry(200, 60), new THREE.MeshStandardMaterial({ color: '#2f8ac0', roughness: 0.3, metalness: 0.1 }), dn, 0, 0.05, -58, false);
  sea.rotation.x = -Math.PI / 2;
  for (let k = 0; k < 10; k++) {
    const f = mesh(new THREE.PlaneGeometry(14 + R() * 10, 0.4), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }), dn, -40 + k * 9, 0.07, -30 - R() * 4, false);
    f.rotation.x = -Math.PI / 2;
  }
  const grassM = flat('#8a9a4a', 0.9);
  for (let i = 0; i < 70; i++) {
    const gx = (R() - 0.5) * 30;
    const gz = -2 - R() * 22;
    for (let k = 0; k < 4; k++) {
      const b = mesh(new THREE.ConeGeometry(0.02, 0.5 + R() * 0.3, 4), grassM, dn, gx + (R() - 0.5) * 0.3, 0.25, gz + (R() - 0.5) * 0.3, false);
      b.rotation.z = (R() - 0.5) * 0.7;
    }
  }
  // the launch rail and a small wooden shed
  box(0.12, 0.06, 18, woodDark, dn, 0, 0.03, -6);
  box(3.2, 2.2, 2.6, paint('wood', { base: '#8a6a4a', seed: 32 }), dn, 7, 1.1, -12);
  for (const s of [-1, 1]) box(3.6, 0.1, 1.7, flat('#5a4a3a', 0.8), dn, 7, 2.5, -12 + s * 0.7).rotation.x = s * 0.5;
  const machine = flyer(dn, 6.2);
  machine.position.set(0, 0.1, -3);
  const glid = glider(dn, 4.2);
  glid.position.set(-6, 3.4, -10);
  const birds = [bird(dn, 1.2), bird(dn, 1.0), bird(dn, 0.9)];
  birds[0].position.set(-1.5, 7.5, -6);
  birds[1].position.set(4, 9, -14);
  birds[2].position.set(-6, 10, -18);
  const puffM = new THREE.MeshStandardMaterial({ color: '#f0dcb0', transparent: true, opacity: 0.7, roughness: 1, depthWrite: false });
  const sandPuffs = Array.from({ length: 12 }, () => mesh(new THREE.SphereGeometry(0.2, 10, 8), puffM.clone(), dn, 0, -5, 0, false));

  // ================================================================ the newsroom (1903): warm ochre walls, dark wood,
  // a desk with a typewriter and a green lamp, a window, the letter about the flight
  const nw = new THREE.Group();
  nw.position.copy(NEWS);
  root.add(nw);
  floor(nw, 14, 12, paint('wood', { base: '#6a4628', seed: 21 }));
  const nwall = flat('#c8a0d0', 0.95); // a soft violet room (contrasts with the green shop and the sand)
  box(14, 4.5, 0.3, nwall, nw, 0, 2.25, -3.2);
  box(0.3, 4.5, 10, nwall, nw, -4.5, 2.25, 0);
  box(14, 1.0, 0.06, paint('wood', { base: '#5a3a22', seed: 22 }), nw, 0, 0.5, -3.03);
  box(2.6, 1.7, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd0ec', emissive: '#8fc4e4', emissiveIntensity: 0.45 }), nw, 1.6, 2.4, -3.02);
  for (let k = 0; k < 5; k++) box(0.4, 0.4 + R() * 0.9, 0.02, flat('#7a8aa8', 1), nw, 0.6 + k * 0.48, 2.05, -3.0);
  box(2.8, 0.1, 0.12, woodDark, nw, 1.6, 3.3, -2.98);
  box(2.8, 0.1, 0.16, woodDark, nw, 1.6, 1.52, -2.96);
  box(0.08, 1.7, 0.08, woodDark, nw, 1.6, 2.4, -2.97);
  mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), flat('#f4f0e4', 0.6), nw, -1.6, 3.2, -3.02).rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) {
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.68), new THREE.MeshStandardMaterial({ map: pageTex('', ['KHABAR']) }));
    pp.position.set(-3.2 + k * 0.6, 2.2 + (k % 2) * 0.1, -3.03);
    pp.rotation.z = (k - 1) * 0.05;
    nw.add(pp);
  }
  box(2.2, 0.08, 0.95, paint('wood', { base: '#5a3a22', seed: 23 }), nw, 0, 0.78, -1.0);
  box(2.1, 0.74, 0.06, paint('wood', { base: '#4a2e1a', seed: 24 }), nw, 0, 0.39, -0.55);
  for (const dx of [-1.0, 1.0]) box(0.08, 0.74, 0.9, woodDark, nw, dx, 0.39, -1.0);
  const tw = new THREE.Group();
  tw.position.set(-0.35, 0.82, -0.95);
  nw.add(tw);
  box(0.5, 0.14, 0.38, flat('#1e1e24', 0.4, 0.3), tw, 0, 0.07, 0);
  box(0.42, 0.08, 0.12, flat('#2a2a30', 0.4, 0.3), tw, 0, 0.2, -0.12);
  box(0.3, 0.28, 0.01, flat('#f8f4e8', 0.9), tw, 0, 0.32, -0.15).rotation.x = -0.2;
  for (let k = 0; k < 4; k++) box(0.34, 0.03 + k * 0.012, 0.25, flat('#ece4d0', 0.9), nw, 0.65, 0.835 + k * 0.035, -1.1).rotation.y = k * 0.15;
  const lampG = new THREE.Group();
  lampG.position.set(-0.95, 0.82, -1.2);
  nw.add(lampG);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), flat('#c8a03a', 0.4, 0.6), lampG, 0, 0.15, 0);
  mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2a8a4a', emissive: '#1a6a3a', emissiveIntensity: 0.4, side: THREE.DoubleSide }), lampG, 0, 0.33, 0).rotation.z = 0.15;
  // the letter about the flight (on the desk's front edge), and a waste basket
  const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({
    map: canvasTexture(600, 800, (c) => {
      c.fillStyle = '#fbf6e8';
      c.fillRect(0, 0, 600, 800);
      c.fillStyle = '#2a1c18';
      c.textAlign = 'center';
      c.font = '900 92px Inter';
      c.fillText('HUM UDE!', 300, 150);
      c.font = '900 64px Inter';
      c.fillText('12 SECOND', 300, 260);
      c.fillText('HAWA MEIN', 300, 340);
      c.fillStyle = '#8a8478';
      for (let r = 0; r < 9; r++) c.fillRect(60, 420 + r * 38, r % 3 === 2 ? 300 : 480, 12);
    }),
    roughness: 0.9,
  }));
  letter.rotation.x = -Math.PI / 2;
  letter.position.set(0.35, 0.83, -0.75);
  nw.add(letter);
  mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.42, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#6a5a3a', roughness: 0.9, side: THREE.DoubleSide }), nw, 1.35, 0.21, -0.2);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.04), new THREE.MeshStandardMaterial({ map: pageTex('DECEMBER 18, 1903', ['BAAZAAR MEIN', 'ANDE SASTE']), roughness: 0.9 }));
  page.rotation.x = -Math.PI / 2;
  page.rotation.z = 0.06;
  page.position.set(3.0, 0.835, 0.3);
  page.receiveShadow = true;
  nw.add(page);
  box(1.4, 0.06, 1.4, paint('wood', { base: '#6a4428', seed: 25 }), nw, 3.0, 0.8, 0.3);
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(0.06, 0.78, 0.06, woodDark, nw, 3.0 + dx, 0.39, 0.3 + dz);
  const lampN = new THREE.PointLight('#ffe0a0', 0, 8, 1.5);
  lampN.position.set(-0.6, 2.0, 0.2);
  nw.add(lampN);

  // ================================================================ Le Mans, August 1908: green racecourse grass, a
  // white rail, a wooden grandstand full of people, tricolour flags, poplars; the machine circles overhead
  const fd = new THREE.Group();
  fd.position.copy(FIELD);
  root.add(fd);
  floor(fd, 120, 120, paint('grass', { base: '#7ab04a', seed: 41 }), -20);
  const white = flat('#f4f4f0', 0.7);
  for (let i = 0; i < 30; i++) box(0.08, 1.0, 0.08, white, fd, -22 + i * 1.5, 0.5, -8);
  box(45, 0.08, 0.08, white, fd, 0, 0.95, -8);
  box(45, 0.06, 0.06, white, fd, 0, 0.55, -8);
  // the grandstand: tiers with rows of heads in many colours, a striped awning
  const gs = new THREE.Group();
  gs.position.set(-4, 0, -14);
  fd.add(gs);
  for (let t = 0; t < 4; t++) box(22, 0.5, 1.0, paint('wood', { base: '#a87a4a', seed: 42 + t }), gs, 0, 0.25 + t * 0.5, -t * 1.0);
  const headCols = ['#f4f0e8', '#f4f0e8', '#f4f0e8', '#e8d8c0'];
  const bodyCols = ['#3a5ab0', '#c84a3a', '#2f8a6a', '#e8b030', '#7a4aa8', '#3a3a4a', '#e87a3a', '#4aa0c8'];
  for (let t = 0; t < 4; t++)
    for (let k = 0; k < 26; k++) {
      const x = -10.5 + k * 0.82 + (t % 2) * 0.4;
      const b = mesh(new THREE.SphereGeometry(0.22, 10, 8), flat(bodyCols[(k * 3 + t * 5) % bodyCols.length], 0.8), gs, x, 0.8 + t * 0.5, -t * 1.0, false);
      b.scale.set(1, 1.3, 0.8);
      mesh(new THREE.SphereGeometry(0.15, 10, 8), flat(headCols[k % 4], 0.8), gs, x, 1.18 + t * 0.5, -t * 1.0, false);
      if ((k + t) % 3 === 0) mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), flat(['#2a2a30', '#f0e0a0', '#8a5a3a'][k % 3], 0.7), gs, x, 1.32 + t * 0.5, -t * 1.0, false);
    }
  box(23, 0.1, 5, flat('#f4f0e8', 0.8), gs, 0, 3.4, -1.6).rotation.x = 0.12;
  for (let k = 0; k < 11; k++) box(2.0, 0.11, 5.02, flat('#c84a3a', 0.8), gs, -10 + k * 2.0, 3.41, -1.6).rotation.x = 0.12;
  for (const x of [-11, -3.7, 3.7, 11]) mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8), woodDark, gs, x, 1.7, 0.6);
  // flags on poles: blue, white, red
  const flagTex = canvasTexture(300, 200, (c) => {
    ['#2a4ab0', '#f4f4f0', '#d03a3a'].forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(i * 100, 0, 100, 200);
    });
  });
  const flags: THREE.Mesh[] = [];
  for (const x of [-14, -6, 2, 10]) {
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 5.5, 8), white, fd, x, 2.75, -10);
    const fl = mesh(new THREE.PlaneGeometry(1.5, 1.0, 10, 1), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide }), fd, x + 0.75, 5.0, -10, false);
    fl.userData.base = (fl.geometry.attributes.position.array as Float32Array).slice();
    flags.push(fl);
  }
  for (let i = 0; i < 18; i++) {
    const x = -40 + i * 4.8 + R() * 2;
    const z = -30 - R() * 6;
    mesh(new THREE.CylinderGeometry(0.15, 0.2, 2, 8), woodDark, fd, x, 1, z);
    const c = mesh(new THREE.SphereGeometry(1.1, 12, 10), flat('#4a8a3a', 0.9), fd, x, 4.2, z, false);
    c.scale.set(0.8, 2.6, 0.8);
  }
  const machine2 = flyer(fd, 6.2);
  machine2.position.set(0, 6, -20);

  // ================================================================ the explainer board: soft blue, flat light; the
  // machine seen from the front, big; arrows for the air; labels
  const dg = new THREE.Group();
  dg.position.copy(DIAG);
  root.add(dg);
  const board = mesh(new THREE.PlaneGeometry(40, 24), flat('#bfdcf0', 1), dg, 0, 6, -2, false);
  void board;
  floor(dg, 40, 16, flat('#a8cce4', 1), 4);
  // clouds on the board (flat white blobs)
  for (const [x, y, s] of [[-7, 10, 1.6], [6, 11, 1.3], [-2, 12.5, 1.0], [9, 7, 1.1]] as number[][]) {
    for (let k = 0; k < 3; k++) {
      const c = mesh(new THREE.SphereGeometry(s * (0.8 + k * 0.2), 14, 10), flat('#ffffff', 1), dg, x + k * s * 0.9, y, -1.8, false);
      c.scale.z = 0.2;
    }
  }
  const dflyer = flyer(dg, 6.4);
  dflyer.position.set(0, 3.4, 0.5);
  const airUp: THREE.Object3D[] = [
    arrow(2.0, '#f0a030', dg, 2.5, 1.2, 1.4, Math.PI / 2, 0.34),
    arrow(2.0, '#f0a030', dg, -2.5, 1.2, 1.4, Math.PI / 2, 0.34),
  ];
  const dlabels: Record<string, THREE.Object3D> = {
    kona: label('KONA MUDA', 3.0, dg, 1.9, 6.3, 1.6, '#ffe23a'),
    zyada: label('ZYAADA HAWA', 3.2, dg, 1.7, 0.6, 1.6, '#ffffff'),
    upar: label('UPAR!', 2.2, dg, 2.2, 7.3, 1.6, '#ffe23a'),
    jhuki: label('JHUKI...', 2.6, dg, -1.6, 7.0, 1.6, '#ffffff'),
    mudi: label('...AUR MUDI!', 3.2, dg, 0, 8.4, 1.6, '#ffe23a'),
  };
  for (const l of Object.values(dlabels)) l.visible = false;
  for (const a of airUp) a.visible = false;
  const dlamp = new THREE.PointLight('#fff0d8', 0, 24, 1.2);
  dlamp.position.set(0, 6, 8);
  dg.add(dlamp);

  // ================================================================ today: an airliner's wing in a blue sky above the
  // clouds, the aileron at its tip moving up and down, a label
  const jt = new THREE.Group();
  jt.position.copy(JET);
  root.add(jt);
  const jetW = flat('#f4f6f8', 0.35, 0.2);
  const fus = mesh(new THREE.CylinderGeometry(1.0, 1.0, 16, 28), jetW, jt, -1, 0, -2);
  fus.rotation.x = Math.PI / 2;
  for (let k = 0; k < 10; k++) box(0.22, 0.3, 0.05, flat('#3a4a6a', 0.3, 0.4), jt, -0.6 + Math.cos(0.9) * 0.0, 0.35, 5 - k * 0.9).rotation.y = Math.PI / 2;
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(14, -5.5);
  wingShape.lineTo(14, -6.6);
  wingShape.lineTo(0, -4.2);
  wingShape.closePath();
  const wing = mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.22, bevelEnabled: false }), jetW, jt, 0, -0.2, 0);
  wing.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.75, 0.6, 3.2, 20), flat('#d8dce4', 0.35, 0.3), jt, 4.2, -0.9, 0.2).rotation.x = Math.PI / 2;
  box(0.8, 1.2, 0.18, flat('#3a6ab0', 0.4, 0.2), jt, 14, 0.3, -6.4).rotation.y = 0.0;
  // the aileron: a strip near the tip's trailing edge, hinged at its front
  const aileron = new THREE.Group();
  aileron.position.set(10.6, -0.06, -5.45);
  aileron.rotation.y = Math.atan2(5.5 - 4.2, 14) * 0 + 0.36;
  jt.add(aileron);
  box(3.4, 0.08, 0.7, flat('#f0a030', 0.4, 0.1), aileron, 0, 0, -0.35);
  const jlabel = label('MUDNE WAALA TUKDA', 4.4, jt, 10.4, 1.6, -4.4, '#ffe23a');
  jlabel.visible = false;
  for (let i = 0; i < 14; i++) {
    const c = mesh(new THREE.SphereGeometry(3 + R() * 3, 14, 10), flat('#ffffff', 1), jt, (R() - 0.5) * 80, -14 - R() * 4, -20 - R() * 50, false);
    c.scale.set(2, 0.5, 1.2);
  }

  const lamps = [lampS, lampN, dlamp];
  return { box: boxM, kite, shopDoor, machine, glider: glid, birds, sandPuffs, letter, page, machine2, flags, dflyer, airUp, dlabels, aileron, jlabel, lamps };
}
