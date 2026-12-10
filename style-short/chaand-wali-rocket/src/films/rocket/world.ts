// "Chaand Wali Rocket" (Sachchi Kahaani #10): the sets. A snowy New England farm field with a thin rocket in its pipe
// frame, a farmhouse and a cabbage patch (x 0; summer for 1929), a 1920s newsroom (x 60), a New Mexico desert with a
// launch tower (x 120), a 1969 launch pad (x 200), a flat explainer board (x 300), space with the Earth's air and the
// Moon (x 400) and an Indian rooftop at dusk today (x 500).
// Units metres, y up, front +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1926);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

export const FARM = V(0, 0, 0);
export const RK = V(1.0, 0, -2.4); // the launch frame's foot
export const CAB = V(6.5, 0, -11); // the cabbage patch's centre
export const HOUSE = V(-7.5, 0, -12); // the farmhouse (its porch faces +z)
export const NEWS = V(60, 0, 0);
export const DESERT = V(120, 0, 0);
export const PAD = V(200, 0, 0);
export const DIAG = V(300, 0, 0);
export const SPACE = V(400, 0, 0);
export const ROOF = V(500, 0, 0);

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
const glow = (color: string, i = 0.8) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.6 });
function floor(parent: THREE.Object3D, w: number, d: number, m: THREE.Material, z = 0) {
  const g = new THREE.PlaneGeometry(w, d);
  planeUVs(g, w, d);
  g.rotateX(-Math.PI / 2);
  mesh(g, m, parent, 0, 0, z, false);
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
/** An arrow on a board: a flat shape pointing +x, length L, in a colour; its origin at the tail. */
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
/** A bare winter tree: a trunk and a few branches. */
function tree(parent: THREE.Object3D, x: number, z: number, h: number, col = '#5a4a40') {
  const m = flat(col, 1);
  mesh(new THREE.CylinderGeometry(0.08 * h / 4, 0.14 * h / 4, h, 8), m, parent, x, h / 2, z);
  for (let i = 0; i < 5; i++) {
    const b = mesh(new THREE.CylinderGeometry(0.02, 0.05, h * 0.4, 6), m, parent, x, h * (0.55 + i * 0.08), z, false);
    b.rotation.set((R() - 0.5) * 1.2, 0, (i % 2 ? 1 : -1) * (0.6 + R() * 0.4));
    b.position.x += (i % 2 ? 1 : -1) * h * 0.1;
  }
}
/** A cabbage: a green ball with a ring of open leaves. */
function cabbage(parent: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  mesh(new THREE.SphereGeometry(0.22, 14, 10), flat('#8ac85a', 0.7), g, 0, 0.2, 0);
  for (let k = 0; k < 5; k++) {
    const l = mesh(new THREE.SphereGeometry(0.2, 10, 6), flat('#5aa04a', 0.8), g, Math.cos(k * 1.26) * 0.18, 0.12, Math.sin(k * 1.26) * 0.18, false);
    l.scale.set(1, 0.3, 0.7);
    l.rotation.y = -k * 1.26;
  }
  return g;
}
/** A newspaper's front page: masthead, date, a big headline, columns. */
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
    c.fillStyle = '#8a8478';
    for (let col = 0; col < 3; col++) for (let r = 0; y0 + r * 34 < 1360; r++) c.fillRect(50 + col * 316, y0 + r * 34, r % 5 === 4 ? 180 : 290, 14);
  });
}

export interface World {
  ground: THREE.Mesh; // the farm's ground (snow or grass)
  snowMat: THREE.Material;
  grassMat: THREE.Material;
  winterOnly: THREE.Object3D[]; // snow mounds and icicles
  nell: THREE.Group; // the thin rocket (moves when it flies)
  flame: THREE.Mesh; // its flame, pointing down from the motor at the top
  puffs: THREE.Mesh[]; // launch smoke
  cabbages: THREE.Group[];
  banSign: THREE.Group; // "ROCKET BAND!" on a post
  // newsroom
  papers: THREE.Mesh[]; // three front pages: 1920, 1929, 1969
  room1969: THREE.Object3D[]; // the 1969 newsroom's things (a desk lamp, a TV)
  room1920: THREE.Object3D[];
  // desert
  workRocket: THREE.Group;
  chairHat: THREE.Group;
  // pad
  saturn: THREE.Group;
  bigFlame: THREE.Mesh[];
  clouds: THREE.Mesh[];
  // diagram
  balloon: THREE.Group;
  airPuffs: THREE.Mesh[];
  xrocket: THREE.Group; // the cross-section rocket
  xflame: THREE.Mesh;
  gasBalls: THREE.Mesh[];
  dlabels: Record<string, THREE.Object3D>;
  // space
  srocket: THREE.Group;
  sflame: THREE.Mesh;
  spuffs: THREE.Mesh[];
  slabels: Record<string, THREE.Object3D>;
  // rooftop
  trail: THREE.Mesh;
  trailHead: THREE.Group;
  rlabel: THREE.Object3D;
  lamps: THREE.PointLight[];
}

/** A slim launch rocket: white with dark bands, fins and a pointed nose; origin at the tail, height h. */
function bigRocket(parent: THREE.Object3D, h: number, body = '#f4f4f0', band = '#2a2a30') {
  const g = new THREE.Group();
  parent.add(g);
  const r = h * 0.045;
  const W2 = flat(body, 0.5);
  const B = flat(band, 0.5);
  mesh(new THREE.CylinderGeometry(r, r, h * 0.42, 24), W2, g, 0, h * 0.21, 0);
  mesh(new THREE.CylinderGeometry(r, r, h * 0.04, 24), B, g, 0, h * 0.12, 0);
  mesh(new THREE.CylinderGeometry(r * 0.8, r, h * 0.06, 24), B, g, 0, h * 0.45, 0);
  mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, h * 0.24, 24), W2, g, 0, h * 0.6, 0);
  mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, h * 0.03, 24), B, g, 0, h * 0.66, 0);
  mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.8, h * 0.06, 24), W2, g, 0, h * 0.75, 0);
  mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, h * 0.08, 24), W2, g, 0, h * 0.82, 0);
  mesh(new THREE.ConeGeometry(r * 0.55, h * 0.08, 24), flat('#b8bcc4', 0.4, 0.3), g, 0, h * 0.9, 0);
  mesh(new THREE.CylinderGeometry(r * 0.06, r * 0.06, h * 0.08, 6), B, g, 0, h * 0.98, 0);
  for (let k = 0; k < 4; k++) {
    const f = box(r * 0.12, h * 0.07, r * 0.9, B, g, Math.cos(k * Math.PI / 2) * r * 1.2, h * 0.04, Math.sin(k * Math.PI / 2) * r * 1.2);
    f.rotation.y = -k * Math.PI / 2 + Math.PI / 2;
  }
  return g;
}
const fireMat = (c1: string) => new THREE.MeshStandardMaterial({ color: c1, emissive: c1, emissiveIntensity: 1.6, transparent: true, opacity: 0.92, depthWrite: false });

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#4a2e1a', seed: 4, grime: 0 });
  const iron = flat('#3a3a42', 0.5, 0.4);

  // ================================================================ the farm field (March 1926: snow; July 1929: grass)
  const fm = new THREE.Group();
  root.add(fm);
  const snowMat = flat('#eef3f8', 0.95);
  const grassMat = paint('grass', { base: '#7aa84a', seed: 2 });
  const gg = new THREE.PlaneGeometry(90, 90);
  planeUVs(gg, 90, 90);
  gg.rotateX(-Math.PI / 2);
  const ground = mesh(gg, snowMat, fm, 0, 0, -10, false);
  const winterOnly: THREE.Object3D[] = [];
  for (let i = 0; i < 18; i++) {
    const d = mesh(new THREE.SphereGeometry(0.8 + R() * 1.6, 14, 10), snowMat, fm, (R() - 0.5) * 40, -0.35, -8 - R() * 26, false);
    d.scale.y = 0.3;
    winterOnly.push(d);
  }
  // the fence and the far trees
  for (let i = 0; i < 26; i++) {
    box(0.1, 1.1, 0.1, woodDark, fm, -16 + i * 1.6, 0.55, -15);
  }
  box(42, 0.07, 0.05, woodDark, fm, 4, 0.9, -15);
  box(42, 0.07, 0.05, woodDark, fm, 4, 0.5, -15);
  for (let i = 0; i < 16; i++) tree(fm, -24 + i * 3.4 + R() * 1.5, -22 - R() * 10, 4 + R() * 3);
  // the farmhouse: blue-grey clapboard, white trim, a gable roof, a porch with steps (faces +z)
  const hs = new THREE.Group();
  hs.position.copy(HOUSE);
  fm.add(hs);
  box(6, 3.4, 4.5, flat('#7f9ab8', 0.95), hs, 0, 1.7, 0);
  for (let k = 0; k < 8; k++) {
    const l = box(6.02, 0.025, 4.52, flat('#5a7090', 1), hs, 0, 0.35 + k * 0.4, 0);
    l.castShadow = false;
  }
  const roofM = flat('#4a4a58', 0.8);
  for (const s of [-1, 1]) {
    const r = box(6.6, 0.15, 2.9, roofM, hs, 0, 4.1, s * 1.15);
    r.rotation.x = s * 0.62;
  }
  const gable = new THREE.Shape();
  gable.moveTo(-2.25, 0);
  gable.lineTo(2.25, 0);
  gable.lineTo(0, 1.6);
  gable.closePath();
  for (const sx of [-3.001, 3.001]) {
    const gm = mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.02, bevelEnabled: false }), flat('#7f9ab8', 0.95), hs, sx, 3.4, 0, false);
    gm.rotation.y = Math.PI / 2;
  }
  const winM = new THREE.MeshStandardMaterial({ color: '#ffd890', emissive: '#ffc870', emissiveIntensity: 0.5 });
  for (const x of [-1.8, 1.8]) {
    box(0.9, 1.1, 0.05, winM, hs, x, 1.8, 2.27);
    box(1.05, 0.1, 0.1, flat('#ffffff', 0.7), hs, x, 2.4, 2.29);
    box(1.05, 0.1, 0.1, flat('#ffffff', 0.7), hs, x, 1.2, 2.29);
  }
  box(0.95, 2.0, 0.06, paint('wood', { base: '#3a5a4a', seed: 6 }), hs, 0, 1.0, 2.27);
  box(6.4, 0.25, 1.8, paint('wood', { base: '#9a7a5a', seed: 7 }), hs, 0, 0.32, 3.1);
  box(6.4, 0.1, 1.9, flat('#f4f4f4', 0.8), hs, 0, 2.9, 3.15);
  for (const x of [-3.0, -1.0, 1.0, 3.0]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 10), flat('#f4f4f4', 0.8), hs, x, 1.6, 3.9);
  box(1.4, 0.15, 0.5, paint('wood', { base: '#9a7a5a', seed: 8 }), hs, 0, 0.1, 4.2);
  // a grey-green barn far right
  box(6, 4.5, 6, flat('#7a9a8a', 0.95), fm, 14, 2.25, -24);
  for (const s of [-1, 1]) box(6.6, 0.15, 3.8, roofM, fm, 14, 5.4, -24 + s * 1.5).rotation.x = s * 0.7;
  // the cabbage patch (rows poking out of the snow)
  const cabbages: THREE.Group[] = [];
  for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) cabbages.push(cabbage(fm, CAB.x - 3 + k * 1.0 + (r % 2) * 0.4, CAB.z - 2 + r * 1.0));
  // the launch frame: two A-frames of pipe and cross bars
  const fr = new THREE.Group();
  fr.position.copy(RK);
  fm.add(fr);
  const pipeM = flat('#9aa0a8', 0.4, 0.6);
  for (const sx of [-0.45, 0.45])
    for (const sz of [-0.45, 0.45]) {
      const p = mesh(new THREE.CylinderGeometry(0.025, 0.03, 3.3, 8), pipeM, fr, sx * 0.7, 1.65, sz * 0.7);
      p.rotation.set(-sz * 0.12, 0, sx * 0.12);
    }
  for (const y of [0.4, 1.5, 2.6]) {
    const k = 1 - y / 6;
    box(0.9 * k, 0.03, 0.03, pipeM, fr, 0, y, 0.38 * k);
    box(0.9 * k, 0.03, 0.03, pipeM, fr, 0, y, -0.38 * k);
  }
  // the rocket "Nell": the motor and nozzle at the top, two thin pipes down to the tanks at the bottom, a cone shield
  const nell = new THREE.Group();
  nell.position.copy(RK);
  fm.add(nell);
  const tankM = flat('#c8ccd4', 0.3, 0.6);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 14), tankM, nell, 0, 0.75, 0);
  mesh(new THREE.ConeGeometry(0.13, 0.35, 14), flat('#d8dce2', 0.3, 0.5), nell, 0, 1.25, 0);
  for (const sx of [-0.12, 0.12]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6), pipeM, nell, sx, 1.95, 0);
  box(0.26, 0.02, 0.02, pipeM, nell, 0, 2.65, 0);
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 14), flat('#8a8e96', 0.35, 0.7), nell, 0, 2.82, 0);
  mesh(new THREE.ConeGeometry(0.06, 0.16, 12), flat('#6a6e76', 0.35, 0.7), nell, 0, 2.62, 0).rotation.x = Math.PI;
  const flame = mesh(new THREE.ConeGeometry(0.1, 0.9, 14), fireMat('#ffb040'), nell, 0, 2.1, 0, false);
  flame.rotation.x = Math.PI;
  mesh(new THREE.ConeGeometry(0.05, 0.6, 10), fireMat('#fff2a0'), flame, 0, 0.12, 0, false);
  const puffM = new THREE.MeshStandardMaterial({ color: '#e8e4dc', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
  const puffs = Array.from({ length: 10 }, () => mesh(new THREE.SphereGeometry(0.12, 10, 8), puffM.clone(), fm, 0, 0, 0, false));
  // the 1929 ban sign on a post
  const banSign = new THREE.Group();
  banSign.position.set(-1.6, 0, -3.4);
  fm.add(banSign);
  box(0.1, 1.6, 0.1, woodDark, banSign, 0, 0.8, 0);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.55), new THREE.MeshStandardMaterial({ map: signTex(['ROCKET BAND!'], '#fff4d8', '#b02a2a', 1024, 430) }));
  bs.position.set(0, 1.45, 0.07);
  banSign.add(bs);
  banSign.visible = false;
  const fireF = new THREE.PointLight('#ffb050', 0, 6, 1.6);
  fireF.position.copy(RK).add(V(0, 2.2, 0.4));
  fm.add(fireF);

  // ================================================================ the newsroom: mustard walls, dark wood, a green lamp
  const nw = new THREE.Group();
  nw.position.copy(NEWS);
  root.add(nw);
  floor(nw, 14, 12, paint('wood', { base: '#6a4628', seed: 21 }));
  const nwall = flat('#d8b85a', 0.95);
  box(14, 4.5, 0.3, nwall, nw, 0, 2.25, -3.2);
  box(0.3, 4.5, 10, nwall, nw, -4.5, 2.25, 0);
  box(14, 1.0, 0.06, paint('wood', { base: '#5a3a22', seed: 22 }), nw, 0, 0.5, -3.03);
  // a big window with the city (flat towers) behind
  box(2.6, 1.7, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd0ec', emissive: '#8fc4e4', emissiveIntensity: 0.45 }), nw, 1.6, 2.4, -3.02);
  for (let k = 0; k < 5; k++) box(0.4, 0.4 + R() * 0.9, 0.02, flat('#6a8aa8', 1), nw, 0.6 + k * 0.48, 1.75 + 0.3, -3.0);
  box(2.8, 0.1, 0.12, woodDark, nw, 1.6, 3.3, -2.98);
  box(2.8, 0.1, 0.16, woodDark, nw, 1.6, 1.52, -2.96);
  box(0.08, 1.7, 0.08, woodDark, nw, 1.6, 2.4, -2.97);
  // a wall clock and pinned front pages
  mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), flat('#f4f0e4', 0.6), nw, -1.6, 3.2, -3.02).rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) {
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.68), new THREE.MeshStandardMaterial({ map: pageTex('', ['NEWS']) }));
    pp.position.set(-3.2 + k * 0.6, 2.2 + (k % 2) * 0.1, -3.03);
    pp.rotation.z = (k - 1) * 0.05;
    nw.add(pp);
  }
  // the desk (he stands behind it), a typewriter, piles of paper, a green banker's lamp
  box(2.2, 0.08, 0.95, paint('wood', { base: '#5a3a22', seed: 23 }), nw, 0, 0.78, -1.0);
  box(2.1, 0.74, 0.06, paint('wood', { base: '#4a2e1a', seed: 24 }), nw, 0, 0.39, -0.55);
  for (const dx of [-1.0, 1.0]) box(0.08, 0.74, 0.9, woodDark, nw, dx, 0.39, -1.0);
  const tw = new THREE.Group();
  tw.position.set(-0.2, 0.82, -0.95);
  nw.add(tw);
  box(0.5, 0.14, 0.38, flat('#1e1e24', 0.4, 0.3), tw, 0, 0.07, 0);
  box(0.42, 0.08, 0.12, flat('#2a2a30', 0.4, 0.3), tw, 0, 0.2, -0.12);
  const sheet = box(0.3, 0.28, 0.01, flat('#f8f4e8', 0.9), tw, 0, 0.32, -0.15);
  sheet.rotation.x = -0.2;
  for (let k = 0; k < 4; k++) box(0.34, 0.03 + k * 0.012, 0.25, flat('#ece4d0', 0.9), nw, 0.65, 0.835 + k * 0.035, -1.1).rotation.y = k * 0.15;
  const room1920: THREE.Object3D[] = [];
  const lampG = new THREE.Group();
  lampG.position.set(-0.85, 0.82, -1.2);
  nw.add(lampG);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), flat('#c8a03a', 0.4, 0.6), lampG, 0, 0.15, 0);
  const shade = mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2a8a4a', emissive: '#1a6a3a', emissiveIntensity: 0.4, side: THREE.DoubleSide }), lampG, 0, 0.33, 0);
  shade.rotation.z = 0.15;
  room1920.push(lampG);
  // 1969: a TV on a stand showing the launch
  const tv = new THREE.Group();
  tv.position.set(-2.6, 0, -2.2);
  nw.add(tv);
  box(0.9, 0.7, 0.6, flat('#7a5a3a', 0.6), tv, 0, 0.35, 0);
  box(0.8, 0.62, 0.5, flat('#3a3a40', 0.5), tv, 0, 1.05, 0);
  box(0.6, 0.45, 0.02, new THREE.MeshStandardMaterial({ color: '#c8d8e8', emissive: '#a8c0d8', emissiveIntensity: 0.6 }), tv, -0.03, 1.07, 0.26);
  box(0.08, 0.4, 0.02, flat('#f4f4f0', 0.5), tv, -0.03, 1.08, 0.275);
  tv.visible = false;
  const room1969 = [tv];
  // the front pages (on a side table, for the close-ups)
  const papers = [
    pageTex('JANUARY 13, 1920', ['PROFESSOR KO', 'SCHOOL KI', 'PADHAAI NAHI?']),
    pageTex('JULY 18, 1929', ['MOON ROCKET', 'MISSES TARGET BY', '238,799 1/2 MILES!']),
    pageTex('JULY 17, 1969', ['ROCKET SPACE MEIN', 'UD SAKTA HAI.', 'HUMEIN AFSOS HAI.']),
  ].map((map) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.04), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = 0.06;
    m.position.set(3.0, 0.835, 0.3);
    m.receiveShadow = true;
    nw.add(m);
    m.visible = false;
    return m;
  });
  box(1.4, 0.06, 1.4, paint('wood', { base: '#6a4428', seed: 25 }), nw, 3.0, 0.8, 0.3);
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(0.06, 0.78, 0.06, woodDark, nw, 3.0 + dx, 0.39, 0.3 + dz);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), flat('#f4f0e4', 0.5), nw, 3.5, 0.88, -0.1);
  const lampN = new THREE.PointLight('#ffe0a0', 0, 8, 1.5);
  lampN.position.set(-0.6, 2.0, 0.2);
  nw.add(lampN);

  // ================================================================ the desert: orange sand, mesas, a launch tower, a shed
  const ds = new THREE.Group();
  ds.position.copy(DESERT);
  root.add(ds);
  floor(ds, 80, 120, flat('#e0a868', 1), -20); // round 2: 120 wide overlapped the newsroom's floor
  for (let i = 0; i < 9; i++) {
    const w = 6 + R() * 10;
    const h = 3 + R() * 5;
    const m = box(w, h, 5, flat(['#c8703a', '#b8603a', '#d88a4a'][i % 3], 1), ds, -40 + i * 11 + R() * 4, h / 2, -45 - R() * 10);
    m.castShadow = false;
    box(w + 0.6, 0.5, 5.4, flat('#9a4a2a', 1), ds, m.position.x, h, m.position.z).castShadow = false;
  }
  for (let i = 0; i < 14; i++) {
    const y = new THREE.Group();
    y.position.set((R() - 0.5) * 30, 0, -4 - R() * 16);
    ds.add(y);
    for (let k = 0; k < 7; k++) {
      const l = mesh(new THREE.ConeGeometry(0.03, 0.7, 4), flat('#6a8a3a', 0.9), y, 0, 0.3, 0, false);
      l.rotation.set(Math.cos(k) * 0.6, 0, Math.sin(k * 1.7) * 0.6);
    }
  }
  // the launch tower: four posts, cross braces, a concrete base
  const tower = new THREE.Group();
  tower.position.set(2.0, 0, -5.0);
  ds.add(tower);
  box(2.2, 0.3, 2.2, flat('#b8b0a0', 0.9), tower, 0, 0.15, 0);
  const steel = flat('#5a6070', 0.5, 0.5);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.7, 0.7]) box(0.09, 9, 0.09, steel, tower, sx, 4.5, sz);
  for (let k = 0; k < 9; k++)
    for (const [rx, rz, ry] of [[0, -0.7, 0], [0, 0.7, 0], [-0.7, 0, Math.PI / 2], [0.7, 0, Math.PI / 2]] as [number, number, number][]) {
      const b = box(1.5, 0.05, 0.05, steel, tower, rx, 0.9 + k, rz);
      b.rotation.y = ry;
      const d = box(1.7, 0.035, 0.035, steel, tower, rx, 1.4 + k, rz);
      d.rotation.set(0, ry, 0.6);
    }
  // the workshop shed and its bench with a long rocket
  box(5, 3, 4, flat('#a8a8b0', 0.6, 0.3), ds, -3.5, 1.5, -6);
  box(5.4, 0.12, 4.4, flat('#7a7a84', 0.6, 0.3), ds, -3.5, 3.05, -6);
  box(1.4, 2.2, 0.06, paint('wood', { base: '#7a5a3a', seed: 31 }), ds, -2.6, 1.1, -3.98);
  box(2.6, 0.08, 0.8, paint('wood', { base: '#8a6a4a', seed: 32 }), ds, -2.6, 0.9, -2.6);
  for (const [dx, dz] of [[-1.2, -0.35], [1.2, -0.35], [-1.2, 0.35], [1.2, 0.35]]) box(0.06, 0.88, 0.06, woodDark, ds, -2.6 + dx, 0.44, -2.6 + dz);
  const workRocket = new THREE.Group();
  workRocket.position.set(-2.6, 1.08, -2.6);
  ds.add(workRocket);
  const wr = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.0, 16), flat('#c8ccd4', 0.3, 0.6), workRocket, 0, 0, 0);
  wr.rotation.z = Math.PI / 2;
  const wn = mesh(new THREE.ConeGeometry(0.11, 0.4, 16), flat('#d8dce2', 0.3, 0.5), workRocket, 1.2, 0, 0);
  wn.rotation.z = -Math.PI / 2;
  for (let k = 0; k < 3; k++) box(0.3, 0.02, 0.22, flat('#3a3a40', 0.5), workRocket, -0.85, Math.cos(k * 2.1) * 0.14, Math.sin(k * 2.1) * 0.14).rotation.x = k * 2.1;
  // an empty chair with his hat on it (dusk)
  const chairHat = new THREE.Group();
  chairHat.position.set(0.3, 0, -2.6);
  ds.add(chairHat);
  box(0.5, 0.05, 0.5, woodDark, chairHat, 0, 0.48, 0);
  for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(0.05, 0.48, 0.05, woodDark, chairHat, dx, 0.24, dz);
  box(0.5, 0.6, 0.05, woodDark, chairHat, 0, 0.8, -0.23);
  const hatM = flat('#5a5a62', 0.6);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), hatM, chairHat, 0, 0.52, 0.02);
  mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 16), hatM, chairHat, 0, 0.59, 0.02);
  mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.03, 16), flat('#1e1a20', 0.6), chairHat, 0, 0.55, 0.02);
  chairHat.visible = false;

  // ================================================================ the 1969 pad: marsh, concrete, the big rocket, a gantry
  const pd = new THREE.Group();
  pd.position.copy(PAD);
  root.add(pd);
  floor(pd, 80, 200, flat('#8aa86a', 1), -40); // round 2: 200 wide overlapped the board's floor: they flickered (false cuts)
  box(26, 0.6, 26, flat('#c8c4bc', 0.9), pd, 0, 0.3, -20);
  const saturn = bigRocket(pd, 24);
  saturn.position.set(0, 0.6, -20);
  const gan = new THREE.Group();
  gan.position.set(-4.5, 0.6, -20);
  pd.add(gan);
  const ganM = flat('#8a8a94', 0.6, 0.3);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.25, 27, 0.25, ganM, gan, sx, 13.5, sz);
  for (let k = 0; k < 14; k++) {
    box(2.2, 0.15, 0.15, ganM, gan, 0, 1 + k * 1.9, 1);
    box(2.2, 0.15, 0.15, ganM, gan, 0, 1 + k * 1.9, -1);
    if (k % 3 === 1) box(2.8, 0.2, 0.3, ganM, gan, 2.0, 1 + k * 1.9, 0);
  }
  const bigFlame = [fireMat('#ff9a2a'), fireMat('#ffe680')].map((m, i) => {
    const f = mesh(new THREE.ConeGeometry(i ? 0.8 : 1.3, i ? 6 : 10, 18), m, saturn, 0, i ? -3 : -5, 0, false);
    f.rotation.x = Math.PI;
    return f;
  });
  const cloudM = new THREE.MeshStandardMaterial({ color: '#f0ece6', roughness: 1, transparent: true, opacity: 0.95, depthWrite: false });
  const clouds = Array.from({ length: 22 }, () => mesh(new THREE.SphereGeometry(1, 14, 10), cloudM.clone(), pd, 0, 0, -20, false));

  // ================================================================ the explainer board: cream, flat colours, labels
  const dg = new THREE.Group();
  dg.position.copy(DIAG);
  root.add(dg);
  mesh(new THREE.PlaneGeometry(60, 40), flat('#94b8d0', 1), dg, 0, 6, -1.0, false); // round 1: cream read 0.76: soft blue
  floor(dg, 60, 30, flat('#8ab0ca', 1));
  // the balloon (left part of the board): teal, its neck to the left
  const balloon = new THREE.Group();
  balloon.position.set(-6, 2.6, 0);
  dg.add(balloon);
  const bb = mesh(new THREE.SphereGeometry(0.9, 24, 18), new THREE.MeshStandardMaterial({ color: '#f0a030', roughness: 0.25 }), balloon, 0, 0, 0);
  bb.scale.set(1.3, 1, 1);
  const neck = mesh(new THREE.ConeGeometry(0.2, 0.5, 14), new THREE.MeshStandardMaterial({ color: '#f0a030', roughness: 0.25 }), balloon, -1.25, 0, 0);
  neck.rotation.z = Math.PI / 2;
  const airM = new THREE.MeshStandardMaterial({ color: '#d8f0ff', emissive: '#bfe4ff', emissiveIntensity: 0.4, roughness: 0.6, transparent: true, opacity: 0.85 });
  const airPuffs = Array.from({ length: 9 }, () => mesh(new THREE.SphereGeometry(0.16, 10, 8), airM.clone(), dg, 0, 0, 0, false));
  // the cross-section rocket (right part): flat parts in a white body
  const xrocket = new THREE.Group();
  xrocket.position.set(6, 2.5, 0);
  dg.add(xrocket);
  const xr = (w: number, h: number, col: string, x: number, y: number, z = 0.0) => box(w, h, 0.12, flat(col, 0.7), xrocket, x, y, z);
  xr(1.3, 4.2, '#141016', 0, 2.1, -0.04);
  xr(1.15, 4.05, '#fbf8f0', 0, 2.1, 0.0);
  const nose = new THREE.Shape();
  nose.moveTo(-0.65, 0);
  nose.lineTo(0.65, 0);
  nose.lineTo(0, 1.2);
  nose.closePath();
  mesh(new THREE.ExtrudeGeometry(nose, { depth: 0.12, bevelEnabled: false }), flat('#3a6ad0', 0.6), xrocket, 0, 4.2, -0.06);
  xr(0.9, 1.5, '#3a8ad8', 0, 3.1, 0.08); // fuel
  xr(0.9, 1.0, '#7ac0f0', 0, 1.75, 0.08); // oxygen
  xr(0.7, 0.55, '#f08a2a', 0, 0.75, 0.08); // the fire chamber
  const nz = new THREE.Shape();
  nz.moveTo(-0.25, 0);
  nz.lineTo(0.25, 0);
  nz.lineTo(0.5, -0.6);
  nz.lineTo(-0.5, -0.6);
  nz.closePath();
  mesh(new THREE.ExtrudeGeometry(nz, { depth: 0.14, bevelEnabled: false }), flat('#5a5e66', 0.5), xrocket, 0, 0.05, -0.04);
  for (const s of [-1, 1]) {
    const fin = new THREE.Shape();
    fin.moveTo(0, 0);
    fin.lineTo(0, 1.2);
    fin.lineTo(s * 0.7, 0);
    fin.closePath();
    mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: false }), flat('#3a6ad0', 0.6), xrocket, s * 0.6, 0.0, -0.05);
  }
  const xflame = mesh(new THREE.ConeGeometry(0.45, 2.0, 16), fireMat('#ff9a2a'), xrocket, 0, -1.5, 0.05, false);
  xflame.rotation.x = Math.PI;
  mesh(new THREE.ConeGeometry(0.22, 1.2, 12), fireMat('#ffe680'), xflame, 0, 0.3, 0.05, false);
  const gasM = new THREE.MeshStandardMaterial({ color: '#ffb84a', emissive: '#ff9a2a', emissiveIntensity: 0.8, roughness: 0.6 });
  const gasBalls = Array.from({ length: 14 }, () => mesh(new THREE.SphereGeometry(0.13, 10, 8), gasM, dg, 0, 0, 0, false));
  const dlabels: Record<string, THREE.Object3D> = {
    hawaP: label('HAWA PEECHHE', 2.8, dg, -7.1, 5.0, 0.5, '#ffffff'),
    gubA: label('GUBBAARA AAGE', 2.8, dg, -4.2, 4.2, 0.5, '#f0a030'),
    fuel: label('FUEL', 2.2, xrocket, 1.6, 3.1, 0.3, '#3a8ad8'),
    aag: label('AAG', 2.0, xrocket, 1.6, 0.75, 0.3, '#f08a2a'),
    gasP: label('GAS PEECHHE', 3.0, dg, 4.4, 0.5, 0.6, '#f08a2a'),
    rocA: label('ROCKET AAGE', 3.0, dg, 4.6, 8.9, 0.6, '#3a6ad0'),
  };
  const aw: Record<string, THREE.Mesh> = {
    hawaArr: arrow(1.5, '#ffffff', dg, -6.6, 1.3, 0.3, Math.PI),
    gubArr: arrow(1.5, '#f0a030', dg, -5.2, 1.3, 0.3, 0),
    gasArr: arrow(1.4, '#f08a2a', dg, 4.4, 2.4, 0.4, -Math.PI / 2),
    rocArr: arrow(1.4, '#3a6ad0', dg, 4.4, 6.8, 0.4, Math.PI / 2),
  };
  Object.assign(dlabels, aw);
  for (const l of Object.values(dlabels)) l.visible = false;
  const dlamp = new THREE.PointLight('#fff0d8', 0, 24, 1.2);
  dlamp.position.set(0, 5, 7);
  dg.add(dlamp);

  // ================================================================ space: the Earth's top with its thin air, the Moon, stars (the sky)
  const sp = new THREE.Group();
  sp.position.copy(SPACE);
  root.add(sp);
  const earth = mesh(new THREE.SphereGeometry(14, 64, 40), new THREE.MeshStandardMaterial({ color: '#2f6ad0', roughness: 0.7 }), sp, 0, -15.5, -6, false);
  for (let i = 0; i < 12; i++) {
    const c = mesh(new THREE.SphereGeometry(2 + R() * 2.5, 16, 10), flat('#5aa84a', 0.9), earth, 0, 0, 0, false);
    const a = R() * Math.PI * 2;
    const b = 0.2 + R() * 0.9;
    c.position.set(Math.cos(a) * Math.sin(b) * 13, Math.cos(b) * 13, Math.sin(a) * Math.sin(b) * 13);
    c.scale.set(1, 0.3, 1);
    c.lookAt(0, 0, 0);
  }
  const air = mesh(new THREE.SphereGeometry(15.2, 64, 40), new THREE.MeshStandardMaterial({ color: '#9fd8ff', emissive: '#7ac8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.32, depthWrite: false }), sp, 0, -15.5, -6, false);
  air.renderOrder = 2;
  const moon = mesh(new THREE.SphereGeometry(2.6, 40, 28), flat('#d8d8d0', 0.95), sp, 3.5, 13, -24, false);
  for (let i = 0; i < 9; i++) {
    const c = mesh(new THREE.CircleGeometry(0.25 + R() * 0.4, 16), flat('#a8a8a0', 1), moon, 0, 0, 0, false);
    const a = (R() - 0.5) * 2.2;
    const b = (R() - 0.5) * 2.2;
    c.position.set(Math.sin(a) * 2.61 * Math.cos(b), Math.sin(b) * 2.61, Math.cos(a) * 2.61 * Math.cos(b));
    c.lookAt(c.position.clone().multiplyScalar(2));
  }
  const srocket = bigRocket(sp, 1.6);
  srocket.position.set(-0.6, -0.2, -2);
  const sflame = mesh(new THREE.ConeGeometry(0.09, 0.7, 12), fireMat('#ff9a2a'), srocket, 0, -0.35, 0, false);
  sflame.rotation.x = Math.PI;
  mesh(new THREE.ConeGeometry(0.045, 0.45, 10), fireMat('#fff2a0'), sflame, 0, 0.1, 0, false);
  const spuffs = Array.from({ length: 8 }, () => mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#d8f0ff', emissiveIntensity: 0.3, transparent: true, opacity: 0.8, depthWrite: false }), sp, 0, 0, 0, false));
  const slabels: Record<string, THREE.Object3D> = {
    hawa: label('HAWA', 1.4, sp, -1.1, -0.95, -1.2, '#bfe8ff'),
    dhakka: label('HAWA KO DHAKKA?', 2.6, sp, -0.6, 1.7, -2, '#ffe23a'),
    nahi: label('HAWA NAHI!', 4.6, sp, 0.6, 9.0, -11, '#ffffff'),
    nahi2: label('HAWA NAHI!', 2.6, sp, 0.6, 8.1, -10, '#ffffff'),
    q: label('?', 3.2, sp, 0.4, 4.6, -7, '#ffe23a'),
    khaali: label('KHAALI AASMAAN', 2.8, sp, 0.6, 7.2, -10, '#ffe23a'),
    phirbhi: label('PHIR BHI UDTA HAI!', 3.0, sp, 0.6, 5.7, -9, '#ffe23a'),
  };
  for (const l of Object.values(slabels)) l.visible = false;

  // ================================================================ the rooftop at dusk (India today): a water tank, washing, roofs around
  const rf = new THREE.Group();
  rf.position.copy(ROOF);
  root.add(rf);
  floor(rf, 14, 12, paint('slabs', { base: '#d8b8a8', seed: 41 }));
  const parM = flat('#f2ece0', 0.95);
  box(12, 0.9, 0.2, parM, rf, 0, 0.45, -3.5);
  box(0.2, 0.9, 8, parM, rf, -5.0, 0.45, 0);
  box(0.2, 0.9, 8, parM, rf, 5.0, 0.45, 0);
  box(12, 0.08, 0.26, flat('#3aa0a0', 0.8), rf, 0, 0.92, -3.5);
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 20), flat('#2a2a30', 0.6), rf, -3.6, 1.05, -2.6);
  box(1.6, 0.5, 1.6, flat('#e8e0d0', 0.9), rf, -3.6, 0.25, -2.6);
  // the washing line with coloured clothes
  for (const x of [-2.0, 2.6]) box(0.05, 1.9, 0.05, iron, rf, x, 0.95, -2.9);
  box(4.6, 0.015, 0.015, iron, rf, 0.3, 1.85, -2.9);
  ['#f0c83a', '#3a8ad8', '#e85a9a', '#5ac87a', '#f08a3a'].forEach((col, i) => {
    const cl = box(0.55, 0.7 + (i % 2) * 0.25, 0.02, flat(col, 0.9), rf, -1.6 + i * 0.85, 1.5 - (i % 2) * 0.12, -2.9);
    cl.castShadow = false;
  });
  // the roofs around, pastel
  const rC = ['#f0c890', '#a8d0c8', '#d8b0d8', '#f4e0a0', '#b8c8e8', '#e8a888'];
  for (let i = 0; i < 16; i++) {
    const h = 2 + R() * 5;
    box(4 + R() * 3, h, 4 + R() * 2, flat(rC[i % rC.length], 0.95), rf, -26 + i * 3.6, h / 2 - 4, -12 - R() * 14).castShadow = false;
  }
  // the rocket's trail: a glowing curve up the sky, its head a small rocket with a flame
  const tc = new THREE.CatmullRomCurve3([V(9, -3, -40), V(8, 6, -40), V(5.5, 15, -40), V(2, 24, -40)]);
  const trail = mesh(new THREE.TubeGeometry(tc, 64, 0.5, 10, false), new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffe8c0', emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), rf, 0, 0, 0, false);
  trail.userData.curve = tc;
  const trailHead = new THREE.Group();
  rf.add(trailHead);
  mesh(new THREE.SphereGeometry(1.0, 16, 12), fireMat('#ffd060'), trailHead, 0, 0, 0, false);
  mesh(new THREE.SphereGeometry(0.5, 12, 10), fireMat('#ffffff'), trailHead, 0, 0, 0, false);
  const rlabel = label('CHANDRAYAAN', 18, rf, -1.0, 29, -40, '#ffe23a');
  rlabel.visible = false;
  const moonR = mesh(new THREE.SphereGeometry(4, 32, 20), new THREE.MeshStandardMaterial({ color: '#f4f0e0', emissive: '#f4ecd0', emissiveIntensity: 0.6 }), rf, -7, 22, -60, false);
  void moonR;

  const lamps = [lampN, fireF, dlamp];
  return { ground, snowMat, grassMat, winterOnly, nell, flame, puffs, cabbages, banSign, papers, room1969, room1920, workRocket, chairHat, saturn, bigFlame, clouds, balloon, airPuffs, xrocket, xflame, gasBalls, dlabels, srocket, sflame, spuffs, slabels, trail, trailHead, rlabel, lamps };
}
