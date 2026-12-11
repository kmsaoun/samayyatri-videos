// en03 "The kid who forgot his drink outside" (the Popsicle, 1905-1925). No Blender.
// Timings come from the voice: times.js (line starts/ends and one-word captions), written by assemble_pop.py.
import {makeLook} from '/cartoon/look.js';
import {LINES, WORDS, END} from '/scene/times.js';

const L = makeLook({bg: '#121a3a', fog: '#1b2550', fogDensity: 0.035, exposure: 1.0, focus: 2.2, blur: 6.5,
                    bloom: [0.32, 0.5, 0.9], seed: 23});
const {THREE, scene, camera, renderer, rnd, tex, line, brush, shade, paint, add, box, INK, mix, smooth, at, ease} = L;

const FONT = '900 {S}px "Arial Rounded MT Bold", "Nunito", "Arial Black", "Segoe UI Black", "DejaVu Sans", sans-serif';
const font = s => FONT.replace('{S}', s);
const signTex = (w, h, bg, fg, lines, size, border = true, extra) => tex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); brush(g, w, h, shade(bg, 0.06), 30, 50, 0.3);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    let s = size; g.font = font(s);
    while (g.measureText(t).width > w * 0.88 && s > 10) { s -= 4; g.font = font(s); }
    g.fillText(t, w / 2, h * (i + 0.5) / lines.length + 4);
  });
  if (extra) extra(g, w, h);
  if (border) { line(g, 8, 8, w - 8, 8, 9); line(g, w - 8, 8, w - 8, h - 8, 10); line(g, w - 8, h - 8, 8, h - 8, 10); line(g, 8, h - 8, 8, 8, 9); }
});
const wood = (base, planks = 4, vertical = false) => tex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const p = h / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = shade(base, (rnd() - 0.5) * 0.09);
    if (vertical) g.fillRect(i * p, 0, p, h); else g.fillRect(0, i * p, w, p);
    for (let k = 0; k < 4; k++) {
      const y = i * p + 10 + rnd() * (p - 20);
      if (vertical) line(g, y, rnd() * 60, y + (rnd() - 0.5) * 12, h - rnd() * 60, 2, 'rgba(67,41,28,0.4)');
      else line(g, rnd() * 60, y, w - rnd() * 60, y + (rnd() - 0.5) * 12, 2, 'rgba(67,41,28,0.4)');
    }
    if (vertical) line(g, i * p, 0, i * p, h, 5); else line(g, 0, i * p, w, i * p, 5);
  }
});

// ---------------------------------------------------------------- materials
const M = {
  porchFloor: paint({map: wood('#8a6a4c', 6, true)}),
  clap: paint({map: tex(1024, 1024, (g, w, h) => {                   // house clapboard, pale blue-grey
    const n = 14, p = h / n;
    for (let i = 0; i < n; i++) { g.fillStyle = shade('#7f93ad', (rnd() - 0.5) * 0.05); g.fillRect(0, i * p, w, p); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, i * p + p - 9, w, 9); line(g, 0, i * p, w, i * p, 4); }
  }, [2, 1])}),
  trim: paint({color: '#e8e1d0'}), door: paint({map: wood('#5a3f2e', 3, true)}),
  table: paint({map: wood('#9a6a40')}), dark: paint({color: '#2a1d16'}),
  glass: paint({color: '#cfe6ee', roughness: 0.2}), soda: paint({color: '#ff8a2a', roughness: 0.4}),
  stick: paint({color: '#e9cf98', roughness: 0.8}), ice: paint({color: '#ffad66', roughness: 0.25}),
  windowLit: new THREE.MeshBasicMaterial({color: '#ffcf86', toneMapped: false}),
  bulb: new THREE.MeshBasicMaterial({color: '#ffe2a8', toneMapped: false}),
  kitWall: paint({map: tex(1024, 1024, (g, w, h) => {                 // 1920s kitchen: mint wallpaper with small dots
    g.fillStyle = '#bfe0cf'; g.fillRect(0, 0, w, h); brush(g, w, h, '#a9d2bd', 80, 60, 0.3);
    g.fillStyle = '#e9f4ec'; for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 32; x < w; x += 64) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  }, [2, 1])}),
  kitFloor: paint({map: tex(1024, 1024, (g, w, h) => {
    const n = 8, t = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#3d4a63' : '#efe6d2'; g.fillRect(i * t, j * t, t, t); }
    for (let i = 0; i <= n; i++) { line(g, i * t, 0, i * t, h, 4); line(g, 0, i * t, w, i * t, 4); }
  }, [3, 3])}),
  icebox: paint({map: wood('#b9874f', 3)}), brass: paint({color: '#d9a441', metalness: 0.35, roughness: 0.45}),
  sand: paint({map: tex(1024, 1024, (g, w, h) => { g.fillStyle = '#efd39a'; g.fillRect(0, 0, w, h); brush(g, w, h, '#e2c283', 200, 40, 0.35); brush(g, w, h, '#f7e3b8', 150, 30, 0.3); }, [4, 4])}),
  sea: new THREE.MeshBasicMaterial({map: tex(1024, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#8fd3f0'); grd.addColorStop(0.45, '#bfe7f7'); grd.addColorStop(0.46, '#2f8fbf'); grd.addColorStop(1, '#4fb3d9');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // a painted roller coaster and a big wheel on the far shore
    g.strokeStyle = '#6a4a3a'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(40, 225); for (let x = 40; x < 420; x += 10) g.lineTo(x, 225 - Math.abs(Math.sin(x / 45)) * 90); g.stroke();
    for (let x = 50; x < 420; x += 28) { g.beginPath(); g.moveTo(x, 232); g.lineTo(x, 225 - Math.abs(Math.sin(x / 45)) * 90); g.stroke(); }
    g.beginPath(); g.arc(800, 140, 85, 0, 7); g.stroke();
    for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(800, 140); g.lineTo(800 + Math.cos(a / 12 * 6.28) * 85, 140 + Math.sin(a / 12 * 6.28) * 85); g.stroke(); }
    g.beginPath(); g.moveTo(760, 232); g.lineTo(800, 140); g.lineTo(840, 232); g.stroke();
    g.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) g.fillRect(rnd() * w, 250 + rnd() * 250, 30 + rnd() * 40, 4);
  })}),
  awningA: paint({color: '#2aa7a0'}), awningB: paint({color: '#f6f1e4'}),
  booth: paint({map: wood('#d9a066', 5, true)}),
  suit: paint({color: '#3a3f4b'}),
};
M.windowLit.color.multiplyScalar(1.25); M.bulb.color.multiplyScalar(1.6);
const POPCOL = ['#ff8a2a', '#e8475a', '#58b947', '#8a5cd6', '#f2c23a'];

// skies, swapped per mood
const skyNight = tex(1024, 1024, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0d1640'); grd.addColorStop(1, '#2b4789');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(w * 0.72, h * 0.2, 60, 0, 7); g.fill();
  g.fillStyle = '#1a2a63'; g.beginPath(); g.arc(w * 0.72 + 28, h * 0.2 - 12, 52, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.4 + rnd() * 0.6; g.fillRect(rnd() * w, rnd() * h * 0.7, 3, 3); } g.globalAlpha = 1;
});
const skyMorning = tex(1024, 1024, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#9fc6ee'); grd.addColorStop(1, '#ffd9b5');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(w * 0.25, h * 0.55, 70, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y, s] of [[600, 250, 90], [700, 230, 70], [520, 270, 60]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
});
const skyMat = new THREE.MeshBasicMaterial({map: skyNight});

// ---------------------------------------------------------------- SET 1: the porch, 1905 (x = 0)
add(new THREE.PlaneGeometry(40, 30), skyMat, [0, 6, -14], [0, 0, 0], false);
add(new THREE.PlaneGeometry(8, 6), M.porchFloor, [0, 0, 0.5], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(30, 20), paint({color: '#3c5a3a'}), [0, -0.02, -4], [-Math.PI / 2, 0, 0], false);   // the yard
box(6.4, 3.0, 0.2, M.clap, [0, 1.5, -1.6], 0.01);                           // the house front
box(6.8, 0.25, 1.6, M.trim, [0, 3.05, -1.0], 0.02);                         // the porch roof
for (const x of [-2.4, 2.4]) box(0.14, 3.0, 0.14, M.trim, [x, 1.5, -0.25], 0.02);   // posts
// the lit window (left) and the door (right)
const winX = -1.25;
add(new THREE.PlaneGeometry(1.0, 1.1), M.windowLit, [winX, 1.55, -1.49], [0, 0, 0], false);
box(1.14, 0.08, 0.1, M.trim, [winX, 2.14, -1.45]); box(1.2, 0.1, 0.16, M.trim, [winX, 0.97, -1.43]);
box(0.08, 1.2, 0.1, M.trim, [winX - 0.54, 1.55, -1.45]); box(0.08, 1.2, 0.1, M.trim, [winX + 0.54, 1.55, -1.45]);
box(0.05, 1.1, 0.06, M.trim, [winX, 1.55, -1.45], 0.01); box(1.0, 0.05, 0.06, M.trim, [winX, 1.55, -1.45], 0.01);
const door = box(0.9, 2.0, 0.08, M.door, [1.25, 1.0, -1.46], 0.01);
add(new THREE.SphereGeometry(0.04, 12, 10), M.brass, [1.58, 1.0, -1.38]);
box(1.05, 0.1, 0.12, M.trim, [1.25, 2.04, -1.44]);
// a house number and a little lamp by the door
add(new THREE.PlaneGeometry(0.34, 0.2), paint({map: signTex(256, 160, '#e8e1d0', '#2a1d16', ['No. 7'], 90)}), [0.4, 2.1, -1.48], [0, 0, 0], false);
const porchBulb = add(new THREE.SphereGeometry(0.07, 14, 12), M.bulb, [0.55, 2.55, -1.35], [0, 0, 0], false);
// icicles along the porch roof (they grow during the cold night)
const icicles = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.ConeGeometry(0.03, 0.22 + rnd() * 0.16, 8); g.rotateX(Math.PI);
  const m = add(g, paint({color: '#dff4ff', roughness: 0.2}), [-3.1 + i * 0.41, 2.85, -0.22], [0, 0, 0], false); icicles.push(m);
}
// a rocking chair and a milk can for clutter
box(0.5, 0.06, 0.5, M.table, [-2.0, 0.45, -0.9], 0.02); box(0.5, 0.7, 0.06, M.table, [-2.0, 0.8, -1.15], 0.02);
for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(0.05, 0.45, 0.05, M.table, [-2.0 + dx, 0.22, -0.9 + dz]);
add(new THREE.CylinderGeometry(0.16, 0.18, 0.5, 18), paint({color: '#b8c2c8', metalness: 0.4, roughness: 0.5}), [2.05, 0.25, -1.1]);
// the little table with the drink
const TBL = [0.35, 0, -0.55], TOP = 0.62;
box(0.5, 0.05, 0.4, M.table, [TBL[0], TOP - 0.025, TBL[2]], 0.01);
for (const [dx, dz] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) box(0.04, TOP - 0.05, 0.04, M.table, [TBL[0] + dx, (TOP - 0.05) / 2, TBL[2] + dz]);
const CUP = [TBL[0], TOP, TBL[2] + 0.02];
const cupMat = paint({color: '#cfe6ee', roughness: 0.2});
add(new THREE.CylinderGeometry(0.05, 0.042, 0.13, 24, 1, true), cupMat, [CUP[0], CUP[1] + 0.065, CUP[2]]);
add(new THREE.CircleGeometry(0.042, 24), cupMat, [CUP[0], CUP[1] + 0.002, CUP[2]], [-Math.PI / 2, 0, 0], false);
const sodaMat = paint({color: '#ff8a2a', roughness: 0.4});
const liquid = add(new THREE.CylinderGeometry(0.047, 0.042, 0.105, 24), sodaMat, [CUP[0], CUP[1] + 0.055, CUP[2]]);
const frost = add(new THREE.CylinderGeometry(0.053, 0.045, 0.13, 24, 1, true), paint({color: '#f2fbff', roughness: 0.9, transparent: true, opacity: 0}), [CUP[0], CUP[1] + 0.065, CUP[2]], [0, 0, 0], false);
// the stick, and the frozen pop that comes out on it (hidden until pulled)
const pop = new THREE.Group(); scene.add(pop);
const popStick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.19, 0.005), M.stick); popStick.position.y = 0.06; pop.add(popStick);
const popIce = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.041, 0.104, 24), M.ice); popIce.position.y = 0.0; popIce.visible = false; pop.add(popIce);
popStick.castShadow = popIce.castShadow = true;
const popHome = () => { pop.position.set(CUP[0], CUP[1] + 0.055, CUP[2]); pop.rotation.set(0, 0, 0.12); };
popHome();
// a paper packet of soda powder next to the cup
add(new THREE.BoxGeometry(0.09, 0.012, 0.06), paint({map: signTex(256, 170, '#f4e2b5', '#b0451f', ['SODA', 'POWDER'], 60, false)}), [CUP[0] + 0.13, TOP + 0.006, CUP[2] + 0.04], [0, 0.3, 0]);
const pitcher = null && add(new THREE.CylinderGeometry(0.05, 0.065, 0.2, 20), paint({color: '#e6edf0', roughness: 0.5}), [CUP[0] - 0.19, TOP + 0.1, CUP[2] - 0.14]);

// ---------------------------------------------------------------- SET 2: the kitchen, 1923 (x = 40)
const KX = 40;
add(new THREE.PlaneGeometry(10, 10), M.kitFloor, [KX, 0, 0], [-Math.PI / 2, 0, 0], false);
box(7, 3.2, 0.2, M.kitWall, [KX, 1.6, -1.9], 0.01);
box(0.2, 3.2, 6, M.kitWall, [KX - 2.6, 1.6, 0], 0.01); box(0.2, 3.2, 6, M.kitWall, [KX + 2.6, 1.6, 0], 0.01);
box(7, 0.12, 0.06, M.dark, [KX, 0.06, -1.78]);
// the icebox (left), wooden with brass hinges
box(0.8, 1.4, 0.6, M.icebox, [KX - 1.55, 0.7, -1.45], 0.03);
box(0.66, 0.55, 0.04, M.icebox, [KX - 1.55, 1.05, -1.13], 0.02); box(0.66, 0.45, 0.04, M.icebox, [KX - 1.55, 0.4, -1.13], 0.02);
for (const y of [1.05, 0.4]) box(0.06, 0.12, 0.04, M.brass, [KX - 1.28, y, -1.1], 0.01);
add(new THREE.PlaneGeometry(0.5, 0.16), paint({map: signTex(256, 80, '#7a4f2e', '#f6e3b3', ['ICE'], 60, false)}), [KX - 1.55, 1.36, -1.105], [0, 0, 0], false);
// window with daylight (back wall right)
add(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({map: skyMorning}), [KX + 1.2, 1.7, -1.79], [0, 0, 0], false);
box(1.12, 0.08, 0.1, M.trim, [KX + 1.2, 2.24, -1.76]); box(1.2, 0.08, 0.16, M.trim, [KX + 1.2, 1.16, -1.74]);
box(0.08, 1.1, 0.1, M.trim, [KX + 0.64, 1.7, -1.76]); box(0.08, 1.1, 0.1, M.trim, [KX + 1.76, 1.7, -1.76]); box(0.05, 1.0, 0.06, M.trim, [KX + 1.2, 1.7, -1.76]);
// curtains
for (const s of [-1, 1]) box(0.18, 1.1, 0.03, paint({color: '#f2c14e'}), [KX + 1.2 + s * 0.62, 1.72, -1.7], 0.02);
// the calendar (its year turns 1905 -> 1923)
const YEARS = [1905, 1909, 1913, 1917, 1920, 1923];
const calTex = YEARS.map(y => signTex(256, 320, '#fbf7ee', '#2a1d16', ['' + y], 92, true, (g, w, h) => { g.fillStyle = '#d4543a'; g.fillRect(14, 14, w - 28, 60); }));
const calendar = add(new THREE.PlaneGeometry(0.42, 0.52), paint({map: calTex[0]}), [KX - 0.1, 2.1, -1.79], [0, 0, 0], false);
// shelf with jars
box(1.3, 0.05, 0.25, M.table, [KX - 0.2, 1.55, -1.7]);
for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.07, 0.07, 0.2 + (i % 2) * 0.05, 18), paint({color: ['#4f8a7a', '#e0b84a', '#6f5fa0', '#d7834f', '#4a7fc1'][i]}), [KX - 0.68 + i * 0.24, 1.68, -1.68]);
// the kitchen table with a tray of frozen pops
const KT = [KX + 0.25, 0, -0.55], KTOP = 0.72;
box(1.3, 0.06, 0.75, M.table, [KT[0], KTOP - 0.03, KT[2]], 0.02);
for (const [dx, dz] of [[-0.58, -0.3], [0.58, -0.3], [-0.58, 0.3], [0.58, 0.3]]) box(0.06, KTOP - 0.06, 0.06, M.table, [KT[0] + dx, (KTOP - 0.06) / 2, KT[2] + dz]);
box(0.5, 0.02, 0.3, paint({color: '#c9d2d8', metalness: 0.4, roughness: 0.45}), [KT[0], KTOP + 0.01, KT[2] + 0.05], 0.01);
const smallPop = (col, at, rot = [0, 0, 0]) => {
  const g = new THREE.Group(); g.position.set(...at); g.rotation.set(...rot); scene.add(g);
  const ice = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.022), paint({color: col, roughness: 0.3})); ice.castShadow = true; g.add(ice);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.005), M.stick); st.position.y = -0.08; g.add(st); return g;
};
for (let i = 0; i < 5; i++) smallPop(POPCOL[i], [KT[0] - 0.18 + i * 0.09, KTOP + 0.035, KT[2] + 0.05], [-Math.PI / 2, 0, (i - 2) * 0.1]);
// the patent paper and the empty money jar (used later)
const patentTex = signTex(512, 640, '#f8f3e3', '#2a3b6a', ['PATENT', 'ICE ON', 'A STICK'], 110, true, (g, w, h) => { g.fillStyle = '#c9a43a'; g.beginPath(); g.arc(w - 90, h - 90, 46, 0, 7); g.fill(); });
const patent = add(new THREE.PlaneGeometry(0.22, 0.28), paint({map: patentTex, side: THREE.DoubleSide}), [KX, 1.0, 0], [0, 0, 0], false);
const jar = add(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 20), paint({color: '#cfe6ee', roughness: 0.2}), [KT[0] + 0.42, KTOP + 0.1, KT[2] - 0.1]);
add(new THREE.PlaneGeometry(0.15, 0.07), paint({map: signTex(256, 120, '#f4e2b5', '#2a1d16', ['SAVINGS'], 60, false)}), [KT[0] + 0.42, KTOP + 0.12, KT[2] - 0.009], [0, 0, 0], false);
const coin = add(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16), M.brass, [KT[0] + 0.42, KTOP + 0.012, KT[2] - 0.1]);

// ---------------------------------------------------------------- SET 3: the beach park, 1923 (x = 80)
const BX = 80;
add(new THREE.PlaneGeometry(16, 12), M.sand, [BX, 0, 0], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(30, 12), M.sea, [BX, 0.8, -7], [0, 0, 0], false);
// the stand: booth, striped awning, the name sign
box(1.8, 1.0, 0.6, M.booth, [BX, 0.5, -1.2], 0.02);
box(1.9, 0.06, 0.7, M.table, [BX, 1.03, -1.15], 0.01);
for (const x of [-0.85, 0.85]) box(0.07, 1.4, 0.07, M.table, [BX + x, 1.7, -1.4]);
for (let i = 0; i < 8; i++) box(0.25, 0.05, 0.9, i % 2 ? M.awningB : M.awningA, [BX - 0.875 + i * 0.25, 2.45, -1.05], 0.01, [0.28, 0, 0]);
const nameTex = {
  eps: signTex(1024, 300, '#fff4d8', '#1f6f8a', ['EPSICLES  5¢'], 150),
  pops: signTex(1024, 300, '#fff4d8', '#c23b5a', ["POP'S SICLES"], 150),
  popsicles: signTex(1024, 300, '#fff4d8', '#1f6f8a', ['POPSICLES'], 170),
  sold: signTex(1024, 300, '#2f3340', '#ffd640', ['SOLD'], 190),
};
const nameSign = add(new THREE.PlaneGeometry(1.7, 0.5), paint({map: nameTex.eps}), [BX, 2.72, -1.35], [0, 0, 0], false);
// pops standing on the counter, in a block of ice
box(0.6, 0.12, 0.3, paint({color: '#d9f1fb', roughness: 0.2}), [BX - 0.35, 1.12, -1.1], 0.02);
for (let i = 0; i < 6; i++) smallPop(POPCOL[i % 5], [BX - 0.55 + i * 0.08, 1.3, -1.1], [0, 0, Math.PI]);
// a billboard for the ending: 2 billion a year
const bill = new THREE.Group(); bill.position.set(BX + 2.2, 0, -2.4); scene.add(bill);
const billBoard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), paint({map: signTex(1024, 640, '#ffd640', '#1f2a44', ['2,000,000,000', 'EVERY YEAR'], 150)})); billBoard.position.y = 2.2; billBoard.castShadow = true; bill.add(billBoard);
for (const x of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.08), M.table); p.position.set(x, 0.85, -0.05); bill.add(p); }
// a mountain of pops beside the billboard
for (let i = 0; i < 60; i++) {
  const a = rnd() * 6.28, r = rnd() * 0.75, y = 0.05 + (0.75 - r) * 0.9 * rnd();
  smallPop(POPCOL[i % 5], [BX + 2.2 + Math.cos(a) * r, y + 0.1, -1.5 + Math.sin(a) * r * 0.6], [rnd() * 3, rnd() * 3, rnd() * 3]);
}
// beach umbrellas and a bunting line for a busy set
for (const [x, z, c] of [[-2.6, -2.5, '#2aa7a0'], [3.4, -4.2, '#f2c14e'], [-4.2, -5, '#8a5cd6']]) {
  add(new THREE.ConeGeometry(0.9, 0.35, 16, 1, true), paint({color: c, side: THREE.DoubleSide}), [BX + x, 2.0, z]);
  box(0.04, 2.0, 0.04, M.table, [BX + x, 1.0, z]);
}
const flags = [];
for (let i = 0; i < 12; i++) { const g = new THREE.ConeGeometry(0.07, 0.16, 3); g.rotateX(Math.PI); flags.push(add(g, paint({color: POPCOL[i % 5]}), [BX - 2.6 + i * 0.46, 3.05 - Math.sin(i / 11 * Math.PI) * 0.25, -1.9], [0, 0, 0], false)); }

// ---------------------------------------------------------------- light (moods are set per shot)
const hemi = new THREE.HemisphereLight('#5a72c4', '#2a1b2e', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#8fa8ff', 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);
const winLight = new THREE.PointLight('#ffb35c', 4.5, 4.5, 1.8); winLight.position.set(winX, 1.5, -0.9); scene.add(winLight);
const porchLight = new THREE.PointLight('#ffcf86', 1.6, 3.5, 1.8); porchLight.position.set(0.55, 2.4, -1.0); scene.add(porchLight);
const MOODS = {
  night:   {bg: '#121a3a', fog: '#1b2550', density: 0.03, sky: skyNight, hemi: ['#5a72c4', '#2a1b2e', 1.5], sun: ['#8fa8ff', 1.4], at: 0, win: 4.5, porch: 1.6, exp: 1.0},
  morning: {bg: '#f3d9bf', fog: '#efdcc6', density: 0.02, sky: skyMorning, hemi: ['#fff1dc', '#8a7a64', 1.25], sun: ['#ffe2bd', 1.5], at: 0, win: 0, porch: 0, exp: 0.92},
  kitchen: {bg: '#e9dcc4', fog: '#e8dcc6', density: 0.012, hemi: ['#fff3df', '#8a7a64', 1.15], sun: ['#ffe7c2', 1.3], at: KX, win: 0, porch: 0, exp: 0.9},
  beach:   {bg: '#bfe7f7', fog: '#d7eef7', density: 0.01, hemi: ['#ffffff', '#c9a86c', 1.2], sun: ['#fff1d2', 1.7], at: BX, win: 0, porch: 0, exp: 0.88},
};
function mood(n) {
  const m = MOODS[n];
  scene.background.set(m.bg); scene.fog.color.set(m.fog); scene.fog.density = m.density;
  if (m.sky) skyMat.map = m.sky;
  hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2];
  sun.color.set(m.sun[0]); sun.intensity = m.sun[1];
  sun.position.set(m.at + 2.5, 5, 4); sun.target.position.set(m.at, 0.5, -0.5); sun.target.updateMatrixWorld();
  winLight.intensity = m.win; porchLight.intensity = m.porch; M.windowLit.color.set(m.win ? '#ffcf86' : '#9fb6c9').multiplyScalar(m.win ? 1.25 : 0.9);
  renderer.toneMappingExposure = m.exp;
}

// ---------------------------------------------------------------- the people
// Frank as a boy (hero colour: periwinkle blue), Frank grown up (same blue, now with a tie), his two kids, beach crowd, the buyer
const boy = L.person({seed: 3, hair: '#5a3a22', top: '#5b6ee8', topShade: '#4150b8', apron: null, hat: false, collar: '#f4efe2', buttons: true, face: 'smirk', holding: 'none'}, [0, 0, 0], 1.25, 0.42);
const man = L.person({seed: 3, hair: '#5a3a22', top: '#5b6ee8', topShade: '#4150b8', apron: null, hat: false, collar: '#f4efe2', tie: '#2a3b6a', face: 'smirk', holding: 'none'}, [KX, 0, 0], 1.78, 0.26);
const girl = L.person({seed: 8, hair: '#2b211c', top: '#f2c14e', topShade: '#d19e2a', apron: null, hat: false, buttons: true, face: 'happy', holding: 'none'}, [KX, 0, 0], 1.15, 0.26);
const kid2 = L.person({seed: 12, hair: '#a5642b', top: '#4fb56a', topShade: '#36884c', apron: null, hat: false, zip: false, face: 'happy', holding: 'none'}, [KX, 0, 0], 1.05, 0.26);
const crowdLooks = [
  {seed: 21, hair: '#2b211c', top: '#e86a5c', topShade: '#b9483d', face: 'happy'},
  {seed: 31, hair: '#c9a36a', top: '#8a5cd6', topShade: '#6a40ae', face: 'smirk', hat: false},
  {seed: 41, hair: '#3a2a22', top: '#f08a2e', topShade: '#c56a1c', face: 'shock', tie: '#2a1d16'},
  {seed: 51, hair: '#1d1d1d', top: '#4aa3df', topShade: '#2f7fb6', face: 'happy', buttons: true},
  {seed: 61, hair: '#7a4a2a', top: '#d9d2c2', topShade: '#b3aa98', face: 'smirk', collar: '#ffffff'},
];
const crowd = crowdLooks.map((l, i) => L.person({apron: null, hat: false, holding: 'none', ...l}, [BX - 0.4 + i * 0.45, 0, 0.3 + i * 0.75], [1.7, 1.62, 1.8, 1.2, 1.74][i], 0.26));
const buyer = L.person({seed: 71, hair: '#1d1d1d', top: '#3a3f4b', topShade: '#262a33', apron: null, hat: false, collar: '#ffffff', tie: '#c9a43a', face: 'smirk', holding: 'none'}, [BX, 0, 0], 1.8, 0.26);
const ALL = [boy, man, girl, kid2, buyer, ...crowd];
const place = (p, x, z, show = true) => { p.position.x = x; p.position.z = z; p.visible = show; };
const hideAll = () => ALL.forEach(p => { p.visible = false; });
const fy = h => 1.07 * h / 1.74;            // face height of a person of height h

// frost in the air on the cold night (moves in world)
const air = L.dust(70, [-2.2, 0.2, -1.2], [2.2, 2.6, 1.2], '#e8f4ff', 0.012, 0.85);

// ---------------------------------------------------------------- timing
const ln = i => LINES[i - 1];                                         // line i (1-based): {s, e}
const cut = i => (ln(i).s + ln(i - 1).e) / 2;                          // between line i-1 and line i
const midw = (i, frac) => ln(i).s + (ln(i).e - ln(i).s) * frac;
const LOOP = END - 0.9;

// world state for each beat
function setState({frozen = 0, popOut = 0, iceAge = 0, sign = 'eps', year = 0, jarCoin = true} = {}) {
  sodaMat.color.set('#ff8a2a').lerp(new THREE.Color('#ffb98a'), frozen);
  frost.material.opacity = 0.85 * frozen;
  icicles.forEach((m, i) => { m.scale.y = 0.15 + 0.85 * Math.min(1, iceAge * (1.2 - (i % 3) * 0.15)); });
  popIce.visible = popOut > 0; liquid.visible = popOut === 0;
  nameSign.material.map = nameTex[sign];
  calendar.material.map = calTex[Math.min(calTex.length - 1, year)];
  coin.visible = jarCoin; patent.visible = false;
}

// the opening frame (also the last 0.9 s, so the video loops)
const OPEN = {pos: [0.95, 1.0, 1.25], tgt: [0.15, 0.7, -0.5]};
function openShot(t, k) {
  mood('night'); hideAll(); setState({iceAge: 0.15});
  place(boy, -0.05, -0.45); popHome();
  camera.position.set(...OPEN.pos); camera.lookAt(...OPEN.tgt);
  L.face(boy);
  const stir = Math.sin(t * 9) * 0.012;
  L.act(boy, {face: 'smirk', reach: [CUP[0] - 0.01 + stir, CUP[1] + 0.17, CUP[2] + stir], tilt: 4, lean: 2});
  pop.rotation.z = 0.12 + stir * 6;
}

const shots = [];
const S = (from, to, camera, zoom = {}, focusOn, extra = {}) => shots.push({from, to, camera, zoom, focusOn, ...extra});
const boyF = () => [boy.position.x, fy(1.25), boy.position.z];

// 1. stirring on the porch at night (hook): the opening frame
S(0, midw(1, 0.5), (t, k) => openShot(t, k), {punches: [[0.55, 0.12]]}, boyF);
// 2. he walks inside, the drink stays behind
S(midw(1, 0.5), cut(2), (t, k) => {
  const t0 = midw(1, 0.5), w = at(t, t0 + 0.2, t0 + 1.6);
  openShot(t, 0); setState({iceAge: 0.2});
  place(boy, mix([-0.05, 0, -0.45], [1.15, 0, -1.05], smooth(w))[0], mix([-0.05, 0, -0.45], [1.15, 0, -1.05], smooth(w))[2]);
  camera.position.set(-0.9, 1.25, 2.0); camera.lookAt(0.4, 0.85, -0.7); L.face(boy);
  L.act(boy, {face: 'happy', walk: t * 9.5, bob: -Math.abs(Math.sin(t * 9.5)) * 16 * (w > 0 && w < 1 ? 1 : 0), wave: 30 + 14 * Math.sin(t * 17)});
}, {start: 1.05, punches: [[midw(1, 0.5) + 0.05, 0.15]]}, () => CUP);
// 3. close on the cup: powder, water, a stick
S(cut(2), cut(3), (t, k) => {
  openShot(t, 0); setState({iceAge: 0.25}); boy.visible = false; pop.rotation.z = 0.12;
  camera.position.set(...mix([CUP[0] + 0.3, CUP[1] + 0.28, CUP[2] + 0.5], [CUP[0] + 0.22, CUP[1] + 0.24, CUP[2] + 0.4], smooth(k))); camera.lookAt(CUP[0], CUP[1] + 0.07, CUP[2]);
}, {start: 1.1, punches: [[cut(2), 0.2], [midw(2, 0.75), 0.15]]}, () => [CUP[0], CUP[1] + 0.07, CUP[2]]);
// 4. that night it got freezing cold: the whole house, icicles grow, frost in the air
S(cut(3), midw(3, 0.5), (t, k) => {
  mood('night'); hideAll(); setState({iceAge: 0.3 + 0.7 * k, frozen: 0.2 * k}); popHome();
  camera.position.set(...mix([0.2, 1.3, 4.2], [0.2, 1.35, 3.9], smooth(k))); camera.lookAt(0, 1.45, -1);
}, {start: 1.0, punches: [[cut(3), -0.25, 0.5], [midw(3, 0.3), 0.15]]}, () => [0, 1.5, -1]);
// 5. way colder than normal: the drink frosts over
S(midw(3, 0.5), cut(4), (t, k) => {
  mood('night'); hideAll(); setState({iceAge: 1, frozen: 0.2 + 0.8 * smooth(k)}); popHome();
  camera.position.set(CUP[0] - 0.25, CUP[1] + 0.2, CUP[2] + 0.38); camera.lookAt(CUP[0], CUP[1] + 0.07, CUP[2]);
}, {start: 1.2, punches: [[midw(3, 0.5), 0.2], [midw(3, 0.85), 0.2]]}, () => [CUP[0], CUP[1] + 0.07, CUP[2]]);
// 6. morning: he comes out and sees it (shock)
S(cut(4), midw(4, 0.55), (t, k) => {
  mood('morning'); hideAll(); setState({iceAge: 1, frozen: 1}); popHome();
  const w = smooth(at(t, cut(4), cut(4) + 0.9));
  place(boy, 1.15 - 1.35 * w, -1.05 + 0.6 * w);
  camera.position.set(0.35, 1.0, 1.75); camera.lookAt(0.15, 0.72, -0.6); L.face(boy);
  const shock = t > cut(4) + 1.0;
  L.act(boy, {face: shock ? 'shock' : 'tired', blink: t > cut(4) + 0.95 && t < cut(4) + 1.02, walk: w < 1 ? t * 9.5 : undefined, bob: w < 1 ? -Math.abs(Math.sin(t * 9.5)) * 16 : 0, lean: shock ? -5 : 0});
}, {punches: [[cut(4), 0.15], [cut(4) + 1.0, 0.25]]}, boyF);
// 7. a solid block of ice: close on the frozen cup
S(midw(4, 0.55), cut(5), (t, k) => {
  mood('morning'); hideAll(); setState({iceAge: 1, frozen: 1}); popHome();
  camera.position.set(CUP[0] + 0.05, CUP[1] + 0.35, CUP[2] + 0.3); camera.lookAt(CUP[0], CUP[1] + 0.08, CUP[2]);
}, {start: 1.15, punches: [[midw(4, 0.55), 0.25]]}, () => [CUP[0], CUP[1] + 0.08, CUP[2]]);
// 8. he grabs the stick and pulls: the whole thing slides out
S(cut(5), cut(6), (t, k) => {
  mood('morning'); hideAll(); setState({iceAge: 1, frozen: 1, popOut: 1});
  place(boy, -0.05, -0.4);
  const pull = smooth(at(t, midw(5, 0.45), midw(5, 0.85)));
  pop.position.set(CUP[0], CUP[1] + 0.055 + 0.28 * pull, CUP[2] + 0.04 * pull); pop.rotation.set(0, 0, 0.12 * (1 - pull));
  liquid.visible = false;
  camera.position.set(0.55, 0.98, 1.05); camera.lookAt(0.15, 0.78, -0.5); L.face(boy);
  L.act(boy, {face: pull > 0.6 ? 'shock' : 'smirk', blink: pull > 0.55 && pull < 0.62, reach: [pop.position.x, pop.position.y + 0.15, pop.position.z], lean: 4 - 6 * pull});
}, {start: 1.1, punches: [[cut(5), 0.15], [midw(5, 0.85), 0.25]]}, boyF);
// 9. ice on a stick, he licks it: amazing
S(cut(6), cut(7), (t, k) => {
  mood('morning'); hideAll(); setState({iceAge: 1, frozen: 1, popOut: 1}); liquid.visible = false;
  place(boy, -0.05, -0.4);
  camera.position.set(-0.05, 0.78, 0.55); camera.lookAt(-0.05, 0.74, -0.4); L.face(boy);
  const up = smooth(at(t, cut(6), cut(6) + 0.5)), lick = Math.sin(at(t, midw(6, 0.45), midw(6, 0.8)) * Math.PI);
  pop.position.set(0.1 - 0.06 * up, 0.55 + 0.15 * up, -0.3); pop.rotation.set(0, 0, -0.15);
  L.act(boy, {face: t > midw(6, 0.7) ? 'happy' : 'smirk', blink: t > midw(6, 0.68) && t < midw(6, 0.73), reach: [pop.position.x, pop.position.y - 0.08, pop.position.z], tilt: 8 * lick, lean: 3 * lick});
}, {start: 1.0, punches: [[cut(6), 0.12], [midw(6, 0.75), 0.25]]}, boyF);
// 10. he grew up and forgot about it for eighteen years: the kitchen, the calendar turns
S(cut(7), cut(8), (t, k) => {
  mood('kitchen'); hideAll(); setState({year: Math.floor(k * 6.99)});
  place(man, KX - 0.55, -0.9);
  camera.position.set(...mix([KX - 0.2, 1.55, 2.3], [KX - 0.25, 1.6, 2.0], smooth(k))); camera.lookAt(KX - 0.35, 1.45, -1.5); L.face(man);
  L.act(man, {face: 'tired', tilt: -4 + 3 * Math.sin(t * 1.5), lean: 2, blink: t > midw(7, 0.5) && t < midw(7, 0.54)});
}, {start: 1.0, punches: [[cut(7), 0.15], [midw(7, 0.7), 0.2]]}, () => [KX - 0.2, 1.9, -1.7]);
// 11. kids of his own: he makes them the frozen treat
S(cut(8), cut(9), (t, k) => {
  mood('kitchen'); hideAll(); setState({year: 5});
  place(man, KX - 0.2, -1.1); place(girl, KX + 0.55, -0.05); place(kid2, KX + 1.0, -0.25);
  camera.position.set(...mix([KX + 0.4, 1.3, 2.4], [KX + 0.35, 1.25, 2.15], smooth(k))); camera.lookAt(KX + 0.3, 0.95, -0.6);
  [man, girl, kid2].forEach(L.face);
  const give = smooth(at(t, midw(8, 0.5), midw(8, 0.85)));
  L.act(man, {face: 'happy', reach: [KT[0] - 0.1 + 0.25 * give, KTOP + 0.08 + 0.1 * give, KT[2] + 0.05], lean: 4 * give});
  L.act(girl, {face: give > 0.5 ? 'shock' : 'happy', blink: give > 0.48 && give < 0.54, lean: -3 * give});
  L.act(kid2, {face: 'happy', wave: 30 + 14 * Math.sin(t * 15)});
}, {punches: [[cut(8), 0.15], [midw(8, 0.75), 0.15]]}, () => [KX + 0.3, 0.9, -0.5]);
// 12. they loved it (close on the kids)
S(cut(9), midw(9, 0.45), (t, k) => {
  mood('kitchen'); hideAll(); setState({year: 5});
  place(girl, KX + 0.55, -0.05); place(kid2, KX + 0.95, -0.2);
  camera.position.set(KX + 0.75, 0.8, 1.15); camera.lookAt(KX + 0.75, 0.68, -0.2); [girl, kid2].forEach(L.face);
  L.act(girl, {face: 'happy', bob: -Math.abs(Math.sin(t * 8)) * 12, tilt: 6 * Math.sin(t * 4)});
  L.act(kid2, {face: 'happy', wave: 30 + 14 * Math.sin(t * 17)});
}, {start: 1.05, punches: [[cut(9), 0.2]]}, () => [KX + 0.75, 0.68, -0.1]);
// 13. so he sold them at a beach park: the stand, wide
S(midw(9, 0.45), cut(10), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'eps'});
  place(man, BX + 0.25, -1.75);
  crowd.forEach((p, i) => place(p, BX - 0.9 + i * 0.5, 0.6 + i * 0.6));
  camera.position.set(...mix([BX + 1.6, 1.5, 4.8], [BX + 1.4, 1.5, 4.4], smooth(k))); camera.lookAt(BX + 0.1, 1.4, -1.2);
  [man, ...crowd].forEach(L.face);
  L.act(man, {face: 'happy', wave: 30 + 14 * Math.sin(t * 17)});
  crowd.forEach((p, i) => L.act(p, {lean: 3 * Math.sin(t * 2 + i), tilt: 4 * Math.sin(t * 3 + i)}));
}, {start: 1.0, punches: [[midw(9, 0.45), -0.25, 0.5], [midw(9, 0.85), 0.15]]}, () => [BX, 1.2, -1.2]);
// 14. people lined up: the queue, from the side
S(cut(10), midw(10, 0.4), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'eps'});
  place(man, BX + 0.25, -1.75);
  crowd.forEach((p, i) => place(p, BX - 0.2 + (i % 2) * 0.25, -0.5 + i * 0.7));
  camera.position.set(BX - 1.5, 1.2, 3.2); camera.lookAt(BX + 0.1, 1.0, -0.6);
  [man, ...crowd].forEach(L.face);
  crowd.forEach((p, i) => L.act(p, {face: i === 2 ? 'shock' : 'happy', bob: -Math.abs(Math.sin(t * 6 + i)) * 10, lean: 2 * Math.sin(t * 2 + i)}));
  L.act(man, {face: 'smirk'});
}, {start: 1.05, punches: [[cut(10), 0.2]]}, () => [BX, 1.1, 0.4]);
// 15. "Epsicles", after his own name: the sign and Frank pointing up at it
S(midw(10, 0.4), cut(11), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'eps'});
  place(man, BX + 0.55, -0.45);
  camera.position.set(BX + 0.15, 1.45, 3.1); camera.lookAt(BX + 0.2, 1.85, -1.0); L.face(man);
  const p = smooth(at(t, midw(10, 0.45), midw(10, 0.65)));
  L.act(man, {face: 'smirk', reach: [BX + 0.75, 1.5 + 0.5 * p, -0.6], tilt: -5 * p});
}, {start: 1.0, punches: [[midw(10, 0.4), 0.15], [midw(10, 0.75), 0.15]]}, () => [BX, 2.4, -1.35]);
// 16. but his kids had a better name: the kids at the stand
S(cut(11), midw(11, 0.6), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'eps'});
  place(man, BX + 0.75, -0.7); place(girl, BX - 0.3, -0.3); place(kid2, BX + 0.15, -0.1);
  camera.position.set(BX - 0.05, 1.0, 1.75); camera.lookAt(BX - 0.05, 0.95, -0.8);
  [man, girl, kid2].forEach(L.face);
  L.act(girl, {face: 'smirk', tilt: 8, lean: -3, armL: -90});
  L.act(kid2, {face: 'happy', wave: 30 + 14 * Math.sin(t * 17)});
  L.act(man, {face: t > midw(11, 0.35) ? 'shock' : 'smirk', blink: t > midw(11, 0.33) && t < midw(11, 0.37)});
}, {punches: [[cut(11), 0.15], [midw(11, 0.35), 0.15]]}, () => [BX - 0.15, 0.8, -0.2]);
// 17. "Pop's sicles" on the sign
S(midw(11, 0.6), cut(12), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'pops'});
  camera.position.set(BX - 0.25, 2.3, 1.3); camera.lookAt(BX, 2.6, -1.4);
}, {start: 1.05, punches: [[midw(11, 0.6), 0.25]]}, () => [BX, 2.72, -1.35], {fade: 0});
// 18. POPSICLES (hard cut, a big punch)
S(cut(12), cut(13), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'popsicles'});
  place(girl, BX - 0.45, -0.3); place(kid2, BX + 0.45, -0.25);
  camera.position.set(BX, 1.75, 2.1); camera.lookAt(BX, 2.1, -1.4); [girl, kid2].forEach(L.face);
  L.act(girl, {face: 'happy', bob: -Math.abs(Math.sin(t * 9)) * 18});
  L.act(kid2, {face: 'happy', bob: -Math.abs(Math.sin(t * 9 + 1)) * 18, wave: 30 + 14 * Math.sin(t * 17)});
}, {start: 1.0, punches: [[cut(12), 0.3, 0.25]]}, () => [BX, 2.72, -1.35], {});
// 19. he got a patent (happy, paper up)
S(cut(13), midw(13, 0.4), (t, k) => {
  mood('kitchen'); hideAll(); setState({year: 5});
  place(man, KX + 0.15, -1.15);
  camera.position.set(KX + 0.1, 1.35, 1.2); camera.lookAt(KX + 0.12, 1.25, -1.1); L.face(man);
  const up = smooth(at(t, cut(13), cut(13) + 0.45));
  patent.visible = true; patent.position.set(KX + 0.42, 0.95 + 0.4 * up, -1.0); patent.lookAt(camera.position);
  L.act(man, {face: 'happy', reach: [KX + 0.42, 0.85 + 0.4 * up, -1.0]});
}, {start: 1.0, punches: [[cut(13), 0.15]]}, () => [KX + 0.2, 1.15, -1.1]);
// 20. but money ran out: the empty savings jar
S(midw(13, 0.4), midw(13, 0.68), (t, k) => {
  mood('kitchen'); hideAll(); setState({year: 5, jarCoin: true});
  coin.visible = t < midw(13, 0.52);
  camera.position.set(KT[0] + 0.35, KTOP + 0.3, KT[2] + 0.45); camera.lookAt(KT[0] + 0.42, KTOP + 0.1, KT[2] - 0.1);
}, {start: 1.1, punches: [[midw(13, 0.4), 0.2], [midw(13, 0.53), 0.15]]}, () => [KT[0] + 0.42, KTOP + 0.1, KT[2] - 0.1]);
// 21. so he sold all of it: the buyer at the stand, the sign now says SOLD
S(midw(13, 0.68), cut(14), (t, k) => {
  mood('beach'); hideAll(); setState({sign: t > midw(13, 0.85) ? 'sold' : 'popsicles'});
  place(man, BX - 0.35, 0.2); place(buyer, BX + 0.4, 0.05);
  camera.position.set(BX + 0.05, 1.55, 2.9); camera.lookAt(BX + 0.05, 1.75, -1.0); [man, buyer].forEach(L.face);
  const shake = Math.sin(t * 14) * 0.02;
  L.act(man, {face: 'down', reach: [BX + 0.05, 0.95 + shake, 0.15], lean: 3});
  L.act(buyer, {face: 'smirk', reachL: [BX + 0.08, 0.95 + shake, 0.15], tilt: 4});
}, {start: 1.0, punches: [[midw(13, 0.68), 0.12], [midw(13, 0.86), 0.15]]}, () => [BX, 1.2, 0.1]);
// 22. "I was flat broke": the grown man alone on the old porch at night
S(cut(14), midw(14, 0.55), (t, k) => {
  mood('night'); hideAll(); setState({iceAge: 1}); popHome(); liquid.visible = true;
  place(man, -0.4, -0.5);
  camera.position.set(...mix([-0.2, 1.15, 1.6], [-0.22, 1.12, 1.4], smooth(k))); camera.lookAt(-0.35, 1.05, -0.6); L.face(man);
  L.act(man, {face: 'tired', tilt: -6, lean: -2, blink: t > midw(14, 0.3) && t < midw(14, 0.34)});
}, {start: 1.05, punches: [[cut(14), 0.15]]}, () => [-0.4, 1.1, -0.5]);
// 23. "I haven't been the same since": close, head down
S(midw(14, 0.55), cut(15), (t, k) => {
  mood('night'); hideAll(); setState({iceAge: 1}); popHome();
  place(man, -0.4, -0.5);
  camera.position.set(0.15, 1.1, 0.9); camera.lookAt(-0.4, 1.05, -0.5); L.face(man);
  L.act(man, {face: 'down', tilt: 8, lean: 3 * smooth(k)});
}, {start: 1.15, punches: [[midw(14, 0.55), 0.15]]}, () => [-0.4, 1.1, -0.5]);
// 24. today: two billion a year (the billboard and the mountain of pops)
S(cut(15), cut(16), (t, k) => {
  mood('beach'); hideAll(); setState({sign: 'popsicles'});
  crowd.forEach((p, i) => place(p, BX + 1.1 + i * 0.55, -0.3 + (i % 2) * 0.5));
  camera.position.set(...mix([BX + 2.2, 1.9, 2.0], [BX + 2.0, 1.7, 3.6], smooth(k))); camera.lookAt(BX + 2.2, 1.6, -2.0);
  crowd.forEach(L.face); crowd.forEach((p, i) => L.act(p, {face: 'happy', bob: -Math.abs(Math.sin(t * 7 + i)) * 12}));
}, {start: 1.2, creep: -0.1, punches: [[cut(15), 0.15], [midw(15, 0.5), -0.25, 0.8]]}, () => [BX + 2.2, 2.2, -2.4]);
// 25. all because one kid forgot his drink outside: back to the porch at night
S(cut(16), LOOP, (t, k) => {
  mood('night'); hideAll(); setState({iceAge: 0.15}); popHome();
  place(boy, -0.05, -0.45);
  camera.position.set(...mix([-0.6, 1.6, 2.6], [0.2, 1.3, 1.9], smooth(k))); camera.lookAt(0.1, 0.75, -0.6); L.face(boy);
  L.act(boy, {face: 'smirk', tilt: 4, wave: undefined});
}, {start: 1.0, punches: [[cut(16), 0.12], [midw(16, 0.7), 0.15]]}, () => [CUP[0], CUP[1], CUP[2]]);
// 26. the loop: land exactly on the opening frame
S(LOOP, END, (t, k) => openShot(0, 0), {start: 1, creep: 0, punches: []}, boyF);

// ---------------------------------------------------------------- captions: one word at a time
const captions = WORDS.map((w, i) => [w.s, Math.min(WORDS[i + 1] ? WORDS[i + 1].s : w.e + 0.3, w.e + 0.35), w.w]);

L.play({
  seconds: END, fade: 0.2, shots, captions,
  world(t) {
    air.position.y = -((t * 0.08) % 0.6); air.rotation.y = t * 0.02;
    flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(t * 3 + i); });
  },
});
