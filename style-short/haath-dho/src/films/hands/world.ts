// "Haath Dho": the sets. One hospital cut away like a doll's house (the midwives' room, the doctors' ward, the
// dissection room, left to right along x), a night street outside its door, a study with a microscope, the view down
// the microscope, a big cartoon hand, and a modern scrub room. Units metres, y up, the open front faces +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1847);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.35, 0.8, 0.5).normalize(); // high, front left: the cast's side of the walls is lit
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

// ---------------------------------------------------------------- spots the shots aim at
export const MID = V(-6.5, 0, 0); // the midwives' room
export const WARD = V(6, 0, 0); // the doctors' ward
export const DISS = V(16.2, 0, -2.4); // the dissection table
export const DOOR = V(12.15, 0, -0.9); // the door from the dissection room into the ward (in the partition)
export const BUCKET = V(11.2, 0, 0.15); // the bucket, just inside the ward door
export const BEDS_WARD = [2.2, 5.0, 7.8].map((x) => V(x, 0, -3.55));
export const BEDS_MID = [-10.0, -7.2, -4.4].map((x) => V(x, 0, -3.55));
export const STREET = V(60, 0, 0); // the hospital's street door, at night
export const STUDY = V(-60, 0, 0); // the desk with the microscope
export const LENS = V(-120, 2, 0); // the circle seen down the microscope (its centre)
export const HAND = V(-220, 2, 0); // the big cartoon hand (its palm centre)
export const SCRUB = V(120, 0, 0); // the modern scrub room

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

// ---------------------------------------------------------------- drawn things
/** A cartoon germ: a lime blob with wobbly cilia, two eyes and a grin. Billboard sprite. */
export function germTex(seed: number, color = '#9be03a') {
  const r = rng(seed);
  return canvasTexture(256, 256, (c) => {
    c.translate(128, 128);
    c.lineWidth = 9;
    c.strokeStyle = '#14240c';
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + r() * 0.3;
      c.beginPath();
      c.moveTo(Math.cos(a) * 70, Math.sin(a) * 62);
      c.quadraticCurveTo(Math.cos(a + 0.25) * 98, Math.sin(a + 0.25) * 90, Math.cos(a) * 112, Math.sin(a) * 104);
      c.stroke();
    }
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr = 74 + 7 * Math.sin(a * 3 + seed) + 5 * Math.sin(a * 5 + seed * 2);
      if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.88);
      else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.88);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 11;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.ellipse(-26, -30, 22, 12, -0.5, 0, Math.PI * 2);
    c.fill();
    for (const ex of [-22, 22]) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(ex, -6, 17, 20, 0, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = '#111';
      c.beginPath();
      c.arc(ex + 4, -2, 7, 0, Math.PI * 2);
      c.fill();
    }
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 18, 22, 0.2, Math.PI - 0.2);
    c.stroke();
    // little angry brows
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-38, -32);
    c.lineTo(-10, -22);
    c.moveTo(38, -32);
    c.lineTo(10, -22);
    c.stroke();
  });
}

/** A wavy stink line, green, for the bucket's smell. */
function stinkTex() {
  return canvasTexture(128, 512, (c) => {
    c.strokeStyle = '#7ccf5a';
    c.lineWidth = 16;
    c.lineCap = 'round';
    c.beginPath();
    for (let y = 480; y > 30; y -= 6) {
      const x = 64 + 34 * Math.sin(y / 46);
      if (y === 480) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  });
}

/** A paper sign with hand lettering. */
function signTex(lines: string[], bg = '#f6edd6', ink = '#1d2a44', w = 1024, h = 512) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#3a3226';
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

/** A slate board with tally marks: n marks in groups of five. */
function tallyTex(n: number, title: string) {
  return canvasTexture(1024, 640, (c) => {
    c.fillStyle = '#2e3b36';
    c.fillRect(0, 0, 1024, 640);
    c.strokeStyle = '#6b4a2c';
    c.lineWidth = 36;
    c.strokeRect(18, 18, 988, 604);
    c.fillStyle = '#f2efe4';
    c.font = '900 96px Inter';
    c.textAlign = 'center';
    c.fillText(title, 512, 150);
    c.strokeStyle = '#f2efe4';
    c.lineWidth = 14;
    c.lineCap = 'round';
    const r = rng(n + 7);
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 5);
      const k = i % 5;
      const gx = 120 + (g % 5) * 170;
      const gy = 230 + Math.floor(g / 5) * 180;
      c.beginPath();
      if (k < 4) {
        c.moveTo(gx + k * 30 + r() * 4, gy);
        c.lineTo(gx + k * 30 + r() * 4, gy + 130);
      } else {
        c.moveTo(gx - 14, gy + 110);
        c.lineTo(gx + 112, gy + 18);
      }
      c.stroke();
    }
  });
}

/** A big cartoon hand, palm towards the camera, thick ink outline. */
function handTex() {
  return canvasTexture(1024, 1024, (c) => {
    c.translate(512, 600);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const fill = '#f3d2b3';
    // fingers: x, length, angle
    const F: [number, number, number][] = [[-170, 300, -0.32], [-70, 380, -0.08], [40, 400, 0.04], [145, 350, 0.16]];
    c.lineWidth = 26;
    c.strokeStyle = '#1a1414';
    for (const [x, l, a] of F) {
      c.save();
      c.translate(x, -120);
      c.rotate(a);
      c.beginPath();
      c.roundRect(-52, -l, 104, l + 60, 52);
      c.fillStyle = fill;
      c.fill();
      c.stroke();
      c.restore();
    }
    c.save(); // the thumb
    c.translate(-250, 80);
    c.rotate(-0.95);
    c.beginPath();
    c.roundRect(-55, -270, 110, 300, 55);
    c.fillStyle = fill;
    c.fill();
    c.stroke();
    c.restore();
    c.beginPath(); // the palm
    c.roundRect(-240, -170, 460, 470, 140);
    c.fillStyle = fill;
    c.fill();
    c.stroke();
    // cover the palm/finger seams
    c.fillStyle = fill;
    c.fillRect(-212, -170, 404, 60);
    c.strokeStyle = 'rgba(160,90,70,0.5)';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(-150, 60);
    c.quadraticCurveTo(0, 0, 150, 40);
    c.moveTo(-120, 150);
    c.quadraticCurveTo(0, 110, 130, 150);
    c.stroke();
    c.fillStyle = '#e8b9a0'; // a white cuff
    c.strokeStyle = '#1a1414';
    c.lineWidth = 26;
    c.beginPath();
    c.roundRect(-200, 290, 400, 120, 30);
    c.fillStyle = '#ffffff';
    c.fill();
    c.stroke();
  });
}

/** The circle seen down the microscope: a pale greyish-pink smear with cell shapes. */
function lensTex() {
  return canvasTexture(1024, 1024, (c) => {
    const g = c.createRadialGradient(512, 480, 40, 512, 512, 512);
    g.addColorStop(0, '#d9a9bd');
    g.addColorStop(0.7, '#a8708f');
    g.addColorStop(1, '#4a2a44');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const r = rng(5);
    c.strokeStyle = 'rgba(90,40,80,0.5)';
    c.lineWidth = 6;
    for (let i = 0; i < 60; i++) {
      c.beginPath();
      c.ellipse(r() * 1024, r() * 1024, 30 + r() * 40, 24 + r() * 30, r() * 3, 0, Math.PI * 2);
      c.stroke();
    }
  });
}

export interface World {
  sunShafts: THREE.Mesh[];
  windowGlass: THREE.MeshStandardMaterial;
  lampLight: THREE.PointLight;
  lampGlass: THREE.MeshStandardMaterial;
  wardLights: THREE.PointLight[];
  bucket: THREE.Group; // moved by the film (it's carried, set down, thrown out)
  stink: THREE.Sprite[];
  germs: THREE.Sprite[]; // a pool the film places
  doorSign: THREE.Mesh; // "HAATH DHO!" above the ward door
  tallyHigh: THREE.Mesh; // the ward's board: many marks
  tallyLow: THREE.Mesh; // the ward's board: few marks
  streetDoor: THREE.Group; // swings open
  scrubWater: THREE.Mesh;
}

function bucketGroup(m: { wood: THREE.Material; band: THREE.Material; water: THREE.Material }) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.46, 20, 1, true), m.wood);
  shell.position.y = 0.23;
  (m.wood as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), m.wood);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.01;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.255, 24), m.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.4;
  g.add(shell, base, water);
  for (const y of [0.08, 0.38]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21 + (y / 0.46) * 0.06 + 0.005, 0.014, 6, 24), m.band);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 24, Math.PI), m.band);
  handle.position.y = 0.46;
  g.add(handle);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function bed(parent: THREE.Object3D, p: THREE.Vector3, blanket: THREE.Material, metal: THREE.Material, sheet: THREE.Material) {
  const g = new THREE.Group();
  g.position.copy(p);
  parent.add(g);
  // the head is at -z (against the wall), the foot towards the camera
  box(1.0, 0.22, 1.95, sheet, g, 0, 0.5, 0.75); // mattress
  box(1.02, 0.12, 1.3, blanket, g, 0, 0.66, 1.1); // blanket over the legs
  box(0.6, 0.12, 0.32, sheet, g, 0, 0.66, -0.05); // pillow
  for (const [x, z, h] of [[-0.5, -0.2, 1.1], [0.5, -0.2, 1.1], [-0.5, 1.7, 0.75], [0.5, 1.7, 0.75]] as [number, number, number][]) mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 8), metal, g, x, h / 2, z);
  box(1.02, 0.05, 0.05, metal, g, 0, 1.05, -0.2);
  box(1.02, 0.05, 0.05, metal, g, 0, 0.72, 1.7);
  box(1.02, 0.05, 0.05, metal, g, 0, 0.38, 1.7);
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const metal = flat('#39424e', 0.45, 0.6);
  const sheet = flat('#f5efe2', 0.9);
  const woodDark = paint('wood', { base: '#6b4428', seed: 3, grime: 0 });

  // ================================================================ the hospital (three rooms, open front)
  const floor = new THREE.PlaneGeometry(34, 12);
  planeUVs(floor, 34, 12);
  floor.rotateX(-Math.PI / 2);
  mesh(floor, paint('wood', { base: '#a87e58', seed: 11, grime: 0.15 }), root, 4, 0, 0, false);
  const H = 4.2;
  const midWall = paint('plaster', { base: '#d6c8ef', seed: 21, grime: 0.05 }); // lavender: the midwives
  const wardWall = paint('plaster', { base: '#93d6c4', seed: 22, grime: 0.05 }); // mint: the doctors' ward
  const dissWall = paint('stone', { base: '#8e9bb0', seed: 23, grime: 0.25 }); // cool slate: the dissection room
  const dado = flat('#2f6f74', 0.7); // the ward's teal skirting
  // back walls with two tall windows each in the ward and the midwives' room
  const windowGlass = new THREE.MeshStandardMaterial({ color: '#8fc8ea', emissive: '#7fc0ea', emissiveIntensity: 0.5, roughness: 0.2 }); // round 2: was near-white, the biggest bright area in every ward frame
  const frameM = flat('#f4f1ea', 0.6);
  const backWall = (x0: number, x1: number, m: THREE.Material, wins: number[]) => {
    // segments between windows (window 1.3 wide, from y 1.2 to 3.4)
    const edges = [x0, ...wins.flatMap((c) => [c - 0.65, c + 0.65]), x1];
    for (let i = 0; i < edges.length; i += 2) box(edges[i + 1] - edges[i], H, 0.3, m, root, (edges[i] + edges[i + 1]) / 2, H / 2, -5.15);
    for (const c of wins) {
      box(1.3, 1.2, 0.3, m, root, c, 0.6, -5.15);
      box(1.3, H - 3.4, 0.3, m, root, c, 3.4 + (H - 3.4) / 2, -5.15);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), windowGlass);
      gl.position.set(c, 2.3, -5.2);
      root.add(gl);
      box(0.08, 2.2, 0.12, frameM, root, c, 2.3, -5.05);
      box(1.3, 0.08, 0.12, frameM, root, c, 2.3, -5.05);
      box(1.42, 0.1, 0.36, frameM, root, c, 1.18, -5.0);
    }
  };
  backWall(-12.5, -0.15, midWall, [-8.6, -5.8]);
  backWall(0.15, 12, wardWall, [3.6, 6.4, 9.2]);
  box(8.3, H, 0.3, dissWall, root, 16.3, H / 2, -5.15);
  box(11.7, 0.9, 0.06, dado, root, 6.1, 0.45, -4.98);
  // side walls / partitions (doorway in the ward/dissection partition at z -1.6..-0.2)
  box(0.3, H, 7.3, midWall, root, -12.65, H / 2, -1.5);
  box(0.3, H, 7.3, wardWall, root, 0, H / 2, -1.5);
  const pz0 = -5.15;
  box(0.3, H, -1.6 - pz0, wardWall, root, 12.15, H / 2, (pz0 - 1.6) / 2);
  box(0.3, H, 2.2 - -0.2, wardWall, root, 12.15, H / 2, (-0.2 + 2.2) / 2);
  box(0.3, H - 2.5, 1.4, wardWall, root, 12.15, 2.5 + (H - 2.5) / 2, -0.9);
  box(0.3, H, 7.3, dissWall, root, 20.45, H / 2, -1.5);
  // door frame
  for (const z of [-1.62, -0.18]) box(0.36, 2.5, 0.08, woodDark, root, 12.15, 1.25, z);
  box(0.36, 0.1, 1.52, woodDark, root, 12.15, 2.52, -0.9);
  // the beds
  const blueBlanket = flat('#3f7fd0', 0.95);
  const goldBlanket = flat('#f0b84a', 0.95);
  for (const p of BEDS_WARD) bed(root, p, blueBlanket, metal, sheet);
  for (const p of BEDS_MID) bed(root, p, goldBlanket, metal, sheet);
  // boards: the ward's tally (two versions), the midwives' (few marks)
  const board = (tex: THREE.Texture, x: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
    m.position.set(x, 3.0, -4.98);
    root.add(m);
    return m;
  };
  const tallyHigh = board(tallyTex(18, 'MAUT'), 7.8);
  const tallyLow = board(tallyTex(2, 'MAUT'), 7.8);
  tallyLow.position.z += 0.005;
  tallyLow.visible = false;
  board(tallyTex(6, 'MAUT'), -7.2);
  // room name plaques (in-world text names the key nouns, as theirs do)
  const plaque = (t: string, x: number, bg: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: signTex([t], bg, '#ffffff'), roughness: 0.7 }));
    m.position.set(x, 3.85, -4.98);
    root.add(m);
  };
  plaque('DAAIYAAN', -7.2, '#6b54a8');
  plaque('DOCTOR', 6, '#2f6f74');
  // a little ward furniture: a chair, a washstand that's dry, a coat rack
  box(0.5, 0.06, 0.5, woodDark, root, 10.6, 0.48, -4.2);
  for (const [x, z] of [[10.4, -4.4], [10.8, -4.4], [10.4, -4.0], [10.8, -4.0]]) box(0.05, 0.48, 0.05, woodDark, root, x, 0.24, z);
  box(0.05, 0.9, 0.5, woodDark, root, 10.6, 0.95, -4.43);
  // the dissection room: a heavy table, a sheet over a covered shape, instruments tray, a hanging lamp
  box(2.2, 0.12, 1.0, woodDark, root, DISS.x, 0.92, DISS.z);
  for (const [dx, dz] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]]) box(0.1, 0.9, 0.1, woodDark, root, DISS.x + dx, 0.45, DISS.z + dz);
  const lump = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.3, 6, 12), flat('#cfd6de', 0.95));
  lump.rotation.z = Math.PI / 2;
  lump.scale.set(1, 1, 0.75);
  lump.position.set(DISS.x, 1.12, DISS.z);
  lump.castShadow = true;
  root.add(lump);
  const drape = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 1.06), flat('#eef0f2', 0.95));
  drape.position.set(DISS.x, 1.0, DISS.z);
  root.add(drape);
  box(0.6, 0.04, 0.35, flat('#b9c2cc', 0.3, 0.8), root, DISS.x + 1.7, 0.9, DISS.z + 0.6);
  for (let i = 0; i < 4; i++) box(0.3, 0.015, 0.025, flat('#dfe6ee', 0.2, 0.9), root, DISS.x + 1.7, 0.93, DISS.z + 0.48 + i * 0.07);
  const lampLight = new THREE.PointLight('#ffd39a', 0, 8, 2);
  lampLight.position.set(DISS.x, 3.0, DISS.z);
  root.add(lampLight);
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffc070', emissiveIntensity: 1 });
  mesh(new THREE.SphereGeometry(0.18, 12, 8), lampGlass, root, DISS.x, 3.1, DISS.z, false);
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.1, 4), metal, root, DISS.x, 3.75, DISS.z, false);
  // the ward's warm fill lights (used dim at night, when the deaths come back)
  const wardLights = [3.6, 9.2].map((x) => {
    const l = new THREE.PointLight('#ffe2c4', 0, 9, 2);
    l.position.set(x, 3.2, -2.5);
    root.add(l);
    return l;
  });
  // sun shafts from the windows (additive, no depth write, no shadows)
  const shaftMat = new THREE.MeshBasicMaterial({ color: '#fff5d8', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sunShafts: THREE.Mesh[] = [];
  for (const c of [-8.6, -5.8, 3.6, 6.4, 9.2]) {
    const g = new THREE.PlaneGeometry(1.2, 5.5);
    const m = new THREE.Mesh(g, shaftMat);
    m.position.set(c + 0.4, 1.4, -3.4);
    m.rotation.set(-0.85, 0, 0.12);
    root.add(m);
    sunShafts.push(m);
  }
  // the door sign, posted above the ward door on the ward side
  const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ map: signTex(['HAATH', 'DHO!'], '#fff6dc', '#c4372b', 512, 256), roughness: 0.8 }));
  doorSign.position.set(11.98, 2.95, -0.9);
  doorSign.rotation.y = -Math.PI / 2;
  root.add(doorSign);
  doorSign.visible = false;

  // the bucket of chlorinated lime water (milky)
  const bucket = bucketGroup({ wood: paint('wood', { base: '#9a6a3c', seed: 31, grime: 0 }), band: flat('#3b3f46', 0.4, 0.7), water: new THREE.MeshStandardMaterial({ color: '#b9cdb0', roughness: 0.35 }) });
  bucket.position.copy(BUCKET);
  root.add(bucket);
  const sTex = stinkTex();
  const stink = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, transparent: true, depthWrite: false }));
    s.scale.set(0.22, 0.85, 1);
    root.add(s);
    s.visible = false;
    return s;
  });

  // ================================================================ the street at night (outside the hospital)
  const st = new THREE.Group();
  st.position.copy(STREET);
  root.add(st);
  const cob = new THREE.PlaneGeometry(40, 30);
  planeUVs(cob, 40, 30);
  cob.rotateX(-Math.PI / 2);
  mesh(cob, paint('cobbles', { seed: 41, grime: 0 }), st, 0, 0.01, 4, false);
  const facade = paint('stone', { base: '#c9b897', seed: 42, grime: 0.3 });
  box(9, 6, 0.6, facade, st, -5.6, 3, -1.3);
  box(9, 6, 0.6, facade, st, 5.6, 3, -1.3);
  box(2.2, 2.6, 0.6, facade, st, 0, 4.7, -1.3);
  box(26, 1.2, 0.8, paint('stone', { base: '#a89678', seed: 43, grime: 0.2 }), st, 0, 6.6, -1.3);
  const hosp = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.8), new THREE.MeshStandardMaterial({ map: signTex(['HOSPITAL'], '#2a3550', '#f6e7c0', 1024, 160), roughness: 0.7 }));
  hosp.position.set(0, 6.3, -0.95);
  st.add(hosp);
  // lit windows
  const winNight = new THREE.MeshStandardMaterial({ color: '#40301e', emissive: '#ffc277', emissiveIntensity: 1.3 });
  for (const x of [-7.5, -4, 4, 7.5]) for (const y of [1.9, 4.3]) box(1.1, 1.5, 0.1, winNight, st, x, y, -0.98);
  const streetDoor = new THREE.Group();
  streetDoor.position.set(-1.1, 0, -1.0);
  st.add(streetDoor);
  box(2.2, 3.4, 0.12, paint('wood', { base: '#5a3420', seed: 44, grime: 0 }), streetDoor, 1.1, 1.7, 0);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshStandardMaterial({ color: '#30200f', emissive: '#ffb860', emissiveIntensity: 1.2 }));
  inside.position.set(0, 1.7, -1.45);
  st.add(inside);
  box(0.4, 0.15, 2.0, paint('stone', { base: '#a89678', seed: 45 }), st, 0, 0.07, -0.2); // a step
  // a lamp post
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 4, 10), metal, st, 4.2, 2, 1.8);
  const sl = new THREE.PointLight('#ffc070', 14, 14, 2);
  sl.position.set(4.2, 4.1, 1.8);
  st.add(sl);
  const slg = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffc060', emissiveIntensity: 3 });
  mesh(new THREE.BoxGeometry(0.35, 0.45, 0.35), slg, st, 4.2, 4.2, 1.8, false);

  // ================================================================ the study with the microscope
  const sd = new THREE.Group();
  sd.position.copy(STUDY);
  root.add(sd);
  const sfl = new THREE.PlaneGeometry(14, 12);
  planeUVs(sfl, 14, 12);
  sfl.rotateX(-Math.PI / 2);
  mesh(sfl, paint('wood', { base: '#8a5a34', seed: 51 }), sd, 0, 0, 0, false);
  box(14, 5, 0.3, paint('plaster', { base: '#5f93c2', seed: 52, grime: 0.1 }), sd, 0, 2.5, -3.2); // deep blue study
  box(3.2, 0.1, 1.4, woodDark, sd, 0, 1.0, -1.6); // desk
  for (const [dx, dz] of [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]]) box(0.1, 1.0, 0.1, woodDark, sd, dx, 0.5, -1.6 + dz);
  const brass = flat('#d4a245', 0.35, 0.85);
  const scope = new THREE.Group();
  scope.position.set(0.2, 1.05, -1.6);
  sd.add(scope);
  mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 20), brass, scope, 0, 0.03, 0);
  mesh(new THREE.BoxGeometry(0.06, 0.5, 0.08), brass, scope, -0.12, 0.3, 0);
  const tube = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 18), brass, scope, 0, 0.55, 0.02);
  tube.rotation.x = -0.25;
  mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 14), flat('#222', 0.4, 0.6), scope, 0, 0.84, -0.05);
  mesh(new THREE.BoxGeometry(0.28, 0.02, 0.2), flat('#2a2a2a', 0.5), scope, 0, 0.26, 0.05);
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.006, 0.06), flat('#dfefff', 0.1));
  slide.position.set(0, 0.275, 0.05);
  scope.add(slide);
  // a candle and books
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), flat('#f4eedd'), sd, -1.1, 1.16, -1.8);
  const cand = new THREE.PointLight('#ffb35c', 1.6, 6, 2);
  cand.position.set(-1.1, 1.4, -1.6);
  sd.add(cand);
  mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd080', emissive: '#ffb040', emissiveIntensity: 1.5 }), sd, -1.1, 1.31, -1.8, false);
  for (let i = 0; i < 4; i++) box(0.2, 0.42, 0.55, flat(['#b5382c', '#2c5fa8', '#e2a93b', '#3d8a5a'][i], 0.8), sd, 1.0 + i * 0.22, 1.26, -2.0);

  // ================================================================ the view down the microscope (dark round)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.MeshBasicMaterial({ map: lensTex() }));
  lens.position.copy(LENS);
  root.add(lens);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3, 30, 64), new THREE.MeshBasicMaterial({ color: '#07060a' }));
  ring.position.copy(LENS).add(V(0, 0, 0.01));
  root.add(ring);

  // ================================================================ the big hand
  const hand = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: handTex(), transparent: true, alphaTest: 0.5 }));
  hand.position.copy(HAND);
  root.add(hand);
  const hb = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: '#2f8f86' })); // teal behind it
  hb.position.copy(HAND).add(V(0, 0, -2));
  root.add(hb);

  // ================================================================ the modern scrub room
  const sc = new THREE.Group();
  sc.position.copy(SCRUB);
  root.add(sc);
  const tilesM = flat('#d6eef0', 0.6); // round 5: plaster painted fallen-brick patches onto a modern wall
  const scf = new THREE.PlaneGeometry(14, 12);
  planeUVs(scf, 14, 12);
  scf.rotateX(-Math.PI / 2);
  mesh(scf, paint('slabs', { base: '#5fb8c2', seed: 62 }), sc, 0, 0, 0, false);
  box(14, 4, 0.3, tilesM, sc, 0, 2, -3.2);
  const steel = flat('#c9d2da', 0.25, 0.9);
  box(2.4, 0.1, 0.7, steel, sc, 0, 1.0, -2.6);
  box(2.4, 0.9, 0.08, steel, sc, 0, 0.55, -2.26);
  box(2.4, 0.5, 0.06, steel, sc, 0, 1.25, -2.95);
  const tap = mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20, Math.PI), steel, sc, 0, 1.55, -2.85);
  tap.rotation.y = Math.PI / 2;
  const scrubWater = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.45, 8), new THREE.MeshStandardMaterial({ color: '#cfeefa', transparent: true, opacity: 0.75, roughness: 0.05 }));
  scrubWater.position.set(0, 1.3, -2.7);
  sc.add(scrubWater);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: signTex(['HAATH', 'DHO'], '#ffffff', '#1d6fa5', 512, 256) }));
  poster.position.set(-2.0, 2.4, -3.04);
  sc.add(poster);
  box(1.3, 0.04, 0.6, steel, sc, 2.2, 1.0, -2.6);

  // the germ pool
  const germs: THREE.Sprite[] = [];
  const gt = [germTex(1), germTex(2, '#b6e84a'), germTex(3, '#7fd36a')];
  for (let i = 0; i < 48; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt[i % 3], transparent: true, alphaTest: 0.4 }));
    s.visible = false;
    root.add(s);
    germs.push(s);
  }

  return { sunShafts, windowGlass, lampLight, lampGlass, wardLights, bucket, stink, germs, doorSign, tallyHigh, tallyLow, streetDoor, scrubWater };
}
