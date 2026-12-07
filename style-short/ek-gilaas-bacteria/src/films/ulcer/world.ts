// "Ek Gilaas Bacteria": the sets. A 1980s hospital lab (x 0), the senior doctors' meeting room (x 60), a clinic (x 120),
// a pig pen (x -60), the hero's bedroom (x -120), the inside of a stomach (x 400, a cave of pink wall, a slimy layer,
// acid drops and corkscrew germs), the microscope's view (x 600), an award stage (x 800). Units metres, y up, front +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1984);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

export const LAB = V(0, 0, 0);
export const BENCH = V(0, 0, -1.6); // the lab bench's front edge centre
export const MEET = V(60, 0, 0);
export const CLINIC = V(120, 0, 0);
export const PEN = V(-60, 0, 0);
export const HOME = V(-120, 0, 0);
export const GUT = V(400, 0, 0); // the stomach wall's centre at the floor of the cave
export const LENS = V(600, 2, 0);
export const STAGE = V(800, 0, 0);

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
  mesh(g, m, parent, 0, 0, z, false);
}

function signTex(lines: string[], bg: string, ink: string, w = 1024, h = 512) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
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

/** A round sign with a picture and a big red cross over it (no chilli / no stress). */
function noTex(draw: (c: CanvasRenderingContext2D) => void) {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = '#fff8e8';
    c.beginPath();
    c.arc(256, 256, 240, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 18;
    c.strokeStyle = '#1a1414';
    c.stroke();
    draw(c);
    c.strokeStyle = '#e0362a';
    c.lineWidth = 40;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(110, 110);
    c.lineTo(402, 402);
    c.stroke();
  });
}
const chilli = (c: CanvasRenderingContext2D) => {
  c.fillStyle = '#d8342a';
  c.strokeStyle = '#1a1414';
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(150, 320);
  c.quadraticCurveTo(250, 380, 380, 180);
  c.quadraticCurveTo(300, 260, 170, 280);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#3a8a2a';
  c.fillRect(360, 150, 40, 40);
};

/** A corkscrew germ: a green helix with a cartoon face on its head. */
export function germ(parent: THREE.Object3D, color = '#6fcf3a') {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const a = u * Math.PI * 2 * 3.2;
    pts.push(V(Math.cos(a) * 0.12, -u * 1.0, Math.sin(a) * 0.12));
  }
  const body = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.075, 10, false), flat(color, 0.5));
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), flat(color, 0.5));
  head.position.y = 0.08;
  g.add(head);
  const face = canvasTexture(256, 256, (c) => {
    for (const ex of [88, 168]) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(ex, 110, 30, 36, 0, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = '#111';
      c.stroke();
      c.fillStyle = '#111';
      c.beginPath();
      c.arc(ex + 6, 118, 13, 0, Math.PI * 2);
      c.fill();
    }
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(60, 62);
    c.lineTo(118, 84);
    c.moveTo(196, 62);
    c.lineTo(138, 84);
    c.stroke();
    c.beginPath();
    c.arc(128, 178, 40, 0.15, Math.PI - 0.15);
    c.stroke();
  });
  const fs = new THREE.Sprite(new THREE.SpriteMaterial({ map: face, transparent: true, depthTest: false }));
  fs.scale.set(0.3, 0.3, 1);
  fs.position.set(0, 0.1, 0.12);
  fs.renderOrder = 5;
  g.add(fs);
  // whip tails
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), flat('#3a7a1a', 0.6));
    t.position.set(s * 0.06, -1.2, 0);
    t.rotation.z = s * 0.3;
    g.add(t);
  }
  parent.add(g);
  return g;
}

function pig(parent: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const pink = flat('#f4a6b8', 0.7);
  const b = mesh(new THREE.SphereGeometry(0.4, 18, 14), pink, g, 0, 0.45, 0);
  b.scale.set(1.35, 0.95, 1);
  mesh(new THREE.SphereGeometry(0.26, 16, 12), pink, g, 0.55, 0.62, 0);
  const sn = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), flat('#e88aa0', 0.6), g, 0.8, 0.58, 0);
  sn.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.ConeGeometry(0.08, 0.16, 8), pink, g, 0.5, 0.86, s * 0.13);
    e.rotation.x = s * 0.4;
    mesh(new THREE.SphereGeometry(0.035, 8, 6), flat('#111'), g, 0.74, 0.7, s * 0.09, false);
    for (const lx of [-0.3, 0.3]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), pink, g, lx, 0.15, s * 0.2);
  }
  parent.add(g);
  return g;
}

export interface World {
  beaker: THREE.Group; // the glass of bacteria (moved by the film; liquid level via setDrink)
  setDrink(k: number): void; // 0 full, 1 empty
  germs: THREE.Group[]; // corkscrew germs (placed by the film)
  layer: THREE.Mesh; // the stomach's slimy layer (opacity, hole)
  hole: THREE.Mesh; // the dark hole eaten in the layer
  burn: THREE.Mesh; // the red ulcer spot on the wall
  drops: THREE.Mesh[]; // acid drops
  pills: THREE.Mesh[]; // capsules for the cure
  report: THREE.Mesh; // the paper thrown away
  milk: THREE.Group; // the glass of milk in the clinic
  noSigns: THREE.Mesh[]; // the no-chilli / no-tension signs
  medal: THREE.Group;
  lamps: THREE.PointLight[];
  lensGerms: THREE.Group[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#5e3a20', seed: 4, grime: 0 });
  const steel = flat('#b9c4cf', 0.3, 0.8);
  const glassM = new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });

  // ================================================================ the lab (1984): butter-yellow walls, teal benches
  const lab = new THREE.Group();
  root.add(lab);
  floor(lab, 20, 14, paint('slabs', { base: '#8fb7c8', seed: 11 }));
  box(20, 5, 0.3, flat('#f2d98a', 0.9), lab, 0, 2.5, -4); // flat painted walls (plaster paints brick holes)
  box(0.3, 5, 10, flat('#f2d98a', 0.9), lab, -7, 2.5, 0);
  box(4.2, 0.12, 1.2, flat('#2f7f86', 0.5), lab, 0, 1.0, -2.2); // bench top
  box(4.0, 0.95, 1.0, flat('#e9eef2', 0.7), lab, 0, 0.5, -2.2);
  box(14, 0.12, 0.5, flat('#2f7f86', 0.5), lab, 0, 2.6, -3.7); // shelf
  const bottleC = ['#e0a33a', '#4aa0d8', '#7ac24a', '#d86a8a', '#8a6ad8'];
  for (let i = 0; i < 12; i++) {
    const m = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 12), flat(bottleC[i % 5], 0.3), lab, -5.5 + i * 0.95, 2.88, -3.7);
    m.castShadow = false;
  }
  // a microscope (1980s grey), petri dishes, a poster
  const ms = new THREE.Group();
  ms.position.set(1.3, 1.06, -2.3);
  lab.add(ms);
  box(0.4, 0.06, 0.32, flat('#3a3f48', 0.5), ms, 0, 0.03, 0);
  box(0.08, 0.5, 0.1, flat('#e8ecf0', 0.4), ms, -0.12, 0.3, 0);
  const tube = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 16), flat('#e8ecf0', 0.4), ms, 0, 0.55, 0.03);
  tube.rotation.x = -0.3;
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.1, 12), flat('#222', 0.5), ms, 0, 0.8, -0.04);
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20), glassM, lab, -1.4 + i * 0.28, 1.08, -1.95);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: signTex(['PET KI', 'JAANCH'], '#ffffff', '#2f6f74', 1024, 640) }));
  poster.position.set(-2.6, 1.9, -3.84);
  lab.add(poster);
  // window with dawn/day sky
  box(2.4, 1.6, 0.1, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.5 }), lab, 3.6, 2.0, -3.82);
  // the beaker of bacteria: a glass with murky green liquid
  const beaker = new THREE.Group();
  beaker.position.set(-0.4, 1.06, -1.85);
  lab.add(beaker);
  const bglass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.3, 20, 1, true), glassM);
  bglass.position.y = 0.15;
  beaker.add(bglass);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.26, 20), new THREE.MeshStandardMaterial({ color: '#8a9a3a', roughness: 0.3 }));
  beaker.add(liquid);
  const setDrink = (k: number) => {
    const h = Math.max(0.005, 0.26 * (1 - k));
    liquid.scale.y = h / 0.26;
    liquid.position.y = 0.01 + h / 2;
    liquid.visible = k < 0.99;
  };
  setDrink(0);

  // ================================================================ the senior doctors' meeting room (wood panels)
  const mt = new THREE.Group();
  mt.position.copy(MEET);
  root.add(mt);
  floor(mt, 20, 14, paint('wood', { base: '#8a5a34', seed: 21 }));
  box(20, 5, 0.3, paint('wood', { base: '#6a4428', seed: 22 }), mt, 0, 2.5, -4);
  box(5.0, 0.12, 1.6, paint('wood', { base: '#3e2614', seed: 23 }), mt, 0, 0.95, -1.4);
  for (const [dx, dz] of [[-2.3, -0.6], [2.3, -0.6], [-2.3, 0.6], [2.3, 0.6]]) box(0.12, 0.9, 0.12, woodDark, mt, dx, 0.45, -1.4 + dz);
  const portrait = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshStandardMaterial({ map: signTex(['MEDICAL', 'BOARD'], '#1f3e6e', '#f2d08a', 512, 640) }));
  portrait.position.set(0, 2.9, -3.84);
  mt.add(portrait);
  const report = mesh(new THREE.BoxGeometry(0.3, 0.01, 0.4), flat('#fbfbf6', 0.9), mt, 0.4, 1.02, -1.0);
  const bin = mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 16, 1, true), flat('#3a3f48', 0.6), mt, 2.0, 0.23, 0.1);
  (bin.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const door = box(1.2, 2.4, 0.1, paint('wood', { base: '#4a2e1a', seed: 24 }), mt, -3.4, 1.2, -3.82);
  void door;
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshStandardMaterial({ map: signTex(['BAHAR'], '#2a8a4a', '#ffffff', 512, 170), emissive: '#2a8a4a', emissiveIntensity: 0.3 }));
  exit.position.set(-3.4, 2.65, -3.8);
  mt.add(exit);

  // ================================================================ the clinic: patient, milk, no-chilli signs
  const cl = new THREE.Group();
  cl.position.copy(CLINIC);
  root.add(cl);
  floor(cl, 20, 14, paint('slabs', { base: '#cfe6d8', seed: 31 }));
  box(20, 5, 0.3, flat('#bfe0f0', 0.9), cl, 0, 2.5, -4);
  box(1.6, 0.08, 0.9, woodDark, cl, 0.9, 0.8, -1.8);
  for (const [dx, dz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) box(0.06, 0.8, 0.06, woodDark, cl, 0.9 + dx, 0.4, -1.8 + dz);
  const milk = new THREE.Group();
  milk.position.set(0.5, 0.84, -1.6);
  cl.add(milk);
  const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.2, 16, 1, true), glassM);
  mg.position.y = 0.1;
  milk.add(mg);
  mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.17, 16), flat('#fbfbf6', 0.4), milk, 0, 0.09, 0);
  const noSigns = [noTex(chilli), noTex((c) => {
    c.font = '900 120px Inter';
    c.fillStyle = '#1a1414';
    c.textAlign = 'center';
    c.fillText('TENSION', 256, 296);
  })].map((t, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3 }));
    m.position.set(-1.4 + i * 2.6, 2.6, -3.82);
    cl.add(m);
    return m;
  });

  // ================================================================ the pig pen
  const pn = new THREE.Group();
  pn.position.copy(PEN);
  root.add(pn);
  floor(pn, 30, 20, paint('grass', { seed: 41 }));
  const straw = new THREE.Mesh(new THREE.CircleGeometry(3.2, 30), flat('#e6c56a', 1));
  straw.rotation.x = -Math.PI / 2;
  straw.position.set(0, 0.01, -1.5);
  pn.add(straw);
  for (let i = -6; i <= 6; i++) box(0.1, 1.0, 0.1, woodDark, pn, i * 0.6, 0.5, -4.2);
  for (const y of [0.4, 0.85]) box(7.4, 0.08, 0.06, woodDark, pn, 0, y, -4.15);
  box(4, 3, 3, paint('wood', { base: '#a8452e', seed: 42 }), pn, 4.8, 1.5, -6); // a red barn
  pig(pn, -1.0, -1.6, 0.3);
  pig(pn, 0.4, -2.3, 2.6);
  pig(pn, 1.4, -1.2, -0.4);

  // ================================================================ the hero's bedroom (morning): bed, sink
  const hm = new THREE.Group();
  hm.position.copy(HOME);
  root.add(hm);
  floor(hm, 16, 12, paint('wood', { base: '#a87e58', seed: 51 }));
  box(16, 5, 0.3, flat('#c9b6e6', 0.9), hm, 0, 2.5, -4);
  box(2.0, 0.4, 1.4, flat('#f5efe2', 0.9), hm, -0.6, 0.45, -2.6); // bed
  box(2.0, 0.12, 1.42, flat('#3f7fd0', 0.9), hm, -0.2, 0.7, -2.6);
  box(0.12, 1.1, 1.4, woodDark, hm, -1.65, 0.55, -2.6);
  box(0.8, 0.12, 0.5, flat('#ffffff', 0.4), hm, 1.9, 0.9, -3.5); // sink
  box(0.5, 0.8, 0.4, flat('#e8ecf0', 0.5), hm, 1.9, 0.4, -3.5);
  box(0.9, 1.0, 0.05, new THREE.MeshStandardMaterial({ color: '#cfeaff', roughness: 0.05, metalness: 0.6 }), hm, 1.9, 1.9, -3.82);

  // ================================================================ inside the stomach: a pink cave
  const gt = new THREE.Group();
  gt.position.copy(GUT);
  root.add(gt);
  const wallTex = canvasTexture(1024, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, '#e86a8a');
    g.addColorStop(1, '#c84a6a');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const r = rng(9);
    c.strokeStyle = 'rgba(140,30,60,0.45)';
    c.lineWidth = 14;
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      const x = r() * 1024;
      c.moveTo(x, 0);
      c.bezierCurveTo(x + 80, 300, x - 80, 700, x + 40, 1024);
      c.stroke();
    }
  });
  const cave = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 32, 0, Math.PI * 2, 0, Math.PI), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: 0.95, emissive: '#d04a70', emissiveIntensity: 0.7 }));
  cave.position.set(0, 4, 4);
  gt.add(cave);
  const slime = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#7ff0d8';
    c.fillRect(0, 0, 512, 512);
    const r = rng(3);
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(r() * 512, r() * 512, 6 + r() * 18, 0, Math.PI * 2);
      c.stroke();
    }
  }, [3, 2]);
  // the explainer is a CROSS-SECTION (v0's flat wall + see-through layer read as grey bubbles): a thick pink wall
  // block on the left, its teal slime coat, and the acid side on the right, seen from the front (+z)
  const wallM = new THREE.MeshStandardMaterial({ color: '#e8506e', roughness: 0.9, emissive: '#a02848', emissiveIntensity: 0.35 }); // flat colours read clearer (v0b: textured faces went beige)
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.5, 3), wallM);
  wall.position.set(-2.1, 3.0, 0);
  wall.castShadow = true;
  gt.add(wall);
  const layer = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.5, 3), new THREE.MeshStandardMaterial({ map: slime, color: '#5fe8c8', transparent: true, opacity: 0.85, roughness: 0.2, emissive: '#2fb8a0', emissiveIntensity: 0.3, depthWrite: false }));
  layer.position.set(-0.7, 3.0, 0);
  gt.add(layer);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 3.02), new THREE.MeshStandardMaterial({ color: '#c8406a', emissive: '#a02a4a', emissiveIntensity: 0.5 }));
  hole.position.set(-0.7, 3.0, 0);
  gt.add(hole);
  hole.visible = false;
  const burn = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, 3.04), new THREE.MeshStandardMaterial({ color: '#ff3a1a', emissive: '#ff4a1a', emissiveIntensity: 0.8 }));
  burn.position.set(-1.12, 3.0, 0);
  gt.add(burn);
  burn.visible = false;
  const lbl = (txt: string, x: number, y: number, bg: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), new THREE.MeshBasicMaterial({ map: signTex([txt], bg, '#ffffff', 512, 144) }));
    m.position.set(x, y, 1.55);
    gt.add(m);
  };
  lbl('DEEWAR', -2.1, 5.8, '#a02a4a');
  lbl('PARAT', -0.7, 6.55, '#1f8a78');
  lbl('TEZAAB', 2.0, 5.8, '#9a8a10');
  // an acid pool on the floor of the cave
  const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshStandardMaterial({ color: '#d8e83a', emissive: '#b8d82a', emissiveIntensity: 0.35, roughness: 0.1 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.02, 1);
  gt.add(pool);
  const drops = Array.from({ length: 10 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshStandardMaterial({ color: '#e8f04a', emissive: '#c8e02a', emissiveIntensity: 0.6 }));
    d.scale.set(1, 1.35, 1);
    gt.add(d);
    d.visible = false;
    return d;
  });
  const pills = Array.from({ length: 6 }, (_, i) => {
    const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 6, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? '#3f8fd0' : '#ffffff', roughness: 0.3 }));
    gt.add(p);
    p.visible = false;
    return p;
  });
  const gl = new THREE.PointLight('#ffd0e0', 0, 30, 1.5);
  gl.position.set(0, 6, 6);
  gt.add(gl);

  // the germ pool (shared between the stomach, the meeting room's "acid" line, the lens)
  const germs = Array.from({ length: 6 }, () => {
    const g = germ(root);
    g.visible = false;
    return g;
  });

  // ================================================================ the microscope's view: a pink disc in black
  const lensTex = canvasTexture(1024, 1024, (c) => {
    const g = c.createRadialGradient(512, 480, 40, 512, 512, 512);
    g.addColorStop(0, '#f0b0c8');
    g.addColorStop(0.7, '#c87090');
    g.addColorStop(1, '#5a2a44');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const r = rng(5);
    c.strokeStyle = 'rgba(110,40,80,0.5)';
    c.lineWidth = 6;
    for (let i = 0; i < 50; i++) {
      c.beginPath();
      c.ellipse(r() * 1024, r() * 1024, 30 + r() * 40, 24 + r() * 30, r() * 3, 0, Math.PI * 2);
      c.stroke();
    }
  });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.MeshBasicMaterial({ map: lensTex }));
  lens.position.copy(LENS);
  root.add(lens);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3, 30, 64), new THREE.MeshBasicMaterial({ color: '#07060a' }));
  ring.position.copy(LENS).add(V(0, 0, 0.01));
  root.add(ring);
  const lensGerms = [0, 1, 2, 3, 4].map(() => {
    const g = germ(root);
    g.visible = false;
    return g;
  });

  // ================================================================ the award stage: blue curtains, gold medal
  const sg = new THREE.Group();
  sg.position.copy(STAGE);
  root.add(sg);
  floor(sg, 24, 16, paint('wood', { base: '#6a3a22', seed: 61 }));
  box(10, 0.6, 4, paint('wood', { base: '#8a4a2a', seed: 62 }), sg, 0, 0.3, -2);
  const curtain = canvasTexture(512, 512, (c) => {
    for (let x = 0; x < 512; x += 32) {
      const g = c.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, '#1f3e8e');
      g.addColorStop(0.5, '#3f6ad0');
      g.addColorStop(1, '#1f3e8e');
      c.fillStyle = g;
      c.fillRect(x, 0, 32, 512);
    }
  }, [4, 1]);
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: curtain, roughness: 0.8 }));
  cur.position.set(0, 4, -4);
  sg.add(cur);
  box(1.0, 1.1, 0.6, paint('wood', { base: '#3e2614', seed: 63 }), sg, 1.4, 1.15, -1.2); // podium
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshStandardMaterial({ map: signTex(['SABSE BADA INAAM'], '#f2c23a', '#3a1a0a', 1024, 180), emissive: '#f2c23a', emissiveIntensity: 0.2 }));
  ban.position.set(0, 6.2, -3.9);
  sg.add(ban);
  const medal = new THREE.Group();
  const gold = flat('#f2c23a', 0.25, 0.9);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 28), gold, medal, 0, 0, 0).rotation.x = Math.PI / 2;
  const rib = mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 24, Math.PI), flat('#d8342a', 0.7), medal, 0, 0.18, 0);
  rib.rotation.z = 0;
  sg.add(medal);
  const spot = new THREE.SpotLight('#fff2d0', 0, 20, 0.5, 0.5, 1.2);
  spot.position.set(0, 9, 4);
  spot.target.position.set(0, 0.6, -1.5);
  sg.add(spot, spot.target);

  const lamps = [gl, spot as unknown as THREE.PointLight];
  return { beaker, setDrink, germs, layer, hole, burn, drops, pills, report, milk, noSigns, medal, lamps, lensGerms };
}
