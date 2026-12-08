// "From wall cleaner to toy" (Play-Doh): the sets, each far apart along x. Units metres, y up, open side faces +z.
//   HOME30  (0)    a 1930s parlour: floral wallpaper going grey with coal soot, a coal stove, a clean stripe the dough makes
//   FACTORY (80)   a soap works: mixing vat of dough, shelves of cans, a sales chart, later a mountain of cans
//   HOME50  (160)  a 1950s room: pastel wallpaper, a gas heater, a TV set glowing with a kids' show
//   SCHOOL  (-80)  a nursery classroom: chalkboard, small tables and chairs, a Christmas tree, dough animals
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1955);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const HOME30 = V(0, 0, 0);
export const FACTORY = V(80, 0, 0);
export const HOME50 = V(160, 0, 0);
export const SCHOOL = V(-80, 0, 0);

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
function floor(w: number, d: number, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.PlaneGeometry(w, d);
  planeUVs(g, w, d);
  const o = mesh(g, m, parent, x, y, z, false);
  o.rotation.x = -Math.PI / 2;
  return o;
}
/** an upright plane facing +z (a wall face, a poster, a TV screen) */
function face(w: number, h: number, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) {
  const o = mesh(new THREE.PlaneGeometry(w, h), m, parent, x, y, z, false);
  return o;
}
const flat = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

/** floral wallpaper; soot = 0 clean .. 1 grey */
function wallpaperTex(base: string, flower: string, leaf: string, soot: number) {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128)
      for (let x = (y / 128) % 2 ? 64 : 0; x < 512; x += 128) {
        c.fillStyle = leaf;
        c.beginPath();
        c.ellipse(x + 22, y + 40, 18, 8, 0.6, 0, Math.PI * 2);
        c.ellipse(x - 20, y + 36, 18, 8, -0.6, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = flower;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          c.beginPath();
          c.arc(x + Math.cos(a) * 14, y + 20 + Math.sin(a) * 14, 11, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#f2d27a';
        c.beginPath();
        c.arc(x, y + 20, 8, 0, Math.PI * 2);
        c.fill();
      }
    c.strokeStyle = 'rgba(120,90,70,0.25)';
    c.lineWidth = 3;
    for (let x = 0; x < 512; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 512);
      c.stroke();
    }
    if (soot > 0) {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, `rgba(40,38,40,${0.85 * soot})`);
      g.addColorStop(1, `rgba(60,56,58,${0.6 * soot})`);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) {
        c.fillStyle = `rgba(20,20,24,${0.12 * soot})`;
        c.beginPath();
        c.ellipse(R() * 512, R() * 512, 30 + R() * 60, 20 + R() * 40, R() * 3, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

function signTex(text: string, bg: string, fg: string, w = 512, h = 128) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a1a10';
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
    let size = Math.floor(h * 0.6);
    c.font = `bold ${size}px sans-serif`;
    while (c.measureText(text).width > w - 50 && size > 16) c.font = `bold ${--size}px sans-serif`;
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4);
  });
}

/** a sales chart on a board: up = rising arrow, down = falling */
function chartTex(up: boolean) {
  return canvasTexture(512, 384, (c) => {
    c.fillStyle = '#f4efe2';
    c.fillRect(0, 0, 512, 384);
    c.strokeStyle = '#3a3a3a';
    c.lineWidth = 6;
    c.strokeRect(6, 6, 500, 372);
    c.strokeStyle = 'rgba(0,0,0,0.15)';
    c.lineWidth = 2;
    for (let y = 60; y < 360; y += 50) {
      c.beginPath();
      c.moveTo(40, y);
      c.lineTo(480, y);
      c.stroke();
    }
    c.strokeStyle = up ? '#2a9a4a' : '#d8342a';
    c.lineWidth = 16;
    c.lineCap = 'round';
    c.beginPath();
    const pts = up ? [[50, 320], [150, 280], [240, 240], [330, 150], [440, 70]] : [[50, 70], [150, 110], [240, 200], [330, 250], [440, 330]];
    c.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
    c.stroke();
    const [ax, ay] = pts[4];
    c.fillStyle = up ? '#2a9a4a' : '#d8342a';
    c.beginPath();
    if (up) {
      c.moveTo(ax + 30, ay - 25);
      c.lineTo(ax - 30, ay - 10);
      c.lineTo(ax + 10, ay + 30);
    } else {
      c.moveTo(ax + 30, ay + 25);
      c.lineTo(ax - 30, ay + 10);
      c.lineTo(ax + 10, ay - 30);
    }
    c.fill();
  });
}

const CAN_LABEL = canvasTexture(256, 128, (c) => {
  c.fillStyle = '#e8d9b8';
  c.fillRect(0, 0, 256, 128);
  c.fillStyle = '#4a6ab0';
  c.fillRect(0, 34, 256, 60);
  c.fillStyle = '#ffffff';
  c.font = 'bold 30px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('WALL CLEANER', 128, 64);
});
const TOY_LABEL = canvasTexture(256, 128, (c) => {
  c.fillStyle = '#f6c52a';
  c.fillRect(0, 0, 256, 128);
  c.fillStyle = '#e8402e';
  c.fillRect(0, 30, 256, 68);
  c.fillStyle = '#ffffff';
  c.font = 'bold 38px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('PLAY-DOH', 128, 64);
});
const CAN_OLD = [new THREE.MeshStandardMaterial({ map: CAN_LABEL, roughness: 0.5 }), flat('#b8b8c0', 0.3, 0.7), flat('#b8b8c0', 0.3, 0.7)];
const CAN_TOY = [new THREE.MeshStandardMaterial({ map: TOY_LABEL, roughness: 0.5 }), flat('#e8402e', 0.4, 0.2), flat('#e8402e', 0.4, 0.2)];
function can(parent: THREE.Object3D, x: number, y: number, z: number, toy = false, s = 1) {
  const o = mesh(new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.16 * s, 18), toy ? CAN_TOY : CAN_OLD, parent, x, y + 0.08 * s, z);
  o.rotation.y = -0.4;
  return o;
}

const DOUGH_COLS = ['#e8402e', '#f6c52a', '#3a8ad8', '#4ab85a', '#f08ab8'];
/** a little dough animal: body, head, ears / legs (a lumpy round critter) */
function critter(parent: THREE.Object3D, x: number, y: number, z: number, col: string, s = 1, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rot;
  g.scale.setScalar(s);
  parent.add(g);
  const m = flat(col, 0.7);
  mesh(new THREE.SphereGeometry(0.09, 16, 12), m, g, 0, 0.07, 0).scale.set(1.3, 0.8, 1);
  mesh(new THREE.SphereGeometry(0.06, 16, 12), m, g, 0.1, 0.14, 0);
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.025, 10, 8), m, g, 0.1 + sx * 0.035, 0.2, 0).scale.set(1, 1.6, 1);
  for (const [lx, lz] of [[-0.06, 0.05], [0.06, 0.05], [-0.06, -0.05], [0.06, -0.05]]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), m, g, lx, 0.02, lz);
  mesh(new THREE.SphereGeometry(0.012, 8, 6), flat('#1a1a1a'), g, 0.15, 0.15, 0.03);
  return g;
}

export interface World {
  lamp: THREE.PointLight[];
  sootWall: THREE.MeshStandardMaterial; // the 1930s wall's soot layer: opacity 0..1
  cleanStripe: THREE.Mesh; // grows along x as the dough rolls
  dough: THREE.Mesh; // the dough ball on the wall
  vat: THREE.MeshStandardMaterial; // the factory dough colour
  chartUp: THREE.Mesh;
  chartDown: THREE.Mesh;
  oldCans: THREE.Group;
  pile: THREE.Group; // the mountain of toy cans
  critters: THREE.Group; // the school dough animals
  tvScreen: THREE.MeshStandardMaterial;
  nameSign: THREE.Mesh; // PLAY-DOH sign in the factory
  tags: THREE.Group; // price tags insert (only in its shot)
  stoveSmoke: THREE.Mesh[];
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const lamp: THREE.PointLight[] = [];

  // ================================================================ HOME30: 1930s parlour, coal soot
  const h3 = new THREE.Group();
  h3.position.copy(HOME30);
  root.add(h3);
  floor(9, 8, paint('wood', { base: '#7a5634', seed: 11 }), h3, 0, 0, 0);
  const paper = new THREE.MeshStandardMaterial({ map: wallpaperTex('#e8d8b8', '#c8506a', '#6a9a5a', 0), roughness: 0.9 });
  box(9, 4.2, 0.3, paper, h3, 0, 2.1, -3.2);
  box(0.3, 4.2, 8, paper, h3, -4.5, 2.1, 0);
  // the soot layer, a dark see-through skin over the back wall
  const sootWall = new THREE.MeshStandardMaterial({ map: wallpaperTex('#e8d8b8', '#c8506a', '#6a9a5a', 1), roughness: 0.95, transparent: true, opacity: 1 });
  face(9, 4.2, sootWall, h3, 0, 2.1, -3.04);
  // the clean stripe the dough leaves (clean paper over the soot), origin at its left end
  const stripeG = new THREE.PlaneGeometry(1, 0.42);
  stripeG.translate(0.5, 0, 0);
  const cleanStripe = mesh(stripeG, new THREE.MeshStandardMaterial({ map: wallpaperTex('#e8d8b8', '#c8506a', '#6a9a5a', 0), roughness: 0.9 }), h3, -1.2, 1.45, -3.02, false);
  const dough = mesh(new THREE.SphereGeometry(0.17, 20, 14), flat('#e8dcc4', 0.85), h3, -1.2, 1.45, -2.9);
  dough.scale.set(1, 0.9, 0.7);
  // a coal stove with a pipe, glowing
  box(0.9, 1.0, 0.7, flat('#2a2a2e', 0.5, 0.6), h3, 2.6, 0.5, -2.5);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12), flat('#2a2a2e', 0.5, 0.6), h3, 2.6, 2.6, -2.7);
  box(0.4, 0.25, 0.05, new THREE.MeshStandardMaterial({ color: '#ff8a30', emissive: '#ff6a10', emissiveIntensity: 2 }), h3, 2.6, 0.45, -2.13);
  for (let i = 0; i < 6; i++) mesh(new THREE.DodecahedronGeometry(0.09), flat('#141414', 0.9), h3, 3.3 + R() * 0.4, 0.07, -2.3 + R() * 0.4); // coal
  const bucket = mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 16, 1, true), flat('#4a4a50', 0.5, 0.5), h3, 3.5, 0.2, -2.2);
  bucket.castShadow = true;
  const stoveSmoke: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const p = mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: '#5a5a60', transparent: true, opacity: 0.4, roughness: 1 }), h3, 2.6, 4.0 + i * 0.3, -2.7, false);
    stoveSmoke.push(p);
  }
  // window, armchair, rug, a framed picture
  box(1.4, 1.5, 0.1, new THREE.MeshStandardMaterial({ color: '#9ac0e0', emissive: '#9ac0e0', emissiveIntensity: 0.5 }), h3, -3.0, 2.3, -3.0);
  box(1.55, 0.1, 0.15, paint('wood', { base: '#e8e0d0', seed: 12 }), h3, -3.0, 1.5, -2.95);
  box(1.2, 0.5, 1.0, flat('#7a3a4a', 0.9), h3, -3.0, 0.25, -1.6);
  box(1.2, 0.8, 0.25, flat('#7a3a4a', 0.9), h3, -3.0, 0.8, -2.05);
  floor(3.4, 2.4, flat('#8a5a3a', 1), h3, 0.4, 0.01, 0.2);
  const lamp30 = new THREE.PointLight('#ffb060', 4, 7, 2);
  lamp30.position.set(2.6, 1.0, -1.8);
  h3.add(lamp30);
  lamp.push(lamp30);

  // ================================================================ FACTORY: soap works
  const fa = new THREE.Group();
  fa.position.copy(FACTORY);
  root.add(fa);
  floor(12, 10, paint('slabs', { base: '#8a8a86', seed: 21 }), fa, 0, 0, 0);
  box(12, 5, 0.3, paint('brick', { base: '#9a5a44', seed: 22, grime: 0.15 }), fa, 0, 2.5, -4);
  box(0.3, 5, 10, paint('brick', { base: '#8a5040', seed: 23, grime: 0.15 }), fa, -6, 2.5, 0);
  // the vat
  const vatM = flat('#e8dcc4', 0.85);
  mesh(new THREE.CylinderGeometry(1.0, 0.9, 1.1, 32, 1, true), flat('#9aa0a8', 0.3, 0.8), fa, -1.8, 0.55, -1.8).material = flat('#9aa0a8', 0.3, 0.8);
  const vatTop = mesh(new THREE.CircleGeometry(0.98, 32), vatM, fa, -1.8, 1.0, -1.8, false);
  vatTop.rotation.x = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(1.0, 0.05, 8, 32), flat('#7a8088', 0.3, 0.8), fa, -1.8, 1.1, -1.8).rotation.x = Math.PI / 2;
  for (const [x, z] of [[-2.6, -1.0], [-1.0, -1.0], [-2.6, -2.6], [-1.0, -2.6]]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), flat('#5a6068', 0.4, 0.7), fa, x, 0.15, z);
  // pipes on the back wall
  for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.07, 0.07, 11, 10), flat('#7a6a5a', 0.4, 0.6), fa, 0, 3.2 + i * 0.4, -3.75).rotation.z = Math.PI / 2;
  // shelves of old cans
  const oldCans = new THREE.Group();
  fa.add(oldCans);
  for (let sh = 0; sh < 4; sh++) {
    box(3.6, 0.06, 0.5, paint('wood', { base: '#7a5a3a', seed: 24 }), oldCans, 2.4, 0.3 + sh * 0.6, -3.5);
    for (let i = 0; i < 16; i++) can(oldCans, 0.78 + i * 0.215, 0.33 + sh * 0.6, -3.5);
  }
  for (const x of [0.6, 4.2]) box(0.08, 2.5, 0.5, paint('wood', { base: '#6a4a2a', seed: 25 }), oldCans, x, 1.25, -3.5);
  // the sales charts (one shows at a time)
  const chartUp = face(1.6, 1.2, new THREE.MeshStandardMaterial({ map: chartTex(true), roughness: 0.8 }), fa, -4.2, 2.4, -3.83);
  const chartDown = face(1.6, 1.2, new THREE.MeshStandardMaterial({ map: chartTex(false), roughness: 0.8 }), fa, -4.2, 2.4, -3.82);
  const factSign = face(3.2, 0.7, new THREE.MeshStandardMaterial({ map: signTex('SOAP WORKS', '#e8d6a8', '#3a2414') }), fa, 0.4, 4.2, -3.83);
  factSign.castShadow = false;
  const nameSign = face(2.8, 0.8, new THREE.MeshStandardMaterial({ map: signTex('PLAY-DOH', '#f6c52a', '#e8402e') }), fa, -1.8, 2.6, -1.7);
  // price tags insert, on a workbench at the front right
  box(2.0, 0.08, 0.9, paint('wood', { base: '#8a6a44', seed: 26 }), fa, 2.6, 0.9, 1.2);
  for (const x of [1.9, 3.3]) box(0.08, 0.9, 0.8, paint('wood', { base: '#6a4a2a', seed: 27 }), fa, x, 0.45, 1.2);
  const tags = new THREE.Group();
  fa.add(tags);
  can(tags, 2.35, 0.94, 1.2, false, 1.6);
  can(tags, 2.85, 0.94, 1.2, true, 1.6);
  face(0.42, 0.24, new THREE.MeshStandardMaterial({ map: signTex('34¢', '#ffffff', '#3a3a3a', 256, 144) }), tags, 2.35, 1.42, 1.3);
  face(0.42, 0.24, new THREE.MeshStandardMaterial({ map: signTex('$1.50', '#fff2a0', '#c8201a', 256, 144) }), tags, 2.85, 1.42, 1.3);
  // the mountain of toy cans (front left, grows in)
  const pile = new THREE.Group();
  pile.position.set(0.2, 0, 0.4);
  fa.add(pile);
  for (let layer = 0; layer < 9; layer++) {
    const r = 2.0 - layer * 0.2;
    const n = Math.floor(r * 22);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + layer;
      const rr = r * Math.sqrt(R());
      can(pile, Math.cos(a) * rr, layer * 0.15, Math.sin(a) * rr * 0.7, true, 1.0);
    }
  }
  const lampF = new THREE.PointLight('#ffd8a0', 5, 10, 2);
  lampF.position.set(0, 4.2, 0.5);
  fa.add(lampF);
  lamp.push(lampF);
  mesh(new THREE.ConeGeometry(0.4, 0.3, 16, 1, true), flat('#2a3a2a', 0.5, 0.4), fa, 0, 4.5, 0.5);

  // ================================================================ HOME50: 1950s room with TV
  const h5 = new THREE.Group();
  h5.position.copy(HOME50);
  root.add(h5);
  floor(9, 8, paint('wood', { base: '#b88a5a', seed: 31 }), h5, 0, 0, 0);
  const paper50 = new THREE.MeshStandardMaterial({ map: wallpaperTex('#bfe3d8', '#f2a6b8', '#e8c870', 0), roughness: 0.9 });
  box(9, 4.2, 0.3, paper50, h5, 0, 2.1, -3.2);
  box(0.3, 4.2, 8, paper50, h5, -4.5, 2.1, 0);
  // gas heater (clean, blue flames)
  box(1.0, 0.8, 0.35, flat('#d8d4c8', 0.4, 0.3), h5, 2.8, 0.4, -2.85);
  for (let i = 0; i < 6; i++) box(0.08, 0.16, 0.02, new THREE.MeshStandardMaterial({ color: '#6ab0ff', emissive: '#3a80ff', emissiveIntensity: 2 }), h5, 2.45 + i * 0.14, 0.3, -2.66);
  // TV set on legs
  box(1.3, 1.0, 0.8, paint('wood', { base: '#7a4a2a', seed: 32 }), h5, -0.8, 1.0, -2.6);
  for (const x of [-1.3, -0.3]) mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.5, 8), flat('#2a2a2a'), h5, x, 0.25, -2.4);
  const tvScreen = new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#9ad0ff', emissiveIntensity: 1.2, map: canvasTexture(256, 192, (c) => {
    c.fillStyle = '#d8ecff';
    c.fillRect(0, 0, 256, 192);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = DOUGH_COLS[i];
      c.beginPath();
      c.arc(40 + i * 45, 120 + (i % 2) * 20, 22, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#3a3a5a';
    c.font = 'bold 34px sans-serif';
    c.textAlign = 'center';
    c.fillText('KIDS SHOW', 128, 50);
  }) });
  const scr = mesh(new THREE.PlaneGeometry(0.95, 0.72), tvScreen, h5, -0.9, 1.05, -2.19, false);
  scr.castShadow = false;
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), flat('#d8b060', 0.3, 0.8), h5, -0.15, 1.2, -2.18).rotation.x = Math.PI / 2;
  // sofa and rug
  box(2.4, 0.45, 0.9, flat('#e8806a', 0.9), h5, 0.6, 0.22, 1.6);
  box(2.4, 0.6, 0.25, flat('#e8806a', 0.9), h5, 0.6, 0.6, 2.0);
  floor(3.0, 2.0, flat('#4a8a9a', 1), h5, -0.4, 0.01, -0.6);
  can(h5, 0.6, 0.0, -0.4, true, 1.4);
  const lamp50 = new THREE.PointLight('#ffe0b0', 4, 8, 2);
  lamp50.position.set(2.5, 2.4, 0.5);
  h5.add(lamp50);
  lamp.push(lamp50);

  // ================================================================ SCHOOL: nursery classroom, Christmas
  const sc = new THREE.Group();
  sc.position.copy(SCHOOL);
  root.add(sc);
  floor(10, 8, paint('wood', { base: '#c89a64', seed: 41 }), sc, 0, 0, 0);
  box(10, 4.2, 0.3, paint('plaster', { base: '#f2e6c8', seed: 42, grime: 0.03 }), sc, 0, 2.1, -3.2);
  box(0.3, 4.2, 8, paint('plaster', { base: '#e8d8b0', seed: 43, grime: 0.03 }), sc, -5, 2.1, 0);
  const board = face(3.4, 1.4, new THREE.MeshStandardMaterial({ map: canvasTexture(512, 220, (c) => {
    c.fillStyle = '#2e4a3a';
    c.fillRect(0, 0, 512, 220);
    c.strokeStyle = '#8a6a44';
    c.lineWidth = 16;
    c.strokeRect(0, 0, 512, 220);
    c.fillStyle = '#f4f4ee';
    c.font = 'bold 44px sans-serif';
    c.textAlign = 'center';
    c.fillText('MERRY CHRISTMAS!', 256, 95);
    c.font = '34px sans-serif';
    c.fillText('A B C  1 2 3', 256, 160);
  }), roughness: 0.9 }), sc, -2.6, 2.4, -3.03);
  board.castShadow = false;
  // paper chains along the top of the wall
  for (let i = 0; i < 13; i++) mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12), flat(DOUGH_COLS[i % 5], 0.7), sc, -4.6 + i * 0.3, 3.8 - 0.15 * Math.sin((i / 12) * Math.PI), -3.0).rotation.y = (i % 2) * Math.PI / 2;
  // Christmas tree
  for (let k = 0; k < 4; k++) mesh(new THREE.ConeGeometry(0.9 - k * 0.18, 0.9, 14), flat('#2f7a46', 0.8), sc, 3.4, 0.7 + k * 0.5, -2.3);
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 10), paint('wood', { base: '#6a4a2a', seed: 44 }), sc, 3.4, 0.15, -2.3);
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2;
    const y = 0.5 + R() * 1.7;
    const r = 0.85 * (1 - (y - 0.4) / 2.4);
    mesh(new THREE.SphereGeometry(0.06, 10, 8), flat(DOUGH_COLS[i % 5], 0.3, 0.3), sc, 3.4 + Math.cos(a) * r, y, -2.3 + Math.sin(a) * r);
  }
  mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb020', emissiveIntensity: 1.5 }), sc, 3.4, 2.75, -2.3);
  // small table + chairs; the dough animals on the table
  box(2.2, 0.06, 1.0, paint('wood', { base: '#e0b070', seed: 45 }), sc, 0.0, 0.55, 0.2);
  for (const [x, z] of [[-1.0, -0.2], [1.0, -0.2], [-1.0, 0.6], [1.0, 0.6]]) box(0.06, 0.55, 0.06, paint('wood', { base: '#c08a50', seed: 46 }), sc, x, 0.275, z);
  const chairCols = ['#e8402e', '#3a8ad8', '#4ab85a'];
  for (let i = 0; i < 3; i++) {
    box(0.4, 0.05, 0.4, flat(chairCols[i], 0.6), sc, -0.8 + i * 0.8, 0.32, -0.75);
    box(0.4, 0.22, 0.05, flat(chairCols[i], 0.6), sc, -0.8 + i * 0.8, 0.45, -1.3);
  }
  const critters = new THREE.Group();
  critters.position.set(0, 0.58, 0.3);
  sc.add(critters);
  critter(critters, -0.6, 0, 0.05, DOUGH_COLS[0], 1.0, 0.4);
  critter(critters, -0.15, 0, -0.1, DOUGH_COLS[1], 1.15, -0.2);
  critter(critters, 0.3, 0, 0.1, DOUGH_COLS[2], 0.95, 0.6);
  critter(critters, 0.72, 0, -0.05, DOUGH_COLS[3], 1.05, -0.5);
  for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.035, 10, 8), flat(DOUGH_COLS[i % 5], 0.7), critters, -0.85 + i * 0.32, 0.03, 0.32).scale.set(2.2, 0.5, 1); // rolled snakes
  can(sc, 0.95, 0.58, 0.55, false, 1.0);
  const winS = box(1.6, 1.3, 0.1, new THREE.MeshStandardMaterial({ color: '#a8c8ec', emissive: '#a8c8ec', emissiveIntensity: 0.5 }), sc, -3.6, 2.3, -3.0);
  winS.castShadow = false;
  const lampS = new THREE.PointLight('#ffe2b0', 3, 8, 2);
  lampS.position.set(0, 3.2, 1.0);
  sc.add(lampS);
  lamp.push(lampS);

  return { lamp, sootWall, cleanStripe, dough, vat: vatM, chartUp, chartDown, oldCans, pile, critters, tvScreen, nameSign, tags, stoveSmoke };
}

export const DOUGH = DOUGH_COLS;
