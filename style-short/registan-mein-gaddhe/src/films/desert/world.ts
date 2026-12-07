// "Registan Mein Gaddhe": the sets. The dry field with the hero's plot of pits and the neighbour's bare plot (x 0),
// the village under the acacia (x 60), the soil cross-section explainer (x 300, a flat drawn world).
// Units metres, y up, front faces +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1980);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.35, 0.75, -0.55).normalize(); // the sun high and behind-left: low shots see it in the sky
export const DUSK_DIR = V(0.8, 0.22, -0.55).normalize();
export const FIELD = V(0, 0, 0);
export const VIL = V(60, 0, 0);
export const SECT = V(300, 0, 0);
export const HOOK_PIT = V(0, 0, 0.7); // the pit he digs in the hook

// the hero's plot: 12 x 13 pits, front row first
export const COLS = 12;
export const ROWS = 13;
export const pitPos = (i: number) => V(-4.95 + (i % COLS) * 0.9, 0, -0.6 - Math.floor(i / COLS) * 0.9);
export const NPITS = COLS * ROWS;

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
const flat = (color: string, rough = 0.9, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const basic = (color: string, o: Partial<THREE.MeshBasicMaterialParameters> = {}) => new THREE.MeshBasicMaterial({ color, ...o });

/** Sun-baked earth: terracotta sand, speckles, a net of dark cracks. */
function crackTex(seed: number, base = '#c98d5c', crack = '#7a4a2c', cracks = 1) {
  const r = rng(seed);
  return canvasTexture(1024, 1024, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255,230,190,0.16)' : 'rgba(110,60,30,0.14)';
      c.fillRect(r() * 1024, r() * 1024, 3 + r() * 6, 3 + r() * 6);
    }
    if (cracks > 0) {
      c.strokeStyle = crack;
      c.lineCap = 'round';
      // polygons of cracked mud: random walks between cell centres
      const pts: [number, number][] = [];
      for (let i = 0; i < 60; i++) pts.push([r() * 1024, r() * 1024]);
      for (const [x, y] of pts) {
        for (let k = 0; k < 3; k++) {
          let px = x;
          let py = y;
          let a = r() * Math.PI * 2;
          c.lineWidth = 2 + r() * 4 * cracks;
          c.beginPath();
          c.moveTo(px, py);
          for (let s = 0; s < 9; s++) {
            a += (r() - 0.5) * 0.9;
            px += Math.cos(a) * 18;
            py += Math.sin(a) * 18;
            c.lineTo(px, py);
          }
          c.stroke();
        }
      }
    }
  }, [1, 1]);
}

function sunTex() {
  return canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.22, 'rgba(255,246,200,1)');
    g.addColorStop(0.3, 'rgba(255,220,140,0.55)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
}
function puffTex() {
  return canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 140, 10, 128, 140, 120);
    g.addColorStop(0, 'rgba(235,200,160,0.95)');
    g.addColorStop(1, 'rgba(235,200,160,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
}
function flowTex() {
  const r = rng(77);
  const t = canvasTexture(512, 512, (c) => {
    c.fillStyle = 'rgba(80,150,210,0.5)';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const y = r() * 512;
      const x = r() * 512;
      c.strokeStyle = r() < 0.5 ? 'rgba(120,190,235,0.85)' : 'rgba(200,235,255,0.8)';
      c.lineWidth = 3 + r() * 6;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 40, y + 10 * (r() - 0.5), x + 80, y - 10, x + 140, y + 6);
      c.stroke();
    }
  }, [2, 2]);
  return t;
}

export interface World {
  hookPit: THREE.Mesh;
  hookDust: THREE.Sprite;
  pits: THREE.InstancedMesh; // the dug pits (count = how many are dug)
  dung: THREE.InstancedMesh;
  water: THREE.InstancedMesh;
  millet: THREE.InstancedMesh;
  trunks: THREE.InstancedMesh;
  crowns: THREE.InstancedMesh;
  rain: THREE.LineSegments;
  runoff: THREE.Mesh; // water sheeting off the neighbour's hard plot
  sun: THREE.Sprite;
  lamps: THREE.PointLight[];
  sect: Section;
  setPits(n: number, dung: number, water: number): void;
  setMillet(k: number): void;
  setTrees(plot: number, forest: number): void;
  setRain(on: boolean, t: number, centre: THREE.Vector3): void;
  setRunoff(k: number, t: number, at: THREE.Vector3): void;
}

export interface Section {
  water(level: number): void; // 0 empty bowl, 1 full
  rainDrops: THREE.LineSegments;
  termites: THREE.Mesh[];
  tunnels: THREE.Mesh[]; // revealed with drawRange
  wetTunnels: THREE.Mesh[];
  wet: THREE.Sprite;
  seed: THREE.Mesh;
  sprout(k: number, roots: number, tree: number): void;
  tunnelPath: THREE.CatmullRomCurve3[];
}

function hut(parent: THREE.Object3D, x: number, z: number, r: number, wall: THREE.Material, roof: THREE.Material) {
  mesh(new THREE.CylinderGeometry(r, r * 1.04, 1.9, 20), wall, parent, x, 0.95, z);
  mesh(new THREE.ConeGeometry(r * 1.35, 1.6, 20), roof, parent, x, 2.65, z);
  box(0.6, 1.15, 0.1, flat('#3a2418'), parent, x, 0.6, z + r - 0.02);
}

function deadTree(parent: THREE.Object3D, x: number, z: number, s: number, mat: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  parent.add(g);
  mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.6, 8), mat, g, 0, 1.3, 0);
  for (const [a, h, l] of [[0.7, 2.1, 1.4], [-0.8, 1.7, 1.2], [0.3, 2.5, 1.0], [-0.4, 2.4, 1.1]]) {
    const b = mesh(new THREE.CylinderGeometry(0.04, 0.08, l, 6), mat, g, Math.sin(a) * l * 0.45, h + Math.cos(a) * l * 0.4, 0);
    b.rotation.z = -a;
  }
}

function acacia(parent: THREE.Object3D, x: number, z: number, trunk: THREE.Material, leaf: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.2, 8), trunk, g, 0, 1.6, 0);
  for (const sx of [-1, 1]) {
    const b = mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6), trunk, g, sx * 0.55, 3.4, 0);
    b.rotation.z = -sx * 0.6;
  }
  const crown = new THREE.SphereGeometry(1, 16, 8);
  crown.scale(3.4, 0.55, 2.6);
  mesh(crown, leaf, g, 0, 4.2, 0);
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);

  // ================================================================ the field
  const field = new THREE.Group();
  field.position.copy(FIELD);
  root.add(field);
  const groundTex = crackTex(5);
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(60, 60);
  const g0 = new THREE.PlaneGeometry(400, 400);
  g0.rotateX(-Math.PI / 2);
  mesh(g0, new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }), field, 0, 0, -100, false);
  // dunes on the horizon (the desert's edge)
  const duneMat = flat('#e2b47c', 1);
  for (const [x, z, sx, sy, sz] of [[-60, -120, 50, 7, 18], [20, -140, 60, 10, 20], [80, -110, 45, 6, 16], [-120, -90, 40, 5, 14], [140, -150, 70, 12, 22]]) {
    const d = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    d.scale(sx, sy, sz);
    mesh(d, duneMat, field, x, 0, z, false);
  }
  // the village behind the plot, left
  const mud = flat('#b8724a');
  const thatch = flat('#c9a24e');
  for (const [x, z, r] of [[-15, -20, 1.6], [-10.5, -23, 1.3], [-19, -26, 1.8], [-7, -28, 1.2], [-14, -30, 1.5]]) hut(field, x, z, r, mud, thatch);
  const bark = flat('#6e5a4a');
  deadTree(field, 10, -17, 1.3, bark);
  deadTree(field, -22, -10, 1.0, bark);
  deadTree(field, 22, -30, 1.5, bark);
  // dry thorn bushes
  const thorn = flat('#7a6a40');
  for (let i = 0; i < 40; i++) {
    const x = (R() - 0.5) * 90;
    const z = -14 - R() * 50;
    if (Math.abs(x) < 12 && z > -26) continue;
    const s = 0.35 + R() * 0.5;
    const b = new THREE.IcosahedronGeometry(s, 0);
    b.scale(1.3, 0.7, 1.3);
    mesh(b, thorn, field, x, s * 0.4, z);
  }
  // a low mud border around the hero's plot (reads as "his field")
  const border = flat('#a8693f');
  box(11.4, 0.18, 0.25, border, field, 0, 0.09, 1.35);
  box(11.4, 0.18, 0.25, border, field, 0, 0.09, -12.2);
  for (const sx of [-1, 1]) box(0.25, 0.18, 13.5, border, field, sx * 5.7, 0.09, -5.4);

  // the pit he digs in the hook: a dark bowl and a raised lip
  const pitGeo = new THREE.CircleGeometry(0.36, 20);
  pitGeo.rotateX(-Math.PI / 2);
  const lipGeo = new THREE.TorusGeometry(0.38, 0.07, 6, 20);
  lipGeo.rotateX(-Math.PI / 2);
  lipGeo.scale(1, 0.8, 1);
  const pitMat = flat('#3a2214', 1);
  const lipMat = flat('#d59a62', 1);
  const hookPit = mesh(pitGeo, pitMat, field, HOOK_PIT.x, 0.012, HOOK_PIT.z, false);
  const hookLip = mesh(lipGeo, lipMat, field, HOOK_PIT.x, 0.03, HOOK_PIT.z);
  hookPit.add(hookLip);
  hookLip.position.set(0, 0.02, 0);
  const pt = puffTex();
  const hookDust = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, transparent: true, depthWrite: false }));
  hookDust.visible = false;
  field.add(hookDust);
  hookDust.position.set(HOOK_PIT.x, 0.35, HOOK_PIT.z);

  // the grid of pits (pit + lip as one instanced pair: two instanced meshes share the order)
  const pits = new THREE.InstancedMesh(pitGeo, pitMat, NPITS);
  const lips = new THREE.InstancedMesh(lipGeo, lipMat, NPITS);
  const dungGeo = new THREE.SphereGeometry(0.2, 10, 6);
  dungGeo.scale(1.05, 0.7, 1.05);
  const dung = new THREE.InstancedMesh(dungGeo, flat('#7a5a32', 1), NPITS);
  const waterGeo = new THREE.CircleGeometry(0.33, 20);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.InstancedMesh(waterGeo, new THREE.MeshStandardMaterial({ color: '#4aa8e0', emissive: '#2a78b8', emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1 }), NPITS);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < NPITS; i++) {
    const p = pitPos(i).add(FIELD);
    const rot = R() * Math.PI;
    q.setFromAxisAngle(V(0, 1, 0), rot);
    m4.compose(V(p.x, 0.012, p.z), q, V(1, 1, 1));
    pits.setMatrixAt(i, m4);
    m4.compose(V(p.x, 0.04, p.z), q, V(1, 1, 1));
    lips.setMatrixAt(i, m4);
    m4.compose(V(p.x + (R() - 0.5) * 0.08, 0.03, p.z + (R() - 0.5) * 0.08), q, V(1, 1, 1));
    dung.setMatrixAt(i, m4);
  }
  for (const im of [pits, lips, dung, water]) {
    im.frustumCulled = false; // v1: the bounding sphere was cached while count was 0 and the pits vanished in close shots
    im.receiveShadow = true;
    im.castShadow = im === lips || im === dung;
    im.count = 0;
    root.add(im);
  }

  // millet: three green blades per pit
  const bladeGeo = new THREE.ConeGeometry(0.05, 1, 5);
  bladeGeo.translate(0, 0.5, 0);
  const millet = new THREE.InstancedMesh(bladeGeo, flat('#5fae3c', 0.8), NPITS * 4);
  millet.castShadow = true;
  millet.frustumCulled = false;
  millet.count = 0;
  root.add(millet);
  const milletBase: THREE.Matrix4[] = [];
  for (let i = 0; i < NPITS; i++) {
    const p = pitPos(i).add(FIELD);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + R();
      const e = new THREE.Euler(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
      q.setFromEuler(e);
      const h = 0.8 + R() * 0.5;
      milletBase.push(new THREE.Matrix4().compose(V(p.x + Math.cos(a) * 0.06, 0.02, p.z + Math.sin(a) * 0.06), q.clone(), V(1, h, 1)));
    }
  }
  const setMillet = (k: number) => {
    millet.count = k > 0.001 ? NPITS * 4 : 0;
    if (!millet.count) return;
    const pos = new THREE.Vector3();
    const qq = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    milletBase.forEach((b, i) => {
      b.decompose(pos, qq, sc);
      m4.compose(pos, qq, V(0.4 + 0.6 * k, sc.y * k * 1.3, 0.4 + 0.6 * k));
      millet.setMatrixAt(i, m4);
    });
    millet.instanceMatrix.needsUpdate = true;
  };

  // trees: on every third pit (they grew in the pits) plus a wider forest around the plot
  const trunkGeo = new THREE.CylinderGeometry(0.07, 0.12, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const treeSpots: { p: THREE.Vector3; h: number; w: number; plot: boolean; col: THREE.Color }[] = [];
  const greens = ['#3f8f3a', '#4fa846', '#2f7a3a', '#6ab84a'];
  for (let i = 0; i < NPITS; i++) if ((i * 7) % 3 === 0) treeSpots.push({ p: pitPos(i).add(FIELD), h: 2.4 + R() * 2.6, w: 1.0 + R() * 0.8, plot: true, col: new THREE.Color(greens[i % 4]) });
  for (let i = 0; i < 120; i++) {
    const x = (R() - 0.5) * 34;
    const z = 4 - R() * 34;
    if (x > 6.5 && z > -13) continue; // keep the neighbour's plot (right, front) bare
    if (Math.abs(x) < 5.9 && z < 1.5 && z > -12.5) continue; // the plot's trees come from the pits
    treeSpots.push({ p: V(x, 0, z).add(FIELD), h: 2.6 + R() * 3.4, w: 1.1 + R() * 1.0, plot: false, col: new THREE.Color(greens[i % 4]) });
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, flat('#6a4a30'), treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, flat('#ffffff', 0.85), treeSpots.length);
  treeSpots.forEach((s, i) => crowns.setColorAt(i, s.col));
  trunks.castShadow = crowns.castShadow = true;
  trunks.frustumCulled = crowns.frustumCulled = false;
  trunks.receiveShadow = crowns.receiveShadow = true;
  root.add(trunks, crowns);
  const setTrees = (plot: number, forest: number) => {
    let n = 0;
    treeSpots.forEach((s) => {
      const k = s.plot ? plot : forest;
      if (k <= 0.001) return;
      const h = s.h * k;
      m4.compose(s.p, q.identity(), V(1 + 1.5 * k, h * 0.6, 1 + 1.5 * k));
      trunks.setMatrixAt(n, m4);
      const w = s.w * Math.max(0.18, k);
      m4.compose(V(s.p.x, h * 0.6 + w * 0.6, s.p.z), q.identity(), V(w, w * 0.85, w));
      crowns.setMatrixAt(n, m4);
      crowns.setColorAt(n, s.col);
      n++;
    });
    trunks.count = crowns.count = n;
    trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  };
  setTrees(0, 0);

  // the neighbour's plot (right): withered stalks on hard ground
  const stalk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.03, 1, 4).translate(0, 0.5, 0), flat('#9a7a4a'), 140);
  for (let i = 0; i < 140; i++) {
    const x = 7.5 + (i % 10) * 1.1 + (R() - 0.5) * 0.3;
    const z = -0.5 - Math.floor(i / 10) * 0.85;
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9));
    m4.compose(V(x, 0, z), q, V(1, 0.5 + R() * 0.5, 1));
    stalk.setMatrixAt(i, m4);
  }
  stalk.castShadow = true;
  stalk.frustumCulled = false;
  root.add(stalk);

  // rain: streaks in a box that follows the camera's aim
  const N = 1400;
  const rp = new Float32Array(N * 6);
  const rainSeed: [number, number, number][] = [];
  for (let i = 0; i < N; i++) rainSeed.push([(R() - 0.5) * 26, R() * 14, (R() - 0.5) * 26]);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#d8ecff', transparent: true, opacity: 0.75 }));
  rain.frustumCulled = false;
  rain.visible = false;
  root.add(rain);
  const setRain = (on: boolean, t: number, c: THREE.Vector3) => {
    rain.visible = on;
    if (!on) return;
    for (let i = 0; i < N; i++) {
      const [x, y0, z] = rainSeed[i];
      const y = (((y0 - t * 16) % 14) + 14) % 14;
      rp.set([c.x + x, y, c.z + z, c.x + x + 0.02, y + 0.45, c.z + z], i * 6);
    }
    rg.attributes.position.needsUpdate = true;
  };

  const ft = flowTex();
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  const runoff = new THREE.Mesh(new THREE.PlaneGeometry(14, 13).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, color: '#ffffff', emissive: '#3a88c8', emissiveIntensity: 0.25, transparent: true, depthWrite: false, roughness: 0.2 }));
  runoff.visible = false;
  root.add(runoff);
  const setRunoff = (k: number, t: number, at: THREE.Vector3) => {
    runoff.visible = k > 0.001;
    runoff.position.set(at.x, 0.03, at.z);
    (runoff.material as THREE.MeshStandardMaterial).opacity = Math.min(1, k);
    ft.offset.set(-t * 0.6, 0);
  };

  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex(), transparent: true, depthWrite: false, fog: false, color: '#ffffff' }));
  sun.scale.setScalar(26);
  sun.position.copy(SUN_DIR).multiplyScalar(160).add(V(0, 0, -20));
  sun.renderOrder = -1;
  root.add(sun);

  // ================================================================ the village (waiting under the acacia; the hungry evening)
  const vil = new THREE.Group();
  vil.position.copy(VIL);
  root.add(vil);
  const vt = crackTex(9, '#c4895a', '#80502e', 0.6);
  vt.wrapS = vt.wrapT = THREE.RepeatWrapping;
  vt.repeat.set(10, 10);
  const vg = new THREE.PlaneGeometry(80, 80);
  vg.rotateX(-Math.PI / 2);
  mesh(vg, new THREE.MeshStandardMaterial({ map: vt, roughness: 1 }), vil, 0, 0.005, -10, false);
  for (const [x, z, r] of [[-4, -4, 1.6], [3.5, -6, 1.8], [-1, -9, 1.4], [7, -11, 1.5], [-8, -10, 1.7]]) hut(vil, x, z, r, flat('#b06a48'), flat('#cfa850'));
  acacia(vil, 1.5, -1.5, flat('#5a4232'), flat('#5f8a3a'));
  // an empty clay pot and a cold cooking spot by the front hut
  const pot = new THREE.SphereGeometry(0.32, 16, 10);
  pot.scale(1, 0.9, 1);
  mesh(pot, flat('#a0522d', 0.7), vil, -2.2, 0.3, -1.6);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12), flat('#a0522d', 0.7), vil, -2.2, 0.62, -1.6);
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.14, 8, 6), flat('#6a6a6a'), vil, -3.1 + Math.cos(i * 2.1) * 0.25, 0.08, -0.9 + Math.sin(i * 2.1) * 0.25);
  // a patch of dead millet in front
  const vstalk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.03, 1, 4).translate(0, 0.5, 0), flat('#a8864e'), 80);
  for (let i = 0; i < 80; i++) {
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 1.2, 0, (R() - 0.5) * 1.2));
    m4.compose(V(VIL.x + 2.2 + (i % 10) * 0.35, 0, 2.6 - Math.floor(i / 10) * 0.4), q, V(1, 0.6 + R() * 0.5, 1));
    vstalk.setMatrixAt(i, m4);
  }
  vstalk.frustumCulled = false;
  root.add(vstalk);
  deadTree(vil, -11, -16, 1.4, bark);
  const vLamp = new THREE.PointLight('#ffb070', 0, 9, 2); // a small fire's glow for the evening
  vLamp.position.set(-3.1, 0.5, -0.9);
  vil.add(vLamp);

  // ================================================================ the soil cross-section (flat, unlit)
  const sect = buildSection(root);

  return {
    hookPit, hookDust, pits, dung, water, millet, trunks, crowns, rain, runoff, sun, lamps: [vLamp], sect,
    setPits: (n: number, d: number, w: number) => {
      pits.count = lips.count = Math.round(n);
      dung.count = Math.round(d);
      water.count = w > 0.001 ? Math.round(n) : 0;
      if (water.count) {
        for (let i = 0; i < NPITS; i++) {
          const p = pitPos(i).add(FIELD);
          m4.compose(V(p.x, 0.03 + 0.11 * w, p.z), q.identity(), V(0.3 + 0.7 * w, 1, 0.3 + 0.7 * w));
          water.setMatrixAt(i, m4);
        }
        water.instanceMatrix.needsUpdate = true;
      }
    },
    setMillet, setTrees, setRain, setRunoff,
  };
}

// the cross-section: a slab of soil seen from the front, a bowl in its top, dung at the bottom of the bowl,
// termite tunnels down to the deep soil, water following them, a seed that becomes a tree
const BOWL_RX = 1.15;
const BOWL_RY = 0.62;
function buildSection(root: THREE.Object3D): Section {
  const g = new THREE.Group();
  g.position.copy(SECT);
  root.add(g);
  // the sky behind
  const skyTex = canvasTexture(64, 512, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#3d8fd8');
    gr.addColorStop(1, '#cfeaf6');
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 512);
  });
  const skyP = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), basic('#ffffff', { map: skyTex }));
  skyP.position.set(0, 13, -3);
  g.add(skyP);
  // the soil: 16 m wide, from 0.6 above the surface to 8 m down; the bowl cut out of the top
  const PXM = 100;
  const Wm = 16;
  const Hm = 8.6;
  const top = 0.6;
  const soil = canvasTexture(Wm * PXM, Hm * PXM, (c) => {
    const r = rng(42);
    const X = (x: number) => (x + Wm / 2) * PXM;
    const Y = (y: number) => (top - y) * PXM;
    const gr = c.createLinearGradient(0, Y(0), 0, Y(-8));
    gr.addColorStop(0, '#b97a4a');
    gr.addColorStop(0.5, '#9a6038');
    gr.addColorStop(1, '#6e4228');
    c.fillStyle = gr;
    c.fillRect(0, Y(0), Wm * PXM, 8 * PXM);
    // the hard crust on top
    c.fillStyle = '#7e4c2c';
    c.fillRect(0, Y(0), Wm * PXM, 0.32 * PXM);
    c.strokeStyle = '#4e2c18';
    c.lineWidth = 5;
    for (let x = -8; x < 8; x += 0.5 + r() * 0.6) {
      c.beginPath();
      c.moveTo(X(x), Y(0));
      c.lineTo(X(x + (r() - 0.5) * 0.2), Y(-0.3));
      c.stroke();
    }
    // pebbles
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(230,190,140,0.5)' : 'rgba(60,35,20,0.35)';
      c.beginPath();
      c.ellipse(r() * Wm * PXM, Y(-0.4) + r() * 7.6 * PXM, 4 + r() * 10, 3 + r() * 7, r() * 3, 0, Math.PI * 2);
      c.fill();
    }
    // the dug earth piled in a lip on both sides of the bowl
    c.fillStyle = '#c98a55';
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.ellipse(X(sx * (BOWL_RX + 0.35)), Y(0), 0.5 * PXM, 0.2 * PXM, 0, Math.PI, 0);
      c.fill();
    }
    // the bowl: cut out
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.ellipse(X(0), Y(0), BOWL_RX * PXM, BOWL_RY * PXM, 0, 0, Math.PI);
    c.fill();
    c.globalCompositeOperation = 'source-over';
    // the bowl's dark rim line
    c.strokeStyle = '#3e2414';
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(X(0), Y(0), BOWL_RX * PXM, BOWL_RY * PXM, 0, 0, Math.PI);
    c.stroke();
    // the surface line
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(0, Y(0));
    c.lineTo(X(-BOWL_RX), Y(0));
    c.moveTo(X(BOWL_RX), Y(0));
    c.lineTo(Wm * PXM, Y(0));
    c.stroke();
  });
  const soilP = new THREE.Mesh(new THREE.PlaneGeometry(Wm, Hm), basic('#ffffff', { map: soil, transparent: true }));
  soilP.position.set(0, top - Hm / 2, 0);
  g.add(soilP);

  // the bowl's water: a half-ellipse segment filled to a level
  const waterMat = basic('#3aa6e8', { transparent: true, opacity: 0.85 });
  const waterM = new THREE.Mesh(new THREE.BufferGeometry(), waterMat);
  waterM.position.z = 0.04;
  g.add(waterM);
  let lastLevel = -1;
  const setWater = (k: number) => {
    k = Math.max(0, Math.min(1, k));
    if (Math.abs(k - lastLevel) < 0.004) return;
    lastLevel = k;
    waterM.visible = k > 0.01;
    if (!waterM.visible) return;
    const yl = -BOWL_RY + k * (BOWL_RY - 0.02); // the water line
    const sh = new THREE.Shape();
    const a0 = Math.asin(Math.min(1, -yl / BOWL_RY)); // angle below the horizontal where the line meets the bowl
    const xs = BOWL_RX * Math.cos(a0);
    sh.moveTo(-xs, yl);
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / 30; // from the left meeting point, down round the bottom, to the right
      sh.lineTo(BOWL_RX * Math.cos(a), -BOWL_RY * Math.sin(a));
    }
    sh.lineTo(xs, yl);
    waterM.geometry.dispose();
    waterM.geometry = new THREE.ShapeGeometry(sh);
  };
  setWater(0);

  // dung at the bottom of the bowl
  const dungM = basic('#4a2c18');
  for (const [x, y, r] of [[-0.55, -0.42, 0.17], [-0.2, -0.53, 0.2], [0.18, -0.52, 0.19], [0.52, -0.43, 0.16], [0.0, -0.36, 0.15]]) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 16), dungM);
    d.scale.set(1.25, 0.8, 1);
    d.position.set(x, y, 0.02);
    g.add(d);
  }
  // the seed hidden in the dung
  const seed = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), basic('#f2dc9a'));
  seed.scale.set(1.4, 0.9, 1);
  seed.position.set(0.12, -0.45, 0.05);
  g.add(seed);

  // tunnels: wiggly paths from the bowl's bottom down
  const r = rng(7);
  const tunnelPath: THREE.CatmullRomCurve3[] = [];
  for (const [x0, xEnd, depth] of [[-0.6, -1.7, -6.2], [-0.2, -0.4, -7.2], [0.25, 0.9, -6.6], [0.6, 2.0, -5.6]]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      pts.push(V(x0 + (xEnd - x0) * u + (i > 0 ? (r() - 0.5) * 0.5 : 0), -0.5 + (depth + 0.5) * u, 0.015));
    }
    tunnelPath.push(new THREE.CatmullRomCurve3(pts));
  }
  const tunnelMat = basic('#3a2010');
  const wetMat = basic('#4ab4f0');
  const tunnels = tunnelPath.map((p) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(p, 120, 0.075, 6, false), tunnelMat);
    m.geometry.setDrawRange(0, 0);
    g.add(m);
    return m;
  });
  const wetTunnels = tunnelPath.map((p) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(p, 120, 0.05, 6, false), wetMat);
    m.position.z = 0.03;
    m.geometry.setDrawRange(0, 0);
    g.add(m);
    return m;
  });
  // the deep soil getting wet
  const wetTex = canvasTexture(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(70,150,220,0.55)');
    gr.addColorStop(1, 'rgba(70,150,220,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 256, 256);
  });
  const wet = new THREE.Sprite(new THREE.SpriteMaterial({ map: wetTex, transparent: true, depthWrite: false }));
  wet.position.set(0, -3.4, 0.01);
  wet.visible = false;
  g.add(wet);
  // termites: a dark body, a head, little legs drawn into one texture
  const termTex = canvasTexture(128, 64, (c) => {
    c.strokeStyle = '#1a0e08';
    c.lineWidth = 4;
    for (const x of [44, 64, 84]) {
      c.beginPath();
      c.moveTo(x, 12);
      c.lineTo(x + 6, 52);
      c.stroke();
    }
    c.fillStyle = '#f0e0c0';
    c.beginPath();
    c.ellipse(60, 32, 40, 16, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#1a0e08';
    c.stroke();
    c.fillStyle = '#c8783a';
    c.beginPath();
    c.ellipse(104, 32, 14, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  const termites = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), basic('#ffffff', { map: termTex, transparent: true }));
    m.position.z = 0.06;
    m.visible = false;
    g.add(m);
    return m;
  });
  // rain drops above the bowl
  const RN = 160;
  const rdp = new Float32Array(RN * 6);
  const rdg = new THREE.BufferGeometry();
  rdg.setAttribute('position', new THREE.BufferAttribute(rdp, 3));
  const rainDrops = new THREE.LineSegments(rdg, new THREE.LineBasicMaterial({ color: '#2a7ac8' }));
  rainDrops.frustumCulled = false;
  rainDrops.visible = false;
  g.add(rainDrops);
  (rainDrops as unknown as { seedXY: [number, number][] }).seedXY = Array.from({ length: RN }, () => [(r() - 0.5) * 8, r() * 6]);

  // the sprout, its roots and the tree
  const stem = new THREE.Mesh(new THREE.BufferGeometry(), basic('#3f9a3a'));
  stem.position.z = 0.07;
  const leaves = [-1, 1].map((sx) => {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), basic('#5fc04a'));
    l.scale.set(1.6, 0.7, 1);
    l.rotation.z = sx * 0.5;
    l.position.z = 0.08;
    g.add(l);
    return l;
  });
  const root2 = new THREE.Mesh(new THREE.TubeGeometry(tunnelPath[2], 120, 0.03, 5, false), basic('#f4e4c4'));
  root2.position.z = 0.05;
  root2.geometry.setDrawRange(0, 0);
  const root3 = new THREE.Mesh(new THREE.TubeGeometry(tunnelPath[1], 120, 0.03, 5, false), basic('#f4e4c4'));
  root3.position.z = 0.05;
  root3.geometry.setDrawRange(0, 0);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), basic('#7a4e2c'));
  const crown = new THREE.Mesh(new THREE.CircleGeometry(1, 24), basic('#3f9a3a'));
  const crown2 = new THREE.Mesh(new THREE.CircleGeometry(1, 24), basic('#5fbf4a'));
  trunk.position.z = 0.06;
  crown.position.z = 0.07;
  crown2.position.z = 0.075;
  g.add(stem, root2, root3, trunk, crown, crown2);
  const sprout = (k: number, roots: number, tree: number) => {
    const h = 0.15 + 1.1 * k;
    stem.visible = k > 0.001 && tree < 0.05;
    leaves.forEach((l, i) => {
      l.visible = stem.visible && k > 0.3;
      l.position.set(0.12 + (i ? 0.17 : -0.17), -0.45 + h * 0.9, 0.08);
      l.scale.set(1.6 * Math.min(1, k * 1.5), 0.7 * Math.min(1, k * 1.5), 1);
    });
    if (stem.visible) {
      stem.geometry.dispose();
      stem.geometry = new THREE.BoxGeometry(0.06, h, 0.02);
      stem.position.set(0.12, -0.45 + h / 2, 0.07);
    }
    const n = Math.floor(roots * 120 * 6 * 5);
    root2.geometry.setDrawRange(0, n);
    root3.geometry.setDrawRange(0, Math.floor(n * 0.8));
    trunk.visible = crown.visible = crown2.visible = tree > 0.001;
    if (tree > 0.001) {
      const th = 0.3 + 3.2 * tree;
      trunk.scale.set(0.12 + 0.28 * tree, th, 1);
      trunk.position.set(0.12, -0.45 + th / 2, 0.06);
      const cr = 0.3 + 1.7 * tree;
      crown.scale.setScalar(cr);
      crown.position.set(0.12, -0.45 + th + cr * 0.55, 0.07);
      crown2.scale.setScalar(cr * 0.62);
      crown2.position.set(0.12 - cr * 0.3, -0.45 + th + cr * 0.75, 0.075);
    }
  };
  sprout(0, 0, 0);
  return { water: setWater, rainDrops, termites, tunnels, wetTunnels, wet, seed, sprout, tunnelPath };
}

export { planeUVs };
