// "Himalaya Ka Saboot": the sets. A 1912 study with a world map on the table (x 0), the scientists' hall (x 60),
// Greenland's ice (x -60), a sea cross-section with a survey ship on top (x 400), a big flat map where India runs into
// Asia (x 600) and the Himalaya at sunrise (x 800). Units metres, y up, front +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1912);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

export const STUDY = V(0, 0, 0);
export const TABLE = V(0, 0.95, -1.4); // the map table's top centre
export const HALL = V(60, 0, 0);
export const ICE = V(-60, 0, 0);
export const SEA = V(400, 0, 0); // the sea floor's top at the crack
export const COLL = V(600, 0, 0);
export const PEAKS = V(800, 0, 0);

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
function label(txt: string, wM: number, parent: THREE.Object3D, x: number, y: number, z: number, fill = '#ffffff', flatOn = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, wM * 0.195), new THREE.MeshBasicMaterial({ map: labelTex(txt, fill), transparent: true, depthWrite: false }));
  m.position.set(x, y, z);
  if (flatOn) m.rotation.x = -Math.PI / 2;
  m.renderOrder = 4;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------- the continents (cartoon outlines, map units, y north)
// Gondwana assembled: the pieces share their seams, so pushed together they close like a puzzle
type P = [number, number];
const A: P = [-0.1, 0.24], B: P = [-0.16, 0.1], C: P = [-0.06, -0.04], D: P = [-0.02, -0.2], E: P = [0.04, -0.32];
const F: P = [0.4, 0.14], G: P = [0.34, -0.04], H: P = [0.26, -0.24];
const SHAPES: Record<string, P[]> = {
  sam: [A, [-0.3, 0.27], [-0.44, 0.14], [-0.42, -0.04], [-0.32, -0.28], [-0.17, -0.53], [-0.09, -0.48], E, D, C, B],
  afr: [A, B, C, D, E, [0.16, -0.36], H, G, F, [0.3, 0.32], [0.1, 0.35]],
  ind: [F, [0.5, 0.2], [0.58, 0.04], [0.52, -0.16], [0.38, -0.26], H, G],
  ant: [[-0.09, -0.48], E, [0.16, -0.36], H, [0.38, -0.26], [0.52, -0.16], [0.66, -0.22], [0.7, -0.4], [0.5, -0.6], [0.2, -0.66], [0.0, -0.62]],
  aus: [[0.58, 0.04], [0.72, 0.02], [0.86, -0.08], [0.84, -0.24], [0.7, -0.4], [0.66, -0.22], [0.52, -0.16]],
  asia: [[0.1, 0.62], [0.3, 0.6], [0.52, 0.5], [0.66, 0.46], [0.82, 0.52], [1.0, 0.6], [1.06, 0.8], [0.9, 0.92], [0.5, 0.95], [0.2, 0.9], [0.06, 0.78]],
};
export const PIECE_COL: Record<string, string> = { sam: '#5fbf5a', afr: '#f0b84a', ind: '#ff7a3a', ant: '#a8c8e0', aus: '#b07ad8', asia: '#8fd0c8' };
const PIECE_NAME: Record<string, string> = { sam: 'S. AMERICA', afr: 'AFRICA', ind: 'INDIA', ant: 'ANTARCTICA', aus: 'AUSTRALIA', asia: 'ASIA' };
/** Where each piece sits on today's map, from its assembled place: [dx, dy (north), rotation]. Asia never moves. */
export const TODAY: Record<string, [number, number, number]> = { sam: [-0.36, 0.06, 0.22], afr: [0.02, 0.1, 0], ind: [0.16, 0.255, 0.28], ant: [0.06, -0.3, 0], aus: [0.38, 0.0, -0.12], asia: [0, 0, 0] };
const centroid = (pts: P[]) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0] as P);

export interface MapSet {
  root: THREE.Group;
  pieces: Record<string, THREE.Group>; // each piece's pivot sits at its centroid
  home: Record<string, P>; // assembled centroids
  scale: number;
  leaves: THREE.Mesh[]; // fossil-leaf stones (India, Africa, Antarctica)
}
function leafTex() {
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = '#a8a29a';
    c.beginPath();
    c.arc(128, 128, 120, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = '#141016';
    c.stroke();
    c.fillStyle = '#3f7a3a';
    c.beginPath();
    c.moveTo(128, 30);
    c.bezierCurveTo(200, 70, 190, 190, 128, 226);
    c.bezierCurveTo(66, 190, 56, 70, 128, 30);
    c.fill();
    c.stroke();
    c.strokeStyle = '#d8f0c0';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(128, 50);
    c.lineTo(128, 210);
    for (let i = 0; i < 6; i++) {
      c.moveTo(128, 80 + i * 22);
      c.lineTo(100, 66 + i * 22);
      c.moveTo(128, 80 + i * 22);
      c.lineTo(156, 66 + i * 22);
    }
    c.stroke();
  });
}
function buildMap(parent: THREE.Object3D, scale: number, depth: number, labels: boolean, labelW: number): MapSet {
  const root = new THREE.Group();
  parent.add(root);
  const pieces: Record<string, THREE.Group> = {};
  const home: Record<string, P> = {};
  for (const [k, pts] of Object.entries(SHAPES)) {
    const c = centroid(pts);
    home[k] = c;
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - c[0]) * scale, (y - c[1]) * scale)));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); // shape y (north) -> -z; extruded up
    const piv = new THREE.Group();
    root.add(piv);
    const m = mesh(g, new THREE.MeshStandardMaterial({ color: PIECE_COL[k], roughness: 0.75 }), piv, 0, 0, 0);
    m.castShadow = true;
    if (labels) label(PIECE_NAME[k], labelW * (k === 'ant' ? 1.15 : 1), piv, 0, depth + 0.004, k === 'sam' ? 0.03 * scale : 0, '#ffffff', true);
    pieces[k] = piv;
  }
  const lt = leafTex();
  const leaves = ['ind', 'afr', 'ant'].map((k) => {
    const lm = new THREE.Mesh(new THREE.CircleGeometry(0.06 * scale, 24), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false }));
    lm.rotation.x = -Math.PI / 2;
    lm.position.set(k === 'ant' ? 0.12 * scale : 0.02 * scale, depth + 0.006, k === 'afr' ? 0.09 * scale : k === 'ind' ? 0.05 * scale : -0.03 * scale);
    lm.renderOrder = 5;
    lm.visible = false;
    pieces[k].add(lm);
    return lm;
  });
  return { root, pieces, home, scale, leaves };
}
/** Put the map's pieces k of the way from today (0) to joined (1); `only` limits which pieces join. India can be
 *  sent along its own path with indiaK (0 = joined place, 1 = today's place against Asia). */
export function setMap(m: MapSet, k: number, only?: string[], indiaK?: number) {
  for (const [name, piv] of Object.entries(m.pieces)) {
    const [dx, dy, rot] = TODAY[name];
    let e = only && !only.includes(name) ? 0 : k;
    if (name === 'ind' && indiaK !== undefined) e = 1 - indiaK;
    const [cx, cy] = m.home[name];
    piv.position.set((cx + dx * (1 - e)) * m.scale, 0, -(cy + dy * (1 - e)) * m.scale);
    piv.rotation.y = rot * (1 - e);
  }
}

export interface World {
  table: MapSet; // the study's map
  big: MapSet; // the collision map
  scrap: THREE.Mesh[]; // paper offcuts on the table
  balloon: THREE.Group;
  paper: THREE.Mesh; // "PARIYON KI KAHANI!" sheet held up in the hall
  skis: THREE.Group;
  tent: THREE.Group;
  ship: THREE.Group;
  pings: THREE.Mesh[]; // sonar rings under the ship
  plates: THREE.Mesh[]; // left and right sea-floor plates (their stripes slide outward)
  plateTex: THREE.Texture[];
  magma: THREE.Mesh[]; // blobs rising in the crack
  arrows: THREE.Group[]; // the push arrows on the plates
  conts: THREE.Group[]; // continents riding the plates' outer ends
  xlabels: THREE.Mesh[]; // the cross-section's labels
  crackGlow: THREE.Mesh;
  peaks: THREE.Mesh[]; // the collision map's mountains (grow with the crash)
  himSign: THREE.Mesh;
  bigPeaks: THREE.Group; // the sunrise range
  upArrow: THREE.Mesh;
  lamps: THREE.PointLight[];
}

function cone(r: number, h: number, body: string, cap: string, parent: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  const b = mesh(new THREE.ConeGeometry(r, h, 7, 1), flat(body, 0.9), g, 0, h / 2, 0);
  b.rotation.y = R() * 3;
  const c = mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 7, 1), flat(cap, 0.6), g, 0, h - h * 0.19 + 0.01, 0);
  c.rotation.y = b.rotation.y;
  return g;
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const woodDark = paint('wood', { base: '#5e3a20', seed: 4, grime: 0 });

  // ================================================================ the study (1912): bottle-green walls, warm wood, a map table
  const st = new THREE.Group();
  root.add(st);
  floor(st, 20, 14, paint('wood', { base: '#6a4428', seed: 11 })); // round 2: the sunlit lighter floor blew out white round the table
  box(20, 5, 0.3, flat('#3f7a5a', 0.9), st, 0, 2.5, -4);
  box(0.3, 5, 10, flat('#3f7a5a', 0.9), st, -6, 2.5, 0);
  // bookshelves left, a window right
  const bookC = ['#c84a3a', '#2f6fb0', '#e8b84a', '#5a8a3a', '#8a4ab0', '#e0e0d0'];
  for (const sx of [-3.6, -2.2]) {
    box(1.3, 2.8, 0.4, woodDark, st, sx, 1.4, -3.7);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 7; i++) {
        const h = 0.3 + R() * 0.12;
        const b = mesh(new THREE.BoxGeometry(0.13, h, 0.28), flat(bookC[(i + r * 2) % 6], 0.8), st, sx - 0.48 + i * 0.16, 0.35 + r * 0.66 + h / 2, -3.55);
        b.castShadow = false;
      }
  }
  box(2.2, 1.7, 0.1, new THREE.MeshStandardMaterial({ color: '#9fd4f0', emissive: '#8fc8ea', emissiveIntensity: 0.3 }), st, 2.6, 2.2, -3.82);
  box(2.4, 0.12, 0.2, woodDark, st, 2.6, 1.32, -3.75);
  // a framed world map on the wall behind the table
  const wallMap = canvasTexture(1024, 640, (c) => {
    c.fillStyle = '#8fb4c4';
    c.fillRect(0, 0, 1024, 640);
    c.strokeStyle = 'rgba(40,90,120,0.3)';
    c.lineWidth = 3;
    for (let x = 0; x < 1024; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 640);
      c.stroke();
    }
    for (let y = 0; y < 640; y += 64) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(1024, y);
      c.stroke();
    }
    for (const [k, pts] of Object.entries(SHAPES)) {
      const [dx, dy] = TODAY[k];
      c.fillStyle = PIECE_COL[k];
      c.strokeStyle = '#141016';
      c.lineWidth = 6;
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const X = 330 + (x + dx) * 520;
        const Y = 330 - (y + dy) * 420;
        if (i) c.lineTo(X, Y);
        else c.moveTo(X, Y);
      });
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.lineWidth = 26;
    c.strokeStyle = '#5e3a20';
    c.strokeRect(0, 0, 1024, 640);
  });
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.19), new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.8 }));
  wm.position.set(-0.2, 2.45, -3.83);
  st.add(wm);
  // the table
  box(2.6, 0.1, 1.6, flat('#5a3a22', 1.0), st, TABLE.x, TABLE.y - 0.05, TABLE.z); // round 2: the painted wood's top glared white at the edges
  for (const [dx, dz] of [[-1.15, -0.65], [1.15, -0.65], [-1.15, 0.65], [1.15, 0.65]]) box(0.1, TABLE.y - 0.1, 0.1, woodDark, st, TABLE.x + dx, (TABLE.y - 0.1) / 2, TABLE.z + dz);
  // the paper map's sea
  const seaTex = canvasTexture(1024, 640, (c) => {
    c.fillStyle = '#6aa8c2';
    c.fillRect(0, 0, 1024, 640);
    c.strokeStyle = 'rgba(40,110,150,0.12)';
    c.lineWidth = 6;
    for (let x = 0; x < 1024; x += 160) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 640);
      c.stroke();
    }
    for (let y = 0; y < 640; y += 160) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(1024, y);
      c.stroke();
    }
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.58), new THREE.MeshStandardMaterial({ map: seaTex, roughness: 1.0, envMapIntensity: 0.3 }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(TABLE.x, TABLE.y + 0.002, TABLE.z);
  sheet.receiveShadow = true;
  st.add(sheet);
  const table = buildMap(st, 1.0, 0.012, true, 0.22);
  table.root.position.set(TABLE.x - 0.31, TABLE.y + 0.004, TABLE.z + 0.145);
  const scrap = Array.from({ length: 5 }, (_, i) => {
    const s = mesh(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshStandardMaterial({ color: '#9fd8ec', side: THREE.DoubleSide }), st, TABLE.x + 0.95 - i * 0.07, TABLE.y + 0.008, TABLE.z + 0.55 - (i % 2) * 0.1, false);
    s.rotation.set(-Math.PI / 2, 0, i * 1.3);
    return s;
  });
  // a globe on a stand
  const gl = new THREE.Group();
  gl.position.set(1.9, 0, -2.6);
  st.add(gl);
  box(0.06, 0.9, 0.06, woodDark, gl, 0, 0.45, 0);
  mesh(new THREE.SphereGeometry(0.32, 28, 20), flat('#6ab8e0', 0.5), gl, 0, 1.22, 0);
  mesh(new THREE.TorusGeometry(0.36, 0.015, 6, 40), flat('#c8a050', 0.3, 0.8), gl, 0, 1.22, 0).rotation.y = 0.5;
  // a brass barometer on the wall (the weather man)
  const baro = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 28), flat('#c8a050', 0.3, 0.8), st, 3.9, 2.4, -3.8);
  baro.rotation.x = Math.PI / 2;
  const baroFace = new THREE.Mesh(new THREE.CircleGeometry(0.21, 28), new THREE.MeshStandardMaterial({ map: signTex(['MAUSAM'], '#fbf6e8', '#3a2a1a', 512, 512, false) }));
  baroFace.position.set(3.9, 2.4, -3.76);
  st.add(baroFace);
  // the weather balloon (held by the hero in one shot)
  const balloon = new THREE.Group();
  st.add(balloon);
  mesh(new THREE.SphereGeometry(0.32, 24, 18), flat('#f2d03a', 0.35), balloon, 0, 0.95, 0);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 4), flat('#ffffff'), balloon, 0, 0.32, 0, false);
  balloon.visible = false;

  // ================================================================ the scientists' hall: slate-blue walls, a long table, a blackboard
  const hl = new THREE.Group();
  hl.position.copy(HALL);
  root.add(hl);
  floor(hl, 22, 14, paint('wood', { base: '#7a4a2a', seed: 21 }));
  box(22, 5.5, 0.3, flat('#3c5a8c', 0.9), hl, 0, 2.75, -4.2);
  box(22, 1.0, 0.1, paint('wood', { base: '#5a3820', seed: 22 }), hl, 0, 0.5, -4.0);
  const board = canvasTexture(1024, 512, (c) => {
    c.fillStyle = '#24382e';
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = '#f2f2e8';
    c.lineWidth = 8;
    for (const [k, pts] of Object.entries(SHAPES)) {
      if (k === 'asia') continue;
      const [dx, dy] = TODAY[k];
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const X = 360 + (x + dx * 0.4) * 420;
        const Y = 250 - (y + dy * 0.4) * 330;
        if (i) c.lineTo(X, Y);
        else c.moveTo(X, Y);
      });
      c.closePath();
      c.stroke();
    }
    c.fillStyle = '#f2f2e8';
    c.font = '900 120px Inter';
    c.fillText('?', 860, 300);
    c.lineWidth = 20;
    c.strokeStyle = '#5a3a20';
    c.strokeRect(0, 0, 1024, 512);
  });
  const bb = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshStandardMaterial({ map: board, roughness: 0.9 }));
  bb.position.set(-1.6, 2.55, -4.03);
  hl.add(bb);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: signTex(['SABHA · 1912'], '#e8c35a', '#2a1a10', 1024, 216) }));
  banner.position.set(2.4, 3.6, -4.03);
  hl.add(banner);
  box(5.2, 0.12, 1.4, paint('wood', { base: '#4a2e18', seed: 23 }), hl, 1.6, 0.95, -1.6);
  box(5.2, 0.85, 0.08, paint('wood', { base: '#5a3820', seed: 24 }), hl, 1.6, 0.48, -0.95); // the table's front panel hides legs
  box(0.7, 1.15, 0.5, paint('wood', { base: '#6a4428', seed: 25 }), hl, -2.6, 0.58, -1.6); // a lectern
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ map: signTex(['PARIYON KI', 'KAHAANI!'], '#fbf6e8', '#b0281a', 768, 470), side: THREE.DoubleSide }));
  hl.add(paper);
  paper.visible = false;

  // ================================================================ Greenland: white ice, a tent, blowing snow
  const ic = new THREE.Group();
  ic.position.copy(ICE);
  root.add(ic);
  const snowM = flat('#eef4fa', 0.95);
  floor(ic, 56, 56, snowM); // round 2: at 120 m it reached the study (x 0) and lit its floor white
  for (let i = 0; i < 26; i++) {
    const d = mesh(new THREE.SphereGeometry(1 + R() * 2.5, 16, 10), snowM, ic, (R() - 0.5) * 44, -0.4, -6 - R() * 20, false);
    d.scale.y = 0.35;
  }
  const tent = new THREE.Group();
  tent.position.set(2.4, 0, -4.5);
  ic.add(tent);
  const tc = mesh(new THREE.ConeGeometry(1.4, 2.0, 4, 1), flat('#e8743a', 0.8), tent, 0, 1.0, 0);
  tc.rotation.y = Math.PI / 4;
  const skis = new THREE.Group();
  skis.position.set(-0.4, 0, -2.6);
  ic.add(skis);
  for (const s of [-1, 1]) {
    const k = box(0.09, 2.0, 0.03, flat('#9a5a2a', 0.6), skis, s * 0.12, 0.85, 0);
    k.rotation.z = -s * 0.12;
  }
  const drift = mesh(new THREE.SphereGeometry(0.7, 16, 10), snowM, skis, 0, -0.15, 0);
  drift.scale.set(1.2, 0.45, 0.9);

  // ================================================================ the sea cross-section, a survey ship on top
  const sx = new THREE.Group();
  sx.position.copy(SEA);
  root.add(sx);
  const mantleTex = canvasTexture(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#ff8a3a');
    g.addColorStop(1, '#c83a1a');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    const r = rng(8);
    c.strokeStyle = 'rgba(255,220,120,0.35)';
    c.lineWidth = 10;
    for (let i = 0; i < 14; i++) {
      const x = r() * 1024;
      c.beginPath();
      c.ellipse(x, 300 + r() * 200, 120 + r() * 80, 60 + r() * 40, 0, Math.PI, Math.PI * 2);
      c.stroke();
    }
  });
  mesh(new THREE.BoxGeometry(40, 7, 4), new THREE.MeshStandardMaterial({ map: mantleTex, emissive: '#e8541a', emissiveIntensity: 0.45, roughness: 0.9 }), sx, 0, -5.5, 0, false);
  const stripe = () =>
    canvasTexture(512, 256, (c) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#5a6a7c' : '#7a8a9c';
        c.fillRect(i * 64, 0, 64, 256);
      }
      c.fillStyle = '#4a3a2a';
      c.fillRect(0, 0, 512, 40);
    }, [4, 1]);
  const plateTex = [stripe(), stripe()];
  const plates = [-1, 1].map((s, i) => mesh(new THREE.BoxGeometry(19.5, 2, 4), new THREE.MeshStandardMaterial({ map: plateTex[i], roughness: 0.85 }), sx, s * 10.25, -1, 0));
  // the ridge: two low mounds beside the crack
  for (const s of [-1, 1]) {
    const r = mesh(new THREE.ConeGeometry(1.6, 0.9, 4, 1), flat('#5a6a7c', 0.85), sx, s * 1.4, 0.4, 0);
    r.rotation.y = Math.PI / 4;
    r.scale.z = 1.4;
  }
  const crackGlow = mesh(new THREE.BoxGeometry(0.5, 3.0, 4.02), new THREE.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff5a0a', emissiveIntensity: 1.2 }), sx, 0, -1.2, 0, false);
  const magma = Array.from({ length: 8 }, () => mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffb03a', emissive: '#ff8a1a', emissiveIntensity: 1.0 }), sx, 0, -3, 2.05, false));
  const water = new THREE.Mesh(new THREE.BoxGeometry(40, 6, 4), new THREE.MeshStandardMaterial({ color: '#2f86d8', transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }));
  water.position.set(0, 3, 0);
  sx.add(water);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), new THREE.MeshStandardMaterial({ color: '#3f96e0', roughness: 0.2, transparent: true, opacity: 0.8 }));
  surf.rotation.x = -Math.PI / 2;
  surf.position.y = 6.0;
  sx.add(surf);
  const arrows = [-1, 1].map((s) => {
    const g = new THREE.Group();
    sx.add(g);
    const m = flat('#ffe23a', 0.5);
    const sh = mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.2, 10), m, g, 0, 0, 0, false);
    sh.rotation.z = Math.PI / 2;
    const hd = mesh(new THREE.ConeGeometry(0.62, 1.0, 12), m, g, s * 1.55, 0, 0, false);
    hd.rotation.z = -s * Math.PI / 2;
    g.position.set(s * 4.5, -1, 2.15);
    g.visible = false;
    return g;
  });
  const conts = [-1, 1].map((s) => {
    const g = new THREE.Group();
    sx.add(g);
    box(6, 6.4, 3.6, flat(s < 0 ? PIECE_COL.sam : PIECE_COL.afr, 0.85), g, 0, 3.2, 0);
    label(s < 0 ? 'S. AMERICA' : 'AFRICA', 5.6, g, 0, 5.6, 1.85);
    g.position.set(s * 16, 0, 0);
    return g;
  });
  const xlabels = [
    label('SAMUNDAR', 4.2, sx, -4.6, 4.2, 2.1, '#cfeaff'),
    label('FARSH', 3.0, sx, 7.2, -1.6, 2.1, '#ffffff'),
    label('GARAM PIGHLA PATTHAR', 7.5, sx, 0, -5.0, 2.1, '#fff2a0'),
    label('DARAAR', 3.2, sx, 0, 1.6, 2.1, '#ffd23a'),
  ];
  // the ship
  const ship = new THREE.Group();
  ship.position.set(-2.5, 6.0, 0);
  sx.add(ship);
  const hull = new THREE.Shape([new THREE.Vector2(-2.6, 0.7), new THREE.Vector2(2.9, 0.7), new THREE.Vector2(2.2, -0.5), new THREE.Vector2(-2.2, -0.5)]);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 1.6, bevelEnabled: false });
  hg.translate(0, 0, -0.8);
  mesh(hg, flat('#2a3a5a', 0.6), ship, 0, 0, 0);
  box(5.4, 0.08, 1.5, flat('#c8a878', 0.8), ship, 0.1, 0.72, 0); // the deck
  box(1.6, 1.0, 1.2, flat('#f4f4ee', 0.6), ship, -1.2, 1.25, 0);
  box(0.12, 2.6, 0.12, flat('#e8e8e0', 0.5), ship, 0.8, 2.0, 0);
  box(0.7, 0.45, 0.03, flat('#ffd23a', 0.6), ship, 1.18, 3.05, 0); // a flag, not a crossbar
  mesh(new THREE.BoxGeometry(5.6, 0.1, 0.05), flat('#e03a2a', 0.6), ship, 0.15, 0.62, 0.81, false); // a red stripe
  const pings = Array.from({ length: 4 }, () => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: '#aef4ff', transparent: true, opacity: 0.9, depthWrite: false }));
    r.rotation.x = Math.PI / 2;
    sx.add(r);
    r.visible = false;
    return r;
  });
  const sl = new THREE.PointLight('#ffb070', 0, 30, 1.6);
  sl.position.set(0, 1, 5);
  sx.add(sl);

  // ================================================================ the big map: India runs into Asia
  const co = new THREE.Group();
  co.position.copy(COLL);
  root.add(co);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#2a72b0', roughness: 0.6 }));
  ocean.rotation.x = -Math.PI / 2;
  co.add(ocean);
  const big = buildMap(co, 14, 0.35, true, 2.6);
  big.root.position.set(-6, 0, 2);
  // mountains along Asia's south edge, over India's top
  const peaks: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const x = 6.2 + i * 0.42 + (R() - 0.5) * 0.3;
    const z = -6.3 - (R() - 0.2) * 0.8 - Math.sin(i * 0.4) * 0.5;
    const h = 1.0 + R() * 0.9;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.5 + R() * 0.2, h, 6), new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.7 }));
    m.geometry.translate(0, h / 2, 0);
    m.position.set(x - 6, 0.35, z + 2);
    m.castShadow = true;
    co.add(m);
    peaks.push(m);
  }
  const himSign = label('HIMALAYA', 5, co, 3.4, 3.4, -4.0, '#ffffff');
  himSign.visible = false;
  const csun = new THREE.PointLight('#fff0d0', 0, 40, 1.2);
  co.add(csun);

  // ================================================================ the Himalaya at sunrise
  const pk = new THREE.Group();
  pk.position.copy(PEAKS);
  root.add(pk);
  floor(pk, 160, 160, paint('grass', { seed: 81, base: '#6a8a4a' }));
  const bigPeaks = new THREE.Group();
  pk.add(bigPeaks);
  const peakSpec: [number, number, number, number][] = [[-14, -40, 9, 22], [-2, -48, 11, 28], [10, -42, 9, 23], [22, -50, 10, 25], [-26, -52, 10, 24], [4, -30, 6, 13], [-9, -28, 5, 11], [16, -30, 6, 12]];
  for (const [x, z, r, h] of peakSpec) cone(r, h, '#7a86a8', '#f6f8fc', bigPeaks, x, z);
  const hill = mesh(new THREE.SphereGeometry(4, 24, 12), flat('#5a7a3a', 0.95), pk, 0, -2.6, -1.5);
  hill.scale.set(1.6, 0.8, 1.2);
  const upArrow = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(512, 512, (c) => {
        c.clearRect(0, 0, 512, 512);
        c.fillStyle = '#ffd23a';
        c.strokeStyle = '#141016';
        c.lineWidth = 18;
        c.beginPath();
        c.moveTo(256, 30);
        c.lineTo(440, 230);
        c.lineTo(320, 230);
        c.lineTo(320, 480);
        c.lineTo(192, 480);
        c.lineTo(192, 230);
        c.lineTo(72, 230);
        c.closePath();
        c.fill();
        c.stroke();
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  upArrow.position.set(9, 18, -26);
  upArrow.renderOrder = 4;
  upArrow.visible = false;
  pk.add(upArrow);

  const lamps = [sl, csun];
  return { table, big, scrap, balloon, paper, skis, tent, ship, pings, plates, plateTex, magma, arrows, conts, xlabels, crackGlow, peaks, himSign, bigPeaks, upArrow, lamps };
}
