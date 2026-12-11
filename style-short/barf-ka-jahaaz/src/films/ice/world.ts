// "Barf Ka Jahaaz" (Sachchi Kahaani #11): the sets. A snowy Boston wharf with a brig and a derrick lowering ice (x 0),
// a frozen lake with an ice house (x 100), an 1806 newsroom (x 200), a hot Caribbean quay with palms (x 300), a stone
// jail cell (x 400), the open sea under a blazing sun (x 500), a Calcutta ghat in 1833 with the brig moored and a table of
// sharbat (x 600), and a flat explainer board with the ship's hold in cross-section (x 700).
// Units metres, y up, front +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1806);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();

export const DOCK = V(0, 0, 0);
export const LAKE = V(100, 0, 0);
export const NEWS = V(200, 0, 0);
export const TROP = V(300, 0, 0);
export const JAIL = V(400, 0, 0);
export const SEA = V(500, 0, 0);
export const GHAT = V(600, 0, 0);
export const DIAG = V(700, 0, 0);
/** where each brig sits in its set (deck at y +1.0 over the set's origin) */
export const SHIP_D = V(0, 0, -7.5);
export const SHIP_T = V(0, 0, -7.5);
export const SHIP_G = V(1.5, 0, -8.5);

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
function floor(parent: THREE.Object3D, w: number, d: number, m: THREE.Material, z = 0, y = 0) {
  const g = new THREE.PlaneGeometry(w, d);
  planeUVs(g, w, d);
  g.rotateX(-Math.PI / 2);
  return mesh(g, m, parent, 0, y, z, false);
}
/** A text label: transparent canvas, text with a dark outline (reads on any colour). */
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
    c.strokeStyle = '#141016';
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
/** An arrow on a board: a flat shape pointing +x, length L; its origin at the tail. */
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
  const m = mesh(g, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.6 }), parent, x, y, z, false);
  m.rotation.z = rotZ;
  return m;
}
function tree(parent: THREE.Object3D, x: number, z: number, h: number, col = '#5a4a40') {
  const m = flat(col, 1);
  mesh(new THREE.CylinderGeometry(0.08 * h / 4, 0.14 * h / 4, h, 8), m, parent, x, h / 2, z);
  for (let i = 0; i < 5; i++) {
    const b = mesh(new THREE.CylinderGeometry(0.02, 0.05, h * 0.4, 6), m, parent, x, h * (0.55 + i * 0.08), z, false);
    b.rotation.set((R() - 0.5) * 1.2, 0, (i % 2 ? 1 : -1) * (0.6 + R() * 0.4));
    b.position.x += (i % 2 ? 1 : -1) * h * 0.1;
  }
}
/** A palm: a leaning ringed trunk and a crown of long drooping leaves. */
function palm(parent: THREE.Object3D, x: number, z: number, h: number, lean = 0.15) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.z = lean;
  parent.add(g);
  const tm = flat('#8a6a4a', 1);
  for (let k = 0; k < 8; k++) mesh(new THREE.CylinderGeometry(0.13 - k * 0.006, 0.16 - k * 0.006, h / 8, 10), tm, g, Math.sin(k * 0.2) * 0.1 * k * lean * 4, h / 16 + (k * h) / 8, 0);
  const lm = flat(['#3a9a4a', '#4aaa3a', '#2a8a5a'][Math.floor(R() * 3)], 0.8);
  for (let k = 0; k < 8; k++) {
    const l = mesh(new THREE.ConeGeometry(0.28, 2.4, 4), lm, g, 0, h + 0.1, 0, false);
    l.geometry.translate(0, 1.2, 0);
    l.scale.set(1, 1, 0.25);
    l.rotation.set(0, (k * Math.PI * 2) / 8, 1.25 + (k % 2) * 0.25);
  }
  return g;
}
const iceMat = () => new THREE.MeshStandardMaterial({ color: '#c4ecf8', emissive: '#8ad4ee', emissiveIntensity: 0.22, roughness: 0.12, metalness: 0.05 });
/** A neat stack of ice blocks, nx x ny x nz, each s metres; origin at the stack's foot centre. */
function iceStack(parent: THREE.Object3D, nx: number, ny: number, nz: number, s: number, m: THREE.Material) {
  const g = new THREE.Group();
  parent.add(g);
  const blocks: THREE.Mesh[] = [];
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx - (y % 2 ? 1 : 0); x++)
      for (let z = 0; z < nz; z++) {
        const b = box(s * 0.97, s * 0.97, s * 0.97, m, g, (x - (nx - 1 - (y % 2 ? 1 : 0)) / 2) * s, s / 2 + y * s, (z - (nz - 1) / 2) * s);
        b.rotation.y = (R() - 0.5) * 0.06;
        blocks.push(b);
      }
  return { g, blocks };
}
/** A newspaper's front page, 1806 style: masthead, date, a big headline, a small drawing, columns. */
function pageTex(date: string, head: string[], ink = '#1e1a20') {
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
    // a small cartoon: an ice block slipping on a banana-shaped puddle
    c.save();
    c.translate(512, y0 + 170);
    c.rotate(-0.35);
    c.fillStyle = '#a8d8ea';
    c.strokeStyle = ink;
    c.lineWidth = 10;
    c.fillRect(-120, -100, 240, 200);
    c.strokeRect(-120, -100, 240, 200);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = 8;
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.arc(512 + 200 + k * 30, y0 + 120 + k * 20, 30, -1, 1);
      c.stroke();
    }
    c.fillStyle = '#8a8478';
    const y1 = y0 + 380;
    for (let col = 0; col < 3; col++) for (let r = 0; y1 + r * 34 < 1360; r++) c.fillRect(50 + col * 316, y1 + r * 34, r % 5 === 4 ? 180 : 290, 14);
  });
}

/** A brig: a dark hull with a yellow band, a deck, two masts with yards; furled or open sails; a hatch in the deck with
 *  glowing ice under it. Origin at the waterline, length along x, bow to +x. */
export interface Ship { g: THREE.Group; lid: THREE.Group; hold: THREE.Group; sails: THREE.Mesh[]; furled: THREE.Mesh[] }
function ship(parent: THREE.Object3D, at: THREE.Vector3, open: boolean): Ship {
  const g = new THREE.Group();
  g.position.copy(at);
  parent.add(g);
  const prof = new THREE.Shape();
  prof.moveTo(-7.5, 1.05);
  prof.lineTo(-7.2, -1.2);
  prof.quadraticCurveTo(0, -1.9, 6.0, -1.1);
  prof.quadraticCurveTo(7.6, 0.0, 8.2, 1.05);
  prof.lineTo(-7.5, 1.05);
  const hg = new THREE.ExtrudeGeometry(prof, { depth: 4.2, bevelEnabled: false }); // round 0: a bevelled solid's top covered the deck and the hatch
  hg.translate(0, 0, -2.1);
  const hull = mesh(hg, flat('#3a4656', 0.7), g, 0, 0, 0);
  // round 3: the dark brown hull pushed saturation to 0.49: a slate-blue painted hull
  hull.scale.set(1, 1, 1);
  box(15.4, 0.28, 4.55, flat('#e0b040', 0.6), g, 0.4, 0.7, 0).castShadow = false; // the yellow band
  box(15.6, 0.14, 4.3, paint('wood', { base: '#b8a68c', seed: 62 }), g, 0.4, 1.15, 0); // the deck
  // rails
  for (const z of [-2.15, 2.15]) box(15.4, 0.12, 0.12, flat('#e8e4dc', 0.7), g, 0.4, 1.75, z);
  for (let k = 0; k < 14; k++) for (const z of [-2.15, 2.15]) box(0.07, 0.6, 0.07, flat('#e8e4dc', 0.8), g, -6.5 + k * 1.0, 1.45, z);
  // the hatch: a dark square with a lid; ice below it
  // round 1: a black square over the hatch hid the ice: a dark coaming round it instead, the ice's top just over the deck
  for (const [w, d, x, z] of [[2.4, 0.12, 0.2, -0.95], [2.4, 0.12, 0.2, 0.95], [0.12, 1.9, -1.0, 0], [0.12, 1.9, 1.4, 0]] as [number, number, number, number][]) box(w, 0.18, d, flat('#2a1a10', 0.8), g, x, 1.25, z);
  const hold = new THREE.Group();
  hold.position.set(0.2, 0.4, 0);
  g.add(hold);
  const im = iceMat();
  im.emissiveIntensity = 0.6;
  iceStack(hold, 4, 2, 3, 0.48, im);
  const lid = new THREE.Group();
  lid.position.set(-0.9, 1.3, 0);
  g.add(lid);
  box(2.3, 0.12, 1.9, paint('wood', { base: '#8a6a44', seed: 64 }), lid, 1.15, 0, 0);
  for (const x of [0.3, 1.15, 2.0]) box(0.1, 0.06, 1.9, flat('#3a2414', 0.7), lid, x, 0.08, 0);
  // masts, yards, sails
  const mastM = paint('wood', { base: '#7a6a5a', seed: 65 });
  const sailM = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.9, side: THREE.DoubleSide });
  const sails: THREE.Mesh[] = [];
  const furled: THREE.Mesh[] = [];
  for (const mx of [-3.2, 3.0]) {
    mesh(new THREE.CylinderGeometry(0.12, 0.17, 12, 10), mastM, g, mx, 7.1, 0);
    for (const [y, w] of [[4.6, 5.2], [7.6, 4.4], [10.2, 3.4]]) {
      const yd = mesh(new THREE.CylinderGeometry(0.06, 0.06, w, 8), mastM, g, mx, y, 0);
      yd.rotation.x = Math.PI / 2;
      const f = mesh(new THREE.CylinderGeometry(0.16, 0.16, w * 0.92, 10), sailM, g, mx, y - 0.14, 0, false);
      f.rotation.x = Math.PI / 2;
      furled.push(f);
      const sg = new THREE.PlaneGeometry(w * 0.92, 2.6, 6, 4);
      const pos = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const sx = pos.getX(i) / (w * 0.46);
        const sy = (pos.getY(i) + 1.3) / 2.6;
        pos.setZ(i, (1 - sx * sx) * 0.55 * Math.sin(Math.PI * Math.min(1, sy * 0.9 + 0.1)));
      }
      sg.computeVertexNormals();
      const sl = mesh(sg, sailM, g, mx + 0.2, y - 1.4, 0, true);
      sl.rotation.y = Math.PI / 2;
      sails.push(sl);
    }
  }
  // stays from the masts to the bow and stern
  const rope = flat('#2a2018', 0.9);
  for (const [a, b] of [[V(3.0, 13, 0), V(8.4, 1.8, 0)], [V(-3.2, 13, 0), V(-7.5, 1.5, 0)], [V(-3.2, 12, 0), V(3.0, 12, 0)]] as [THREE.Vector3, THREE.Vector3][]) {
    const d = b.clone().sub(a);
    const r = mesh(new THREE.CylinderGeometry(0.025, 0.025, d.length(), 5), rope, g, (a.x + b.x) / 2, (a.y + b.y) / 2, 0, false);
    r.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
  for (const s of sails) s.visible = open;
  for (const f of furled) f.visible = !open;
  return { g, lid, hold, sails, furled };
}

export interface World {
  // dock
  dockShip: Ship;
  hook: THREE.Group; // the derrick's hanging block (moves)
  dockStack: THREE.Group;
  dockSnow: THREE.Object3D[];
  // lake
  lakeBlocks: THREE.Mesh[]; // the blocks being cut (lift out)
  sawdust: THREE.Group; // the shed's sawdust heap and sacks
  // news
  page: THREE.Mesh;
  // tropics
  tropShip: Ship;
  melt: THREE.Mesh[]; // the blocks on the hot quay (shrink)
  puddles: THREE.Mesh[];
  // sea
  seaShip: Ship;
  sun: THREE.Mesh;
  heat: THREE.Mesh[];
  slabels: Record<string, THREE.Object3D>;
  // ghat
  ghatShip: Ship;
  glasses: THREE.Group;
  // diagram
  dIce: THREE.Mesh[];
  dDust: THREE.Mesh[];
  dRays: THREE.Mesh[];
  dlabels: Record<string, THREE.Object3D>;
  lamps: THREE.PointLight[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#5a4c42', seed: 4, grime: 0 }); // round 3: greyer (saturation)
  const snowM = flat('#eef3f8', 0.95);
  const ice = iceMat();

  // ================================================================ the Boston wharf, February 1806
  const dk = new THREE.Group();
  dk.position.copy(DOCK);
  root.add(dk);
  const pier = floor(dk, 30, 16, paint('wood', { base: '#a0927e', seed: 2 }), 4.0, 0);
  pier.receiveShadow = true;
  box(30, 1.2, 0.4, woodDark, dk, 0, -0.6, -3.9); // the pier's edge
  for (let k = 0; k < 12; k++) mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 10), woodDark, dk, -13 + k * 2.4, -0.4, -4.05);
  floor(dk, 80, 60, new THREE.MeshStandardMaterial({ color: '#3a6a98', roughness: 0.25, metalness: 0.1 }), -34, -0.9);
  const dockSnow: THREE.Object3D[] = [];
  for (let i = 0; i < 14; i++) {
    const d = mesh(new THREE.SphereGeometry(0.4 + R() * 0.9, 12, 8), snowM, dk, (R() < 0.5 ? -1 : 1) * (5 + R() * 8), -0.12, 1 + R() * 9, false); // round 0: lumps in front of the lens
    d.scale.y = 0.25;
    dockSnow.push(d);
  }
  // warehouses along the pier, red-brown brick and grey-blue clapboard, with snow on the roofs
  const whC = ['#8a5a4a', '#6a7a90', '#9a7a5a', '#5a6a5a'];
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const x = s * (10 + i * 0.3);
      const z = 3 + i * 4.2;
      const w = box(5, 5 + (i % 2) * 1.5, 4, i % 2 ? flat(whC[i], 0.95) : paint('brick', { base: whC[i], seed: 10 + i }), dk, x, 2.5 + (i % 2) * 0.75, z);
      w.castShadow = true;
      box(5.4, 0.3, 4.4, snowM, dk, x, 5.1 + (i % 2) * 1.5, z);
      for (const wy of [1.6, 3.6]) box(0.05, 0.9, 1.0, new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#ffc870', emissiveIntensity: 0.35 }), dk, x - s * 2.52, wy, z);
    }
  // far shore: low hills and a few houses
  for (let i = 0; i < 12; i++) {
    const h = 2 + R() * 3;
    box(4 + R() * 4, h, 3, flat(['#8a9ab0', '#a89a8a', '#7a8a9a'][i % 3], 1), dk, -34 + i * 6, h / 2 - 0.9, -48 - R() * 6).castShadow = false;
  }
  const hill = mesh(new THREE.SphereGeometry(30, 24, 12), flat('#c8d4e0', 1), dk, 0, -24, -70, false);
  hill.scale.set(2.2, 1, 1);
  const dockShip = ship(dk, SHIP_D, false);
  // the ice on the pier: a stack of blocks by the hero, and the derrick swinging one down into the hold
  const dockStack = iceStack(dk, 3, 3, 2, 0.6, ice).g;
  dockStack.position.set(-1.6, 0, -1.4);
  const der = new THREE.Group();
  der.position.set(2.6, 0, -2.6);
  dk.add(der);
  mesh(new THREE.CylinderGeometry(0.14, 0.18, 7, 10), woodDark, der, 0, 3.5, 0);
  const boom = mesh(new THREE.CylinderGeometry(0.09, 0.11, 6.4, 8), woodDark, der, -1.8, 5.2, -2.2);
  boom.rotation.set(-0.9, 0, 0.6);
  box(1.4, 0.4, 1.4, woodDark, der, 0, 0.2, 0);
  const hook = new THREE.Group();
  dk.add(hook);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 5), flat('#2a2018', 0.9), hook, 0, 2.6, 0, false);
  const hb = box(0.75, 0.75, 0.75, ice, hook, 0, 0.3, 0);
  void hb;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const r = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 4), flat('#2a2018', 0.9), hook, sx * 0.19, 0.85, sz * 0.19, false);
    r.rotation.set(sz * 0.5, 0, -sx * 0.5);
  }
  // barrels and a crate
  for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 14), paint('wood', { base: '#7a5a34', seed: 70 + k }), dk, 5.6 + (k % 2) * 0.75, 0.45, 0.5 + Math.floor(k / 2) * 0.75);
  box(1.0, 0.8, 0.8, paint('wood', { base: '#9a7a4a', seed: 75 }), dk, -5.2, 0.4, -0.2);

  // ================================================================ the frozen lake (winter), an ice house
  const lk = new THREE.Group();
  lk.position.copy(LAKE);
  root.add(lk);
  floor(lk, 80, 80, snowM, -10);
  const lakeM = new THREE.MeshStandardMaterial({ color: '#a8d4ec', roughness: 0.15, metalness: 0.1 });
  const lg = new THREE.CircleGeometry(15, 48);
  lg.rotateX(-Math.PI / 2);
  mesh(lg, lakeM, lk, 2, 0.02, -10, false);
  // cut lines across the ice (a grid of channels)
  const cutM = flat('#3a6a8a', 0.4);
  for (let k = 0; k < 8; k++) {
    box(9, 0.01, 0.06, cutM, lk, 3, 0.03, -4.5 - k * 0.8).castShadow = false;
    box(0.06, 0.01, 6, cutM, lk, -1 + k * 1.0, 0.03, -7.3).castShadow = false;
  }
  const lakeBlocks: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) lakeBlocks.push(box(0.75, 0.6, 0.75, ice, lk, 0.6 + k * 1.0, 0.0, -3.4));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    tree(lk, 2 + Math.cos(a) * (19 + R() * 6), -10 + Math.sin(a) * (19 + R() * 6), 4 + R() * 3);
  }
  // the ice house: dark wooden barn with an open front, blocks stacked inside packed in sawdust
  const ih = new THREE.Group();
  ih.position.set(-6.5, 0, -2.5);
  lk.add(ih);
  const barnM = paint('wood', { base: '#6a3a2a', seed: 81 });
  box(5, 3.6, 0.2, barnM, ih, 0, 1.8, -2);
  box(0.2, 3.6, 4, barnM, ih, -2.5, 1.8, 0);
  box(0.2, 3.6, 4, barnM, ih, 2.5, 1.8, 0);
  for (const s of [-1, 1]) box(5.6, 0.15, 2.6, snowM, ih, 0, 4.1, s * 1.0).rotation.x = s * 0.5;
  box(5.4, 0.15, 2.6, flat('#4a4a58', 0.8), ih, 0, 4.0, 0).visible = false;
  const dustM = paint('burlap', { base: '#c8945a', seed: 82 });
  box(4.6, 1.2, 3.4, dustM, ih, 0, 0.6, -0.2);
  const inner = iceStack(ih, 4, 3, 2, 0.55, ice).g;
  inner.position.set(0, 1.2, -0.8);
  const sawdust = new THREE.Group();
  sawdust.position.set(1.2, 0, 2.2);
  ih.add(sawdust);
  const heap = mesh(new THREE.SphereGeometry(0.8, 16, 10), dustM, sawdust, 0, 0, 0);
  heap.scale.set(1.2, 0.6, 1);
  for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.8, 12), paint('burlap', { base: '#d8b884', seed: 83 + k }), sawdust, -1.0 - k * 0.6, 0.4, 0.4 - (k % 2) * 0.4);

  // ================================================================ the newsroom, 1806: sage walls, a window, a desk with a quill
  const nw = new THREE.Group();
  nw.position.copy(NEWS);
  root.add(nw);
  floor(nw, 14, 12, paint('wood', { base: '#7a5230', seed: 21 }));
  const nwall = flat('#9ab89a', 0.95);
  box(14, 4.5, 0.3, nwall, nw, 0, 2.25, -3.2);
  box(0.3, 4.5, 10, nwall, nw, -4.5, 2.25, 0);
  box(14, 1.0, 0.06, paint('wood', { base: '#5a3a22', seed: 22 }), nw, 0, 0.5, -3.03);
  box(2.0, 1.9, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd0ec', emissive: '#8fc4e4', emissiveIntensity: 0.45 }), nw, 1.6, 2.4, -3.02);
  for (let k = 0; k < 4; k++) box(0.4, 0.3 + R() * 0.5, 0.02, flat('#8a6a5a', 1), nw, 0.9 + k * 0.48, 1.6, -3.0);
  box(2.2, 0.1, 0.12, woodDark, nw, 1.6, 3.4, -2.98);
  box(2.2, 0.1, 0.16, woodDark, nw, 1.6, 1.42, -2.96);
  box(0.08, 1.9, 0.08, woodDark, nw, 1.6, 2.4, -2.97);
  box(2.0, 0.08, 0.08, woodDark, nw, 1.6, 2.4, -2.97);
  // a printing press in the corner (a dark wooden frame and a screw)
  const pr = new THREE.Group();
  pr.position.set(-3.0, 0, -2.0);
  nw.add(pr);
  for (const x of [-0.6, 0.6]) box(0.18, 2.4, 0.18, woodDark, pr, x, 1.2, 0);
  box(1.5, 0.2, 0.3, woodDark, pr, 0, 2.3, 0);
  box(1.2, 0.12, 0.9, woodDark, pr, 0, 0.9, 0.1);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), flat('#3a3a42', 0.4, 0.6), pr, 0, 1.75, 0);
  box(0.9, 0.06, 0.06, flat('#3a3a42', 0.4, 0.6), pr, 0, 1.5, 0.05);
  box(0.6, 0.02, 0.8, flat('#f2ead6', 0.9), pr, 0, 0.97, 0.1);
  // the desk (he stands behind it): an inkpot, a quill, a candle, paper
  box(2.2, 0.08, 0.95, paint('wood', { base: '#5a3a22', seed: 23 }), nw, 0, 0.78, -1.0);
  box(2.1, 0.74, 0.06, paint('wood', { base: '#4a2e1a', seed: 24 }), nw, 0, 0.39, -0.55);
  for (const dx of [-1.0, 1.0]) box(0.08, 0.74, 0.9, woodDark, nw, dx, 0.39, -1.0);
  box(0.5, 0.01, 0.36, flat('#f8f4e8', 0.9), nw, -0.2, 0.825, -0.95).rotation.y = 0.1;
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), flat('#1e1e24', 0.3), nw, 0.25, 0.86, -1.15);
  const quill = mesh(new THREE.ConeGeometry(0.03, 0.4, 6), flat('#f4f4f0', 0.8), nw, 0.28, 1.0, -1.15, false);
  quill.rotation.z = -0.4;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), flat('#f4ecd0', 0.6), nw, -0.8, 0.93, -1.2);
  const flameC = mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd060', emissive: '#ffb040', emissiveIntensity: 2 }), nw, -0.8, 1.07, -1.2, false);
  flameC.scale.y = 1.8;
  for (let k = 0; k < 4; k++) box(0.34, 0.03 + k * 0.012, 0.25, flat('#ece4d0', 0.9), nw, 0.7, 0.835 + k * 0.035, -1.1).rotation.y = k * 0.15;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.04), new THREE.MeshStandardMaterial({ map: pageTex('FEBRUARY 1806', ['YE MAZAAK', 'NAHI HAI...', 'SAUDA PHISLEGA!']), roughness: 0.9 }));
  page.rotation.x = -Math.PI / 2;
  page.rotation.z = 0.06;
  page.position.set(3.0, 0.835, 0.3);
  page.receiveShadow = true;
  nw.add(page);
  box(1.4, 0.06, 1.4, paint('wood', { base: '#6a4428', seed: 25 }), nw, 3.0, 0.8, 0.3);
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(0.06, 0.78, 0.06, woodDark, nw, 3.0 + dx, 0.39, 0.3 + dz);
  const lampN = new THREE.PointLight('#ffd8a0', 0, 8, 1.5);
  lampN.position.set(-0.6, 2.0, 0.2);
  nw.add(lampN);

  // ================================================================ the hot Caribbean quay (1806): stone quay, turquoise water, palms
  const tp = new THREE.Group();
  tp.position.copy(TROP);
  root.add(tp);
  floor(tp, 30, 16, paint('slabs', { base: '#d8c8a0', seed: 31 }), 4.0, 0);
  box(30, 1.2, 0.4, paint('stone', { base: '#b8a888', seed: 32 }), tp, 0, -0.6, -3.9);
  floor(tp, 80, 60, new THREE.MeshStandardMaterial({ color: '#2ab8c0', roughness: 0.2, metalness: 0.1 }), -34, -0.9);
  const tropShip = ship(tp, SHIP_T, false);
  const hC = ['#f0c858', '#f08a8a', '#7ac8e0', '#a8d878', '#f4a860', '#d8a0e0'];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const x = s * (9.5 + (i % 2) * 0.6);
      const z = 2.5 + i * 3.0;
      if (i > 3) continue;
      box(4.2, 3.6 + (i % 2), 2.8, flat(hC[(i * 2 + (s > 0 ? 1 : 0)) % hC.length], 0.95), tp, x, 1.8 + (i % 2) * 0.5, z);
      box(4.6, 0.2, 3.2, flat('#c86a3a', 0.8), tp, x, 3.7 + (i % 2), z);
      box(0.05, 1.2, 0.8, flat('#3a8a7a', 0.8), tp, x - s * 2.12, 1.2, z);
    }
  for (const [x, z, h, l] of [[-6.5, 1.0, 5.5, 0.2], [6.8, 2.0, 6, -0.18], [-7.8, 6, 6.5, 0.1], [7.5, 8, 5, -0.1], [-12, -40, 7, 0.1], [10, -42, 8, -0.15], [0, -44, 6, 0.05]] as [number, number, number, number][]) palm(tp, x, z, h, l);
  // far green hills
  for (let i = 0; i < 6; i++) {
    const hl = mesh(new THREE.SphereGeometry(10 + R() * 6, 20, 10), flat(['#5aa84a', '#4a9a5a', '#6ab85a'][i % 3], 1), tp, -40 + i * 16, -5, -58 - R() * 6, false);
    hl.scale.set(1.4, 0.8, 1);
  }
  const melt: THREE.Mesh[] = [];
  const puddles: THREE.Mesh[] = [];
  const pudM = new THREE.MeshStandardMaterial({ color: '#7ac8e8', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 });
  for (let k = 0; k < 5; k++) {
    const x = -1.4 + k * 0.75;
    const z = -0.6 + (k % 2) * 0.6;
    const pg = new THREE.CircleGeometry(0.6, 24);
    pg.rotateX(-Math.PI / 2);
    puddles.push(mesh(pg, pudM, tp, x, 0.012 + k * 0.001, z, false));
    melt.push(box(0.6, 0.6, 0.6, ice, tp, x, 0.3, z));
  }

  // ================================================================ the jail cell: grey stone, bars, a high window
  const jl = new THREE.Group();
  jl.position.copy(JAIL);
  root.add(jl);
  const stoneM = paint('stone', { base: '#8a8a96', seed: 41 });
  floor(jl, 10, 10, paint('slabs', { base: '#7a7680', seed: 42 }));
  box(8, 4, 0.3, stoneM, jl, 0, 2, -2.5);
  box(0.3, 4, 6, stoneM, jl, -2.6, 2, 0);
  box(0.3, 4, 6, stoneM, jl, 2.6, 2, 0);
  box(0.9, 0.7, 0.05, new THREE.MeshStandardMaterial({ color: '#8ac0f0', emissive: '#7ab0e8', emissiveIntensity: 0.6 }), jl, 0.8, 3.0, -2.33);
  for (let k = 0; k < 4; k++) box(0.05, 0.7, 0.06, flat('#2a2a30', 0.5, 0.5), jl, 0.5 + k * 0.2, 3.0, -2.3);
  box(1.6, 0.12, 0.5, woodDark, jl, -1.4, 0.5, -2.0);
  for (const x of [-2.0, -0.8]) box(0.1, 0.5, 0.4, woodDark, jl, x, 0.25, -2.0);
  for (let k = 0; k < 11; k++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 4, 8), flat('#3a3a42', 0.4, 0.6), jl, -2.5 + k * 0.5, 2, 1.0);
  for (const y of [0.2, 3.8]) box(5.2, 0.1, 0.1, flat('#3a3a42', 0.4, 0.6), jl, 0, y, 1.0);
  const lampJ = new THREE.PointLight('#ffc070', 0, 7, 1.6);
  lampJ.position.set(1.4, 1.6, 2.0);
  jl.add(lampJ);

  // ================================================================ the open sea under a blazing sun
  const se = new THREE.Group();
  se.position.copy(SEA);
  root.add(se);
  const wg = new THREE.PlaneGeometry(80, 80, 80, 80);
  const wp = wg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wp.count; i++) wp.setZ(i, Math.sin(wp.getX(i) * 0.9) * 0.12 + Math.sin(wp.getY(i) * 0.7 + wp.getX(i) * 0.3) * 0.15);
  wg.computeVertexNormals();
  wg.rotateX(-Math.PI / 2);
  mesh(wg, new THREE.MeshStandardMaterial({ color: '#1f6aa8', roughness: 0.3, metalness: 0.1, flatShading: true }), se, 0, -0.5, -20, false);
  const seaShip = ship(se, V(0, 0, -6), true);
  const sun = mesh(new THREE.SphereGeometry(3.2, 32, 20), new THREE.MeshStandardMaterial({ color: '#ffe070', emissive: '#ffc838', emissiveIntensity: 1.8 }), se, 17, 21, -40, false); // round 2: the sun sat behind the CALCUTTA label
  const heatM = new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff9a2a', emissiveIntensity: 0.9, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const heat = Array.from({ length: 6 }, (_, k) => {
    const hg = new THREE.TorusGeometry(2.2 + k * 1.6, 0.08, 6, 48, Math.PI * 0.7);
    const m = mesh(hg, heatM.clone(), se, 17, 21, -39, false);
    m.rotation.z = Math.PI * 1.15;
    return m;
  });
  const slabels: Record<string, THREE.Object3D> = {
    calc: label('CALCUTTA!', 5, se, -4.0, 8.6, -3.4, '#ffe23a'),
    mahine: label('4 MAHINE', 3.6, se, -3.2, 6.6, -3.0, '#ffffff'), // round 1: it touched CALCUTTA!
    garmi: label('GARMI!', 6, se, 12.0, 13.0, -30, '#ff9a3a'),
  };
  for (const l of Object.values(slabels)) l.visible = false;

  // ================================================================ the Calcutta ghat, September 1833
  const gh = new THREE.Group();
  gh.position.copy(GHAT);
  root.add(gh);
  floor(gh, 40, 16, paint('slabs', { base: '#d8b890', seed: 51 }), 6.5, 0);
  // steps down to the river
  const stepM = paint('stone', { base: '#c8a880', seed: 52 });
  for (let k = 0; k < 6; k++) box(40, 0.25, 0.5, stepM, gh, 0, -0.125 - k * 0.25, -1.25 - k * 0.5);
  floor(gh, 80, 60, new THREE.MeshStandardMaterial({ color: '#4a8a88', roughness: 0.25, metalness: 0.1 }), -34, -1.2);
  const ghatShip = ship(gh, SHIP_G.clone().add(V(0, -1.1, 0)), false);
  // colonial buildings on the bank: pale yellow, white columns, green shutters
  const bC = ['#f0d890', '#f4e4c0', '#e8c8a0', '#d8e0b0'];
  for (const [x, z, w, h, c] of [[-12, 6, 7, 6, 0], [-12.5, 13, 7, 7, 1], [12, 6, 7, 6.5, 2], [12.5, 13, 7, 5.5, 3]] as [number, number, number, number, number][]) {
    box(w, h, 5, flat(bC[c], 0.95), gh, x, h / 2, z);
    box(w + 0.4, 0.3, 5.4, flat('#ffffff', 0.8), gh, x, h + 0.15, z);
    const fx = x - Math.sign(x) * 2.6;
    for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.15, 0.15, h - 0.6, 10), flat('#fbf8f0', 0.7), gh, fx + Math.sign(x) * 0.1, (h - 0.6) / 2, z - 1.8 + k * 1.2);
    for (let k = 0; k < 3; k++) box(0.05, 1.2, 0.6, flat('#3a8a5a', 0.8), gh, x - Math.sign(x) * 2.53, 2.2, z - 1.2 + k * 1.2);
  }
  for (const [x, z, h, l] of [[-7.5, 3.5, 6, 0.15], [8.5, 3.2, 6.5, -0.12], [-16, 10, 7, 0.05], [16, 10, 6, -0.05]] as [number, number, number, number][]) palm(gh, x, z, h, l);
  // far bank and small boats
  for (let i = 0; i < 10; i++) {
    const h = 1.5 + R() * 2.5;
    box(3 + R() * 3, h, 3, flat(['#c8b8a0', '#b8c8a8', '#d8c0a8'][i % 3], 1), gh, -36 + i * 8, h / 2 - 1.2, -50 - R() * 6).castShadow = false;
  }
  for (const [x, z] of [[-8, -14], [9, -18], [-14, -24]] as [number, number][]) {
    const bt = box(3, 0.4, 1, paint('wood', { base: '#7a5a3a', seed: 55 }), gh, x, -1.0, z);
    bt.rotation.y = 0.3;
  }
  // the sharbat table on the bank (punch)
  const glasses = new THREE.Group();
  glasses.position.set(-3.2, 0, 3.2);
  gh.add(glasses);
  box(1.3, 0.06, 0.8, paint('wood', { base: '#7a4a2a', seed: 56 }), glasses, 0, 0.74, 0);
  for (const [dx, dz] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) box(0.05, 0.74, 0.05, woodDark, glasses, dx, 0.37, dz);
  const glassM = new THREE.MeshStandardMaterial({ color: '#e8f4f8', roughness: 0.05, transparent: true, opacity: 0.45 });
  const drinkM = new THREE.MeshStandardMaterial({ color: '#f06a8a', emissive: '#e04a6a', emissiveIntensity: 0.2, roughness: 0.3 });
  for (let k = 0; k < 3; k++) {
    const gx = -0.35 + k * 0.35;
    mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.2, 16), drinkM, glasses, gx, 0.87, 0.05);
    mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.24, 16, 1, true), glassM, glasses, gx, 0.89, 0.05, false);
    for (let j = 0; j < 2; j++) box(0.05, 0.05, 0.05, ice, glasses, gx - 0.02 + j * 0.04, 0.97, 0.05 + (j - 0.5) * 0.04).rotation.set(0.4, j, 0.3);
  }
  mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.3, 16), flat('#c8783a', 0.5, 0.3), glasses, 0.45, 0.92, -0.15);
  const iceBowl = iceStack(glasses, 2, 1, 2, 0.1, ice).g;
  iceBowl.position.set(-0.45, 0.77, -0.2);

  // ================================================================ the explainer board: the hold in cross-section
  const dg = new THREE.Group();
  dg.position.copy(DIAG);
  root.add(dg);
  mesh(new THREE.PlaneGeometry(60, 40), flat('#a8d0e4', 1), dg, 0, 6, -1.0, false);
  floor(dg, 60, 30, flat('#98c4dc', 1));
  // the hull's cross-section: a dark brown U, the deck on top
  const hs = new THREE.Shape();
  hs.moveTo(-3.6, 5.2);
  hs.lineTo(-3.3, 1.2);
  hs.quadraticCurveTo(-3.0, 0.2, 0, 0.0);
  hs.quadraticCurveTo(3.0, 0.2, 3.3, 1.2);
  hs.lineTo(3.6, 5.2);
  hs.lineTo(3.2, 5.2);
  hs.lineTo(2.95, 1.4);
  hs.quadraticCurveTo(2.6, 0.55, 0, 0.4);
  hs.quadraticCurveTo(-2.6, 0.55, -2.95, 1.4);
  hs.lineTo(-3.2, 5.2);
  hs.closePath();
  mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.2, bevelEnabled: false }), flat('#6a3e22', 0.8), dg, 0, 0.6, -0.1, false);
  box(7.4, 0.25, 0.3, flat('#b08a5a', 0.8), dg, 0, 5.85, 0);
  const water = mesh(new THREE.PlaneGeometry(30, 2.6), flat('#3a7ab0', 0.6), dg, 0, 1.3, 0.15, false);
  void water;
  // the blocks (rows, like bricks) and the sawdust around them
  const dIce: THREE.Mesh[] = [];
  const dDust: THREE.Mesh[] = [];
  const dIceM = new THREE.MeshStandardMaterial({ color: '#d0f0fc', emissive: '#a0dcf2', emissiveIntensity: 0.35, roughness: 0.3 });
  const dDustM = paint('burlap', { base: '#c8945a', seed: 71 });
  const rows = [[-1.65, 1.65, 1.6], [-2.0, 2.0, 2.4], [-2.2, 2.2, 3.2], [-2.3, 2.3, 4.0]];
  rows.forEach(([x0, x1, y], r) => {
    const n = Math.round((x1 - x0) / 0.8);
    for (let k = 0; k < n; k++) dIce.push(box(0.74, 0.74, 0.3, dIceM, dg, x0 + 0.4 + k * ((x1 - x0) / n) + (r % 2 ? 0.0 : 0.0), y, 0.1));
  });
  // sawdust: a thick brown band inside the hull, round the blocks, and a layer over the top
  for (const [x, y, w, h] of [[-2.75, 3.1, 0.45, 3.6], [2.75, 3.1, 0.45, 3.6], [0, 1.0, 4.4, 0.35], [0, 4.65, 5.2, 0.5], [-2.25, 1.3, 0.6, 0.6], [2.25, 1.3, 0.6, 0.6]] as [number, number, number, number][]) dDust.push(box(w, h, 0.32, dDustM, dg, x, y, 0.05));
  // the sun, its heat rays
  mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc83a', emissiveIntensity: 0.7 }), dg, 2.6, 9.6, 0.1, false); // round 1: the sun sat off the frame's edge
  const dRays = [
    arrow(1.4, '#f06a2a', dg, 1.7, 8.5, 0.2, -2.0, 0.3),
    arrow(1.4, '#f06a2a', dg, 2.6, 8.3, 0.2, -1.5708, 0.3),
    arrow(1.4, '#f06a2a', dg, 3.5, 8.5, 0.2, -1.14, 0.3),
  ];
  const dlabels: Record<string, THREE.Object3D> = {
    eent: label('EENTON JAISE!', 4.4, dg, -0.9, 6.9, 0.6, '#ffffff'),
    dust: label('LAKDI KA BURAADA', 4.6, dg, -0.8, 9.5, 0.6, '#f0b060'),
    garmi: label('GARMI', 2.8, dg, 0.4, 10.7, 0.6, '#f06a2a'),
    rok: label('RUK GAYI!', 3.0, dg, 3.4, 6.35, 0.6, '#ffe23a'),
    bachi: label('BARF BACHI!', 4.4, dg, -1.2, 8.15, 0.6, '#ffffff'),
  };
  for (const l of Object.values(dlabels)) l.visible = false;
  for (const a of dRays) a.visible = false;
  const dlamp = new THREE.PointLight('#fff0d8', 0, 24, 1.2);
  dlamp.position.set(0, 5, 7);
  dg.add(dlamp);

  return { dockShip, hook, dockStack, dockSnow, lakeBlocks, sawdust, page, tropShip, melt, puddles, seaShip, sun, heat, slabels, ghatShip, glasses, dIce, dDust, dRays, dlabels, lamps: [lampN, lampJ, dlamp] };
}
