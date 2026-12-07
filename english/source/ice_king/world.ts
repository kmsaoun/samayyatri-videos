// "The Ice King": the sets, each far apart along x so no set shows in another. Units metres, y up, the open side
// faces +z (the camera mostly looks towards -z).
//   BOSTON   (0)    a winter dock before dawn: snow, stacked ice blocks, a brig with sails, black harbour water
//   ISLAND   (80)   a sunny Caribbean dock: palms, turquoise sea, a crate of ice melting into a puddle
//   PRISON   (-80)  a stone debtors' cell: barred window with a light patch, a bench, a candle and a diary
//   ICEHOUSE (160)  a timber ice house: sawdust heaps, ice blocks half buried, a lantern
//   BAR      (-160) a lamp-lit bar: counter, bottles, glasses with ice, a bartender's spot
//   CALCUTTA (240)  a hot harbour: domed white buildings, a crowd's spot, the brig arriving
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1806);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const BOSTON = V(0, 0, 0);
export const ISLAND = V(80, 0, 0);
export const PRISON = V(-80, 0, 0);
export const ICEHOUSE = V(160, 0, 0);
export const BAR = V(-160, 0, 0);
export const CALCUTTA = V(240, 0, 0);

export const SUN_DIR = V(-0.4, 0.75, 0.55).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.25, 0.3, -0.92).normalize();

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
function plane(w: number, d: number, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.PlaneGeometry(w, d);
  planeUVs(g, w, d);
  const o = mesh(g, m, parent, x, y, z, false);
  o.rotation.x = -Math.PI / 2;
  return o;
}
const flat = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

/** Ice: pale blue, glossy, a little see-through, with a bright edge. */
const ICE = new THREE.MeshStandardMaterial({ color: '#bfe6f5', roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.88, emissive: '#3a7a9a', emissiveIntensity: 0.25 });
const WATER_DARK = new THREE.MeshStandardMaterial({ color: '#1b2c4a', roughness: 0.12, metalness: 0.2 });
const WATER_SEA = new THREE.MeshStandardMaterial({ color: '#2aa8b8', roughness: 0.1, metalness: 0.1 });
const SNOW = flat('#eef3fa', 0.9);
const SAIL = flat('#efe6d0', 0.9);
const HULL = paint('wood', { base: '#5a3a24', seed: 61, grime: 0.2 });
const ROPE = flat('#b89a6a', 0.9);
const IRON = flat('#2a2a30', 0.5, 0.6);
const LEAF = flat('#3f9a52', 0.8);
const TRUNK = paint('wood', { base: '#8a6a44', seed: 62, grime: 0 });
const SAWDUST = flat('#d9b27a', 1.0);
const GOLD = flat('#e0b040', 0.35, 0.8);

function iceBlock(parent: THREE.Object3D, x: number, y: number, z: number, s = 0.5, rot = 0) {
  const b = box(s, s * 0.8, s, ICE, parent, x, y + s * 0.4, z);
  b.rotation.y = rot;
  return b;
}

/** A brig: hull, deck rail, two masts with square sails, rigging lines. Facing +x (bow), at (x, z). */
function brig(parent: THREE.Object3D, x: number, z: number, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  parent.add(g);
  box(9, 1.6, 2.6, HULL, g, 0, 0.5, 0);
  const bow = mesh(new THREE.ConeGeometry(1.3, 2.4, 4), HULL, g, 5.6, 0.5, 0);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  box(9.2, 0.25, 2.8, paint('wood', { base: '#3e2818', seed: 63, grime: 0 }), g, 0, 1.4, 0);
  box(9, 0.12, 0.12, ROPE, g, 0, 1.8, 1.3);
  for (const [mx, h] of [[-2.2, 7.5], [1.8, 8.5]] as [number, number][]) {
    mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 10), TRUNK, g, mx, 1.4 + h / 2, 0);
    for (const [sy, sw] of [[0.45, 3.4], [0.75, 2.6]] as [number, number][]) {
      const sail = mesh(new THREE.PlaneGeometry(sw, h * 0.28, 6, 2), SAIL, g, mx, 1.4 + h * sy, 0.15);
      const p = sail.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * Math.cos((p.getX(i) / sw) * Math.PI)); // billow
      sail.geometry.computeVertexNormals();
      (sail.material as THREE.Material).side = THREE.DoubleSide;
    }
    box(0.05, 0.05, 0.05, ROPE, g, mx, 1.4 + h, 0);
  }
  return g;
}

function palm(parent: THREE.Object3D, x: number, z: number, h = 5, lean = 0.15) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.z = lean;
  parent.add(g);
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.2 - i * 0.012, h / 6, 8), TRUNK, g, 0, (i + 0.5) * (h / 6), 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = mesh(new THREE.ConeGeometry(0.35, 2.6, 4), LEAF, g, Math.cos(a) * 1.1, h - 0.1, Math.sin(a) * 1.1);
    leaf.rotation.z = -Math.cos(a) * 1.25;
    leaf.rotation.x = Math.sin(a) * 1.25;
    leaf.scale.set(1, 1, 0.25);
  }
  return g;
}

function crate(parent: THREE.Object3D, x: number, y: number, z: number, s = 0.8, rot = 0) {
  const c = box(s, s * 0.75, s * 0.75, paint('wood', { base: '#b08050', seed: 64, grime: 0.1 }), parent, x, y + s * 0.375, z);
  c.rotation.y = rot;
  return c;
}

/** Bottles on a shelf: tall cylinders in glassy greens and ambers. */
function bottles(parent: THREE.Object3D, x0: number, y: number, z: number, n: number) {
  const cols = ['#2f6a3a', '#8a5a1e', '#3a5a8a', '#6a2a2a', '#a8842a'];
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
    const h = 0.32 + ((i * 37) % 5) * 0.03;
    mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 10), m, parent, x0 + i * 0.17, y + h / 2, z);
    mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.1, 8), m, parent, x0 + i * 0.17, y + h + 0.05, z);
  }
}
function glassWithIce(parent: THREE.Object3D, x: number, y: number, z: number) {
  const gm = new THREE.MeshStandardMaterial({ color: '#d8f0ff', roughness: 0.05, transparent: true, opacity: 0.45 });
  mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 16, 1, true), gm, parent, x, y + 0.08, z);
  mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.1, 16), flat('#e8a040', 0.2), parent, x, y + 0.05, z);
  for (let i = 0; i < 3; i++) box(0.04, 0.04, 0.04, ICE, parent, x - 0.02 + i * 0.02, y + 0.1 + (i % 2) * 0.02, z + (i - 1) * 0.015);
}

/** A sign texture with words, font shrunk to fit the width (skill: signs shrink to fit). */
function signTex(text: string, bg: string, fg: string) {
  return canvasTexture(512, 128, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#2a1a10';
    c.lineWidth = 10;
    c.strokeRect(5, 5, 502, 118);
    let size = 76;
    c.font = `bold ${size}px serif`;
    while (c.measureText(text).width > 460 && size > 20) c.font = `bold ${--size}px serif`;
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 256, 68);
  });
}

export interface World {
  lampLight: THREE.PointLight; // the prison candle + ice house lantern + bar lamps, all driven by look.lamp
  barLight: THREE.PointLight;
  houseLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  meltPuddle: THREE.Mesh; // grows on the island dock
  meltBlock: THREE.Mesh; // the ice block that shrinks
  diary: THREE.Group;
  arriving: THREE.Group; // the brig at Calcutta
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);

  // ================================================================ BOSTON: winter dock before dawn
  const bo = new THREE.Group();
  bo.position.copy(BOSTON);
  root.add(bo);
  plane(60, 60, WATER_DARK, bo, 0, -0.6, -10);
  box(14, 0.3, 7, paint('wood', { base: '#7a5a3e', seed: 71, grime: 0.1 }), bo, 0, -0.15, 1.5); // the dock
  for (let i = -6; i <= 6; i += 2) mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.4, 10), TRUNK, bo, i, -0.6, 4.9);
  plane(14, 7, SNOW, bo, 0, 0.02, 1.5).scale.set(1, 1, 1);
  for (let i = 0; i < 40; i++) mesh(new THREE.SphereGeometry(0.25 + R() * 0.3, 10, 6), SNOW, bo, -7 + R() * 14, 0.0, -1.5 + R() * 6).scale.set(1, 0.35, 1); // drifts
  // stacked ice blocks, a wall of them on the dock
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6 - row; i++) iceBlock(bo, -3.2 + i * 0.62 + row * 0.3, row * 0.48, -0.4 + (i % 2) * 0.08, 0.6, (R() - 0.5) * 0.1);
  for (let i = 0; i < 5; i++) iceBlock(bo, 1.5 + i * 0.7, 0, 0.8 + (i % 2) * 0.5, 0.55, R());
  brig(bo, 1.5, -4.2, 0.95);
  box(1.2, 0.25, 4.5, paint('wood', { base: '#6a4a30', seed: 72 }), bo, 3.0, 0.4, -1.8).rotation.x = -0.18; // gangplank
  // a lamp post on the dock
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), IRON, bo, -5.2, 1.6, 2.5);
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#ffd28a', emissive: '#ffb04a', emissiveIntensity: 2 });
  box(0.35, 0.45, 0.35, lampGlass, bo, -5.2, 3.35, 2.5);
  const boLamp = new THREE.PointLight('#ffb35a', 6, 8, 2);
  boLamp.position.set(-5.2, 3.2, 2.7);
  bo.add(boLamp);
  // town behind: dark warehouses with lit windows
  const windowGlass = new THREE.MeshStandardMaterial({ color: '#2a2420', emissive: '#ffb050', emissiveIntensity: 1.2 });
  for (let i = 0; i < 7; i++) {
    const w = 3 + R() * 2;
    const h = 4 + R() * 4;
    const bx = -16 + i * 5.2;
    box(w, h, 3, paint('brick', { base: '#5a3a36', seed: 80 + i, grime: 0.2 }), bo, bx, h / 2 - 0.6, -14);
    for (let k = 0; k < 3; k++) box(0.6, 0.8, 0.1, windowGlass, bo, bx - w / 4 + (k % 2) * w / 2, 1 + k * 1.3, -12.45);
    box(w + 0.3, 0.3, 3.3, SNOW, bo, bx, h - 0.45, -14);
  }

  // ================================================================ ISLAND: sunny Caribbean dock
  const is = new THREE.Group();
  is.position.copy(ISLAND);
  root.add(is);
  plane(80, 80, WATER_SEA, is, 0, -0.6, -15);
  box(12, 0.3, 6, paint('wood', { base: '#c29a68', seed: 91, grime: 0 }), is, 0, -0.15, 1.5);
  for (let i = 0; i < 12; i++) box(0.04, 0.02, 6, flat('#6a4a2a'), is, -5.5 + i, 0.005, 1.5); // plank seams
  // beach and palms behind
  const sand = mesh(new THREE.CylinderGeometry(12, 14, 1, 32), flat('#f2d9a0', 1), is, -9, -0.9, -12);
  sand.scale.set(1, 1, 0.5);
  palm(is, -7, -9, 6, 0.18);
  palm(is, -4.5, -11, 7, -0.1);
  palm(is, 5.5, -2.5, 5.5, -0.22);
  palm(is, -10, -6, 5, 0.25);
  // little colourful houses
  const hc = ['#f2b8c6', '#9ad8c8', '#f6dc8a'];
  for (let i = 0; i < 3; i++) {
    box(2.6, 2.4, 2.4, paint('plaster', { base: hc[i], seed: 95 + i, grime: 0.05 }), is, -13 + i * 3.2, 1.2 - 0.5, -14);
    const roof = mesh(new THREE.ConeGeometry(2.1, 1.3, 4), flat('#b0503a'), is, -13 + i * 3.2, 3.0 - 0.5, -14);
    roof.rotation.y = Math.PI / 4;
  }
  // the crate of ice melting into a puddle
  crate(is, 1.2, 0, 0.6, 1.0, 0.2);
  const meltBlock = iceBlock(is, 1.2, 0.75, 0.6, 0.6, 0.3);
  const puddle = mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: '#8fd0e8', roughness: 0.02, metalness: 0.2, transparent: true, opacity: 0.8 }), is, 1.4, 0.012, 1.3, false);
  puddle.rotation.x = -Math.PI / 2;
  brig(is, 1, -9, 0.9);
  crate(is, -2.6, 0, 1.2, 0.8, -0.3);
  crate(is, -2.4, 0.6, 1.1, 0.6, 0.4);

  // ================================================================ PRISON: a stone debtors' cell
  const pr = new THREE.Group();
  pr.position.copy(PRISON);
  root.add(pr);
  const stone = paint('stone', { base: '#8c8a96', seed: 101, grime: 0.35, scale: 0.8 });
  plane(8, 7, paint('slabs', { base: '#6e6a72', seed: 102 }), pr, 0, 0, 0);
  box(8, 4.5, 0.4, stone, pr, 0, 2.25, -3.2); // back wall
  box(0.4, 4.5, 7, stone, pr, -4, 2.25, 0); // left wall
  box(0.4, 4.5, 7, stone, pr, 4, 2.25, 0); // right wall
  // barred window, high on the back wall, with sky behind
  box(1.3, 1.0, 0.1, new THREE.MeshStandardMaterial({ color: '#8ab8e8', emissive: '#8ab8e8', emissiveIntensity: 0.5 }), pr, 1.2, 3.3, -2.95);
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), IRON, pr, 0.75 + i * 0.22, 3.3, -2.88);
  // front bars of the cell (camera side, at the left)
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.4, 8), IRON, pr, -3.7 + i * 0.28, 2.2, 3.2);
  box(1.8, 0.08, 0.08, IRON, pr, -3.0, 4.2, 3.2);
  // bench, straw, candle, diary
  box(2.4, 0.12, 0.8, paint('wood', { base: '#6a4a30', seed: 103 }), pr, -1.0, 0.55, -2.4);
  for (const bx of [-2.0, 0.0]) box(0.12, 0.5, 0.7, paint('wood', { base: '#5a3a24', seed: 104 }), pr, bx, 0.25, -2.4);
  for (let i = 0; i < 30; i++) box(0.4, 0.02, 0.02, flat('#d8b860'), pr, 2.2 + R() * 1.2, 0.02, -1.5 + R() * 1.4).rotation.y = R() * 3;
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 10), flat('#f2ead8'), pr, 0.6, 0.74, -2.3);
  const flame = mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd070', emissive: '#ffb040', emissiveIntensity: 4 }), pr, 0.6, 0.92, -2.3, false);
  flame.scale.set(1, 1.8, 1);
  const lampLight = new THREE.PointLight('#ffa850', 5, 6, 2);
  lampLight.position.set(0.6, 1.1, -2.0);
  pr.add(lampLight);
  const diary = new THREE.Group();
  diary.position.set(-0.6, 0.62, -2.3);
  pr.add(diary);
  box(0.42, 0.05, 0.3, flat('#6a2a24', 0.7), diary, 0, 0, 0);
  box(0.4, 0.02, 0.28, flat('#f6efdc'), diary, 0, 0.035, 0);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), flat('#f0f0f0'), diary, 0.12, 0.08, 0.05).rotation.z = 1.1; // quill

  // ================================================================ ICEHOUSE: timber walls, sawdust, ice
  const ih = new THREE.Group();
  ih.position.copy(ICEHOUSE);
  root.add(ih);
  const plank = paint('wood', { base: '#9a6e44', seed: 111, grime: 0.15, rotate: true });
  plane(9, 8, paint('wood', { base: '#7a5634', seed: 112 }), ih, 0, 0, 0);
  box(9, 5, 0.3, plank, ih, 0, 2.5, -3.5);
  box(0.3, 5, 8, plank, ih, -4.5, 2.5, 0);
  box(0.3, 5, 8, plank, ih, 4.5, 2.5, 0);
  for (let i = -4; i <= 4; i += 2) box(0.25, 0.25, 8, paint('wood', { base: '#5a3a22', seed: 113 }), ih, i, 4.8, 0); // beams
  // sawdust heaps with ice blocks half buried
  for (const [x, z, r] of [[-2.2, -1.8, 1.6], [1.8, -2.0, 1.9], [-0.2, -2.6, 1.3]] as [number, number, number][]) {
    const heap = mesh(new THREE.SphereGeometry(r, 20, 12), SAWDUST, ih, x, -r * 0.35, z);
    heap.scale.set(1, 0.6, 0.8);
    for (let k = 0; k < 3; k++) iceBlock(ih, x - 0.6 + k * 0.6, r * 0.25 - 0.2, z + 0.4, 0.5, R());
  }
  for (let i = 0; i < 80; i++) box(0.03, 0.01, 0.02, flat('#c89a5a'), ih, -3 + R() * 6, 0.01, -1 + R() * 3).rotation.y = R() * 3; // loose sawdust
  // a shovel and a lantern
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), TRUNK, ih, 3.0, 0.75, -1.0).rotation.z = 0.3;
  box(0.3, 0.4, 0.04, IRON, ih, 3.25, 0.1, -1.0);
  box(0.2, 0.3, 0.2, lampGlass, ih, -3.6, 2.2, -3.2);
  const houseLight = new THREE.PointLight('#ffb35a', 6, 8, 2);
  houseLight.position.set(-3.4, 2.2, -2.8);
  ih.add(houseLight);
  const sign = mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: signTex('ICE HOUSE', '#e8d6a8', '#3a2414') }), ih, 0.6, 3.8, -3.33);
  sign.castShadow = false;

  // ================================================================ BAR: lamp-lit, counter, bottles, iced drinks
  const ba = new THREE.Group();
  ba.position.copy(BAR);
  root.add(ba);
  plane(9, 8, paint('wood', { base: '#6a4428', seed: 121 }), ba, 0, 0, 0);
  box(9, 4.5, 0.3, paint('plaster', { base: '#b86a4a', seed: 122, grime: 0.1 }), ba, 0, 2.25, -3.5);
  box(0.3, 4.5, 8, paint('plaster', { base: '#a85e40', seed: 123, grime: 0.1 }), ba, -4.5, 2.25, 0);
  // the counter (camera side of the bartender)
  box(4.6, 1.05, 0.7, paint('wood', { base: '#5a3420', seed: 124 }), ba, 0.4, 0.525, -0.6);
  box(4.8, 0.08, 0.85, paint('wood', { base: '#8a5a30', seed: 125 }), ba, 0.4, 1.09, -0.6);
  // back shelves with bottles
  for (const sy of [1.5, 2.2]) {
    box(4.2, 0.06, 0.3, paint('wood', { base: '#5a3420', seed: 126 }), ba, 0.4, sy, -3.2);
    bottles(ba, -1.4, sy + 0.03, -3.2, 22);
  }
  for (let i = 0; i < 5; i++) glassWithIce(ba, -1.2 + i * 0.6, 1.13, -0.45);
  const barLight = new THREE.PointLight('#ffb060', 7, 9, 2);
  barLight.position.set(0.5, 3.4, 0.4);
  ba.add(barLight);
  mesh(new THREE.ConeGeometry(0.35, 0.3, 16, 1, true), flat('#3a2a1a', 0.6, 0.4), ba, 0.5, 3.6, 0.4);
  mesh(new THREE.SphereGeometry(0.12, 12, 8), lampGlass, ba, 0.5, 3.45, 0.4);
  const barSign = mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: signTex('ICE COLD DRINKS', '#2a4a3a', '#f2e6c0') }), ba, 0.4, 3.3, -3.33);
  barSign.castShadow = false;

  // ================================================================ CALCUTTA: hot harbour, white domes, crowd
  const ca = new THREE.Group();
  ca.position.copy(CALCUTTA);
  root.add(ca);
  plane(90, 90, new THREE.MeshStandardMaterial({ color: '#4a8a8a', roughness: 0.15, metalness: 0.1 }), ca, 0, -0.6, -15);
  box(16, 0.3, 7, paint('stone', { base: '#d8c6a0', seed: 131, grime: 0.15 }), ca, 0, -0.15, 2.5);
  const white = paint('plaster', { base: '#f2e8d6', seed: 132, grime: 0.08 });
  for (let i = 0; i < 6; i++) {
    const x = -16 + i * 6.4;
    const h = 5 + (i % 3) * 1.5;
    box(5, h, 4, white, ca, x, h / 2 - 0.6, -18);
    const dome = mesh(new THREE.SphereGeometry(1.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint('plaster', { base: i % 2 ? '#f0d8a8' : '#e8eef2', seed: 133 + i }), ca, x, h - 0.6, -18);
    dome.castShadow = true;
    for (let k = 0; k < 3; k++) box(0.7, 1.3, 0.1, flat('#5a4a7a'), ca, x - 1.5 + k * 1.5, 1.4, -15.95);
  }
  palm(ca, -9, -6, 6, 0.2);
  palm(ca, 9, -7, 6.5, -0.15);
  const arriving = brig(ca, 0, -7, 1.0);
  // the ice on the quay: a crate opened, blocks gleaming
  crate(ca, 2.2, 0, 1.5, 1.0, -0.2);
  for (let i = 0; i < 4; i++) iceBlock(ca, 1.6 + i * 0.45, 0.75, 1.5, 0.42, R());
  for (let i = 0; i < 4; i++) iceBlock(ca, 3.4, 0, 2.2 + i * 0.1, 0.5, R());

  return { lampLight, barLight, houseLight, lampGlass, windowGlass, meltPuddle: puddle, meltBlock, diary, arriving };
}

export const GOLD_MAT = GOLD;
