// "Rassi Kaat Do": the sets. The fair hall with the lift tower (x 0), an old warehouse hoist (x 60), a street of short
// buildings (x 120), the inventor's empty shop (x -60), a modern city at dusk (x 260). Units metres, y up, front faces +z.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(1854);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SUN_DIR = V(-0.4, 0.8, 0.45).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.2, 0.35, -0.9).normalize();

export const FAIR = V(0, 0, 0);
export const TOWER = V(0, 0, -2); // the lift tower's centre at the floor
export const TOP_Y = 9.2; // how high the platform hangs for the cut (about three floors)
export const WARE = V(60, 0, 0);
export const STREET = V(120, 0, 0);
export const SHOP = V(-60, 0, 0);
export const CITY = V(260, 0, 0);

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

/** Glass panes in iron frames, lit from outside: the fair hall's walls. */
function glassTex() {
  return canvasTexture(512, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#bfe4f6');
    g.addColorStop(1, '#8cc2e0');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = '#2d3a4a';
    c.lineWidth = 12;
    for (let x = 0; x <= 512; x += 128) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 512);
      c.stroke();
    }
    for (let y = 0; y <= 512; y += 170) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(512, y);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = 0; x < 512; x += 128) c.fillRect(x + 20, 20, 18, 120);
  }, [6, 2]);
}

/** Lit windows on a tower, for the city at dusk. */
function towerTex(seed: number) {
  const r = rng(seed);
  return canvasTexture(256, 1024, (c) => {
    c.fillStyle = '#2a3150';
    c.fillRect(0, 0, 256, 1024);
    for (let y = 8; y < 1024; y += 28)
      for (let x = 10; x < 256; x += 30) {
        c.fillStyle = r() < 0.55 ? (r() < 0.5 ? '#ffd27a' : '#ffe9b8') : '#3d4770';
        c.fillRect(x, y, 18, 16);
      }
  });
}

export interface World {
  platform: THREE.Group; // the fair lift's platform (moves in y)
  rope: THREE.Mesh; // from the top beam to the platform (scaled to length; hidden once cut)
  ropeStub: THREE.Mesh; // the cut end left hanging from the beam
  spring: THREE.Mesh; // the bent steel strip on top of the platform (rebuilt by setSpring)
  dogs: THREE.Mesh[]; // the two iron teeth at its ends
  wPlatform: THREE.Group; // the warehouse platform (falls)
  wRope: THREE.Mesh;
  puff: THREE.Sprite; // a dust puff where the warehouse platform lands
  cityLift: THREE.Mesh; // the glass lift climbing the tallest tower
  lamps: THREE.PointLight[]; // the warehouse and shop lamps
  setSpring(k: number): void; // 0 bent (rope pulling), 1 straight (rope cut, teeth in the rails)
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const iron = flat('#2e3440', 0.5, 0.6);
  const wood = paint('wood', { base: '#8a5a32', seed: 3, grime: 0 });
  const woodDark = paint('wood', { base: '#5e3a20', seed: 4, grime: 0 });

  // ================================================================ the fair hall
  const fair = new THREE.Group();
  root.add(fair);
  const fl = new THREE.PlaneGeometry(40, 30);
  planeUVs(fl, 40, 30);
  fl.rotateX(-Math.PI / 2);
  mesh(fl, paint('wood', { base: '#b5875a', seed: 11, grime: 0.1 }), fair, 0, 0, 2, false);
  const glass = new THREE.MeshStandardMaterial({ map: glassTex(), emissive: '#9fd0ee', emissiveIntensity: 0.35, roughness: 0.3 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), glass);
  back.position.set(0, 8, -9);
  fair.add(back);
  for (const x of [-20, 20]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), glass);
    side.position.set(x, 8, 4);
    side.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    fair.add(side);
  }
  for (let x = -18; x <= 18; x += 6) mesh(new THREE.CylinderGeometry(0.18, 0.22, 16, 10), flat('#3a5f8f', 0.5, 0.5), fair, x, 8, -8.6);
  // bunting
  const cols = ['#f2b33c', '#3f8fd0', '#2fa58a', '#f06a8a', '#8a5ad0'];
  for (let i = 0; i < 26; i++) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 3), flat(cols[i % 5], 0.8));
    t.rotation.x = Math.PI;
    t.position.set(-13 + i * 1.04, 12.2 - 0.6 * Math.sin((i / 25) * Math.PI), -6);
    fair.add(t);
  }
  // other exhibits: a steam engine-ish block, flags, stalls
  box(2.4, 1.6, 1.6, flat('#3f6f5a', 0.5, 0.4), fair, -7, 0.8, -4);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 3, 12), flat('#2e3440', 0.4, 0.7), fair, -7, 3.1, -4);
  box(2.0, 1.1, 1.2, flat('#c9772f', 0.7), fair, 6.5, 0.55, -4.5);
  box(2.4, 0.15, 1.5, flat('#f4eee0', 0.8), fair, 6.5, 2.4, -4.5);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshStandardMaterial({ map: signTex(['SURAKSHIT LIFT'], '#1f3e6e', '#ffe08a', 1024, 200) }));
  banner.position.set(0, 15.0, -2.6);
  fair.add(banner);

  // the lift tower: two posts with saw-tooth rails on their inner faces, a top beam with a pulley
  const tower = new THREE.Group();
  tower.position.copy(TOWER);
  fair.add(tower);
  const H = 14;
  for (const sx of [-1, 1]) {
    box(0.32, H, 0.32, wood, tower, sx * 1.25, H / 2, 0);
    // the teeth: small wedges every 0.25 m on the inner face
    const tooth = new THREE.BoxGeometry(0.08, 0.12, 0.2);
    const teeth = new THREE.InstancedMesh(tooth, iron, 54);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 54; i++) {
      m4.makeRotationZ(sx * 0.5);
      m4.setPosition(sx * 1.06, 0.4 + i * 0.25, 0);
      teeth.setMatrixAt(i, m4);
    }
    teeth.castShadow = true;
    tower.add(teeth);
    box(0.05, H - 0.4, 0.22, iron, tower, sx * 1.08, H / 2, 0);
  }
  box(3.0, 0.4, 0.5, wood, tower, 0, H + 0.2, 0);
  const pulley = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 20), iron, tower, 0, H - 0.2, 0.32);
  pulley.rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const brace = box(0.14, 4.4, 0.14, woodDark, tower, sx * 2.2, 2.0, 0.0);
    brace.rotation.z = sx * 0.45;
  }

  // the platform: boards, a little rail, two barrels; the spring and its teeth on top
  const platform = new THREE.Group();
  platform.position.set(TOWER.x, 0.6, TOWER.z);
  fair.add(platform);
  box(2.0, 0.16, 1.5, wood, platform, 0, 0, 0);
  for (const sx of [-1, 1]) box(0.08, 0.9, 0.08, woodDark, platform, sx * 0.9, 0.5, 0.6);
  box(1.9, 0.07, 0.07, woodDark, platform, 0, 0.92, 0.6);
  for (const [x, z] of [[-0.55, -0.35], [0.6, -0.4]]) mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.65, 14), paint('wood', { base: '#9b6a3a', seed: 5 }), platform, x, 0.4, z);
  // a frame over the platform the spring hangs from
  for (const sx of [-1, 1]) box(0.1, 1.9, 0.1, iron, platform, sx * 0.85, 1.0, -0.65);
  const springMat = flat('#5d6878', 0.35, 0.8);
  const spring = new THREE.Mesh(new THREE.BufferGeometry(), springMat);
  spring.castShadow = true;
  platform.add(spring);
  const dogs = [-1, 1].map((sx) => mesh(new THREE.BoxGeometry(0.2, 0.12, 0.16), flat('#8a929e', 0.3, 0.9), platform, sx * 0.9, 1.95, -0.65));
  const setSpring = (k: number) => {
    // a wagon spring: bowed up in the middle while the rope pulls it, straight once it lets go
    const bow = 0.42 * (1 - k);
    const half = 0.86 + 0.16 * k;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = -half + 2 * half * u;
      pts.push(V(x, 1.95 + bow * Math.sin(u * Math.PI) - 0.05 * k * Math.sin(u * Math.PI), -0.65));
    }
    spring.geometry.dispose();
    spring.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 8, false);
    spring.scale.set(1, 1, 2.2);
    spring.position.z = 0.65 * 1.2; // compensate the z scale
    dogs.forEach((d, i) => d.position.set((i ? 1 : -1) * (half + 0.06), 1.95, -0.65));
  };
  setSpring(0);
  // the rope: a unit-length cylinder scaled each frame from the beam down to the spring's middle
  const ropeMat = flat('#c9a46a', 0.9);
  const rope = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), ropeMat, fair, TOWER.x, 5, TOWER.z);
  const ropeStub = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), ropeMat, fair, TOWER.x, H - 0.7, TOWER.z + 0.0);
  ropeStub.visible = false;

  // ================================================================ the old warehouse hoist (dim)
  const wh = new THREE.Group();
  wh.position.copy(WARE);
  root.add(wh);
  const wfl = new THREE.PlaneGeometry(24, 16);
  planeUVs(wfl, 24, 16);
  wfl.rotateX(-Math.PI / 2);
  mesh(wfl, paint('wood', { base: '#7a5838', seed: 21, grime: 0.3 }), wh, 0, 0, 0, false);
  const brick = paint('brick', { base: '#8a5a4a', seed: 22, grime: 0.3 });
  box(24, 12, 0.4, brick, wh, 0, 6, -4);
  for (const sx of [-1, 1]) box(0.3, 10, 0.3, woodDark, wh, sx * 1.1, 5, -2);
  box(2.6, 0.3, 0.4, woodDark, wh, 0, 10.1, -2);
  const wPlatform = new THREE.Group();
  wPlatform.position.set(0, 6, -2);
  wh.add(wPlatform);
  box(1.8, 0.14, 1.3, woodDark, wPlatform, 0, 0, 0);
  for (const [x, z] of [[-0.45, -0.2], [0.4, 0.1]]) box(0.6, 0.6, 0.6, paint('wood', { base: '#b08050', seed: 23 }), wPlatform, x, 0.37, z);
  const wRope = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), ropeMat, wh, 0, 8, -2);
  const puffTex = canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 140, 10, 128, 140, 120);
    g.addColorStop(0, 'rgba(230,210,180,0.95)');
    g.addColorStop(1, 'rgba(230,210,180,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
  puff.visible = false;
  wh.add(puff);
  puff.position.set(0, 0.6, -1.6);
  const wLamp = new THREE.PointLight('#ffcf8a', 0, 14, 2);
  wLamp.position.set(-2.5, 5, 0);
  wh.add(wLamp);
  const wsign = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.8), new THREE.MeshStandardMaterial({ map: signTex(['GODAAM'], '#3a2a1a', '#f2d08a', 1024, 260) }));
  wsign.position.set(-4, 7.5, -3.78);
  wh.add(wsign);

  // ================================================================ a street of short buildings, outside stairs
  const st = new THREE.Group();
  st.position.copy(STREET);
  root.add(st);
  const cob = new THREE.PlaneGeometry(60, 30);
  planeUVs(cob, 60, 30);
  cob.rotateX(-Math.PI / 2);
  mesh(cob, paint('cobbles', { seed: 31, grime: 0 }), st, 0, 0.01, 4, false);
  const facades = ['#d9a066', '#8fb6d6', '#e7c56a', '#a3c98a', '#d68f8f', '#b4a0d8'];
  for (let i = 0; i < 6; i++) {
    const h = 9 + (i % 3) * 1.6;
    box(4.2, h, 4, paint('plaster', { base: facades[i], seed: 32 + i, grime: 0.15 }), st, -10.5 + i * 4.3, h / 2, -4);
    for (let f = 0; f < Math.floor(h / 2.2); f++)
      for (const dx of [-1.1, 1.1]) box(0.9, 1.2, 0.1, flat('#2c3a52', 0.4), st, -10.5 + i * 4.3 + dx, 1.6 + f * 2.2, -1.95);
  }
  // an outside staircase climbing one facade
  for (let i = 0; i < 18; i++) box(1.0, 0.12, 0.5, woodDark, st, -2.0 + 0.0, 0.25 + i * 0.42, -1.6 + 0.0 - 0 * i);
  for (let i = 0; i < 18; i++) box(1.0, 0.42, 0.06, woodDark, st, -2.0, 0.05 + i * 0.42, -1.85);

  // ================================================================ the inventor's shop (warm, empty)
  const sh = new THREE.Group();
  sh.position.copy(SHOP);
  root.add(sh);
  const sfl = new THREE.PlaneGeometry(16, 12);
  planeUVs(sfl, 16, 12);
  sfl.rotateX(-Math.PI / 2);
  mesh(sfl, paint('wood', { base: '#9a6a40', seed: 41 }), sh, 0, 0, 0, false);
  box(16, 6, 0.3, paint('plaster', { base: '#e8c98f', seed: 42, grime: 0.1 }), sh, 0, 3, -4);
  // a window to the street with laughing people outside: a bright pane
  box(3.2, 2.2, 0.1, new THREE.MeshStandardMaterial({ color: '#a8d6f0', emissive: '#9fd0ee', emissiveIntensity: 0.4 }), sh, 3.5, 2.4, -3.8);
  box(3.4, 0.12, 0.3, woodDark, sh, 3.5, 1.25, -3.7);
  // a small model of the lift on the counter
  box(3.0, 1.0, 1.0, woodDark, sh, -1.0, 0.5, -2.2);
  for (const sx of [-1, 1]) box(0.08, 1.4, 0.08, wood, sh, -1.0 + sx * 0.35, 1.7, -2.2);
  box(0.8, 0.06, 0.08, wood, sh, -1.0, 2.4, -2.2);
  box(0.55, 0.05, 0.4, wood, sh, -1.0, 1.5, -2.2);
  const shopSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.8), new THREE.MeshStandardMaterial({ map: signTex(['SURAKSHIT LIFT', 'SIRF $300'], '#f6e7c0', '#7a2e1e', 1024, 300) }));
  shopSign.position.set(-1.0, 4.4, -3.84);
  sh.add(shopSign);
  const sLamp = new THREE.PointLight('#ffcf8a', 0, 10, 2);
  sLamp.position.set(-1, 4, -0.5);
  sh.add(sLamp);

  // ================================================================ the city at dusk
  const city = new THREE.Group();
  city.position.copy(CITY);
  root.add(city);
  const cfl = new THREE.PlaneGeometry(200, 200);
  cfl.rotateX(-Math.PI / 2);
  mesh(cfl, flat('#3a3f58', 0.9), city, 0, 0, 0, false);
  let tallest: THREE.Mesh | null = null;
  const towers: [number, number, number, number][] = [[0, -12, 7, 120], [-14, -20, 8, 80], [13, -18, 7, 95], [-24, -40, 10, 60], [26, -36, 9, 70], [-6, -50, 9, 110], [8, -60, 12, 85]];
  towers.forEach(([x, z, w, h], i) => {
    const tex = towerTex(i + 3);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, Math.max(1, Math.round(h / 40)));
    const m = mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.7, roughness: 0.5 }), city, x, h / 2, z); // v0: boxUVs in metres made the windows vanish
    if (i === 0) tallest = m;
  });
  void tallest;
  const cityLift = mesh(new THREE.BoxGeometry(3.2, 4.4, 0.8), new THREE.MeshStandardMaterial({ color: '#cfeaff', emissive: '#bfe6ff', emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }), city, 0, 3, -8.3);
  box(0.3, 120, 0.3, iron, city, -0.95, 60, -8.4);
  box(0.3, 120, 0.3, iron, city, 0.95, 60, -8.4);

  return { platform, rope, ropeStub, spring, dogs, wPlatform, wRope, puff, cityLift, lamps: [wLamp, sLamp], setSpring };
}
