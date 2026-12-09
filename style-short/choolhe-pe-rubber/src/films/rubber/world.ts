// "Choolhe Pe Rubber" (Sachchi Kahaani #9): the sets. An 1830s New England kitchen with an iron stove (x 0), a summer
// street with a rubber-goods shop and a post office (x 60), a snowy porch (x -60), a stone jail cell (x 120), a flat
// diagram of rubber's threads with a charpai beside it (x 400) and a busy Indian road today (x 600).
// Units metres, y up, front +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1839);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

export const KITCHEN = V(0, 0, 0);
export const STOVE = V(0.9, 0, -2.0); // the stove's feet
export const SV_S = 0.82; // the stove is squat: its top plate sits below his hands
export const POT_TOP = V(1.08, 1.31 * 0.82, -1.9); // the rubber's surface in the pot (world)
export const STREET = V(60, 0, 0);
export const WINTER = V(-60, 0, 0);
export const JAIL = V(120, 0, 0);
export const DIAG = V(400, 0, 0);
export const ROAD = V(600, 0, 0);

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
/** Wavy smell lines (green), a transparent plane. */
function stinkTex() {
  return canvasTexture(256, 512, (c) => {
    c.clearRect(0, 0, 256, 512);
    c.lineCap = 'round';
    for (const [x, col] of [[70, '#8ad84a'], [128, '#b8e86a'], [186, '#8ad84a']] as [number, string][]) {
      c.beginPath();
      for (let y = 500; y > 20; y -= 8) c.lineTo(x + Math.sin(y * 0.035) * 26, y);
      c.strokeStyle = '#141016';
      c.lineWidth = 22;
      c.stroke();
      c.strokeStyle = col;
      c.lineWidth = 12;
      c.stroke();
    }
  });
}

/** A rubber boot (brown, glossy): a shaft and a foot, its origin at the sole. */
function boot(parent: THREE.Object3D, color = '#5a3a22') {
  const g = new THREE.Group();
  parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.32, 14), m, g, 0, 0.2, 0);
  const f = mesh(new THREE.BoxGeometry(0.15, 0.09, 0.26), m, g, 0, 0.045, 0.06);
  f.geometry.translate(0, 0, 0);
  return g;
}

export interface World {
  // kitchen
  goo: THREE.Mesh; // the rubber in the pot
  bubbles: THREE.Mesh[];
  steam: THREE.Mesh[];
  fireGlow: THREE.MeshStandardMaterial; // the stove's fire window
  windowDay: THREE.Mesh;
  windowNight: THREE.Mesh;
  lantern: THREE.Group; // on the table at night
  ball: THREE.Mesh; // the rubber and sulfur lump (falls on the stove)
  smoke: THREE.Mesh[]; // the puff when it lands
  chairCoat: THREE.Group; // the empty chair with his coat (after his death)
  books: THREE.Group; // the children's school books
  stripK: THREE.Group; // the cooked piece he holds up (a flat leathery sheet on the stove top)
  // street
  shopBoots: THREE.Group[]; // the shop's boots (melt: scale y)
  shopCoat: THREE.Mesh;
  puddles: THREE.Mesh[]; // brown melted puddles: shop, post office
  stink: THREE.Mesh[];
  bags: THREE.Mesh[]; // mailbags on the post-office rack
  sunDisc: THREE.Mesh;
  heat: THREE.Mesh; // heat shimmer lines over the street
  // winter
  wBoot: THREE.Group[]; // the boot's two halves
  // diagram
  strands: THREE.Group[]; // rubber threads
  strandRoot: THREE.Group;
  knots: THREE.Mesh[]; // sulfur bridges between threads
  sulfur: THREE.Mesh[]; // loose sulfur dots
  plate: THREE.MeshStandardMaterial; // the hot plate under the threads (emissive = heat)
  coldPlate: THREE.MeshStandardMaterial; // icy blue plate (cold)
  dlabels: Record<string, THREE.Mesh>;
  charpai: THREE.Group;
  // road
  cars: THREE.Group[];
  wheels: THREE.Mesh[]; // every road wheel (spun by the film)
  bigTyre: THREE.Group;
  chappals: THREE.Group;
  rlabels: Record<string, THREE.Mesh>;
  lamps: THREE.PointLight[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#4a2e1a', seed: 4, grime: 0 });

  // ================================================================ the kitchen (1830s): blue-grey plank walls, a black stove
  const kt = new THREE.Group();
  root.add(kt);
  floor(kt, 16, 14, paint('wood', { base: '#7a5034', seed: 11 }));
  const wallM = flat('#5f86a8', 0.95);
  box(16, 5, 0.3, wallM, kt, 0, 2.5, -3.6);
  box(0.3, 5, 10, wallM, kt, -4.2, 2.5, 0);
  // wainscot and planks
  box(16, 1.0, 0.06, paint('wood', { base: '#6a4428', seed: 12 }), kt, 0, 0.5, -3.43);
  for (let i = 0; i < 14; i++) {
    const p = box(0.025, 4, 0.02, flat('#4a6e8e', 1), kt, -7 + i * 1.0 + 0.5, 3.0, -3.44);
    p.castShadow = false;
  }
  // the window (day / night glass)
  const windowDay = box(1.3, 1.1, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.45 }), kt, -1.6, 2.1, -3.42);
  const windowNight = box(1.3, 1.1, 0.05, new THREE.MeshStandardMaterial({ color: '#1a2a5a', emissive: '#22346e', emissiveIntensity: 0.5 }), kt, -1.6, 2.1, -3.41);
  windowNight.visible = false;
  box(1.45, 0.08, 0.14, woodDark, kt, -1.6, 2.69, -3.38);
  box(1.45, 0.08, 0.18, woodDark, kt, -1.6, 1.51, -3.36);
  box(0.06, 1.1, 0.08, woodDark, kt, -1.6, 2.1, -3.37);
  box(1.3, 0.06, 0.08, woodDark, kt, -1.6, 2.1, -3.37);
  // a shelf of jars and pots on the back wall, right
  box(1.8, 0.06, 0.3, woodDark, kt, 2.6, 2.2, -3.3);
  const jarC = ['#e8c35a', '#8fb84a', '#d8d0c0', '#c87a4a', '#7aa8c8'];
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 12), flat(jarC[i], 0.5), kt, 1.9 + i * 0.34, 2.36, -3.3);
  // pegs on the left wall: a rubber coat and boots hanging
  const rubberM = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.3 });
  const hc = box(0.12, 1.0, 0.55, rubberM, kt, -4.0, 1.9, -1.6);
  hc.rotation.x = 0.05;
  for (const z of [-0.6, -0.35]) {
    const b = boot(kt);
    b.position.set(-3.95, 1.1, z);
    b.rotation.z = -0.15;
  }
  // the stove: a black potbelly with a pipe
  const iron = flat('#2a2a30', 0.55, 0.35);
  const sv = new THREE.Group();
  sv.position.copy(STOVE);
  sv.scale.set(1, SV_S, 1);
  kt.add(sv);
  for (const [dx, dz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) box(0.06, 0.25, 0.06, iron, sv, dx, 0.125, dz);
  mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.75, 20), iron, sv, 0, 0.62, 0);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), iron, sv, 0, 1.02, 0);
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 12), iron, sv, 0.34, 2.6, -0.3);
  const fireGlow = new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff6a1a', emissiveIntensity: 1.2 });
  const fw = mesh(new THREE.PlaneGeometry(0.26, 0.18), fireGlow, sv, 0, 0.6, 0.405, false);
  fw.rotation.x = -0.05;
  // the pot of rubber on the stove
  mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#3a3a40', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }), sv, 0.18, 1.2, 0.1);
  const goo = mesh(new THREE.CircleGeometry(0.255, 24), new THREE.MeshStandardMaterial({ color: '#6a3a1a', roughness: 0.25 }), sv, 0.18, 1.31, 0.1, false);
  goo.rotation.x = -Math.PI / 2;
  const bubbles = Array.from({ length: 6 }, () => mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: '#8a5a2a', roughness: 0.2 }), sv, 0, 1.31, 0, false));
  const steamM = new THREE.MeshStandardMaterial({ color: '#f4f0ea', transparent: true, opacity: 0.35, roughness: 1, depthWrite: false });
  const steam = Array.from({ length: 7 }, () => mesh(new THREE.SphereGeometry(0.07, 10, 8), steamM.clone(), kt, 0, 0, 0, false));
  // the table: rubber sheets, a jar of sulfur, a lantern
  const tbl = new THREE.Group();
  tbl.position.set(-1.35, 0, -1.9);
  kt.add(tbl);
  box(1.6, 0.08, 0.9, flat('#6a4428', 1.0), tbl, 0, 0.84, 0);
  for (const [dx, dz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) box(0.07, 0.8, 0.07, woodDark, tbl, dx, 0.4, dz);
  box(0.5, 0.02, 0.35, rubberM, tbl, -0.4, 0.89, 0.1).rotation.y = 0.2;
  box(0.45, 0.02, 0.3, new THREE.MeshStandardMaterial({ color: '#7a4a28', roughness: 0.3 }), tbl, -0.35, 0.91, 0.05).rotation.y = -0.15;
  const jar = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16), flat('#d8d0c0', 0.4), tbl, 0.35, 1.03, -0.15);
  jar.castShadow = true;
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), flat('#ffe23a', 0.8), tbl, 0.35, 1.17, -0.15, false);
  const jl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.11), new THREE.MeshStandardMaterial({ map: signTex(['GANDHAK'], '#fbf6e8', '#3a2a1a', 512, 256, false) }));
  jl.position.set(0.35, 1.03, -0.019);
  tbl.add(jl);
  const lantern = new THREE.Group();
  lantern.position.set(0.0, 0.88, -0.25);
  tbl.add(lantern);
  box(0.16, 0.24, 0.16, flat('#2a2a30', 0.5, 0.4), lantern, 0, 0.12, 0);
  mesh(new THREE.SphereGeometry(0.06, 10, 8), glow('#ffd27a', 2.0), lantern, 0, 0.13, 0, false);
  const lampK = new THREE.PointLight('#ffb866', 0, 9, 1.6);
  lampK.position.set(-1.35, 1.4, -1.9);
  kt.add(lampK);
  const fireK = new THREE.PointLight('#ff8a3a', 0, 5, 1.8);
  fireK.position.set(0.9, 0.7, -1.3);
  kt.add(fireK);
  // the falling lump and its smoke
  const ball = mesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshStandardMaterial({ color: '#8a6a2a', roughness: 0.4 }), kt, 0, 0, 0);
  ball.visible = false;
  const smokeM = new THREE.MeshStandardMaterial({ color: '#d8d4cc', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
  const smoke = Array.from({ length: 6 }, () => mesh(new THREE.SphereGeometry(0.045, 10, 8), smokeM.clone(), kt, 0, 0, 0, false));
  // the cooked piece on the stove's top plate: a flat leathery sheet
  const stripK = new THREE.Group();
  stripK.position.set(0.6, 1.08 * SV_S + 0.01, -1.8);
  kt.add(stripK);
  const sk = mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.025, 16), new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.6 }), stripK, 0, 0, 0);
  sk.scale.set(1.2, 1, 0.8);
  stripK.visible = false;
  // an empty chair with his coat over it
  const chairCoat = new THREE.Group();
  chairCoat.position.set(-0.2, 0, -1.3);
  kt.add(chairCoat);
  box(0.5, 0.05, 0.5, woodDark, chairCoat, 0, 0.48, 0);
  for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(0.05, 0.48, 0.05, woodDark, chairCoat, dx, 0.24, dz);
  box(0.5, 0.6, 0.05, woodDark, chairCoat, 0, 0.8, -0.23);
  const coatM = new THREE.MeshStandardMaterial({ color: '#2a7a7a', roughness: 0.4 });
  box(0.56, 0.55, 0.08, coatM, chairCoat, 0, 0.78, -0.18);
  box(0.5, 0.06, 0.3, coatM, chairCoat, 0, 0.52, -0.05);
  chairCoat.visible = false;
  // the school books
  const books = new THREE.Group();
  kt.add(books);
  ['#c8a03a', '#3a6ab0', '#5a9a4a'].forEach((col, i) => {
    const b = box(0.26, 0.05, 0.19, flat(col, 0.8), books, 0, i * 0.052, 0);
    b.rotation.y = (i - 1) * 0.12;
  });
  books.visible = false;

  // ================================================================ the summer street: clapboard fronts, the rubber shop, the post office
  const sx = new THREE.Group();
  sx.position.copy(STREET);
  root.add(sx);
  floor(sx, 40, 26, paint('cobbles', { base: '#b8a084', seed: 31 }));
  const fronts: [number, string, string, string][] = [
    [-6.6, '#e8d8b0', '#4a5a7a', ''],
    [-3.3, '#8fb8c8', '#3a3a48', 'RUBBER GOODS'],
    [0.0, '#c8d890', '#5a4a3a', ''],
    [3.3, '#d8c0e0', '#3a4a3a', 'POST OFFICE'],
    [6.6, '#f0c890', '#4a3a3a', ''],
  ];
  for (const [x, col, roof, sign] of fronts) {
    box(3.2, 4.2, 2.0, flat(col, 0.95), sx, x, 2.1, -6.0);
    const rf = box(3.5, 0.3, 2.4, flat(roof, 0.8), sx, x, 4.3, -6.0);
    rf.castShadow = false;
    // clapboard lines
    for (let k = 0; k < 9; k++) {
      const l = box(3.2, 0.02, 0.02, flat('#000000', 1), sx, x, 0.4 + k * 0.42, -4.99);
      (l.material as THREE.MeshStandardMaterial).transparent = true;
      (l.material as THREE.MeshStandardMaterial).opacity = 0.18;
      l.castShadow = false;
    }
    box(0.9, 1.9, 0.06, paint('wood', { base: '#5a3a24', seed: 32 }), sx, x - 0.8, 0.95, -4.97);
    box(0.8, 0.8, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.25 }), sx, x + 0.7, 1.6, -4.97);
    box(0.8, 0.8, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.25 }), sx, x + 0.7, 3.1, -4.97);
    box(0.8, 0.8, 0.05, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.25 }), sx, x - 0.8, 3.1, -4.97);
    if (sign) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: signTex([sign], '#f4ead0', '#3a2a1a', 1024, 216) }));
      s.position.set(x, 2.45, -4.93);
      sx.add(s);
    }
  }
  // the shop's display table: boots and a coat
  box(2.0, 0.06, 0.8, paint('wood', { base: '#7a5030', seed: 33 }), sx, -3.3, 0.78, -4.1);
  for (const [dx, dz] of [[-0.9, -0.3], [0.9, -0.3], [-0.9, 0.3], [0.9, 0.3]]) box(0.06, 0.76, 0.06, woodDark, sx, -3.3 + dx, 0.38, -4.1 + dz);
  box(1.9, 0.02, 0.7, flat('#f0e6d0', 0.9), sx, -3.3, 0.82, -4.1); // a cream cloth: the brown boots read on it
  const shopBoots = [-0.6, -0.25, 0.55].map((dx) => {
    const b = boot(sx);
    b.position.set(-3.3 + dx, 0.83, -4.0);
    b.scale.setScalar(1.7);
    return b;
  });
  const shopCoat = box(0.55, 0.04, 0.5, new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.3 }), sx, -3.3 + 0.15, 0.83, -4.15);
  const puddleM = () => new THREE.MeshStandardMaterial({ color: '#5a3418', roughness: 0.15 });
  const pud1 = mesh(new THREE.CircleGeometry(0.55, 28), puddleM(), sx, -3.3, 0.825, -4.05, false);
  pud1.rotation.x = -Math.PI / 2;
  pud1.scale.set(1, 0.45, 1);
  // the post office rack of mailbags
  box(2.2, 0.08, 0.08, woodDark, sx, 3.3, 1.9, -4.3);
  for (const dx of [-1.05, 1.05]) box(0.08, 1.9, 0.08, woodDark, sx, 3.3 + dx, 0.95, -4.3);
  const bagM = new THREE.MeshStandardMaterial({ color: '#a8845a', roughness: 0.45 });
  const bags = [-0.6, 0, 0.6].map((dx) => {
    const g = new THREE.SphereGeometry(0.28, 18, 14);
    g.scale(0.9, 1.5, 0.7);
    g.translate(0, -0.42, 0); // hangs from its top
    const m = mesh(g, bagM, sx, 3.3 + dx, 1.86, -4.25);
    return m;
  });
  const bagLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.14), new THREE.MeshStandardMaterial({ map: signTex(['U.S. MAIL'], '#e8d8a8', '#3a2a1a', 512, 180, false) }));
  bagLbl.position.set(3.3, 1.42, -3.98);
  sx.add(bagLbl);
  const pud2 = mesh(new THREE.CircleGeometry(1.1, 28), puddleM(), sx, 3.3, 0.012, -4.2, false);
  pud2.rotation.x = -Math.PI / 2;
  pud2.scale.set(1, 0.6, 1);
  const st = stinkTex();
  const stink = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.0), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }));
    m.renderOrder = 5;
    m.visible = false;
    sx.add(m);
    m.position.set(-3.9 + i * 0.6, 1.5, -3.95);
    return m;
  });
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color: '#fff2a0' }));
  sunDisc.position.set(-6, 26, -40);
  sx.add(sunDisc);
  const sunRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 5.2, 40), new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: 0.6 }));
  sunRing.position.set(0, 0, -0.1);
  sunDisc.add(sunRing);
  const heat = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 3),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(512, 256, (c) => {
        c.clearRect(0, 0, 512, 256);
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 6;
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          for (let x = 0; x < 512; x += 8) c.lineTo(x, 40 + k * 36 + Math.sin(x * 0.04 + k) * 8);
          c.stroke();
        }
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  heat.position.set(0, 1.2, -3);
  heat.renderOrder = 5;
  sx.add(heat);
  heat.visible = false;

  // ================================================================ the winter porch: snow, a dark wooden house, a boot on the step
  const wn = new THREE.Group();
  wn.position.copy(WINTER);
  root.add(wn);
  const snowM = flat('#eef4fa', 0.95);
  floor(wn, 50, 50, snowM);
  box(8, 4, 0.3, paint('wood', { base: '#b08a6a', seed: 41 }), wn, 0, 2, -3.0);
  box(1.0, 1.0, 0.05, glow('#ffc870', 0.9), wn, 1.6, 1.7, -2.84);
  box(1.0, 2.0, 0.06, paint('wood', { base: '#6a4a3a', seed: 42 }), wn, -0.6, 1.0, -2.84);
  box(2.4, 0.22, 1.0, paint('wood', { base: '#7a5a40', seed: 43 }), wn, -0.6, 0.11, -2.3);
  box(2.4, 0.06, 1.05, snowM, wn, -0.6, 0.25, -2.3);
  for (let i = 0; i < 9; i++) {
    const ic = mesh(new THREE.ConeGeometry(0.05, 0.3 + R() * 0.25, 6), flat('#dff0ff', 0.2), wn, -3.6 + i * 0.85, 3.7, -2.75, false);
    ic.rotation.x = Math.PI;
  }
  for (let i = 0; i < 14; i++) {
    const d = mesh(new THREE.SphereGeometry(0.8 + R() * 1.4, 14, 10), snowM, wn, (R() - 0.5) * 30, -0.3, -5 - R() * 14, false);
    d.scale.y = 0.35;
  }
  // the boot in two halves (it cracks across the shaft)
  const wBoot = [0, 1].map((i) => {
    const g = new THREE.Group();
    g.scale.setScalar(1.6);
    wn.add(g);
    const m = new THREE.MeshStandardMaterial({ color: '#7a5030', roughness: 0.4 });
    if (i === 0) {
      mesh(new THREE.BoxGeometry(0.2, 0.12, 0.34), m, g, 0, 0.06, 0.07);
      mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.16, 12), m, g, 0, 0.2, 0);
    } else mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.24, 12), m, g, 0, 0.12, 0);
    return g;
  });

  // ================================================================ the jail: stone, a barred window, iron bars
  const jl2 = new THREE.Group();
  jl2.position.copy(JAIL);
  root.add(jl2);
  floor(jl2, 16, 12, paint('slabs', { base: '#8a8478', seed: 51 }));
  box(16, 5, 0.3, paint('stone', { base: '#9a9488', seed: 52 }), jl2, 0, 2.5, -2.8);
  box(0.6, 0.5, 0.05, new THREE.MeshStandardMaterial({ color: '#bfe4f4', emissive: '#bfe4f4', emissiveIntensity: 0.6 }), jl2, 0.4, 2.9, -2.63);
  for (let k = 0; k < 4; k++) box(0.04, 0.5, 0.06, iron, jl2, 0.4 - 0.22 + k * 0.15, 2.9, -2.6);
  box(1.4, 0.45, 0.5, paint('wood', { base: '#6a4a30', seed: 53 }), jl2, -1.0, 0.22, -2.3); // a bench
  for (let k = 0; k < 15; k++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 8), iron, jl2, -2.1 + k * 0.3, 1.4, -0.4);
  box(4.6, 0.08, 0.08, iron, jl2, 0, 2.75, -0.4);
  box(4.6, 0.08, 0.08, iron, jl2, 0, 1.2, -0.4);
  // a little pot he keeps experimenting with, on the bench
  mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.16, 14), flat('#3a3a40', 0.5, 0.3), jl2, -1.4, 0.53, -2.2);
  const jlamp = new THREE.PointLight('#ffd8a0', 0, 8, 1.6);
  jlamp.position.set(1.2, 2.4, 0.8);
  jl2.add(jlamp);

  // ================================================================ the diagram: rubber's threads on a dark teal board
  const dg = new THREE.Group();
  dg.position.copy(DIAG);
  root.add(dg);
  mesh(new THREE.PlaneGeometry(40, 30), flat('#2f7a8a', 1), dg, 0, 4, -1.5, false);
  floor(dg, 40, 20, flat('#2a6a78', 1));
  const plate = new THREE.MeshStandardMaterial({ color: '#7a4a3a', emissive: '#ff5a1a', emissiveIntensity: 0, roughness: 0.6 });
  box(8.2, 0.35, 1.6, plate, dg, 0, 0.18, 0);
  const coldPlate = new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#7ac8ff', emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0 });
  const cp = box(8.3, 0.37, 1.62, coldPlate, dg, 0, 0.18, 0);
  cp.castShadow = false;
  const strandRoot = new THREE.Group();
  strandRoot.position.set(0, 2.0, 0);
  strandRoot.scale.setScalar(0.62);
  dg.add(strandRoot);
  const strandCols = ['#f0b050', '#e89a40', '#f4c070', '#e0a048', '#f0b860', '#e89848'];
  const strands = strandCols.map((col, i) => {
    const g = new THREE.Group();
    strandRoot.add(g);
    const y0 = (i - 2.5) * 0.48;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 24; k++) {
      const x = -3.4 + (k / 24) * 6.8;
      pts.push(V(x, Math.sin(x * 1.7 + i * 1.3) * 0.14 + Math.sin(x * 3.1 + i) * 0.05, Math.cos(x * 1.3 + i * 2.0) * 0.18));
    }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.07, 10, false);
    mesh(tube, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }), g, 0, 0, 0);
    g.position.y = y0;
    g.userData.y0 = y0;
    return g;
  });
  // sulfur bridges: short yellow rods between neighbouring threads, and a ball at each end
  const knotM = new THREE.MeshStandardMaterial({ color: '#ffe23a', emissive: '#ffcc00', emissiveIntensity: 0.25, roughness: 0.4 });
  const knots: THREE.Mesh[] = [];
  for (let i = 0; i < strands.length - 1; i++)
    for (const x of [-2.6, -1.2, 0.3, 1.7, 2.9]) {
      const xx = x + (i % 2) * 0.35;
      const k = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 8), knotM, strandRoot, xx, (i - 2) * 0.48, 0.05, false);
      k.userData.i = i;
      k.userData.x = xx;
      k.visible = false;
      const end = mesh(new THREE.SphereGeometry(0.085, 10, 8), knotM, k, 0, 0.24, 0, false);
      end.castShadow = false;
      mesh(new THREE.SphereGeometry(0.085, 10, 8), knotM, k, 0, -0.24, 0, false);
      knots.push(k);
    }
  const sulfur = Array.from({ length: 22 }, (_, i) => {
    const s = mesh(new THREE.SphereGeometry(0.07, 10, 8), knotM, strandRoot, (R() - 0.5) * 6.4, (R() - 0.5) * 2.6, 0.3 + R() * 0.3, false);
    s.userData.p = s.position.clone();
    s.userData.i = i;
    s.visible = false;
    return s;
  });
  const dlabels: Record<string, THREE.Mesh> = {
    dhaage: label('RUBBER KE DHAAGE', 4.0, dg, 0, 3.45, 0.6, '#ffe8c0'),
    garmi: label('GARMI', 2.0, dg, 0, 3.45, 0.6, '#ffb070'),
    gandhak: label('GANDHAK', 2.6, dg, 0, 3.45, 0.6, '#ffe23a'),
    gaanth: label('GAANTH', 2.2, dg, 0, 3.45, 0.6, '#ffe23a'),
    ok1: label('GARMI: PIGHLA NAHI', 4.0, dg, 0, 3.45, 0.6, '#ffd0a0'),
    ok2: label('SARDI: TOOTA NAHI', 4.0, dg, 0, 3.45, 0.6, '#c8ecff'),
    charpai: label('CHAARPAI', 1.6, dg, 7.5, 1.3, 0.9, '#ffffff'),
  };
  for (const l of Object.values(dlabels)) l.visible = false;
  // the charpai beside the board: a wooden frame, legs and a woven rope bed
  const charpai = new THREE.Group();
  charpai.position.set(7.5, 0, 0.3);
  dg.add(charpai);
  const cw = paint('wood', { base: '#9a6a3a', seed: 61 });
  box(2.2, 0.1, 0.1, cw, charpai, 0, 0.55, -0.55);
  box(2.2, 0.1, 0.1, cw, charpai, 0, 0.55, 0.55);
  box(0.1, 0.1, 1.2, cw, charpai, -1.05, 0.55, 0);
  box(0.1, 0.1, 1.2, cw, charpai, 1.05, 0.55, 0);
  for (const [dx, dz] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]]) mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.55, 10), cw, charpai, dx, 0.27, dz);
  const ropeM = flat('#e0c080', 0.9);
  for (let k = 0; k < 13; k++) {
    const a = box(2.0, 0.025, 0.04, ropeM, charpai, 0, 0.56, -0.48 + k * 0.08);
    a.castShadow = false;
  }
  for (let k = 0; k < 24; k++) {
    const a = box(0.04, 0.03, 1.0, flat('#c8a060', 0.9), charpai, -0.94 + k * 0.082, 0.575, 0);
    a.castShadow = false;
  }
  const dlamp = new THREE.PointLight('#fff0d8', 0, 20, 1.2);
  dlamp.position.set(0, 4, 5);
  dg.add(dlamp);

  // ================================================================ the road today (India): shops, a bus, an auto, a car, chappals
  const rd = new THREE.Group();
  rd.position.copy(ROAD);
  root.add(rd);
  floor(rd, 120, 60, flat('#c8b89a', 1));
  box(120, 0.04, 6, flat('#4a4a52', 0.9), rd, 0, 0.02, 0);
  for (let k = 0; k < 30; k++) box(1.2, 0.01, 0.12, flat('#f4f0e0', 0.8), rd, -58 + k * 4, 0.045, 0);
  box(120, 0.18, 2.2, flat('#b0aaa0', 0.9), rd, 0, 0.09, -4.1); // the footpath
  const shopC = ['#3ab8b0', '#f0c83a', '#b088d8', '#6ac85a', '#f09a4a', '#5aa0e0', '#e8e0c8'];
  for (let k = 0; k < 14; k++) {
    const x = -24 + k * 3.6;
    const col = shopC[k % shopC.length];
    box(3.4, 3.6 + (k % 3) * 0.8, 2.5, flat(col, 0.9), rd, x, 1.8 + (k % 3) * 0.4, -6.6);
    box(3.0, 0.08, 0.9, flat(shopC[(k + 3) % shopC.length], 0.8), rd, x, 2.6, -5.0).rotation.x = 0.25; // an awning
    box(2.2, 2.0, 0.05, flat('#3a3040', 0.9), rd, x, 1.0, -5.33);
  }
  const wheels: THREE.Mesh[] = [];
  const tyreM = flat('#1e1e22', 0.7);
  const hubM = flat('#c8c8cc', 0.4, 0.5);
  const wheel = (g: THREE.Group, x: number, z: number, r: number) => {
    const w = mesh(new THREE.CylinderGeometry(r, r, r * 0.6, 20), tyreM, g, x, r, z);
    w.rotation.x = Math.PI / 2;
    const h = mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, r * 0.62, 12), hubM, w, 0, 0, 0, false);
    h.castShadow = false;
    wheels.push(w);
  };
  const vehicle = (col: string, w: number, h: number, d: number, nW: number, r: number, cab: string) => {
    const g = new THREE.Group();
    rd.add(g);
    box(w, h, d, flat(col, 0.6), g, 0, r + h / 2 + 0.05, 0);
    box(w * 0.9, h * 0.35, d + 0.02, flat(cab, 0.3), g, 0, r + h * 0.72, 0); // window band
    const xs = nW === 3 ? [-w * 0.35, w * 0.35] : [-w * 0.33, w * 0.33];
    for (const x of xs) for (const z of [-d / 2, d / 2]) wheel(g, x, z, r);
    return g;
  };
  const cars = [vehicle('#3a9a4a', 7.5, 2.4, 2.3, 4, 0.5, '#bfe4f4'), vehicle('#f0c83a', 2.2, 1.5, 1.3, 3, 0.3, '#2a2a30'), vehicle('#2f6ab8', 3.8, 1.1, 1.7, 4, 0.36, '#bfe4f4')];
  cars[0].position.set(0, 0, 1.4);
  cars[1].position.set(0, 0, -1.2);
  cars[2].position.set(0, 0, -0.9);
  // the big tyre (close-up), with tread blocks
  const bigTyre = new THREE.Group();
  bigTyre.position.set(30, 0, 8);
  rd.add(bigTyre);
  const bt = mesh(new THREE.TorusGeometry(0.6, 0.28, 16, 40), tyreM, bigTyre, 0, 0.88, 0);
  mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 24), hubM, bt, 0, 0, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    const tb = mesh(new THREE.BoxGeometry(0.14, 0.08, 0.5), tyreM, bt, Math.cos(a) * 0.87, Math.sin(a) * 0.87, 0, false);
    tb.rotation.z = a;
  }
  box(8, 0.04, 3, flat('#4a4a52', 0.9), bigTyre, 0, 0.02, 0);
  // the chappals on a doorstep
  const chappals = new THREE.Group();
  chappals.position.set(40, 0, 8);
  rd.add(chappals);
  box(2.4, 0.3, 1.2, flat('#b0aaa0', 0.9), chappals, 0, 0.15, 0);
  for (const s of [-1, 1]) {
    const c = new THREE.Group();
    c.position.set(s * 0.18, 0.31, 0);
    c.rotation.y = s * 0.12;
    chappals.add(c);
    const sole = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 20), flat('#3a7ad8', 0.5), c, 0, 0.018, 0);
    sole.scale.set(0.85, 1, 2.1);
    const sole2 = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 20), flat('#f4f4f0', 0.6), c, 0, 0.04, 0);
    sole2.scale.set(0.8, 1, 2.0);
    for (const sx2 of [-1, 1]) {
      const st2 = mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 16, Math.PI), flat('#3a7ad8', 0.4), c, sx2 * 0.045, 0.05, -0.06, false);
      st2.rotation.set(0, sx2 * 0.9, 0);
    }
  }
  const rlabels: Record<string, THREE.Mesh> = { tyre: label('TYRE', 1.4, bigTyre, 0, 2.0, 0.4, '#ffe23a'), chappal: label('CHAPPAL', 0.6, chappals, 0, 0.62, 0.2, '#ffe23a') };
  for (const l of Object.values(rlabels)) l.visible = false;

  const lamps = [lampK, fireK, jlamp, dlamp];
  return { goo, bubbles, steam, fireGlow, windowDay, windowNight, lantern, ball, smoke, chairCoat, books, stripK, shopBoots, shopCoat, puddles: [pud1, pud2], stink, bags, sunDisc, heat, wBoot, strands, strandRoot, knots, sulfur, plate, coldPlate, dlabels, charpai, cars, wheels, bigTyre, chappals, rlabels, lamps };
}
