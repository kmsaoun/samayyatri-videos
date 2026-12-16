// Sachchi Kahaani #15 "Galti Ka Gond" (Post-it notes, 1968-1980). Cartoon test 2. No Blender.
// Built from en03 Popsicle (english/source/popsicle). Timings come from the Hindi voice: times.js.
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
const NOTE = ['#ffe23a', '#ff5fa2', '#3fc8ff', '#7ee04a', '#ff9a2e'];
const M = {
  trim: paint({color: '#ffffff'}), dark: paint({color: '#4a3426'}),
  bench: paint({map: wood('#e9a85a', 3)}), steel: paint({color: '#cfd8e0', metalness: 0.35, roughness: 0.45}),
  glass: paint({color: '#d9f3ff', roughness: 0.15, transparent: true, opacity: 0.55}),
  cork: paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#e0a868'; g.fillRect(0, 0, w, h); brush(g, w, h, '#c98d4c', 300, 6, 0.6); brush(g, w, h, '#f0c48a', 200, 5, 0.5); })}),
  paper: paint({color: '#ffffff', side: THREE.DoubleSide}),
  note: paint({color: NOTE[0], side: THREE.DoubleSide}),
  noteWrite: paint({map: signTex(256, 256, NOTE[0], '#2a4bd6', ['OK?'], 120, false), side: THREE.DoubleSide}),
  sky: new THREE.MeshBasicMaterial({map: tex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#3fb4ff'); grd.addColorStop(1, '#bfe9ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (const [x, y, s] of [[150, 150, 50], [210, 140, 40], [380, 260, 45], [430, 250, 35]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  })}),
  bulb: new THREE.MeshBasicMaterial({color: '#fff36a', toneMapped: false}),
};
M.bulb.color.multiplyScalar(1.3);
const noteMats = NOTE.map(c => paint({color: c, side: THREE.DoubleSide}));
const pad = (col, at, rot = [0, 0, 0], n = 1) => box(0.078, 0.012 * n, 0.078, noteMats[col % 5], at, 0.003, rot);
const flatNote = (col, at, rot = [0, 0, 0], s = 0.078) => add(new THREE.PlaneGeometry(s, s), typeof col === 'number' ? noteMats[col % 5] : col, at, rot, false);
const win = (x, y, z, w = 0.9, h = 0.9) => {
  add(new THREE.PlaneGeometry(w, h), M.sky, [x, y, z], [0, 0, 0], false);
  box(w + 0.12, 0.08, 0.1, M.trim, [x, y + h / 2 + 0.04, z + 0.03]); box(w + 0.2, 0.08, 0.16, M.trim, [x, y - h / 2 - 0.04, z + 0.05]);
  box(0.08, h + 0.1, 0.1, M.trim, [x - w / 2 - 0.04, y, z + 0.03]); box(0.08, h + 0.1, 0.1, M.trim, [x + w / 2 + 0.04, y, z + 0.03]);
  box(0.05, h, 0.06, M.trim, [x, y, z + 0.03], 0.01);
};

// ---------------------------------------------------------------- SET A: the lab, 1968 (x = 0)
add(new THREE.PlaneGeometry(10, 10), checker('#2f6fe8', '#ffe45a', 8, [3, 3]), [0, 0, 0], [-Math.PI / 2, 0, 0], false);
box(7, 3.2, 0.2, tiles('#7fe6d2', 10, [2, 1]), [0, 1.6, -1.9], 0.01);
box(0.2, 3.2, 6, tiles('#7fe6d2', 10, [2, 1]), [-2.6, 1.6, 0], 0.01); box(0.2, 3.2, 6, tiles('#7fe6d2', 10, [2, 1]), [2.6, 1.6, 0], 0.01);
win(1.55, 1.75, -1.79);
// the bench
const BT = 0.72, BZ = -0.95;
box(2.0, 0.06, 0.6, M.bench, [0.35, BT - 0.03, BZ], 0.01);
box(1.9, BT - 0.12, 0.5, paint({color: '#ff7a3c'}), [0.35, (BT - 0.06) / 2, BZ - 0.02], 0.02);
for (const x of [-0.25, 0.35, 0.95]) add(new THREE.SphereGeometry(0.02, 10, 8), M.steel, [x, BT - 0.2, BZ + 0.24]);
// beakers with bright liquids
const beaker = (x, z, r, h, col) => {
  add(new THREE.CylinderGeometry(r, r * 0.95, h, 20, 1, true), M.glass, [x, BT + h / 2, z], [0, 0, 0], false);
  add(new THREE.CylinderGeometry(r * 0.93, r * 0.9, h * 0.6, 20), paint({color: col, roughness: 0.3}), [x, BT + h * 0.3, z]);
};
beaker(-0.45, BZ - 0.12, 0.05, 0.16, '#ff3f8e'); beaker(-0.3, BZ + 0.05, 0.035, 0.12, '#3fc8ff'); beaker(0.85, BZ - 0.1, 0.045, 0.2, '#7ee04a');
beaker(1.05, BZ + 0.08, 0.04, 0.13, '#ffb52e'); beaker(1.2, BZ - 0.15, 0.03, 0.18, '#a85cff');
// the big glue pot, its label, its stirring stick
const POT = [0.3, BT, BZ + 0.05];
add(new THREE.CylinderGeometry(0.095, 0.09, 0.2, 28, 1, true), M.glass, [POT[0], POT[1] + 0.1, POT[2]], [0, 0, 0], false);
const glue = add(new THREE.CylinderGeometry(0.088, 0.085, 0.15, 28), paint({color: '#fff6d8', roughness: 0.35}), [POT[0], POT[1] + 0.075, POT[2]]);
const potLabel = {strong: signTex(512, 256, '#ff3f3f', '#ffffff', ['STRONG', 'GLUE'], 100), weak: signTex(512, 256, '#3fc8ff', '#ffffff', ['WEAK', 'GLUE'], 100)};
const label = add(new THREE.PlaneGeometry(0.15, 0.075), paint({map: potLabel.strong}), [POT[0], POT[1] + 0.085, POT[2] + 0.097], [0, 0, 0], false);
const stick = add(new THREE.BoxGeometry(0.014, 0.3, 0.014), paint({color: '#c98a4a'}), [POT[0], POT[1] + 0.2, POT[2]]);
// the cork board on the wall, the test paper and the first yellow note
const CB = [-1.05, 1.45, -1.79];
box(1.1, 0.8, 0.04, M.cork, CB, 0.01); box(1.18, 0.05, 0.05, M.bench, [CB[0], CB[1] + 0.42, CB[2] + 0.02]); box(1.18, 0.05, 0.05, M.bench, [CB[0], CB[1] - 0.42, CB[2] + 0.02]);
const testPaper = add(new THREE.PlaneGeometry(0.3, 0.4), paint({map: signTex(300, 400, '#ffffff', '#ff3f3f', ['TEST'], 80, false), side: THREE.DoubleSide}), [CB[0] - 0.15, CB[1], CB[2] + 0.03], [0, 0, 0], false);
const wallNote = flatNote(0, [CB[0] + 0.25, CB[1] + 0.1, CB[2] + 0.03], [0, 0, 0], 0.12);
for (let i = 0; i < 4; i++) flatNote(['#ffffff', '#e8f4ff', '#fff1d6', '#ffffff'][i] === '#ffffff' ? M.paper : M.paper, [CB[0] + 0.3 + (i % 2) * 0.14, CB[1] - 0.18 - Math.floor(i / 2) * 0.12, CB[2] + 0.025], [0, 0, (rnd() - 0.5) * 0.3], 0.1);
// shelf with bottles, a project poster (joke prop) and a lab sign
box(1.6, 0.05, 0.25, M.bench, [0.55, 1.75, -1.7]);
for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.05, 0.05, 0.16 + (i % 3) * 0.05, 16), paint({color: ['#ff3f8e', '#3fc8ff', '#7ee04a', '#ffb52e', '#a85cff', '#ff6a3c', '#2fd6b4'][i]}), [-0.1 + i * 0.21, 1.86 + (i % 3) * 0.025, -1.68]);
add(new THREE.PlaneGeometry(0.62, 0.44), paint({map: signTex(620, 440, '#ffe23a', '#e8243c', ['STRONG', 'GLUE!!!'], 150)}), [0.0, 2.35, -1.79], [0, 0, 0.05], false);
add(new THREE.PlaneGeometry(0.5, 0.2), paint({map: signTex(500, 200, '#2a4bd6', '#ffffff', ['LAB 1968'], 110)}), [-1.05, 2.15, -1.79], [0, 0, 0], false);
add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 24), paint({color: '#ffffff'}), [1.55, 2.5, -1.78], [Math.PI / 2, 0, 0]);   // wall clock
const clockHand = add(new THREE.BoxGeometry(0.012, 0.1, 0.01), M.dark, [1.55, 2.5, -1.75], [0, 0, 0], false);
// the idea bulb (pops over a head)
const idea = add(new THREE.SphereGeometry(0.07, 18, 14), M.bulb, [0, -5, 0], [0, 0, 0], false);

// ---------------------------------------------------------------- SET B: the office (x = 40)
const KX = 40;
add(new THREE.PlaneGeometry(10, 10), paint({map: wood('#ffb45a', 8, true)}), [KX, 0, 0], [-Math.PI / 2, 0, 0], false);
const offWall = paint({map: tex(1024, 1024, (g, w, h) => { g.fillStyle = '#cdb6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b494ff'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 22, h); }, [2, 1])});
box(7, 3.2, 0.2, offWall, [KX, 1.6, -1.9], 0.01);
box(0.2, 3.2, 6, offWall, [KX - 2.6, 1.6, 0], 0.01); box(0.2, 3.2, 6, offWall, [KX + 2.6, 1.6, 0], 0.01);
win(KX - 1.5, 1.8, -1.79, 1.0, 1.0);
// two desks: the singer's (left) and the boss's (right)
const desk = (x, z, col) => {
  box(1.1, 0.05, 0.6, paint({map: wood(col, 3)}), [x, 0.7, z], 0.01);
  box(0.4, 0.62, 0.55, paint({color: shade(col, -0.08)}), [x + 0.33, 0.34, z], 0.02);
  for (const dx of [-0.5]) for (const dz of [-0.25, 0.25]) box(0.05, 0.68, 0.05, M.dark, [x + dx, 0.34, z + dz]);
};
const D1 = [KX - 0.45, -0.85], D2 = [KX + 1.25, -0.95];
desk(D1[0], D1[1], '#e9a85a'); desk(D2[0], D2[1], '#c9864a');
box(0.3, 0.2, 0.22, paint({color: '#3f7fe8'}), [D1[0] - 0.25, 0.83, D1[1] - 0.12], 0.02);       // a typewriter
box(0.26, 0.04, 0.12, M.dark, [D1[0] - 0.25, 0.74, D1[1] + 0.04], 0.01);
add(new THREE.PlaneGeometry(0.2, 0.26), M.paper, [D1[0] - 0.25, 0.98, D1[1] - 0.2], [-0.3, 0, 0], false);
const pencil = add(new THREE.BoxGeometry(0.012, 0.012, 0.14), paint({color: '#ffcf2e'}), [D1[0] + 0.05, 0.74, D1[1] + 0.05]);
const deskNote = flatNote(M.noteWrite, [D1[0] + 0.05, 0.728, D1[1] + 0.05], [-Math.PI / 2, 0, 0], 0.11);
// the boss's file and the note stuck on it
const FILE = [D2[0] - 0.1, 0.735, D2[1] + 0.05];
box(0.3, 0.02, 0.22, paint({color: '#f2b84b'}), FILE, 0.005);
add(new THREE.PlaneGeometry(0.2, 0.06), paint({map: signTex(256, 80, '#ffffff', '#3a2a1e', ['REPORT'], 56, false)}), [FILE[0] - 0.02, FILE[1] + 0.012, FILE[2] - 0.05], [-Math.PI / 2, 0, 0], false);
const fileNote = flatNote(M.noteWrite, [FILE[0] + 0.07, FILE[1] + 0.013, FILE[2] + 0.04], [-Math.PI / 2, 0, 0.2], 0.1);
add(new THREE.PlaneGeometry(0.34, 0.1), paint({map: signTex(340, 100, '#3a2a1e', '#ffd640', ['BOSS'], 70)}), [D2[0], 0.79, D2[1] + 0.2], [-0.2, 0, 0], false);
// a file cabinet, a water cooler, a plant, a calendar (1968 -> 1973) and a joke poster
box(0.5, 1.2, 0.5, paint({color: '#2fd6b4'}), [KX + 2.1, 0.6, -1.5], 0.02);
for (const y of [0.3, 0.7, 1.05]) box(0.2, 0.04, 0.03, M.steel, [KX + 2.1, y, -1.24], 0.01);
add(new THREE.CylinderGeometry(0.14, 0.14, 0.35, 20), paint({color: '#8fdcff', roughness: 0.2}), [KX - 2.1, 1.25, -1.4]);
box(0.34, 1.05, 0.34, paint({color: '#ffffff'}), [KX - 2.1, 0.53, -1.4], 0.03);
add(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 16), paint({color: '#ff6a3c'}), [KX - 1.0, 0.15, -1.55]);
add(new THREE.SphereGeometry(0.3, 14, 12), paint({color: '#3fbf4a'}), [KX - 1.0, 0.55, -1.55]);
const YEARS = [1968, 1969, 1970, 1971, 1972, 1973, 1974];
const calTex = YEARS.map(y => signTex(256, 320, '#ffffff', '#2a1d16', ['' + y], 92, true, (g, w) => { g.fillStyle = '#ff3f3f'; g.fillRect(14, 14, w - 28, 60); }));
const calendar = add(new THREE.PlaneGeometry(0.42, 0.52), paint({map: calTex[0]}), [KX + 0.2, 2.0, -1.79], [0, 0, 0], false);
add(new THREE.PlaneGeometry(0.6, 0.42), paint({map: signTex(600, 420, '#ff5fa2', '#ffffff', ['GOT AN', 'IDEA?'], 130)}), [KX + 1.15, 2.05, -1.79], [0, 0, -0.04], false);

// ---------------------------------------------------------------- SET D: the choir room (x = 120)
const CX = 120;
add(new THREE.PlaneGeometry(10, 10), paint({map: wood('#ffa94a', 8, true)}), [CX, 0, 0], [-Math.PI / 2, 0, 0], false);
const choirWall = paint({map: tex(1024, 1024, (g, w, h) => { g.fillStyle = '#ff9fc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let y = 32; y < h; y += 96) for (let x = (y / 96 % 2) * 48 + 24; x < w; x += 96) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } }, [2, 1])});
box(7, 3.2, 0.2, choirWall, [CX, 1.6, -1.9], 0.01);
box(0.2, 3.2, 6, choirWall, [CX - 2.6, 1.6, 0], 0.01); box(0.2, 3.2, 6, choirWall, [CX + 2.6, 1.6, 0], 0.01);
win(CX + 1.6, 1.8, -1.79, 0.8, 1.0);
// a piano, music notes on the wall, the sign
box(1.3, 0.9, 0.45, paint({color: '#5a3a8a'}), [CX - 1.5, 0.45, -1.55], 0.03);
box(1.2, 0.05, 0.18, paint({color: '#ffffff'}), [CX - 1.5, 0.78, -1.28], 0.01);
for (let i = 0; i < 12; i++) box(0.03, 0.02, 0.1, M.dark, [CX - 2.03 + i * 0.1, 0.81, -1.32], 0.005);
add(new THREE.PlaneGeometry(0.9, 0.3), paint({map: signTex(900, 300, '#3fc8ff', '#ffffff', ['CHOIR'], 190)}), [CX, 2.45, -1.79], [0, 0, 0], false);
const noteSym = [];
for (let i = 0; i < 6; i++) noteSym.push(add(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({map: tex(256, 256, (g, w, h) => { g.fillStyle = '#5a3a8a'; g.beginPath(); g.ellipse(90, 190, 46, 34, -0.4, 0, 7); g.fill(); g.fillRect(124, 40, 16, 150); g.fillRect(124, 40, 80, 22); }), transparent: true}), [CX - 1.2 + i * 0.5, 1.9 + (i % 2) * 0.3, -1.78], [0, 0, 0], false));
// the songbook with paper bookmarks (held by the singer)
const book = new THREE.Group(); scene.add(book);
const bookCover = paint({color: '#e8243c'}), pageM = paint({color: '#fffaf0'});
const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.21, 0.01), bookCover); coverL.position.set(-0.075, 0, 0); book.add(coverL);
const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.21, 0.01), bookCover); coverR.position.set(0.075, 0, 0); book.add(coverR);
const pageL = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.2), paint({map: tex(256, 360, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); for (let y = 40; y < h - 20; y += 34) line(g, 20, y, w - 20, y, 3, 'rgba(90,58,138,0.6)'); })}));
pageL.position.set(-0.072, 0, 0.007); book.add(pageL);
const pageR = pageL.clone(); pageR.position.set(0.072, 0, 0.007); book.add(pageR);
const marks = [];
for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.12), M.paper); m.position.set(0.04 + i * 0.03, 0.12, 0.009); book.add(m); marks.push(m); }
const bookNote = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), noteMats[0]); bookNote.position.set(0.1, 0.1, 0.01); bookNote.visible = false; book.add(bookNote);
const sparkle = [];
for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), M.bulb); s.visible = false; book.add(s); sparkle.push(s); }

// ---------------------------------------------------------------- SET C: the street, 1977-today (x = 80)
const BX = 80;
add(new THREE.PlaneGeometry(16, 12), tiles('#ffd47a', 12, [4, 4]), [BX, 0, 0], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({map: tex(1024, 512, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#1fa0ff'); grd.addColorStop(1, '#8fd8ff'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const cols = ['#ff6a3c', '#ffd23f', '#2fd6b4', '#ff5fa2', '#a85cff', '#7ee04a', '#3f7fe8'];
  for (let i = 0; i < 14; i++) { const x = i * 75, bh = 140 + rnd() * 180; g.fillStyle = cols[i % 7]; g.fillRect(x, h - bh, 70, bh);
    g.fillStyle = '#ffffff'; for (let y = h - bh + 20; y < h - 20; y += 36) for (let k = 0; k < 3; k++) g.fillRect(x + 8 + k * 21, y, 12, 18);
    line(g, x, h - bh, x + 70, h - bh, 4); line(g, x, h - bh, x, h, 4); line(g, x + 70, h - bh, x + 70, h, 4); }
})}), [BX, 3.5, -7], [0, 0, 0], false);
// the shop stand: booth, striped awning, the name sign
box(1.8, 1.0, 0.6, paint({map: wood('#ffd23f', 5, true)}), [BX, 0.5, -1.2], 0.02);
box(1.9, 0.06, 0.7, M.bench, [BX, 1.03, -1.15], 0.01);
for (const x of [-0.85, 0.85]) box(0.07, 1.4, 0.07, M.dark, [BX + x, 1.7, -1.4]);
for (let i = 0; i < 8; i++) box(0.25, 0.05, 0.9, paint({color: i % 2 ? '#ffffff' : '#ff3f8e'}), [BX - 0.875 + i * 0.25, 2.45, -1.05], 0.01, [0.28, 0, 0]);
const nameTex = {
  neu: signTex(1024, 300, '#ffffff', '#2a4bd6', ['NEW NOTES  25¢'], 150),
  free: signTex(1024, 300, '#ff3f3f', '#ffffff', ['FREE!'], 210),
};
const nameSign = add(new THREE.PlaneGeometry(1.7, 0.5), paint({map: nameTex.neu}), [BX, 2.72, -1.35], [0, 0, 0], false);
// pads on the counter
const counterPads = [];
for (let i = 0; i < 10; i++) counterPads.push(pad(i, [BX - 0.7 + i * 0.155, 1.08 + (i % 3) * 0.012, -1.1], [0, (rnd() - 0.5) * 0.5, 0], 3));
const fallPad = pad(0, [BX + 0.55, 1.12, -1.05], [0, 0, 0], 4);
// the 90% board and the billboard for the ending
const ninety = new THREE.Group(); ninety.position.set(BX - 1.5, 0, -1.6); scene.add(ninety);
const nb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.05), paint({map: signTex(800, 560, '#7ee04a', '#ffffff', ['90%', 'YES!'], 230)})); nb.position.y = 1.9; ninety.add(nb);
const nbp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.6, 0.07), M.dark); nbp.position.y = 0.8; ninety.add(nbp);
const bill = new THREE.Group(); bill.position.set(BX + 2.2, 0, -2.4); scene.add(bill);
const billBoard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), paint({map: signTex(1024, 640, '#ffe23a', '#1f2a8a', ['50,000,000,000', 'EVERY YEAR'], 150)})); billBoard.position.y = 2.2; billBoard.castShadow = true; bill.add(billBoard);
for (const x of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.08), M.dark); p.position.set(x, 0.85, -0.05); bill.add(p); }
// a mountain of notes beside the billboard
for (let i = 0; i < 110; i++) {
  const a = rnd() * 6.28, r = rnd() * 0.85, y = 0.03 + (0.85 - r) * 0.9 * rnd();
  pad(i, [BX + 2.2 + Math.cos(a) * r, y, -1.5 + Math.sin(a) * r * 0.6], [rnd() * 3, rnd() * 3, rnd() * 3], 2);
}
// bunting with note-coloured flags
const flags = [];
for (let i = 0; i < 12; i++) { const g = new THREE.ConeGeometry(0.07, 0.16, 3); g.rotateX(Math.PI); flags.push(add(g, noteMats[i % 5], [BX - 2.6 + i * 0.46, 3.05 - Math.sin(i / 11 * Math.PI) * 0.25, -1.9], [0, 0, 0], false)); }
// flying free notes (handed out)
const flyers = [];
for (let i = 0; i < 14; i++) flyers.push(flatNote(i, [BX, -5, 0], [0, 0, 0], 0.09));

// ---------------------------------------------------------------- light
const hemi = new THREE.HemisphereLight('#ffffff', '#c9b08a', 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);
const MOODS = {
  lab:    {bg: '#a8eee0', fog: '#b4f0e4', density: 0.005, hemi: ['#ffffff', '#b9c9d6', 1.35], sun: ['#fff6e8', 1.6], at: 0, exp: 1.0},
  office: {bg: '#d6c4ff', fog: '#dccdff', density: 0.005, hemi: ['#ffffff', '#c9b08a', 1.3], sun: ['#fff4e0', 1.6], at: KX, exp: 1.0},
  choir:  {bg: '#ffb3d1', fog: '#ffbcd6', density: 0.005, hemi: ['#ffffff', '#c9a88a', 1.3], sun: ['#fff1e6', 1.6], at: CX, exp: 1.0},
  street: {bg: '#7fd0ff', fog: '#9bdaff', density: 0.004, hemi: ['#ffffff', '#d9c08a', 1.25], sun: ['#fff6e0', 1.8], at: BX, exp: 0.95},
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
// the glue man (hero: bright green, white lab coat), the singer (orange, blue tie), the boss (older, grey hair, navy),
// a colleague (pink), the shopkeeper (teal), a choir woman (purple), the crowd
const chem = L.person({seed: 5, hair: '#3a2a1e', top: '#22c04a', topShade: '#169436', apron: '#ffffff', apronShade: '#dfe8ee', hat: false, collar: '#ffffff', buttons: false, face: 'smirk', holding: 'none'}, [0, 0, 0], 1.74, 0.26);
const fry = L.person({seed: 14, hair: '#c9762e', top: '#ff8a1e', topShade: '#d96a0a', apron: null, hat: false, collar: '#ffffff', tie: '#2a4bd6', face: 'smirk', holding: 'none'}, [KX, 0, 0], 1.76, 0.26);
const boss = L.person({seed: 44, hair: '#d8d8d8', top: '#2a3f9e', topShade: '#1d2c74', apron: null, hat: false, collar: '#ffffff', tie: '#e8243c', face: 'smirk', holding: 'none'}, [KX, 0, 0], 1.72, 0.26);
const coll = L.person({seed: 8, hair: '#2b211c', top: '#ff4fa0', topShade: '#d42f7c', apron: null, hat: false, buttons: true, face: 'smirk', holding: 'none'}, [KX, 0, 0], 1.64, 0.26);
const shopk = L.person({seed: 27, hair: '#5a2e1a', top: '#14c2b0', topShade: '#0b958a', apron: '#ffe23a', apronShade: '#e0c21a', hat: false, face: 'happy', holding: 'none'}, [BX, 0, 0], 1.66, 0.26);
const singer = L.person({seed: 19, hair: '#1d1d1d', top: '#9a4cff', topShade: '#7430d6', apron: null, hat: false, buttons: true, face: 'happy', holding: 'none'}, [CX, 0, 0], 1.62, 0.26);
const singer2 = L.person({seed: 52, hair: '#e0e0e0', top: '#ffd23f', topShade: '#e0ae14', apron: null, hat: false, collar: '#ffffff', face: 'happy', holding: 'none'}, [CX, 0, 0], 1.7, 0.26);
const crowdLooks = [
  {seed: 21, hair: '#2b211c', top: '#ff4f3c', topShade: '#c9382a', face: 'happy'},
  {seed: 31, hair: '#e6e6e6', top: '#3f7fe8', topShade: '#2c5fb6', face: 'smirk', tie: '#ffd23f'},
  {seed: 41, hair: '#7a3a1a', top: '#ffd23f', topShade: '#e0ae14', face: 'shock', buttons: true},
  {seed: 51, hair: '#1d1d1d', top: '#7ee04a', topShade: '#56b02c', face: 'happy'},
  {seed: 61, hair: '#a5642b', top: '#ff8ad0', topShade: '#e060a8', face: 'smirk', collar: '#ffffff'},
];
const crowd = crowdLooks.map((l, i) => L.person({apron: null, hat: false, holding: 'none', ...l}, [BX, 0, 0], [1.7, 1.62, 1.75, 1.2, 1.66][i], 0.26));
const ALL = [chem, fry, boss, coll, shopk, singer, singer2, ...crowd];
const place = (p, x, z, show = true) => { p.position.x = x; p.position.z = z; p.visible = show; };
const hideAll = () => ALL.forEach(p => { p.visible = false; });
const fy = h => 1.07 * h / 1.74;
const faceOf = (p, h = 1.74) => [p.position.x, fy(h), p.position.z];

// ---------------------------------------------------------------- timing
const ln = i => LINES[i - 1];
const cut = i => (ln(i).s + ln(i - 1).e) / 2;
const midw = (i, frac) => ln(i).s + (ln(i).e - ln(i).s) * frac;
const wt = (w, n = 0) => { const f = WORDS.filter(x => x.w.toLowerCase() === w.toLowerCase()); return (f[n] || f[f.length - 1]).s; };
const LOOP = END - 0.9;

// world state reset for each shot
function reset() {
  hideAll(); idea.position.y = -5;
  testPaper.position.set(CB[0] - 0.15, CB[1], CB[2] + 0.03); testPaper.rotation.set(0, 0, 0);
  wallNote.position.set(CB[0] + 0.25, CB[1] + 0.1, CB[2] + 0.03); wallNote.rotation.set(0, 0, 0); wallNote.visible = true;
  label.material.map = potLabel.strong; stick.position.set(POT[0], POT[1] + 0.2, POT[2]); stick.rotation.set(0, 0, 0);
  glue.scale.set(1, 1, 1);
  nameSign.material.map = nameTex.neu; calendar.material.map = calTex[0];
  fallPad.position.set(BX + 0.55, 1.12, -1.05); fallPad.rotation.set(0, 0, 0);
  flyers.forEach(f => { f.position.y = -5; });
  book.position.set(0, -5, 0); book.rotation.set(0, 0, 0); coverL.rotation.set(0, 0, 0); coverR.rotation.set(0, 0, 0);
  marks.forEach((m, i) => { m.position.set(0.04 + i * 0.03, 0.12, 0.009); m.rotation.set(0, 0, 0); m.visible = true; });
  bookNote.visible = false; bookNote.position.set(0.1, 0.1, 0.01); bookNote.rotation.set(0, 0, 0); sparkle.forEach(s => { s.visible = false; });
  deskNote.material = M.noteWrite; deskNote.visible = true; fileNote.visible = false;
  pencil.position.set(D1[0] + 0.05, 0.74, D1[1] + 0.05); pencil.rotation.set(0, 0, 0);
}

// the opening frame (also the last 0.9 s, so the video loops): the glue man stirring the STRONG GLUE pot
const OPEN = {pos: [0.35, 1.32, 1.05], tgt: [0.12, 0.98, -1.2]};
function openShot(t, k, freeze = false) {
  mood('lab'); reset();
  place(chem, -0.05, -1.45);
  camera.position.set(...OPEN.pos); camera.lookAt(...OPEN.tgt);
  L.face(chem);
  const st = freeze ? 0 : Math.sin(t * 8) * 0.025;
  stick.position.set(POT[0] + st, POT[1] + 0.2, POT[2] + st * 0.5); stick.rotation.set(st * 3, 0, st * 4);
  L.act(chem, {face: 'smirk', reach: [POT[0] + st, POT[1] + 0.33, POT[2] + st * 0.5], tilt: 4, lean: 3});
}

const shots = [];
const S = (from, to, camera, zoom = {}, focusOn, extra = {}) => shots.push({from, to, camera, zoom, focusOn, ...extra});
const chemF = () => faceOf(chem);

// 1. (L1) a man stirring a big pot of glue in a 1968 lab: the opening frame
const s2 = wt('sabse') - 0.15;
S(0, s2, (t, k) => openShot(t, k), {punches: [[0.0, 0.14, 0.25], [0.9, 0.1]]}, chemF);
// 2. "sabse mazboot gond": close on the STRONG GLUE label, the glue bubbles
const s3 = wt('par') - 0.1;
S(s2, s3, (t, k) => {
  openShot(t, 0);
  const b = 1 + 0.06 * Math.max(0, Math.sin(t * 14)) * at(t, wt('mazboot') - 0.1, wt('mazboot') + 0.6);
  glue.scale.set(1, b, 1);
  camera.position.set(...mix([POT[0] + 0.2, POT[1] + 0.22, POT[2] + 0.5], [POT[0] + 0.15, POT[1] + 0.2, POT[2] + 0.42], smooth(k))); camera.lookAt(POT[0], POT[1] + 0.1, POT[2]);
}, {start: 1.05, punches: [[s2, 0.18, 0.25], [wt('mazboot'), 0.18]]}, () => [POT[0], POT[1] + 0.1, POT[2] + 0.1]);
// 3. "par galti se": he sticks a test sheet on the board... it slides off
const s4 = wt('kamzor') - 0.45;
S(s3, s4, (t, k) => {
  mood('lab'); reset();
  place(chem, CB[0] + 0.45, -1.4);
  const fall = smooth(at(t, wt('galti'), wt('galti') + 0.8));
  testPaper.position.set(CB[0] - 0.15 - 0.05 * fall, CB[1] - 0.9 * fall, CB[2] + 0.03 + 0.25 * fall); testPaper.rotation.set(-0.6 * fall, 0, 0.7 * fall);
  camera.position.set(CB[0] + 0.35, 1.25, 0.6); camera.lookAt(CB[0] + 0.05, 1.05, -1.6); L.face(chem);
  const sh = t > wt('galti') + 0.25;
  L.act(chem, {face: sh ? 'shock' : 'smirk', blink: t > wt('galti') + 0.2 && t < wt('galti') + 0.27, reach: [CB[0] - 0.05, CB[1] + 0.05 - 0.25 * fall, CB[2] + 0.2], lean: sh ? -6 : 2});
}, {start: 1.0, punches: [[s3, 0.16, 0.25], [wt('galti') + 0.25, 0.22]]}, chemF);
// 4. "sabse kamzor gond": the label flips to WEAK GLUE, the man is sad
S(s4, cut(2), (t, k) => {
  openShot(t, 0, true);
  label.material.map = t > wt('kamzor') - 0.05 ? potLabel.weak : potLabel.strong;
  camera.position.set(...mix([0.05, 1.05, 0.35], [0.08, 1.05, 0.2], smooth(k))); camera.lookAt(0.2, 0.92, -1.2);
  L.act(chem, {face: t > wt('kamzor') ? 'tired' : 'shock', blink: t > wt('kamzor') - 0.04 && t < wt('kamzor') + 0.03, tilt: -7 * smooth(at(t, wt('kamzor'), wt('kamzor') + 0.4)), lean: -2, reach: [POT[0] - 0.08, POT[1] + 0.25, POT[2] + 0.05]});
}, {start: 1.0, punches: [[s4, 0.15, 0.25], [wt('kamzor'), 0.2]]}, () => [0.2, 0.95, -1.1]);
// 5. (L2) "kaagaz par lagao, to chipak jaata": he presses a yellow square on the board
const s6 = wt('Kheencho') - 0.15;
S(cut(2), s6, (t, k) => {
  mood('lab'); reset();
  place(chem, CB[0] + 0.62, -1.4);
  const p = smooth(at(t, cut(2) + 0.2, wt('chipak')));
  wallNote.position.set(CB[0] + 0.25, CB[1] + 0.1, CB[2] + 0.03 + 0.25 * (1 - p));
  camera.position.set(CB[0] + 0.55, 1.3, 0.85); camera.lookAt(CB[0] + 0.47, 1.12, -1.6); L.face(chem);
  L.act(chem, {face: 'smirk', reach: [wallNote.position.x + 0.03, wallNote.position.y, wallNote.position.z + 0.05], lean: 4 * p, tilt: 5});
}, {start: 1.0, punches: [[cut(2), 0.15, 0.25], [wt('chipak'), 0.22]]}, () => [CB[0] + 0.3, 1.4, -1.6]);
// 6. "kheencho, to aaraam se utar jaata": close, it peels off easy, he grins
S(s6, cut(3), (t, k) => {
  mood('lab'); reset();
  place(chem, CB[0] + 0.62, -1.4);
  const p = smooth(at(t, wt('aaraam') - 0.2, wt('utar') + 0.1));
  wallNote.position.set(CB[0] + 0.25 + 0.2 * p, CB[1] + 0.1 - 0.05 * p, CB[2] + 0.03 + 0.3 * p); wallNote.rotation.set(0, -0.5 * p, 0.3 * p);
  camera.position.set(CB[0] + 0.1, 1.25, -0.1); camera.lookAt(CB[0] + 0.45, 1.12, -1.6); L.face(chem);
  L.act(chem, {face: p > 0.6 ? 'happy' : 'smirk', blink: p > 0.58 && p < 0.65, reach: [wallNote.position.x + 0.02, wallNote.position.y - 0.02, wallNote.position.z + 0.04], lean: -4 * p});
}, {start: 1.0, punches: [[s6, 0.15, 0.25], [wt('utar'), 0.2]]}, () => [CB[0] + 0.4, 1.2, -1.5], {fade: 0});
// 7. (L3) "paanch saal tak sabko dikhaata raha": office, he shows the note to people, the calendar runs 1968 -> 1973
const s8 = wt('par', 2) - 0.1;
S(cut(3), s8, (t, k) => {
  mood('office'); reset();
  place(chem, KX - 0.35, -0.25); place(coll, KX + 0.25, -0.55); place(boss, KX + 0.8, -0.4);
  calendar.material.map = calTex[Math.min(5, Math.floor(at(t, cut(3) + 0.2, s8 - 0.1) * 5.99))];
  camera.position.set(...mix([KX + 0.2, 1.45, 2.75], [KX + 0.18, 1.4, 2.45], smooth(k))); camera.lookAt(KX + 0.18, 1.05, -1.0);
  [chem, coll, boss].forEach(L.face);
  const show = smooth(at(t, cut(3) + 0.1, cut(3) + 0.5));
  L.act(chem, {face: 'happy', reach: [KX - 0.05, 0.85 + 0.25 * show, 0.0], lean: 5 * show});
  L.act(coll, {face: 'smirk', tilt: 6 * Math.sin(t * 2), lean: 2});
  L.act(boss, {face: 'tired', tilt: -4});
}, {start: 1.0, punches: [[cut(3), 0.15, 0.25], [wt('dikhaata'), 0.12]]}, () => [KX + 0.2, 1.4, -1.6]);
// 8. "par kisi ko koi kaam samajh nahin aaya": close on the boss and the colleague, they shrug
S(s8, cut(4), (t, k) => {
  mood('office'); reset(); calendar.material.map = calTex[5];
  place(coll, KX + 0.2, -0.55); place(boss, KX + 0.75, -0.4);
  camera.position.set(KX + 0.48, 1.08, 1.3); camera.lookAt(KX + 0.48, 0.98, -0.5); [coll, boss].forEach(L.face);
  const no = at(t, wt('samajh') - 0.2, wt('aaya') + 0.3);
  L.act(boss, {face: t > wt('samajh') ? 'angry' : 'tired', blink: t > wt('samajh') - 0.04 && t < wt('samajh') + 0.03, tilt: 9 * Math.sin(no * Math.PI * 2), lean: -2});
  L.act(coll, {face: t > wt('koi') ? 'down' : 'smirk', blink: t > wt('koi') - 0.04 && t < wt('koi') + 0.03, lean: -4 * smooth(at(t, s8, s8 + 0.45)), armL: -90});
}, {start: 1.05, punches: [[s8, 0.15, 0.25], [wt('samajh'), 0.18]]}, () => [KX + 0.48, 1.0, -0.45]);
// 9. (L4) "phir usi company ka ek aur aadmi": a new man at his desk looks up
const s10 = wt('har') - 0.15;
S(cut(4), s10, (t, k) => {
  mood('office'); reset(); calendar.material.map = calTex[6];
  place(fry, D1[0] + 0.15, D1[1] - 0.35);
  camera.position.set(...mix([D1[0] + 0.6, 1.3, 1.4], [D1[0] + 0.5, 1.25, 1.15], smooth(k))); camera.lookAt(D1[0] + 0.15, 1.05, D1[1] - 0.3); L.face(fry);
  const up = smooth(at(t, wt('aadmi', 1) - 0.4, wt('aadmi', 1)));
  L.act(fry, {face: up > 0.5 ? 'happy' : 'down', blink: up > 0.48 && up < 0.56, lean: 5 - 7 * up, tilt: 6 * up});
}, {start: 1.0, punches: [[cut(4), 0.18, 0.25], [wt('aadmi', 1), 0.15]]}, () => faceOf(fry, 1.76));
// 10. "har hafte gaana gaane jaata tha": the choir room, he sings with two others
S(s10, cut(5), (t, k) => {
  mood('choir'); reset();
  place(singer, CX - 0.55, -0.7); place(fry, CX, -0.55); place(singer2, CX + 0.55, -0.75);
  camera.position.set(...mix([CX + 0.05, 1.4, 2.4], [CX, 1.3, 2.1], smooth(k))); camera.lookAt(CX, 1.15, -0.8);
  [singer, fry, singer2].forEach(L.face);
  [singer, fry, singer2].forEach((p, i) => L.act(p, {face: 'happy', bob: -Math.abs(Math.sin(t * 6 + i)) * 14, tilt: 5 * Math.sin(t * 3 + i)}));
}, {start: 1.0, punches: [[s10, -0.22, 0.4], [wt('gaane'), 0.15]]}, () => [CX, 1.1, -0.6]);
// the singer holding the songbook (shots 11, 12, 13, 15, 16)
function holdBook(open = 1, y = 0.66) {
  place(fry, CX, -0.55);
  book.position.set(CX, y, -0.33); book.rotation.set(-0.35, 0, 0);
  coverL.rotation.y = -0.25 * open; coverR.rotation.y = 0.25 * open;
  L.act(fry, {reach: [CX + 0.13, y - 0.02, -0.3], reachL: [CX - 0.13, y - 0.02, -0.3]});
}
// 11. (L5) "uski gaane ki kitaab se kaagaz ke bookmark": close on the book and its paper slips
const s12 = wt('baar') - 0.1;
S(cut(5), s12, (t, k) => {
  mood('choir'); reset(); holdBook();
  camera.position.set(...mix([CX + 0.15, 1.05, 0.55], [CX + 0.12, 1.02, 0.42], smooth(k))); camera.lookAt(CX, 0.82, -0.4); L.face(fry);
  L.act(fry, {face: 'happy', tilt: 4 * Math.sin(t * 3)});
}, {start: 1.05, punches: [[cut(5), 0.15, 0.25], [wt('bookmark'), 0.18]]}, () => [CX, 0.86, -0.35]);
// 12. "baar baar gir jaate the": the slips flutter to the floor, he is shocked
S(s12, cut(6), (t, k) => {
  mood('choir'); reset(); holdBook();
  const t0 = wt('gir') - 0.25;
  marks.forEach((m, i) => { const f = at(t, t0 + i * 0.12, t0 + 0.9 + i * 0.12); m.position.set(0.04 + i * 0.03 + 0.15 * Math.sin(f * 6 + i) * f, 0.12 - 0.9 * f * f - 0.02, 0.009 + 0.2 * f); m.rotation.set(0, 2 * f, 3 * f * (i % 2 ? 1 : -1)); });
  camera.position.set(CX - 0.35, 1.0, 0.9); camera.lookAt(CX - 0.02, 0.78, -0.5); L.face(fry);
  L.act(fry, {face: t > wt('gir') ? 'shock' : 'happy', blink: t > wt('gir') - 0.04 && t < wt('gir') + 0.03, lean: t > wt('gir') ? -4 : 0});
}, {start: 1.0, punches: [[s12, 0.15, 0.25], [wt('gir'), 0.22]]}, () => [CX, 0.85, -0.45]);
// 13. (L6) "tab use yaad aaya, wahi kamzor gond": an idea, a bulb pops over his head
const s14 = wt('Usne') - 0.15;
S(cut(6), s14, (t, k) => {
  mood('choir'); reset(); holdBook(0.4);
  marks.forEach(m => { m.visible = false; });
  camera.position.set(...mix([CX + 0.05, 1.15, 0.7], [CX + 0.05, 1.12, 0.5], smooth(k))); camera.lookAt(CX, 1.08, -0.55); L.face(fry);
  const pop = smooth(at(t, wt('yaad') - 0.1, wt('yaad') + 0.25));
  idea.position.set(CX + 0.02, 1.36 + 0.02 * Math.sin(t * 6), -0.5); idea.scale.setScalar(0.01 + pop);
  L.act(fry, {face: t > wt('yaad') ? 'smirk' : 'shock', blink: t > wt('yaad') - 0.04 && t < wt('yaad') + 0.03, tilt: 8 * pop, lean: 3 * pop});
}, {start: 1.0, punches: [[cut(6), 0.15, 0.25], [wt('yaad'), 0.2], [wt('kamzor', 1), 0.12]]}, () => faceOf(fry, 1.76));
// 14. "usne bookmark par laga diya": the lab bench, he dabs the WEAK GLUE onto a yellow slip
S(s14, cut(7), (t, k) => {
  mood('lab'); reset(); label.material.map = potLabel.weak;
  place(fry, -0.05, -1.45);
  const dab = Math.max(0, Math.sin(at(t, wt('laga') - 0.3, wt('diya') + 0.2) * Math.PI));
  stick.position.set(POT[0] + 0.12 * dab, POT[1] + 0.2 + 0.05 * dab, POT[2] + 0.12 * dab); stick.rotation.set(0.6 * dab, 0, -0.4 * dab);
  camera.position.set(0.45, 1.15, 0.3); camera.lookAt(0.15, 0.95, -1.2); L.face(fry);
  L.act(fry, {face: 'smirk', reach: [stick.position.x, stick.position.y + 0.14, stick.position.z], lean: 4 * dab, tilt: 5});
}, {start: 1.0, punches: [[s14, 0.16, 0.25], [wt('laga'), 0.15]]}, () => [0.3, 0.9, -1.0], {fade: 0});
// 15. (L7) "bookmark chipka raha": the yellow slip sticks; he shakes the book, it stays
const s16 = wt('aur', 1) - 0.1;
S(cut(7), s16, (t, k) => {
  mood('choir'); reset(); holdBook();
  marks.forEach(m => { m.visible = false; }); bookNote.visible = true;
  const sh = Math.sin(t * 22) * 0.12 * at(t, wt('chipka') - 0.1, wt('chipka') + 0.3) * (1 - at(t, wt('raha', 2), wt('raha', 2) + 0.3));
  book.rotation.z = sh;
  camera.position.set(CX - 0.1, 1.2, 1.05); camera.lookAt(CX, 0.98, -0.4); L.face(fry);
  L.act(fry, {face: 'smirk', tilt: -4});
}, {start: 1.0, punches: [[cut(7), 0.18, 0.25], [wt('chipka'), 0.15]]}, () => [CX, 0.86, -0.35]);
// 16. "aur hataane par kitaab bilkul saaf rahi": he peels it off, the page is clean (sparkles), big grin
S(s16, cut(8), (t, k) => {
  mood('choir'); reset(); holdBook();
  marks.forEach(m => { m.visible = false; }); bookNote.visible = true;
  const p = smooth(at(t, wt('hataane') - 0.1, wt('hataane') + 0.4));
  bookNote.position.set(0.1 + 0.08 * p, 0.1 + 0.15 * p, 0.01 + 0.1 * p); bookNote.rotation.set(0, 0, 0.5 * p);
  const sp = at(t, wt('saaf') - 0.2, wt('saaf') + 0.6);
  sparkle.forEach((s, i) => { s.visible = sp > 0 && sp < 1; s.position.set(0.04 + 0.03 * Math.cos(i * 1.05) * (0.5 + sp), 0.04 + 0.03 * Math.sin(i * 1.05) * (0.5 + sp), 0.02); });
  camera.position.set(CX + 0.3, 1.1, 0.85); camera.lookAt(CX + 0.02, 0.86, -0.5); L.face(fry);
  L.act(fry, {face: t > wt('bilkul') ? 'happy' : 'smirk', blink: t > wt('bilkul') - 0.04 && t < wt('bilkul') + 0.03, lean: 3 * p});
}, {start: 1.0, punches: [[s16, 0.15, 0.25], [wt('saaf'), 0.2]]}, () => [CX, 0.9, -0.4]);
// 17. (L8) "phir usne us par ek note likha": at his desk, writing on the yellow note
const s18 = wt('aur', 2) - 0.1;
S(cut(8), s18, (t, k) => {
  mood('office'); reset(); calendar.material.map = calTex[6];
  place(fry, D1[0] + 0.15, D1[1] - 0.35);
  const w = at(t, wt('note') - 0.3, wt('likha') + 0.3);
  pencil.position.set(D1[0] + 0.05 + 0.03 * Math.sin(w * 18), 0.75, D1[1] + 0.05 + 0.02 * Math.cos(w * 13)); pencil.rotation.set(0, 0.6, 0);
  camera.position.set(D1[0] + 0.3, 1.2, D1[1] + 0.95); camera.lookAt(D1[0] + 0.12, 0.88, D1[1] - 0.2); L.face(fry);
  L.act(fry, {face: 'down', reach: [pencil.position.x + 0.02, 0.78, pencil.position.z], lean: 6, tilt: 4});
}, {start: 1.0, punches: [[cut(8), 0.16, 0.25], [wt('likha'), 0.15]]}, () => [D1[0] + 0.05, 0.8, D1[1]]);
// 18. "aur boss ki file par chipka diya": the boss finds the note on his report: shock, then a smile
S(s18, cut(9), (t, k) => {
  mood('office'); reset(); calendar.material.map = calTex[6]; deskNote.visible = false; fileNote.visible = t > wt('chipka', 1) - 0.1;
  place(boss, D2[0] - 0.1, D2[1] - 0.35); place(fry, D2[0] - 0.75, D2[1] + 0.2);
  camera.position.set(D2[0] - 0.3, 1.25, D2[1] + 1.25); camera.lookAt(D2[0] - 0.3, 0.98, D2[1] - 0.2); [boss, fry].forEach(L.face);
  const p = smooth(at(t, s18 + 0.1, wt('chipka', 1)));
  L.act(fry, {face: 'smirk', reach: [FILE[0] + 0.07 * p - 0.3 * (1 - p), FILE[1] + 0.05, FILE[2] + 0.04], lean: 6 * p});
  L.act(boss, {face: t > wt('diya', 1) ? 'happy' : 'shock', blink: t > wt('diya', 1) - 0.04 && t < wt('diya', 1) + 0.03, lean: -3});
}, {start: 1.0, punches: [[s18, 0.15, 0.25], [wt('chipka', 1), 0.2]]}, () => [D2[0] - 0.3, 0.95, D2[1]]);
// 19. (L9) "company ne ise dukaanon mein becha": the shop stand, NEW NOTES
const s20 = wt('par', 7) - 0.1;
S(cut(9), s20, (t, k) => {
  mood('street'); reset();
  place(shopk, BX + 1.15, -0.75);
  camera.position.set(...mix([BX + 1.1, 1.45, 3.3], [BX + 1.0, 1.4, 3.0], smooth(k))); camera.lookAt(BX + 0.55, 1.25, -1.0); L.face(shopk);
  L.act(shopk, {face: 'happy', wave: 30 + 14 * Math.sin(t * 15)});
}, {start: 1.0, punches: [[cut(9), -0.22, 0.4], [wt('becha'), 0.15]]}, () => [BX, 1.5, -1.3]);
// 20. "par wahaan ye bahut kam bika": nobody comes; she sighs, a pad stack tips over
S(s20, cut(10), (t, k) => {
  mood('street'); reset();
  place(shopk, BX + 1.3, -0.8);
  const tip = smooth(at(t, wt('bika') - 0.2, wt('bika') + 0.3));
  fallPad.rotation.set(0, 0, 1.5 * tip); fallPad.position.set(BX + 0.55 + 0.05 * tip, 1.12 - 0.03 * tip, -1.05);
  camera.position.set(BX + 1.0, 1.22, 0.9); camera.lookAt(BX + 1.12, 1.02, -1.2); L.face(shopk);
  L.act(shopk, {face: t > wt('bahut') ? 'tired' : 'smirk', blink: t > wt('bahut') - 0.04 && t < wt('bahut') + 0.03, lean: 4 * smooth(at(t, wt('bahut'), wt('bahut') + 0.5)), tilt: -8 * smooth(at(t, wt('bahut'), wt('bahut') + 0.5))});
}, {start: 1.05, punches: [[s20, 0.15, 0.25], [wt('kam'), 0.18]]}, () => [BX + 0.2, 1.1, -1.5]);
// 21. (L10) "to ek shehar mein, ye logon ko muft mein baant diye gaye": FREE! notes fly to the crowd
S(cut(10), cut(11), (t, k) => {
  mood('street'); reset(); nameSign.material.map = nameTex.free;
  place(shopk, BX + 1.15, -0.75);
  crowd.forEach((p, i) => place(p, BX - 0.9 + i * 0.45, 0.2 + (i % 2) * 0.35));
  const t0 = wt('muft') - 0.4;
  flyers.forEach((f, i) => { const q = at(t, t0 + i * 0.07, t0 + 0.8 + i * 0.07); f.position.set(BX + 0.1 + (i - 7) * 0.13 * q, 1.2 + 0.6 * Math.sin(q * Math.PI), -1.0 + 1.3 * q); f.rotation.set(q * 4, q * 3 + i, q * 2); if (q <= 0 || q >= 1) f.position.y = -5; });
  camera.position.set(...mix([BX + 0.2, 1.6, 4.6], [BX + 0.15, 1.5, 4.0], smooth(k))); camera.lookAt(BX, 1.25, -0.6);
  [shopk, ...crowd].forEach(L.face);
  L.act(shopk, {face: 'happy', wave: 30 + 14 * Math.sin(t * 17)});
  crowd.forEach((p, i) => L.act(p, {face: t > wt('muft') + 0.3 ? 'happy' : crowdLooks[i].face, blink: Math.abs(t - wt('muft') - 0.3) < 0.035, bob: -Math.abs(Math.sin(t * 6 + i)) * 10, lean: 2 * Math.sin(t * 2 + i)}));
}, {start: 1.0, punches: [[cut(10), 0.15, 0.25], [wt('muft'), 0.15]]}, () => [BX, 1.2, -0.4]);
// 22. (L11) "nabbe percent log bole": the 90% YES! board, the crowd cheers
const s23 = wt('hum') - 0.15;
S(cut(11), s23, (t, k) => {
  mood('street'); reset(); nameSign.material.map = nameTex.free;
  crowd.forEach((p, i) => place(p, BX - 1.9 + i * 0.4, -0.6 + (i % 2) * 0.3));
  const up = smooth(at(t, cut(11), cut(11) + 0.45));
  ninety.position.y = -0.6 * (1 - up);
  camera.position.set(BX - 1.35, 1.6, 2.2); camera.lookAt(BX - 1.45, 1.55, -1.2);
  crowd.forEach(L.face); crowd.forEach((p, i) => L.act(p, {face: 'happy', bob: -Math.abs(Math.sin(t * 8 + i)) * 18, wave: i % 2 ? 30 + 14 * Math.sin(t * 17 + i) : undefined}));
}, {start: 1.0, punches: [[cut(11), 0.2, 0.25], [wt('percent'), 0.15]]}, () => [BX - 1.5, 1.6, -1.4]);
// 23. "hum ise khareedenge!": close on an older man and a woman, waving notes
S(s23, cut(12), (t, k) => {
  mood('street'); reset(); nameSign.material.map = nameTex.free;
  place(crowd[1], BX - 0.25, 0.1); place(crowd[4], BX + 0.3, 0.0);
  camera.position.set(BX + 0.02, 1.08, 1.75); camera.lookAt(BX + 0.02, 0.98, 0.0); [crowd[1], crowd[4]].forEach(L.face);
  const w = smooth(at(t, s23 + 0.05, s23 + 0.45));
  flyers[0].position.set(BX - 0.05, 1.05 + 0.25 * w + 0.03 * Math.sin(t * 15), 0.15); flyers[0].rotation.set(0, 0, 0.2);
  L.act(crowd[1], {face: t > wt('khareedenge') ? 'happy' : 'smirk', blink: Math.abs(t - wt('khareedenge')) < 0.035, reach: [BX - 0.05, 1.0 + 0.25 * w + 0.03 * Math.sin(t * 15), 0.15]});
  L.act(crowd[4], {face: 'happy', bob: -Math.abs(Math.sin(t * 8)) * 14, tilt: 6});
}, {start: 1.05, punches: [[s23, 0.15, 0.25], [wt('khareedenge'), 0.2]]}, () => [BX, 1.0, 0.05]);
// 24. (L12) today: 50,000,000,000 every year, the billboard and the mountain of notes, pull back
S(cut(12), cut(13), (t, k) => {
  mood('street'); reset();
  crowd.forEach((p, i) => place(p, BX + 1.1 + i * 0.55, -0.3 + (i % 2) * 0.5));
  camera.position.set(...mix([BX + 2.2, 1.9, 2.0], [BX + 2.0, 1.7, 3.6], smooth(k))); camera.lookAt(BX + 2.2, 1.6, -2.0);
  crowd.forEach(L.face); crowd.forEach((p, i) => L.act(p, {face: i === 2 ? 'shock' : 'happy', bob: -Math.abs(Math.sin(t * 7 + i)) * 12}));
}, {start: 1.2, creep: -0.1, punches: [[cut(12), 0.15, 0.25], [wt('crore'), -0.25, 0.8]]}, () => [BX + 2.2, 2.2, -2.4]);
// 25. (L13) "sirf isliye, kyunki ek aadmi ka gond": back in the lab, the glue man with the pot
const s26 = wt('theek') - 0.15;
S(cut(13), s26, (t, k) => {
  openShot(t, 0); label.material.map = potLabel.weak;
  camera.position.set(...mix([-0.4, 1.5, 1.8], [-0.1, 1.3, 1.3], smooth(k))); camera.lookAt(0.15, 1.0, -1.2);
  L.act(chem, {face: 'smirk', tilt: 6, lean: 2, reach: [POT[0], POT[1] + 0.33, POT[2]]});
}, {start: 1.0, punches: [[cut(13), 0.14, 0.25], [wt('gond', 3), 0.12]]}, chemF);
// 26. "theek se chipakta nahin tha": the test sheet slides off the board again, he laughs
S(s26, LOOP, (t, k) => {
  mood('lab'); reset();
  place(chem, CB[0] + 0.45, -1.4);
  const fall = smooth(at(t, wt('chipakta') - 0.1, wt('chipakta') + 0.7));
  testPaper.position.set(CB[0] - 0.15 - 0.05 * fall, CB[1] - 0.9 * fall, CB[2] + 0.03 + 0.25 * fall); testPaper.rotation.set(-0.6 * fall, 0, 0.7 * fall);
  camera.position.set(CB[0] + 0.25, 1.2, 0.85); camera.lookAt(CB[0] + 0.1, 1.05, -1.6); L.face(chem);
  L.act(chem, {face: t > wt('nahin', 1) ? 'happy' : 'smirk', blink: Math.abs(t - wt('nahin', 1)) < 0.035, lean: -3, tilt: 6 * smooth(at(t, wt('nahin', 1), wt('nahin', 1) + 0.4))});
}, {start: 1.0, punches: [[s26, 0.15, 0.25], [wt('chipakta'), 0.15]]}, chemF);
// 27. the loop: land exactly on the opening frame
S(LOOP, END, (t, k) => openShot(0, 0), {start: 1, creep: 0, punches: []}, chemF);

L.play({
  seconds: END, fade: 0.2, shots, captions: [],
  world(t) {
    flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(t * 3 + i); });
    noteSym.forEach((n, i) => { n.position.y = 1.9 + (i % 2) * 0.3 + 0.05 * Math.sin(t * 2.5 + i); n.rotation.z = 0.15 * Math.sin(t * 2 + i); });
    clockHand.rotation.z = -t * 0.8;
  },
});
