// Sachchi Kahaani #16 "Pighli Chocolate" (the microwave oven, 1945-1967). Cartoon test 3. No Blender.
// Built from #15 Galti Ka Gond / en03 Popsicle. Timings come from the Hindi voice: times.js.
// ONE PICTURE FOR BOTH LANGUAGES: only short English words and numbers in the picture; captions are burned in later.
import {makeLook} from '/cartoon/look.js';
import {LINES, WORDS, END} from '/scene/times.js';

const L = makeLook({bg: '#dff4f6', fog: '#e6f6f7', fogDensity: 0.01, exposure: 1.0, focus: 2.2, blur: 6.0,
                    bloom: [0.22, 0.45, 0.95], seed: 31});
const {THREE, scene, camera, renderer, rnd, tex, line, brush, shade, paint, add, box, INK, mix, smooth, at, ease} = L;

const FONT = '900 {S}px "Arial Rounded MT Bold", "Nunito", "Arial Black", "Segoe UI Black", "DejaVu Sans", sans-serif';
const font = s => FONT.replace('{S}', s);
const signTex = (w, h, bg, fg, lines, size, border = true, extra) => tex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); brush(g, w, h, shade(bg, 0.05), 30, 50, 0.25);
  if (extra) extra(g, w, h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    let s = size; g.font = font(s);
    while (g.measureText(t).width > w * 0.88 && s > 10) { s -= 4; g.font = font(s); }
    g.fillText(t, w / 2, h * (i + 0.5) / lines.length + 4);
  });
  if (border) { line(g, 8, 8, w - 8, 8, 9); line(g, w - 8, 8, w - 8, h - 8, 10); line(g, w - 8, h - 8, 8, h - 8, 10); line(g, 8, h - 8, 8, 8, 9); }
});
const wood = (base, planks = 4, vertical = false) => tex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const p = h / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = shade(base, (rnd() - 0.5) * 0.08);
    if (vertical) g.fillRect(i * p, 0, p, h); else g.fillRect(0, i * p, w, p);
    for (let k = 0; k < 3; k++) {
      const y = i * p + 10 + rnd() * (p - 20);
      if (vertical) line(g, y, rnd() * 60, y + (rnd() - 0.5) * 12, h - rnd() * 60, 2, 'rgba(110,70,40,0.35)');
      else line(g, rnd() * 60, y, w - rnd() * 60, y + (rnd() - 0.5) * 12, 2, 'rgba(110,70,40,0.35)');
    }
    if (vertical) line(g, i * p, 0, i * p, h, 4); else line(g, 0, i * p, w, i * p, 4);
  }
});
const tiles = (base, n, rep) => paint({map: tex(1024, 1024, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); brush(g, w, h, shade(base, 0.04), 60, 60, 0.25);
  for (let i = 0; i <= n; i++) { line(g, i * w / n, 0, i * w / n, h, 3, 'rgba(110,85,64,0.45)'); line(g, 0, i * h / n, w, i * h / n, 3, 'rgba(110,85,64,0.45)'); }
}, rep)});
const checker = (a, b, n, rep) => paint({map: tex(1024, 1024, (g, w, h) => {
  const t = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * t, j * t, t, t); }
  for (let i = 0; i <= n; i++) { line(g, i * t, 0, i * t, h, 3); line(g, 0, i * t, w, i * t, 3); }
}, rep)});


// ---------------------------------------------------------------- materials
const M = {
  trim: paint({color: '#ffffff'}), dark: paint({color: '#4a3426'}),
  bench: paint({map: wood('#f2a24a', 3)}), steel: paint({color: '#d3dde6', metalness: 0.35, roughness: 0.45}),
  glassDark: paint({color: '#2a3550', roughness: 0.15}),
  choc: paint({color: '#6b3a1e', roughness: 0.5}),
  sky: new THREE.MeshBasicMaterial({map: tex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#3fb4ff'); grd.addColorStop(1, '#bfe9ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (const [x, y, s] of [[150, 150, 50], [210, 140, 40], [380, 260, 45], [430, 250, 35]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  })}),
  glow: new THREE.MeshBasicMaterial({color: '#ffb02e', toneMapped: false}),
  bulb: new THREE.MeshBasicMaterial({color: '#fff36a', toneMapped: false}),
  pop: paint({color: '#fff8e0', roughness: 0.9}), popY: paint({color: '#ffe48a', roughness: 0.9}),
  steam: new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false}),
};
M.glow.color.multiplyScalar(1.25);
const win = (x, y, z, w = 0.9, h = 0.9) => {
  add(new THREE.PlaneGeometry(w, h), M.sky, [x, y, z], [0, 0, 0], false);
  box(w + 0.12, 0.08, 0.1, M.trim, [x, y + h / 2 + 0.04, z + 0.03]); box(w + 0.2, 0.08, 0.16, M.trim, [x, y - h / 2 - 0.04, z + 0.05]);
  box(0.08, h + 0.1, 0.1, M.trim, [x - w / 2 - 0.04, y, z + 0.03]); box(0.08, h + 0.1, 0.1, M.trim, [x + w / 2 + 0.04, y, z + 0.03]);
  box(0.05, h, 0.06, M.trim, [x, y, z + 0.03], 0.01);
};
const sign = (w, h, bg, fg, lines, size, at, rot = [0, 0, 0], px = 1000) => add(new THREE.PlaneGeometry(w, h), paint({map: signTex(px, Math.round(px * h / w), bg, fg, lines, size)}), at, rot, false);
const room = (x, wallMat, floorMat) => {
  add(new THREE.PlaneGeometry(10, 10), floorMat, [x, 0, 0], [-Math.PI / 2, 0, 0], false);
  box(7, 3.2, 0.2, wallMat, [x, 1.6, -1.9], 0.01);
  box(0.2, 3.2, 6, wallMat, [x - 2.6, 1.6, 0], 0.01); box(0.2, 3.2, 6, wallMat, [x + 2.6, 1.6, 0], 0.01);
};
const stripes = (a, b, rep = [2, 1]) => paint({map: tex(1024, 1024, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 22, h); }, rep)});

// a microwave oven (big 1947 one or small 1967 one): a group with a door that opens
function oven(s, body, at) {
  const grp = new THREE.Group(); grp.position.set(...at); scene.add(grp);
  const W = 0.62 * s, H = s > 1.5 ? 1.0 * s : 0.62 * s, D = 0.6 * s;
  const part = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.castShadow = true; grp.add(m); return m; };
  part(new THREE.BoxGeometry(W, H, D), paint({color: body}), [0, H / 2, 0]);
  const door = new THREE.Group(); door.position.set(-W / 2 + 0.02 * s, 0, D / 2 + 0.01); grp.add(door);
  const dw = W * 0.66, dh = s > 1.5 ? H * 0.32 : H * 0.62, dy = s > 1.5 ? H * 0.62 : H * 0.5;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.02 * s), paint({color: '#ffffff'})); pane.position.set(dw / 2, dy, 0); door.add(pane);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(dw * 0.78, dh * 0.7), M.glassDark); glass.position.set(dw / 2, dy, 0.011 * s + 0.001); door.add(glass);
  part(new THREE.BoxGeometry(W * 0.24, H * (s > 1.5 ? 0.32 : 0.62), 0.02 * s), paint({color: '#3a4a6a'}), [W * 0.36, dy, D / 2 + 0.012]);
  for (let i = 0; i < 2; i++) part(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.02 * s, 16), paint({color: i ? '#ffd23f' : '#3fd0ff'}), [W * 0.36, dy + dh * (0.22 - 0.4 * i), D / 2 + 0.03 * s]).rotation.x = Math.PI / 2;
  if (s > 1.5) { for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(W * 0.8, 0.012 * s, 0.01), M.dark, [0, H * (0.12 + 0.1 * i), D / 2 + 0.006]); }
  return {grp, door, H, W, D};
}

// person extras painted onto their canvas after each act: long hair, a bow, the chocolate in the pocket, the egg on the face
const EX = new Map();
function act(p, pose) {
  L.act(p, pose);
  const ex = EX.get(p); if (!ex) return;
  L.redraw(p, c => {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(200, 100); g.translate(500, 1965); g.rotate((pose.lean || 0) * Math.PI / 180); g.translate(-500, -1965);
    g.translate(0, pose.bob || 0);
    ex.body && ex.body(g);
    g.translate(500, 945); g.rotate((pose.tilt || 0) * Math.PI / 180); g.translate(-500, -945);
    ex.head && ex.head(g);
    g.restore();
  });
}
const strand = (g, pts, w, col) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w + 14; g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach(q => g.lineTo(...q)); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
const longHair = (col, bow) => g => {
  strand(g, [[262, 700], [238, 860], [250, 1040]], 70, col); strand(g, [[738, 700], [762, 860], [750, 1040]], 70, col);
  if (bow) { g.fillStyle = bow; g.strokeStyle = INK; g.lineWidth = 9;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(640, 560); g.lineTo(640 + s * 85, 515); g.lineTo(640 + s * 85, 610); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(640, 562, 22, 0, 7); g.fill(); g.stroke(); }
};
const CH = {bar: 1, melt: 0};   // the chocolate bar in the hero's shirt pocket
const pocketChoc = g => {
  if (!CH.bar) return;
  const x = 565, y = 1060, m = CH.melt;
  g.lineWidth = 8; g.strokeStyle = INK;
  // the brown top of the bar, sagging as it melts
  g.fillStyle = '#6b3a1e'; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y - 70 + 40 * m);
  g.quadraticCurveTo(x + 40, y - 95 + 70 * m, x + 80, y - 70 + 40 * m); g.lineTo(x + 80, y + 10); g.closePath(); g.fill(); g.stroke();
  // drips down the shirt
  if (m > 0) for (const [dx, k] of [[14, 1], [40, 0.7], [64, 0.85]]) { g.fillStyle = '#6b3a1e'; g.beginPath(); g.roundRect(x + dx - 9, y, 18, 30 + 230 * m * k, 9); g.fill(); }
  // the wrapper (bright blue with a yellow band) in the pocket
  g.fillStyle = '#2f7bff'; g.fillRect(x - 6, y, 92, 70); g.fillStyle = '#ffd23f'; g.fillRect(x - 6, y + 22, 92, 18); g.strokeRect(x - 6, y, 92, 70);
};
let SPLAT = 0;
const eggFace = g => {
  if (SPLAT <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, SPLAT * 2);
  g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = (i % 2 ? 120 : 175) * (0.6 + 0.4 * SPLAT); g.lineTo(520 + Math.cos(a) * r, 840 + Math.sin(a) * r * 0.8); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#ffc61a'; g.beginPath(); g.arc(540, 850, 62 * (0.6 + 0.4 * SPLAT), 0, 7); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(522, 832, 16, 0, 7); g.fill();
  g.restore();
};

// ---------------------------------------------------------------- SET A: the radar lab, 1945 (x = 0)
room(0, tiles('#fff1a0', 10, [2, 1]), checker('#2f6fe8', '#ffffff', 8, [3, 3]));
win(-1.55, 1.75, -1.79);
// the radar machine: a teal cabinet, dials, a glowing tube and a horn pointing at the test table
const RX = 0.95, RZ = -1.25;
box(0.7, 1.5, 0.5, paint({color: '#14c2b0'}), [RX, 0.75, RZ], 0.03);
box(0.56, 0.5, 0.02, paint({color: '#0b7f74'}), [RX, 1.15, RZ + 0.26], 0.01);
const dials = [];
for (let i = 0; i < 3; i++) { add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 24), paint({color: '#ffffff'}), [RX - 0.17 + i * 0.17, 1.22, RZ + 0.28], [Math.PI / 2, 0, 0]); dials.push(add(new THREE.BoxGeometry(0.01, 0.06, 0.01), M.dark, [RX - 0.17 + i * 0.17, 1.22, RZ + 0.3], [0, 0, 0], false)); }
for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.025, 12, 10), new THREE.MeshBasicMaterial({color: ['#7eff5a', '#ffd23f', '#3fd0ff', '#ff9a2e'][i]}), [RX - 0.2 + i * 0.13, 1.02, RZ + 0.27]);
const tube = add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 20), M.glow, [RX + 0.12, 1.65, RZ], [0, 0, 0], false);
box(0.3, 0.06, 0.3, M.steel, [RX + 0.12, 1.5, RZ], 0.01);
const horn = add(new THREE.CylinderGeometry(0.03, 0.1, 0.3, 24, 1, true), paint({color: '#ffd23f', side: THREE.DoubleSide}), [RX - 0.48, 0.9, RZ], [0, 0, -Math.PI / 2]);
sign(0.6, 0.18, '#ffd23f', '#1f2a8a', ['RADAR'], 130, [RX, 0.55, RZ + 0.26]);
// the test table in front of the horn
const TT = [0.2, 0.74, -1.25];
box(0.5, 0.05, 0.42, M.bench, [TT[0], TT[1] - 0.025, TT[2]], 0.01);
for (const dx of [-0.2, 0.2]) for (const dz of [-0.16, 0.16]) box(0.04, TT[1] - 0.05, 0.04, M.dark, [TT[0] + dx, (TT[1] - 0.05) / 2, TT[2] + dz]);
// the corn bag, the bowl and its popcorn, the kettle and the egg, the metal box (each shown when needed)
const bag = new THREE.Group(); scene.add(bag);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.1), paint({color: '#ffe23a'})); b.position.y = 0.11; bag.add(b);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.08), paint({map: signTex(300, 160, '#ffe23a', '#1f6f2a', ['CORN'], 90, false)})); l.position.set(0, 0.12, 0.051); bag.add(l); }
const bowl = add(new THREE.CylinderGeometry(0.11, 0.07, 0.07, 24), paint({color: '#3fc8ff'}), [TT[0], TT[1] + 0.035, TT[2]]);
const corn = add(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 24), paint({color: '#ffc61a'}), [TT[0], TT[1] + 0.065, TT[2]]);
const pops = [];
for (let i = 0; i < 70; i++) { const g = new THREE.IcosahedronGeometry(0.014 + 0.008 * rnd(), 1); const m = add(g, i % 3 ? M.pop : M.popY, [0, -5, 0]); m.userData.v = [(rnd() - 0.5) * 2.4, 1.6 + rnd() * 2.2, (rnd() - 0.3) * 1.6]; m.userData.d = rnd() * 0.5; pops.push(m); }
const kettle = add(new THREE.CylinderGeometry(0.1, 0.11, 0.16, 24, 1, true), paint({color: '#ff9a2e', side: THREE.DoubleSide}), [TT[0], TT[1] + 0.08, TT[2]], [0, 0, 0]);
const egg = add(new THREE.SphereGeometry(0.045, 16, 12), paint({color: '#fff4e2'}), [TT[0], TT[1] + 0.11, TT[2]]); egg.scale.y = 1.3;
const yolk = []; for (let i = 0; i < 10; i++) yolk.push(add(new THREE.SphereGeometry(0.03, 10, 8), i % 2 ? paint({color: '#ffc61a'}) : paint({color: '#ffffff'}), [0, -5, 0], [0, 0, 0], false));
const mbox = oven(0.75, '#c9d4de', [TT[0], TT[1], TT[2]]);
const plate = add(new THREE.CylinderGeometry(0.08, 0.07, 0.015, 20), paint({color: '#ffffff'}), [0, -5, 0]);
const food = add(new THREE.SphereGeometry(0.05, 14, 10), paint({color: '#ff9a2e'}), [0, -5, 0]); food.scale.y = 0.55;
const steam = []; for (let i = 0; i < 8; i++) steam.push(add(new THREE.SphereGeometry(0.03, 10, 8), M.steam, [0, -5, 0], [0, 0, 0], false));
// a bench with an oscilloscope, shelves, the signs and the joke poster
box(1.4, 0.06, 0.55, M.bench, [-1.55, 0.72, -1.55], 0.01);
box(1.3, 0.66, 0.45, paint({color: '#ff7a3c'}), [-1.55, 0.36, -1.57], 0.02);
box(0.4, 0.3, 0.3, paint({color: '#3a4a6a'}), [-1.75, 0.9, -1.6], 0.02);
add(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({map: tex(256, 170, (g, w, h) => { g.fillStyle = '#0e3a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7eff5a'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x < w; x += 4) g.lineTo(x, h / 2 + Math.sin(x / 14) * 40); g.stroke(); })}), [-1.75, 0.9, -1.449], [0, 0, 0], false);
for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 14), paint({color: ['#ff5fa2', '#3fc8ff', '#7ee04a', '#a85cff'][i]}), [-1.35 + i * 0.12, 0.83, -1.45]);
box(1.4, 0.05, 0.25, M.bench, [0.2, 1.95, -1.7]);
for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 14), new THREE.MeshBasicMaterial({color: ['#ffb02e', '#7eff5a', '#3fd0ff', '#ffb02e', '#ff7adf', '#7eff5a'][i]}), [-0.35 + i * 0.22, 2.08, -1.68]);
sign(0.85, 0.24, '#2a4bd6', '#ffffff', ['LAB 1945'], 130, [0.2, 2.45, -1.79]);
sign(0.5, 0.62, '#ff5fa2', '#ffffff', ['NO', 'SNACKS!'], 140, [-0.55, 1.4, -1.79], [0, 0, 0.05]);
sign(0.5, 0.22, '#ffd23f', '#1f2a8a', ['DANGER'], 110, [RX, 2.05, -1.79]);
add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 24), paint({color: '#ffffff'}), [1.9, 2.35, -1.78], [Math.PI / 2, 0, 0]);
const clockHand = add(new THREE.BoxGeometry(0.012, 0.1, 0.01), M.dark, [1.9, 2.35, -1.75], [0, 0, 0], false);
// the question mark and the melted bar in his hand
const qm = add(new THREE.PlaneGeometry(0.22, 0.26), new THREE.MeshBasicMaterial({map: tex(256, 300, (g, w, h) => { g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 10, h / 2 - 10, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2f7bff'; g.font = font(220); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 + 10); }), transparent: true}), [0, -5, 0], [0, 0, 0], false);
const handChoc = new THREE.Group(); scene.add(handChoc);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.02), M.choc); handChoc.add(b);
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.05, 0.024), paint({color: '#2f7bff'})); w.position.y = -0.04; handChoc.add(w);
  for (const [dx, l] of [[-0.018, 0.08], [0.01, 0.12], [0.022, 0.06]]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, l, 8), M.choc); d.position.set(dx, -0.05 - l / 2, 0.012); handChoc.add(d); } }

// ---------------------------------------------------------------- SET B: the office (x = 40)
const KX = 40;
room(KX, stripes('#a6f08a', '#8be06a'), paint({map: wood('#ffb45a', 8, true)}));
win(KX - 1.5, 1.8, -1.79, 1.0, 1.0);
const DK = [KX + 0.2, -0.9];
box(1.3, 0.05, 0.65, paint({map: wood('#c9864a', 3)}), [DK[0], 0.7, DK[1]], 0.01);
box(1.2, 0.64, 0.5, paint({color: '#8a4cff'}), [DK[0], 0.34, DK[1] - 0.05], 0.02);
const formTex = {blank: signTex(300, 380, '#ffffff', '#9aa4b0', ['- - - -', '- - - -', '- - - -'], 50, false),
                 done: signTex(300, 380, '#ffffff', '#2a4bd6', ['PATENT'], 64, false, (g, w, h) => { g.strokeStyle = '#2a4bd6'; g.lineWidth = 10; g.strokeRect(18, h / 2 - 60, w - 36, 120); })};
const form = add(new THREE.PlaneGeometry(0.26, 0.33), paint({map: formTex.blank}), [DK[0] - 0.1, 0.727, DK[1] + 0.05], [-Math.PI / 2, 0, 0], false);
const stamp = new THREE.Group(); scene.add(stamp);
{ const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.07), paint({color: '#2a4bd6'})); stamp.add(a);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.1, 12), paint({color: '#f2a24a'})); b.position.y = 0.065; stamp.add(b);
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), paint({color: '#f2a24a'})); c.position.y = 0.125; stamp.add(c); }
const bill = add(new THREE.PlaneGeometry(0.2, 0.09), paint({map: signTex(400, 180, '#9fe08a', '#1f5a2a', ['$2'], 130, true), side: THREE.DoubleSide}), [0, -5, 0], [0, 0, 0], false);
sign(0.34, 0.1, '#3a2a1e', '#ffd640', ['BOSS'], 70, [DK[0] + 0.35, 0.79, DK[1] + 0.25], [-0.2, 0, 0], 340);
box(0.5, 1.2, 0.5, paint({color: '#ff9a2e'}), [KX + 2.0, 0.6, -1.5], 0.02);
for (const y of [0.3, 0.7, 1.05]) box(0.2, 0.04, 0.03, M.steel, [KX + 2.0, y, -1.24], 0.01);
add(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 16), paint({color: '#3fc8ff'}), [KX - 1.9, 0.15, -1.5]);
add(new THREE.SphereGeometry(0.3, 14, 12), paint({color: '#2fbf4a'}), [KX - 1.9, 0.55, -1.5]);
sign(0.7, 0.45, '#2a4bd6', '#ffffff', ['GREAT', 'IDEAS!'], 130, [KX + 0.25, 2.0, -1.79], [0, 0, -0.03]);
sign(0.5, 0.36, '#ffd23f', '#3a2a1e', ['1945'], 140, [KX + 1.2, 1.9, -1.79]);

// ---------------------------------------------------------------- SET C: the showroom, 1947 (x = 80)
const BX = 80;
room(BX, stripes('#8fd8ff', '#ffffff'), tiles('#ffb45a', 10, [3, 3]));
const big = oven(1.6, '#f4efe6', [BX + 0.35, 0, -1.2]);
box(1.4, 0.06, 1.2, paint({color: '#ff5fa2'}), [BX + 0.35, 0.03, -1.2], 0.02);     // a pink stand under it
const curtain = add(new THREE.PlaneGeometry(1.3, 1.9), paint({color: '#a85cff', side: THREE.DoubleSide}), [BX + 0.35, 0.95, -0.6], [0, 0, 0], false);
sign(1.3, 0.3, '#ffd23f', '#2a4bd6', ['MICROWAVE'], 150, [BX + 0.35, 2.45, -1.79]);
const ruler = new THREE.Group(); ruler.position.set(BX - 0.25, 0, -1.0); scene.add(ruler);
{ const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.03), paint({map: tex(64, 1024, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) line(g, 0, y, y % 128 ? w * 0.5 : w, y, 4); })})); r.position.y = 0.8; ruler.add(r);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), paint({map: signTex(360, 170, '#2a4bd6', '#ffffff', ['6 FT'], 110)})); t.position.set(-0.05, 1.72, 0.02); ruler.add(t); }
const kgTag = add(new THREE.PlaneGeometry(0.4, 0.2), paint({map: signTex(400, 200, '#7ee04a', '#1f2a8a', ['340 KG'], 110)}), [BX + 0.35, 0.3, -0.66], [0, 0, 0], false);
const price = add(new THREE.PlaneGeometry(0.46, 0.24), paint({map: signTex(460, 240, '#ffffff', '#1f6f2a', ['$5,000'], 130)}), [BX + 0.75, 1.2, -0.66], [0, 0, 0.15], false);
const saleTex = {sale: signTex(700, 260, '#ff9a2e', '#ffffff', ['SALE!'], 170), none: signTex(700, 260, '#9aa4b0', '#ffffff', ['SOLD: 0'], 150)};
const saleSign = add(new THREE.PlaneGeometry(0.7, 0.26), paint({map: saleTex.sale}), [BX - 1.0, 1.85, -1.79], [0, 0, 0], false);
win(BX - 1.7, 1.2, -1.79, 0.7, 0.9);
add(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 16), paint({color: '#ff9a2e'}), [BX + 1.7, 0.15, -1.5]);
add(new THREE.SphereGeometry(0.3, 14, 12), paint({color: '#2fbf4a'}), [BX + 1.7, 0.55, -1.5]);
const dustS = L.dust(40, [BX - 1.5, 0.2, -1.5], [BX + 1.5, 2.0, 0.5], '#ffffff', 0.012, 0.6);

// ---------------------------------------------------------------- SET D: the kitchen, 1967 (x = 120)
const CX = 120;
room(CX, tiles('#7fe6c2', 8, [2, 1]), checker('#ffd23f', '#ffffff', 8, [3, 3]));
win(CX + 1.4, 1.75, -1.79, 0.9, 0.9);
box(2.4, 0.86, 0.55, paint({color: '#ff9a2e'}), [CX - 0.4, 0.43, -1.55], 0.02);
box(2.5, 0.06, 0.62, paint({color: '#ffffff'}), [CX - 0.4, 0.89, -1.52], 0.01);
for (let i = 0; i < 4; i++) box(0.5, 0.02, 0.01, M.dark, [CX - 1.3 + i * 0.6, 0.7, -1.27]);
box(2.4, 0.5, 0.35, paint({color: '#3fc8ff'}), [CX - 0.4, 2.15, -1.7], 0.02);
const small = oven(0.75, '#ffffff', [CX - 0.25, 0.92, -1.45]);
const smallPrice = add(new THREE.PlaneGeometry(0.22, 0.12), paint({map: signTex(300, 160, '#ffd23f', '#1f2a8a', ['$495'], 110)}), [CX + 0.07, 1.25, -1.2], [0, 0, 0.12], false);
const calK = {a: signTex(256, 320, '#ffffff', '#2a1d16', ['1947'], 92, true, (g, w) => { g.fillStyle = '#2a4bd6'; g.fillRect(14, 14, w - 28, 60); }),
              b: signTex(256, 320, '#ffffff', '#2a1d16', ['1967'], 92, true, (g, w) => { g.fillStyle = '#2a4bd6'; g.fillRect(14, 14, w - 28, 60); })};
const calendar = add(new THREE.PlaneGeometry(0.36, 0.45), paint({map: calK.a}), [CX + 0.55, 1.5, -1.79], [0, 0, 0], false);
for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 14), paint({color: ['#ff5fa2', '#7ee04a', '#a85cff'][i]}), [CX - 1.3 + i * 0.18, 0.98, -1.5]);
const kbowl = add(new THREE.CylinderGeometry(0.1, 0.06, 0.07, 20), paint({color: '#ff5fa2'}), [0, -5, 0]);

// ---------------------------------------------------------------- SET E: the street, 1947 -> today (x = 160)
const SX = 160;
add(new THREE.PlaneGeometry(16, 12), tiles('#ffd47a', 12, [4, 4]), [SX, 0, 0], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({map: tex(1024, 512, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#1fa0ff'); grd.addColorStop(1, '#8fd8ff'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; for (const [x, y, s] of [[150, 90, 40], [190, 80, 30], [620, 120, 45], [670, 110, 32]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
})}), [SX, 3.5, -7], [0, 0, 0], false);
// a row of houses whose windows light up with a little microwave, one by one
const houseCols = ['#ff7adf', '#ffd23f', '#3fc8ff', '#7ee04a', '#ff9a2e', '#a85cff'];
const mwWin = signTex(256, 256, '#fff6c8', '#2a4bd6', [''], 40, true, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(40, 70, 176, 120); g.fillStyle = '#2a3550'; g.fillRect(54, 84, 110, 92); g.fillStyle = '#3a4a6a'; g.fillRect(172, 84, 30, 92); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(40, 70, 176, 120); });
const curtainWin = signTex(256, 256, '#5a6aa0', '#ffffff', [''], 40, true);
const hWins = [];
houseCols.forEach((c, i) => {
  const x = SX - 3.6 + i * 1.45, z = -3.4;
  box(1.25, 1.6, 0.8, paint({color: c}), [x, 0.8, z], 0.02);
  const roof = add(new THREE.ConeGeometry(0.95, 0.7, 4), paint({color: '#3a4a6a'}), [x, 1.95, z], [0, Math.PI / 4, 0]); roof.castShadow = true;
  box(0.3, 0.6, 0.05, paint({color: '#4a3426'}), [x - 0.3, 0.3, z + 0.41], 0.01);
  hWins.push(add(new THREE.PlaneGeometry(0.58, 0.58), paint({map: curtainWin}), [x + 0.25, 0.95, z + 0.41], [0, 0, 0], false));
});
// the little house with the door the big oven does not fit through
const DX = SX - 1.2;
box(1.6, 2.0, 0.4, paint({color: '#ffd23f'}), [DX, 1.0, -1.5], 0.02);
box(0.55, 1.05, 0.05, paint({color: '#4a3426'}), [DX + 0.3, 0.525, -1.28], 0.01);
add(new THREE.SphereGeometry(0.025, 10, 8), paint({color: '#ffd23f'}), [DX + 0.48, 0.55, -1.24]);
win(DX - 0.4, 1.3, -1.29, 0.45, 0.45);
const big2 = oven(1.6, '#f4efe6', [DX + 1.25, 0, -1.25]);
// the billboard and the mountain of boxed microwaves
const board = new THREE.Group(); board.position.set(SX + 2.2, 0, -2.4); scene.add(board);
{ const bb = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 0.06), paint({map: signTex(1024, 620, '#ffe23a', '#1f2a8a', ['$15,000,000,000', 'EVERY YEAR'], 140)})); bb.position.y = 2.25; bb.castShadow = true; board.add(bb);
  for (const x of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.08), M.dark); p.position.set(x, 0.87, -0.05); board.add(p); } }
const boxTex = signTex(256, 256, '#ffffff', '#2a4bd6', [''], 40, true, (g, w, h) => { g.fillStyle = '#3fc8ff'; g.fillRect(0, h * 0.55, w, h * 0.2); });
const boxMat = paint({map: boxTex});
for (let i = 0; i < 45; i++) { const lv = Math.floor(Math.sqrt(i)); const row = i - lv * lv, n = 2 * lv + 1; box(0.3, 0.22, 0.26, boxMat, [SX + 2.2 + (row - lv) * 0.31 * 0.9 + (rnd() - 0.5) * 0.03, 1.05 - lv * 0.2 + 0.11, -1.4 + lv * 0.08], 0.01, [0, (rnd() - 0.5) * 0.3, 0]); if (lv > 5) break; }
const flags = [];
for (let i = 0; i < 12; i++) { const g = new THREE.ConeGeometry(0.07, 0.16, 3); g.rotateX(Math.PI); flags.push(add(g, paint({color: houseCols[i % 6]}), [SX - 2.6 + i * 0.46, 3.05 - Math.sin(i / 11 * Math.PI) * 0.25, -1.9], [0, 0, 0], false)); }

// ---------------------------------------------------------------- light
const hemi = new THREE.HemisphereLight('#ffffff', '#c9b08a', 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);
const MOODS = {
  lab:      {bg: '#ffe9a0', fog: '#fff0b8', density: 0.004, hemi: ['#ffffff', '#b9c9d6', 1.35], sun: ['#fff6e8', 1.6], at: 0, exp: 1.0},
  office:   {bg: '#bff5a8', fog: '#c9f7b6', density: 0.004, hemi: ['#ffffff', '#c9b08a', 1.3], sun: ['#fff4e0', 1.6], at: KX, exp: 1.0},
  show:     {bg: '#a8e2ff', fog: '#b6e8ff', density: 0.004, hemi: ['#ffffff', '#c9b08a', 1.3], sun: ['#fff4e0', 1.6], at: BX, exp: 1.0},
  kitchen:  {bg: '#a8f0d6', fog: '#b6f2de', density: 0.004, hemi: ['#ffffff', '#c9a88a', 1.3], sun: ['#fff1e6', 1.6], at: CX, exp: 1.0},
  street:   {bg: '#7fd0ff', fog: '#9bdaff', density: 0.004, hemi: ['#ffffff', '#d9c08a', 1.25], sun: ['#fff6e0', 1.8], at: SX, exp: 0.95},
};
function mood(n) {
  const m = MOODS[n];
  scene.background.set(m.bg); scene.fog.color.set(m.fog); scene.fog.density = m.density;
  hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2];
  sun.color.set(m.sun[0]); sun.intensity = m.sun[1];
  sun.position.set(m.at + 2.5, 5, 4); sun.target.position.set(m.at, 0.5, -0.5); sun.target.updateMatrixWorld();
  renderer.toneMappingExposure = m.exp;
}

// ---------------------------------------------------------------- the people
// the engineer (hero: bright blue suit, yellow tie), an older colleague (grey hair, orange, lab coat), a lab assistant
// (a woman, pink), the boss (purple), the salesman (yellow), a home-maker (a woman, green, 1967), her son, the crowd
const eng = L.person({seed: 5, hair: '#3a2a1e', top: '#2f7bff', topShade: '#1d58d6', apron: null, hat: false, collar: '#ffffff', tie: '#ffd23f', face: 'smirk', holding: 'none'}, [0, 0, 0], 1.74, 0.26);
const old = L.person({seed: 44, hair: '#dcdcdc', top: '#ff8a1e', topShade: '#d96a0a', apron: '#ffffff', apronShade: '#dfe8ee', flour: false, hat: false, collar: '#ffffff', face: 'smirk', holding: 'none'}, [0, 0, 0], 1.7, 0.26);
const asst = L.person({seed: 8, hair: '#5a2e1a', top: '#ff4fa0', topShade: '#d42f7c', apron: null, hat: false, buttons: true, face: 'happy', holding: 'none'}, [0, 0, 0], 1.62, 0.26);
const boss = L.person({seed: 27, hair: '#1d1d1d', top: '#8a4cff', topShade: '#6a30d6', apron: null, hat: false, collar: '#ffffff', tie: '#7ee04a', face: 'smirk', holding: 'none'}, [KX, 0, 0], 1.76, 0.26);
const sales = L.person({seed: 14, hair: '#c9762e', top: '#ffd23f', topShade: '#e0ae14', apron: null, hat: false, collar: '#ffffff', tie: '#2a4bd6', face: 'happy', holding: 'none'}, [BX, 0, 0], 1.72, 0.26);
const mom = L.person({seed: 19, hair: '#2b211c', top: '#22c04a', topShade: '#169436', apron: '#ffffff', apronShade: '#dfe8ee', flour: false, hat: false, face: 'happy', holding: 'none'}, [CX, 0, 0], 1.64, 0.26);
const kid = L.person({seed: 52, hair: '#7a3a1a', top: '#ff9a2e', topShade: '#d9780a', apron: null, hat: false, face: 'happy', holding: 'none'}, [CX, 0, 0], 1.2, 0.26);
const crowdLooks = [
  {seed: 21, hair: '#2b211c', top: '#ff4fa0', topShade: '#c9387a', face: 'happy'},
  {seed: 31, hair: '#e6e6e6', top: '#3f7fe8', topShade: '#2c5fb6', face: 'smirk', tie: '#ffd23f'},
  {seed: 41, hair: '#7a3a1a', top: '#ffd23f', topShade: '#e0ae14', face: 'shock', buttons: true},
  {seed: 51, hair: '#1d1d1d', top: '#7ee04a', topShade: '#56b02c', face: 'happy'},
  {seed: 61, hair: '#a5642b', top: '#14c2b0', topShade: '#0b958a', face: 'smirk', collar: '#ffffff'},
];
const crowd = crowdLooks.map((l, i) => L.person({apron: null, hat: false, holding: 'none', ...l}, [SX, 0, 0], [1.64, 1.72, 1.75, 1.2, 1.62][i], 0.26));
EX.set(eng, {body: pocketChoc}); EX.set(old, {head: eggFace});
EX.set(asst, {head: longHair('#5a2e1a', '#3fc8ff')}); EX.set(mom, {head: longHair('#2b211c', '#ffd23f')});
EX.set(crowd[0], {head: longHair('#2b211c', '#ffd23f')}); EX.set(crowd[4], {head: longHair('#a5642b', null)});
const ALL = [eng, old, asst, boss, sales, mom, kid, ...crowd];
const place = (p, x, z, show = true) => { p.position.x = x; p.position.z = z; p.visible = show; };
const hideAll = () => ALL.forEach(p => { p.visible = false; });
const fy = h => 1.07 * h / 1.74;
const faceOf = (p, h = 1.74) => [p.position.x, fy(h), p.position.z];

// ---------------------------------------------------------------- timing
const ln = i => LINES[i - 1];
const cut = i => (ln(i).s + ln(i - 1).e) / 2;
const wt = (w, n = 0) => { const f = WORDS.filter(x => x.w.toLowerCase() === w.toLowerCase()); return (f[n] || f[f.length - 1]).s; };
const LOOP = END - 0.9;
const blinkAt = (t, k) => t > k - 0.04 && t < k + 0.03;

function reset() {
  hideAll(); CH.bar = 1; CH.melt = 0; SPLAT = 0;
  bag.position.set(0, -5, 0); bowl.visible = corn.visible = false; pops.forEach(p => { p.position.y = -5; });
  kettle.visible = egg.visible = false; yolk.forEach(y => { y.position.y = -5; });
  mbox.grp.visible = false; mbox.door.rotation.y = 0; plate.position.y = -5; food.position.y = -5; steam.forEach(s => { s.position.y = -5; });
  qm.position.y = -5; handChoc.position.y = -5; handChoc.rotation.set(0, 0, 0);
  form.material.map = formTex.blank; stamp.position.set(DK[0] + 0.25, 0.76, DK[1] + 0.1); bill.position.y = -5;
  curtain.position.y = 0.95; curtain.visible = false; ruler.position.y = -5; kgTag.visible = price.visible = false; big.grp.position.y = 0;
  saleSign.material.map = saleTex.sale; small.door.rotation.y = 0; smallPrice.visible = false; calendar.material.map = calK.b; kbowl.position.y = -5;
  hWins.forEach(w => { w.material.map = curtainWin; }); big2.grp.visible = true;
}
// world motions that loop cleanly (period divides the film); the tube pulses, the dials swing
const per = 2 * Math.PI * Math.round(END) / END;

// the opening frame (and the loop): the engineer stands at the radar machine, a chocolate bar in his pocket
const OPEN = {pos: [0.15, 1.3, 1.35], tgt: [0.55, 1.0, -1.1]};
function openShot(t) {
  mood('lab'); reset();
  place(eng, 0.42, -0.78); place(asst, -1.25, -1.15);
  camera.position.set(...OPEN.pos); camera.lookAt(...OPEN.tgt);
  L.face(eng); L.face(asst);
  act(eng, {face: 'smirk', tilt: 4, lean: 3});
  act(asst, {face: 'happy', tilt: 3});
}

const shots = [];
const S = (from, to, camera, zoom = {}, focusOn, extra = {}) => shots.push({from, to, camera, zoom, focusOn, ...extra});
const engF = () => faceOf(eng);

// 1. (L1) "1945 mein ek engineer...": he stands at the radar machine (the opening frame)
const s2 = wt('radar') - 0.1;
S(0, s2, t => openShot(t), {punches: [[0.0, 0.14, 0.25], [wt('engineer'), 0.1]]}, engF);
// 2. "radar ki machine ke paas khada tha": low close on the glowing machine, his face beside it
const s3 = wt('aur') - 0.1;
S(s2, s3, (t, k) => {
  openShot(t);
  camera.position.set(...mix([0.05, 0.95, 0.55], [0.1, 0.98, 0.4], smooth(k))); camera.lookAt(0.75, 1.2, -1.1);
  L.face(eng); act(eng, {face: 'smirk', tilt: -5 * smooth(at(t, s2, s2 + 0.4)), lean: 3});
}, {start: 1.0, punches: [[s2, 0.18, 0.25], [wt('machine'), 0.15]]}, () => [0.75, 1.2, -1.1]);
// 3. "aur uski jeb mein chocolate pighal gayi": close on the pocket: the bar melts and drips
S(s3, cut(2), (t, k) => {
  openShot(t);
  CH.melt = smooth(at(t, wt('chocolate') - 0.1, wt('gayi') + 0.1));
  camera.position.set(...mix([0.36, 0.86, -0.05], [0.37, 0.85, -0.15], smooth(k))); camera.lookAt(0.44, 0.8, -0.78);
  L.face(eng); act(eng, {face: 'smirk', tilt: 4, lean: 3});
}, {start: 1.0, punches: [[s3, 0.16, 0.25], [wt('pighal'), 0.22]]}, () => [0.45, 0.8, -0.78], {fade: 0});
// 4. (L2) "use gussa nahin aaya": he pulls out the melted bar and looks at it
const s5 = wt('hairaani') - 0.25;
S(cut(2), s5, (t, k) => {
  mood('lab'); reset(); CH.bar = 0;
  place(eng, 0.42, -0.78);
  camera.position.set(...mix([0.55, 1.15, 0.6], [0.52, 1.12, 0.45], smooth(k))); camera.lookAt(0.42, 1.0, -0.78); L.face(eng);
  const up = smooth(at(t, cut(2), cut(2) + 0.45));
  const hp = [0.6, 0.74 + 0.14 * up, -0.6]; handChoc.position.set(...hp); handChoc.rotation.z = 0.2;
  act(eng, {face: t > wt('gussa') + 0.1 ? 'down' : 'smirk', blink: blinkAt(t, wt('gussa') + 0.1), reach: [hp[0], hp[1] - 0.03, hp[2]], tilt: 6 * up});
}, {start: 1.0, punches: [[cut(2), 0.15, 0.25], [wt('nahin'), 0.12]]}, engF);
// 5a. "use hairaani hui": close, his face: shock
const s5b = wt('machine', 1) - 0.1;
S(s5, s5b, (t, k) => {
  mood('lab'); reset(); CH.bar = 0;
  place(eng, 0.42, -0.78);
  camera.position.set(...mix([0.38, 1.08, 0.2], [0.39, 1.07, 0.1], smooth(k))); camera.lookAt(0.43, 1.02, -0.78); L.face(eng);
  const hp = [0.56, 1.0, -0.6]; handChoc.position.set(...hp); handChoc.rotation.z = 0.2;
  act(eng, {face: t > wt('hairaani') ? 'shock' : 'down', blink: blinkAt(t, wt('hairaani')), reach: [hp[0], hp[1] - 0.03, hp[2]], lean: -4 * smooth(at(t, wt('hairaani'), wt('hairaani') + 0.4)), tilt: 6});
}, {start: 1.0, punches: [[s5, 0.15, 0.25], [wt('hairaani'), 0.2]]}, engF, {fade: 0});
// 5b. "machine ne chocolate kaise pighlaayi?": he turns to the machine, a ? pops up
S(s5b, cut(3), (t, k) => {
  mood('lab'); reset(); CH.bar = 0;
  place(eng, 0.3, -0.85);
  camera.position.set(...mix([1.0, 1.2, 1.25], [0.95, 1.18, 1.1], smooth(k))); camera.lookAt(0.45, 1.08, -1.0); L.face(eng);
  const hp = [0.42, 1.0, -0.65]; handChoc.position.set(...hp); handChoc.rotation.z = 0.2;
  const q = smooth(at(t, wt('kaise') - 0.15, wt('kaise') + 0.2));
  qm.position.set(0.5, 1.28 + 0.02 * Math.sin(t * 6), -0.8); qm.scale.setScalar(0.01 + q); qm.lookAt(camera.position);
  act(eng, {face: t > wt('kaise') ? 'smirk' : 'shock', blink: blinkAt(t, wt('kaise')), reach: [hp[0], hp[1] - 0.03, hp[2]], lean: -3, tilt: 7 * q});
}, {start: 1.0, punches: [[s5b, 0.15, 0.25], [wt('kaise'), 0.15]]}, engF);
// 6. (L3) "agle din woh makke ke daane laaya": he walks in with a CORN bag, the assistant watches
const s7 = wt('aur', 1) - 0.1;
S(cut(3), s7, (t, k) => {
  mood('lab'); reset();
  const wk = smooth(at(t, cut(3), s7 - 0.2));
  place(eng, -1.1 + 1.1 * wk, -0.6); place(asst, -1.6, -1.2);
  camera.position.set(...mix([-0.5, 1.3, 2.3], [-0.4, 1.25, 2.0], smooth(k))); camera.lookAt(-0.5, 1.0, -0.8);
  L.face(eng); L.face(asst);
  bag.position.set(eng.position.x + 0.2, 0.62, -0.5);
  act(eng, {face: 'happy', walk: wk < 1 ? t * 9.5 : undefined, bob: wk < 1 ? -Math.abs(Math.sin(t * 9.5)) * 16 : 0, reach: [eng.position.x + 0.2, 0.8, -0.5]});
  act(asst, {face: 'smirk', tilt: 6 * Math.sin(t * 2)});
}, {start: 1.0, punches: [[cut(3), -0.22, 0.4], [wt('daane'), 0.15]]}, () => [-0.3, 1.0, -0.6]);
// 7. "aur machine ke saamne rakh diye": he sets a bowl of kernels on the test table in front of the horn
S(s7, cut(4), (t, k) => {
  mood('lab'); reset();
  place(eng, -0.2, -0.95);
  const p = smooth(at(t, s7, wt('rakh') + 0.1));
  bowl.visible = corn.visible = true;
  bowl.position.set(TT[0] - 0.2 * (1 - p), TT[1] + 0.035 + 0.15 * (1 - p), TT[2] + 0.15 * (1 - p)); corn.position.set(bowl.position.x, bowl.position.y + 0.03, bowl.position.z);
  camera.position.set(0.1, 1.15, 0.75); camera.lookAt(0.02, 0.92, -1.1); L.face(eng);
  act(eng, {face: 'smirk', reach: [bowl.position.x - 0.08, bowl.position.y + 0.02, bowl.position.z], lean: 5 * (1 - p) + 3});
}, {start: 1.0, punches: [[s7, 0.16, 0.25], [wt('rakh'), 0.15]]}, () => [TT[0], 0.9, TT[2]], {fade: 0});
// popcorn flight: from the bowl, each kernel bursts at its own moment
function popcorn(t, t0, spread = 1) {
  pops.forEach(p => {
    const q = t - t0 - p.userData.d; const [vx, vy, vz] = p.userData.v;
    if (q < 0) { p.position.y = -5; return; }
    const y = TT[1] + 0.07 + vy * q * 0.6 - 4.9 * q * q * 0.6;
    p.position.set(TT[0] + vx * q * 0.6 * spread, Math.max(0.02, y), TT[2] + vz * q * 0.6 * spread);
    p.rotation.set(q * 7, q * 5, 0);
  });
}
// 8. (L4) "daane phat phat karke popcorn ban gaye": close on the bowl, the kernels burst
const s9 = wt('poori') - 0.15;
S(cut(4), s9, (t, k) => {
  mood('lab'); reset(); bowl.visible = corn.visible = true;
  place(eng, -0.2, -0.95);
  popcorn(t, wt('phat') - 0.1);
  camera.position.set(...mix([0.05, 0.95, -0.35], [0.08, 0.93, -0.45], smooth(k))); camera.lookAt(0.25, 0.88, -1.25); L.face(eng);
  act(eng, {face: t > wt('phat') + 0.1 ? 'shock' : 'smirk', blink: blinkAt(t, wt('phat') + 0.1), lean: -5 * smooth(at(t, wt('phat'), wt('phat') + 0.4))});
}, {start: 1.0, punches: [[cut(4), 0.15, 0.25], [wt('phat'), 0.2], [wt('popcorn'), 0.12]]}, () => [TT[0], 0.9, TT[2]]);
// 9. "poori lab mein": wide, popcorn rains all over the lab, he laughs, the assistant giggles
S(s9, cut(5), (t, k) => {
  mood('lab'); reset(); bowl.visible = corn.visible = true;
  place(eng, -0.3, -0.75); place(asst, -1.05, -0.95);
  popcorn(t, wt('phat') - 0.1, 1.5);
  camera.position.set(...mix([-0.2, 1.6, 2.6], [-0.2, 1.5, 2.3], smooth(k))); camera.lookAt(-0.2, 1.05, -1.0);
  L.face(eng); L.face(asst);
  act(eng, {face: 'happy', bob: -Math.abs(Math.sin(t * 7)) * 14, wave: 30 + 14 * Math.sin(t * 15)});
  act(asst, {face: t > wt('lab') ? 'happy' : 'shock', blink: blinkAt(t, wt('lab')), lean: -4, tilt: 6});
}, {start: 1.0, punches: [[s9, -0.2, 0.35], [wt('lab'), 0.12]]}, () => [-0.3, 1.0, -0.8]);
// 10. (L5) "phir usne ek anda rakha... anda": the kettle with an egg; the older colleague leans in to peer
const s11 = wt('phata') - 0.3;
S(cut(5), s11, (t, k) => {
  mood('lab'); reset(); kettle.visible = egg.visible = true;
  place(eng, -0.35, -0.9); place(old, 0.25, -0.75);
  camera.position.set(...mix([0.0, 1.45, 1.5], [0.0, 1.4, 1.3], smooth(k))); camera.lookAt(0.0, 0.95, -0.95);
  L.face(eng); L.face(old);
  const peer = smooth(at(t, wt('anda', 1) - 0.4, wt('anda', 1) + 0.1));
  act(eng, {face: 'smirk', reach: [TT[0] - 0.05, TT[1] + 0.15, TT[2] + 0.05], tilt: 5});
  act(old, {face: t > wt('anda', 1) ? 'down' : 'smirk', blink: blinkAt(t, wt('anda', 1)), lean: -14 * peer, tilt: -6 * peer});
}, {start: 1.0, punches: [[cut(5), 0.15, 0.25], [wt('anda'), 0.15]]}, () => [0.0, 1.0, -0.85]);
// 11. "phata, seedha ek saathi ke munh par!": BANG, the egg bursts onto the colleague's face
S(s11, cut(6), (t, k) => {
  mood('lab'); reset(); kettle.visible = true;
  place(old, 0.25, -0.75);
  const b = at(t, wt('phata') - 0.05, wt('phata') + 0.3);
  egg.visible = b <= 0;
  yolk.forEach((y, i) => { if (b <= 0 || b >= 1) { y.position.y = -5; return; } const a = i / 10 * 6.28; y.position.set(TT[0] + Math.cos(a) * 0.3 * b, TT[1] + 0.12 + 0.6 * b - 0.4 * b * b, TT[2] + 0.35 * b + Math.sin(a) * 0.1 * b); });
  SPLAT = smooth(at(t, wt('phata') + 0.15, wt('phata') + 0.4));
  camera.position.set(...mix([0.15, 1.05, 0.55], [0.17, 1.03, 0.45], smooth(k))); camera.lookAt(0.17, 0.95, -0.8); L.face(old);
  const sh = t > wt('phata') + 0.15;
  act(old, {face: sh ? 'shock' : 'down', blink: blinkAt(t, wt('phata') + 0.15), lean: sh ? 6 : -14, tilt: sh ? 4 : -6});
}, {start: 1.0, punches: [[s11, 0.15, 0.25], [wt('phata'), 0.25], [wt('munh'), 0.12]]}, () => [0.2, 0.95, -0.75], {fade: 0});
// 12a. (L6) "usne machine ki kirnein": close on the horn, glowing, pointing at a steel box
const s12b = wt('lohe') - 0.1;
S(cut(6), s12b, (t, k) => {
  mood('lab'); reset(); mbox.grp.visible = true; mbox.door.rotation.y = -1.6;
  camera.position.set(...mix([0.8, 1.12, 0.1], [0.78, 1.1, 0.0], smooth(k))); camera.lookAt(0.38, 0.86, -1.25);
  tube.scale.y = 1 + 0.15 * Math.max(0, Math.sin(t * 9));
}, {start: 1.0, punches: [[cut(6), 0.15, 0.25], [wt('kirnein'), 0.18]]}, () => [0.45, 0.9, -1.25]);
// 12b. "ek lohe ke dibbe mein daalin": he shuts the steel box's door
const s13 = wt('khaana') - 0.2;
S(s12b, s13, (t, k) => {
  mood('lab'); reset(); mbox.grp.visible = true;
  place(eng, -0.3, -0.9);
  const shut = smooth(at(t, wt('dibbe') - 0.2, wt('daalin') + 0.1));
  mbox.door.rotation.y = -1.6 * (1 - shut);
  camera.position.set(...mix([0.3, 1.2, 0.95], [0.28, 1.15, 0.8], smooth(k))); camera.lookAt(-0.05, 0.95, -1.1); L.face(eng);
  act(eng, {face: 'smirk', reach: [TT[0] - 0.22 + 0.15 * shut, TT[1] + 0.2, TT[2] + 0.25], lean: 4, tilt: 4});
}, {start: 1.0, punches: [[s12b, 0.15, 0.25], [wt('dibbe'), 0.15]]}, () => [0.05, 0.95, -1.0]);
// 13. "aur khaana garam hone laga": the door opens, steam rises off a hot plate, the assistant cheers
S(s13, cut(7), (t, k) => {
  mood('lab'); reset(); mbox.grp.visible = true;
  place(eng, -0.3, -0.9); place(asst, -0.85, -1.05);
  const op = smooth(at(t, s13 + 0.05, s13 + 0.45)); mbox.door.rotation.y = -1.6 * op;
  plate.position.set(TT[0] + 0.02, TT[1] + 0.03, TT[2] + 0.05); food.position.set(TT[0] + 0.02, TT[1] + 0.055, TT[2] + 0.05);
  steam.forEach((s, i) => { const q = ((t * 0.7 + i / 8) % 1); s.position.set(TT[0] + 0.02 + 0.03 * Math.sin(i * 2 + t * 3), TT[1] + 0.1 + 0.45 * q * op, TT[2] + 0.1); s.scale.setScalar((0.6 + q) * op + 0.001); });
  camera.position.set(...mix([-0.3, 1.3, 1.6], [-0.3, 1.25, 1.4], smooth(k))); camera.lookAt(-0.35, 0.98, -1.0);
  L.face(eng); L.face(asst);
  act(eng, {face: t > wt('garam') ? 'happy' : 'smirk', blink: blinkAt(t, wt('garam')), lean: -3});
  act(asst, {face: 'happy', bob: -Math.abs(Math.sin(t * 7)) * 12, wave: 30 + 14 * Math.sin(t * 16)});
}, {start: 1.0, punches: [[s13, 0.15, 0.25], [wt('garam'), 0.15]]}, () => [-0.1, 0.95, -1.0]);
// 14. (L7) "company ne iska patent liya": the boss stamps PATENT on the form
const s15 = wt('pehla') - 0.2;
S(cut(7), s15, (t, k) => {
  mood('office'); reset();
  place(boss, DK[0] - 0.05, DK[1] - 0.4); place(eng, DK[0] - 0.62, DK[1] + 0.1);
  const d = at(t, wt('patent') - 0.3, wt('patent') + 0.05), down = Math.sin(Math.min(1, d) * Math.PI / 2) * (1 - at(t, wt('patent') + 0.3, wt('patent') + 0.6));
  stamp.position.set(DK[0] - 0.1, 0.95 - 0.21 * down, DK[1] + 0.05); if (t < wt('patent') - 0.6) stamp.position.y = 0.95;
  if (t > wt('patent')) form.material.map = formTex.done;
  camera.position.set(...mix([DK[0] - 0.33, 1.4, DK[1] + 2.3], [DK[0] - 0.33, 1.35, DK[1] + 2.05], smooth(k))); camera.lookAt(DK[0] - 0.33, 1.05, DK[1] - 0.1);
  L.face(boss); L.face(eng);
  act(boss, {face: t > wt('patent') ? 'happy' : 'smirk', blink: blinkAt(t, wt('patent')), reach: [stamp.position.x, stamp.position.y + 0.12, stamp.position.z], lean: 4});
  act(eng, {face: 'happy', tilt: 5});
}, {start: 1.0, punches: [[cut(7), 0.15, 0.25], [wt('patent'), 0.2]]}, () => [DK[0] - 0.2, 0.9, DK[1]]);
// 15. "aur pehla microwave bana": the showroom, the curtain drops: a huge MICROWAVE
S(s15, cut(8), (t, k) => {
  mood('show'); reset(); curtain.visible = true;
  place(sales, BX - 0.55, -0.75);
  const dr = smooth(at(t, wt('microwave') - 0.3, wt('microwave') + 0.2)); curtain.position.y = 0.95 - 2.2 * dr; curtain.visible = dr < 0.99;
  camera.position.set(...mix([BX + 0.05, 1.4, 2.9], [BX + 0.05, 1.35, 2.6], smooth(k))); camera.lookAt(BX + 0.05, 1.05, -1.0); L.face(sales);
  act(sales, {face: t > wt('microwave') ? 'happy' : 'smirk', blink: blinkAt(t, wt('microwave')), wave: t > wt('microwave') ? 30 + 14 * Math.sin(t * 15) : undefined});
}, {start: 1.0, punches: [[s15, -0.2, 0.35], [wt('microwave'), 0.15]]}, () => [BX + 0.1, 1.0, -1.0]);
// 16. (L8) "par woh lagbhag chhah foot lamba tha": the 6 FT ruler slides up beside it, the camera tilts up
const s17 = wt('teen') - 0.15;
S(cut(8), s17, (t, k) => {
  mood('show'); reset();
  place(sales, BX - 0.75, -0.55);
  ruler.position.y = -1.95 * (1 - smooth(at(t, wt('chhah') - 0.35, wt('chhah') + 0.1)));
  camera.position.set(...mix([BX - 0.3, 0.95, 2.4], [BX - 0.3, 1.3, 2.3], smooth(k))); camera.lookAt(...mix([BX - 0.3, 0.9, -1.0], [BX - 0.3, 1.35, -1.0], smooth(k))); L.face(sales);
  act(sales, {face: t > wt('foot') ? 'shock' : 'smirk', blink: blinkAt(t, wt('foot')), lean: -5 * smooth(at(t, wt('foot'), wt('foot') + 0.4)), tilt: -8 * smooth(at(t, wt('foot'), wt('foot') + 0.4))});
}, {start: 1.0, punches: [[cut(8), 0.15, 0.25], [wt('chhah'), 0.15]]}, () => [BX - 0.2, 1.2, -1.0]);
// 17. "teen sau kilo se bhaari": it thumps down, the 340 KG tag pops up, the salesman jumps
const s18 = wt('paanch') - 0.2;
S(s17, s18, (t, k) => {
  mood('show'); reset();
  place(sales, BX - 0.35, -0.6);
  const th = at(t, wt('kilo') - 0.25, wt('kilo') + 0.05); big.grp.position.y = th < 1 ? 0.12 * Math.sin(th * Math.PI) : 0;
  kgTag.visible = t > wt('kilo'); kgTag.scale.setScalar(Math.min(1, (t - wt('kilo')) * 5) + 0.01);
  camera.position.set(BX - 0.15, 0.95, 1.9); camera.lookAt(BX - 0.05, 0.72, -1.0); L.face(sales);
  const j = t > wt('kilo') ? Math.max(0, Math.sin((t - wt('kilo')) * 9)) * Math.exp(-(t - wt('kilo')) * 3) : 0;
  act(sales, {face: t > wt('kilo') ? 'shock' : 'smirk', blink: blinkAt(t, wt('kilo')), bob: -60 * j});
}, {start: 1.0, punches: [[s17, 0.15, 0.25], [wt('kilo'), 0.22]]}, () => [BX - 0.1, 0.6, -1.0], {fade: 0});
// 18. "aur paanch hazaar dollar ka": the $5,000 tag swings on; a customer couple gasps
S(s18, cut(9), (t, k) => {
  mood('show'); reset();
  place(crowd[1], BX - 0.3, -0.45); place(crowd[0], BX - 0.88, -0.6);
  const sw = smooth(at(t, wt('dollar') - 0.4, wt('dollar'))); price.visible = true; price.position.set(BX + 0.62, 1.2 + 0.6 * (1 - sw), -0.66); price.rotation.z = 0.15 + 0.3 * Math.sin(t * 6) * (1 - at(t, wt('dollar'), wt('dollar') + 0.6));
  camera.position.set(...mix([BX - 0.05, 1.3, 2.1], [BX - 0.05, 1.25, 1.85], smooth(k))); camera.lookAt(BX - 0.2, 1.05, -0.8);
  L.face(crowd[0]); L.face(crowd[1]);
  act(crowd[1], {face: t > wt('dollar') ? 'shock' : 'smirk', blink: blinkAt(t, wt('dollar')), lean: -6 * smooth(at(t, wt('dollar'), wt('dollar') + 0.4))});
  act(crowd[0], {face: t > wt('dollar') + 0.1 ? 'shock' : 'happy', blink: blinkAt(t, wt('dollar') + 0.1), tilt: -7});
}, {start: 1.0, punches: [[s18, 0.15, 0.25], [wt('dollar'), 0.2]]}, () => [BX - 0.2, 1.05, -0.6]);
// 19. (L9) "koi use ghar mein rakh hi nahin sakta tha": the oven towers over a little house door; the owner shakes his head
const s20 = wt('Woh', 2) - 0.1;
S(cut(9), s20, (t, k) => {
  mood('street'); reset();
  place(crowd[2], DX + 0.05, -0.7);
  camera.position.set(...mix([DX + 0.5, 1.3, 2.6], [DX + 0.5, 1.25, 2.3], smooth(k))); camera.lookAt(DX + 0.5, 1.0, -1.2); L.face(crowd[2]);
  const no = at(t, wt('nahin', 1) - 0.2, s20);
  act(crowd[2], {face: t > wt('nahin', 1) ? 'angry' : 'shock', blink: blinkAt(t, wt('nahin', 1)), tilt: 9 * Math.sin(no * Math.PI * 3), armL: -90});
}, {start: 1.0, punches: [[cut(9), 0.15, 0.25], [wt('ghar'), 0.15]]}, () => [DX + 0.5, 1.0, -1.1]);
// 20. "woh bilkul nahin bika": the empty showroom, SOLD: 0, dust; the salesman sags
S(s20, cut(10), (t, k) => {
  mood('show'); reset(); saleSign.material.map = t > wt('bilkul') ? saleTex.none : saleTex.sale;
  place(sales, BX - 0.75, -0.8);
  camera.position.set(BX - 0.95, 1.3, 1.4); camera.lookAt(BX - 0.95, 1.32, -1.2); L.face(sales);
  const sag = smooth(at(t, wt('bilkul'), wt('bilkul') + 0.5));
  act(sales, {face: t > wt('bilkul') ? 'tired' : 'smirk', blink: blinkAt(t, wt('bilkul')), lean: 5 * sag, tilt: -9 * sag});
}, {start: 1.0, punches: [[s20, 0.15, 0.25], [wt('bika'), 0.18]]}, () => [BX - 0.85, 1.1, -0.9]);
// 21. (L10) "bees saal baad ek chhota microwave aaya": the kitchen, the calendar flips 1947 -> 1967, a small oven, $495
const s22 = wt('aur', 5) - 0.15;
S(cut(10), s22, (t, k) => {
  mood('kitchen'); reset(); calendar.material.map = t > wt('saal') ? calK.b : calK.a;
  place(mom, CX - 0.85, -0.95);
  smallPrice.visible = t > wt('chhota'); smallPrice.scale.setScalar(Math.min(1, (t - wt('chhota')) * 5) + 0.01);
  const op = smooth(at(t, wt('microwave', 1) - 0.1, wt('microwave', 1) + 0.35)); small.door.rotation.y = -1.4 * op;
  camera.position.set(...mix([CX - 0.5, 1.4, 1.7], [CX - 0.5, 1.35, 1.45], smooth(k))); camera.lookAt(CX - 0.5, 1.1, -1.3); L.face(mom);
  act(mom, {face: t > wt('microwave', 1) ? 'happy' : 'smirk', blink: blinkAt(t, wt('microwave', 1)), reach: [CX - 0.45 + 0.1 * op, 1.15, -1.1], lean: 4});
}, {start: 1.0, punches: [[cut(10), 0.15, 0.25], [wt('chhota'), 0.15]]}, () => [CX - 0.4, 1.1, -1.3]);
// 22. "aur woh har ghar mein pahunch gaya": the street; one window after another shows a little microwave
S(s22, cut(11), (t, k) => {
  mood('street'); reset();
  big2.grp.visible = false; hWins.forEach((w, i) => { if (t > s22 + 0.15 + i * 0.22) w.material.map = mwWin; });
  place(kid, SX - 0.3, -0.2); place(crowd[4], SX + 0.25, -0.4);
  camera.position.set(...mix([SX, 1.3, 2.6], [SX, 1.28, 2.3], smooth(k))); camera.lookAt(SX, 1.05, -2.6);
  L.face(kid); L.face(crowd[4]);
  act(kid, {face: 'happy', bob: -Math.abs(Math.sin(t * 8)) * 18, wave: 30 + 14 * Math.sin(t * 16)});
  act(crowd[4], {face: t > wt('ghar', 1) ? 'happy' : 'smirk', blink: blinkAt(t, wt('ghar', 1)), tilt: 6});
}, {start: 1.0, punches: [[s22, -0.2, 0.35], [wt('pahunch'), 0.12]]}, () => [SX, 1.0, -2.0]);
// 23. (L11) today: $15,000,000,000 every year, the billboard and a mountain of boxes; pull back
S(cut(11), cut(12), (t, k) => {
  mood('street'); reset(); big2.grp.visible = false; hWins.forEach(w => { w.material.map = mwWin; });
  crowd.forEach((p, i) => place(p, SX + 1.0 + i * 0.5, -0.2 + (i % 2) * 0.45));
  camera.position.set(...mix([SX + 2.2, 1.9, 2.0], [SX + 2.0, 1.7, 3.6], smooth(k))); camera.lookAt(SX + 2.2, 1.6, -2.0);
  crowd.forEach(L.face); crowd.forEach((p, i) => act(p, {face: i === 2 ? 'shock' : 'happy', bob: -Math.abs(Math.sin(t * 7 + i)) * 12}));
}, {start: 1.05, creep: -0.1, punches: [[cut(11), 0.15, 0.25], [wt('lakh'), 0.1], [wt('microwave', 2), -0.25, 0.8]]}, () => [SX + 2.2, 2.2, -2.4]);
// 24. (L12) "aur us engineer ko iske liye company se mile...": the boss hands him a small note
const s25 = wt('sirf') - 0.1;
S(cut(12), s25, (t, k) => {
  mood('office'); reset(); form.material.map = formTex.done;
  place(boss, DK[0] - 0.05, DK[1] - 0.4); place(eng, DK[0] - 0.6, DK[1] + 0.15);
  const g = smooth(at(t, wt('company', 1) - 0.4, wt('mile')));
  const bp = [DK[0] - 0.05 - 0.45 * g, 0.86, DK[1] + 0.2]; bill.position.set(...bp); bill.lookAt(camera.position);
  camera.position.set(...mix([DK[0] - 0.33, 1.35, DK[1] + 2.3], [DK[0] - 0.33, 1.3, DK[1] + 2.05], smooth(k))); camera.lookAt(DK[0] - 0.33, 1.08, DK[1]);
  bill.lookAt(camera.position);
  L.face(boss); L.face(eng);
  act(boss, {face: 'happy', reach: g < 0.95 ? [bp[0] + 0.05, bp[1], bp[2]] : undefined, lean: 4 * g});
  act(eng, {face: 'happy', reach: g > 0.6 ? [bp[0] - 0.04, bp[1], bp[2]] : undefined, tilt: 5});
}, {start: 1.0, punches: [[cut(12), 0.15, 0.25], [wt('engineer', 1), 0.12]]}, () => [DK[0] - 0.3, 1.0, DK[1]]);
// 25. "sirf do dollar": close: he holds up the $2 note, his face falls
S(s25, cut(13), (t, k) => {
  mood('office'); reset();
  place(eng, DK[0] - 0.65, DK[1] + 0.15);
  const up = smooth(at(t, s25, s25 + 0.45));
  const bp = [DK[0] - 0.45, 0.72 + 0.12 * up, DK[1] + 0.4];
  camera.position.set(...mix([DK[0] - 0.55, 1.05, DK[1] + 1.35], [DK[0] - 0.55, 1.03, DK[1] + 1.2], smooth(k))); camera.lookAt(DK[0] - 0.58, 0.92, DK[1]);
  bill.position.set(...bp); bill.lookAt(camera.position); L.face(eng);
  act(eng, {face: t > wt('do') ? 'tired' : 'smirk', blink: blinkAt(t, wt('do')), reach: [bp[0] + 0.06, bp[1] - 0.02, bp[2]], tilt: -8 * smooth(at(t, wt('do'), wt('do') + 0.4))});
}, {start: 1.0, punches: [[s25, 0.15, 0.25], [wt('do'), 0.22]]}, () => [DK[0] - 0.58, 1.0, DK[1] + 0.3]);
// 26. (L13) "sab ek pighli hui chocolate ki wajah se": back at the machine, the melted bar, he laughs
S(cut(13), LOOP, (t, k) => {
  mood('lab'); reset(); CH.melt = 1;
  place(eng, 0.42, -0.78);
  camera.position.set(...mix([0.75, 1.2, 1.0], [0.7, 1.16, 0.8], smooth(k))); camera.lookAt(0.5, 1.02, -0.9); L.face(eng);
  act(eng, {face: t > wt('chocolate', 2) ? 'happy' : 'smirk', blink: blinkAt(t, wt('chocolate', 2)), tilt: 7 * smooth(at(t, wt('pighli'), wt('pighli') + 0.4)), lean: 3});
}, {start: 1.0, punches: [[cut(13), 0.15, 0.25], [wt('pighli'), 0.18]]}, engF);
// 27. the loop: land exactly on the opening frame
S(LOOP, END, t => openShot(0), {start: 1, creep: 0, punches: []}, engF);

L.play({
  seconds: END, fade: 0.2, shots, captions: [],
  world(t) {
    const w = Math.sin(t * per);
    tube.scale.set(1 + 0.04 * w, 1, 1 + 0.04 * w);
    dials.forEach((d, i) => { d.rotation.z = 0.5 * Math.sin(t * per + i); });
    flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(t * per * 0.5 + i); });
    clockHand.rotation.z = 0.3 * Math.sin(t * per * 0.25);
  },
});
