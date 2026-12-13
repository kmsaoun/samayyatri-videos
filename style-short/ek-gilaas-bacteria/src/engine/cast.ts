// The cast, redrawn after a close look at the reference frames (ref 2 0:01, 0:15, 0:46; ref 4 0:03):
// - a big white round head (about a third of the figure), a thick ink outline, a soft grey shade on one side
// - a tuft of hair showing at the side, under the hat
// - the face: small upright oval eyes, short thick brows, a tiny mouth, all shifted towards where the head turns
// - a small torso in shaded, textured cloth (vests, waistcoats), stick arms and legs in ink, small black shoes
// - hats shaded like 3D objects, with a highlight
// Our own designs: no character of theirs is copied.
import * as THREE from 'three';
import { clamp01, rng } from './util';

export type Face = 'neutral' | 'smug' | 'determined' | 'angry' | 'laugh' | 'shock' | 'worried' | 'blow' | 'smirk' | 'sleepy'
  // Dec 2026 (Khaled: "different expressions, surprised, sad and many others"): a fuller set of feelings
  | 'happy' | 'sad' | 'cry' | 'scared' | 'surprised' | 'confused' | 'disgusted' | 'proud' | 'embarrassed' | 'relieved'
  | 'thinking' | 'excited' | 'suspicious' | 'furious' | 'tired';
export type Hat = 'flatcap' | 'tophat' | 'cap' | 'beanie' | 'fur' | 'sailor' | 'bowler' | 'bonnet' | 'fedora' | 'visor' | 'hair' | 'bun' | 'pagdi' | 'straw' | 'wrap' | 'none'
  // 13 Dec 2026 (Khaled: "new faces, new hairstyles, new dresses"): bare-head hairstyles, drawn in hatColor
  | 'curly' | 'sidepart' | 'bald' | 'long' | 'gibson' | 'spiky' | 'braid';
export type Arms = 'down' | 'hips' | 'point' | 'up' | 'lantern' | 'cross' | 'hammer' | 'blow' | 'belly' | 'flail' | 'coin' | 'shrug' | 'grope' | 'fan' | 'cough' | 'raise' | 'hang' | 'match' | 'knock' | 'scissors' | 'stir' | 'stretch' | 'paper' | 'phone' | 'torch';

export interface CastSpec {
  body: string; // vest / coat
  shirt: string; // sleeves are ink; this shows at the collar
  hat: Hat;
  hatColor: string;
  hair: string;
  height?: number; // metres, feet to crown
  belly?: number; // 0..1, a wider bottom
  mustache?: boolean;
  apron?: string;
  scarf?: string;
  waistcoat?: boolean; // buttons + watch chain
  /** Himalaya: a long coat's skirt below the vest (frock coat, lab coat, parka), in this colour */
  coat?: string;
  /** Himalaya: a fur trim on the coat's hem and cuffs (Arctic parka) */
  fur?: string;
  /** round 92: drawn detail on the clothes, as the reference's cast wears it (stitched vests, striped caps, a dotted scarf) */
  hatStripes?: string;
  scarfDots?: string;
  /** round 131: pink cheek ovals, as on about half of the reference's cast (ref 1 0:06: the emperor and both guards; his wall
   *  soldier at 0:42 has none) */
  blush?: boolean;
  /** 13 Dec 2026 (Khaled: more characters, new faces, hairstyles and dresses). Face details: */
  glasses?: 'round' | 'square';
  /** beard in the hair colour: full (round the jaw and chin), goatee, stubble, mutton (sideburns down the cheeks) */
  beard?: 'full' | 'goatee' | 'stubble' | 'mutton';
  /** a mustache shape (implies a mustache): handlebar (curled-up tips) or walrus (big, droopy) */
  mustacheStyle?: 'handlebar' | 'walrus';
  freckles?: boolean;
  /** an older face: forehead lines and smile folds */
  wrinkles?: boolean;
  bindi?: string;
  earrings?: string;
  /** Clothes: a long skirt to the ankles (women of most eras) */
  dress?: string;
  /** a knee-length kurta / tunic below the vest (no centre split, side slits) */
  kurta?: string;
  tie?: string;
  bowtie?: string;
  suspenders?: string;
  /** thin vertical stripes on the vest (a city suit, a banker, a striped shirt) */
  pinstripes?: string;
  /** a band from one shoulder to the other hip (an official's sash, a dupatta or saree pallu) */
  sash?: string;
  seed?: number;
}

export interface Pose {
  face: Face;
  turn?: number; // -1..1: features shift left/right (a three-quarter head)
  look?: number; // pupils
  bob?: number; // px
  lean?: number; // radians, about the feet
  tilt?: number; // head tilt, radians
  shake?: number; // px
  arms?: Arms;
  phase?: number; // 0..1 for arm actions (hammer swing, blow)
  /** a gesture easing in: the arms go from armsFrom to arms as armsK runs 0 to 1 (round 38: arms move, never snap) */
  armsFrom?: Arms;
  armsK?: number;
  walk?: number; // walk cycle phase in cycles; undefined = standing
  blink?: boolean;
  emanata?: number; // 0..1
  soot?: number; // 0..1: blackened by the blast
  squash?: number; // vertical squash (landing), 1 = none
  lanternLit?: boolean;
  /** what's stamped on the coin of arms 'coin' (default none: a plain gold coin; the worked example's is '$', wrong
   *  for most places and centuries) */
  coinMark?: string;
  /** lip sync: a mouth shape drawn over the face's own (1 closed smile, 2 small open, 3 teeth grin, 4 "O"),
   *  so the eyes and brows keep the face's expression while the mouth talks, like the reference's speakers */
  talk?: number;
  /** cold breath: puffs drift from the mouth; the value is a clock in seconds (round 48) */
  breath?: number;
  /** extras drawn over any face (Dec 2026). Some faces add their own; a value here overrides it.
   *  sweat: 0-3 drops; tears: 0-1 streams down the cheeks; flush: 0-1 red cheeks with hatching (embarrassed, hot);
   *  vein: the throbbing anger mark; gloom: 0-1 blue dread lines on the forehead */
  sweat?: number;
  tears?: number;
  flush?: number;
  vein?: boolean;
  gloom?: number;
}

// brown, not black (Khaled, 11 Dec 2026: "smooth, like a nice pen")
// #6e5540 is drawn here; after the film's light and grade it lands on screen as about #41271b, the target dark brown
const INK = '#6e5540';
const SKIN = '#fbf9f4';
const W = 512;
const H = 1024;
/** round 90: the canvas is drawn at twice its layout size. At 1x a mid shot magnified it about 2x at 1080 wide and every
 *  outline went soft (the reference's lines are crisp at 1:1); all drawing stays in the 512x1024 layout under a base scale */
const RES = 2;
const FEET = 1000;
const HEAD_R = 150;
const HEAD_Y = 318;
const T_TOP = 452;
const T_BOT = 690;

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export class Actor {
  readonly mesh: THREE.Mesh;
  readonly blob: THREE.Mesh;
  readonly colorMat: THREE.ShaderMaterial;
  readonly normalMat: THREE.ShaderMaterial;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private cloth: CanvasPattern;
  readonly height: number;
  private last = '';

  constructor(readonly spec: CastSpec) {
    const cv = document.createElement('canvas');
    cv.width = W * RES;
    cv.height = H * RES;
    this.ctx = cv.getContext('2d')!;
    this.ctx.setTransform(RES, 0, 0, RES, 0, 0);
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    // the figure from feet (y 1000) to crown (y 168) is 832 px; the hat adds more above
    this.height = (spec.height ?? 1.55) * (H / (FEET - (HEAD_Y - HEAD_R)));
    const width = this.height * (W / H);
    const geo = new THREE.PlaneGeometry(width, this.height);
    geo.translate(0, this.height / 2 - this.height * ((H - FEET) / H), 0);
    this.colorMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.tex }, uTint: { value: new THREE.Color(1, 1, 1) }, uRim: { value: new THREE.Color(0, 0, 0) }, uRimSide: { value: 1 } },
      vertexShader: vert,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform vec3 uTint; uniform vec3 uRim; uniform float uRimSide;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(map, vUv);
          if (c.a < 0.5) discard;
          // the canvas is sRGB: the sampler hands back linear colour already
          float side = uRimSide > 0.0 ? vUv.x : 1.0 - vUv.x;
          float rim = smoothstep(0.5, 0.9, side) * 0.7 + 0.2;
          // the fire's rim light turns the near side warm without raising its brightness: added on top, it pushed
          // a white face past white and bloomed into a glare on the cheek (round 35)
          float f = uRim.r * 2.0 * rim;
          vec3 warm = vec3(1.0 + 0.3 * f, 1.0 - 0.08 * f, 1.0 - 0.45 * f);
          gl_FragColor = vec4(c.rgb * uTint * warm, 1.0);
        }`,
      side: THREE.DoubleSide,
    });
    this.normalMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.tex } },
      vertexShader: vert,
      fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv;
        void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }`,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, this.colorMat);
    this.mesh.userData.normalMaterial = this.normalMat;
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    const bc = document.createElement('canvas');
    bc.width = bc.height = 128;
    const b = bc.getContext('2d')!;
    const gr = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(10,8,14,0.5)');
    gr.addColorStop(1, 'rgba(10,8,14,0)');
    b.fillStyle = gr;
    b.fillRect(0, 0, 128, 128);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.9, width * 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.layers.set(1);
    // woven cloth: fine noise and thread lines, multiplied over the clothes
    const pc = document.createElement('canvas');
    pc.width = pc.height = 64;
    const p = pc.getContext('2d')!;
    const r = rng(spec.seed ?? 7);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const v = 200 + Math.floor(r() * 45) + ((x + y) % 4 === 0 ? -18 : 0) + (y % 3 === 0 ? -10 : 0);
        p.fillStyle = `rgb(${v},${v},${v})`;
        p.fillRect(x, y, 1, 1);
      }
    this.cloth = this.ctx.createPattern(pc, 'repeat')!;
  }

  place(x: number, y: number, z: number, camera: THREE.Camera, flip = false) {
    this.mesh.position.set(x, y, z);
    this.blob.position.set(x, y + 0.02, z + 0.03);
    const c = camera.position;
    this.mesh.rotation.set(0, Math.atan2(c.x - x, c.z - z), 0);
    this.mesh.scale.x = flip ? -1 : 1;
    this.mesh.visible = true;
    this.blob.visible = true;
  }

  hide() {
    this.mesh.visible = false;
    this.blob.visible = false;
    this.mesh.position.set(0, -500, 0);
  }

  /** round 92: stripes running up a cap's crown, clipped to it, the outline drawn again over them */
  private stripes(path: () => void, col: string, x0: number, x1: number, yb: number, yt: number) {
    const c = this.ctx;
    c.save();
    path();
    c.clip();
    c.strokeStyle = col;
    c.lineWidth = 11;
    for (let x = x0 + 18; x < x1; x += 36) {
      c.beginPath();
      c.moveTo(x, yb + 4);
      c.quadraticCurveTo(x * 0.92, (yb + yt) / 2, x * 0.6, yt);
      c.stroke();
    }
    c.restore();
    path();
    c.strokeStyle = INK;
    c.lineWidth = 13;
    c.stroke();
  }

  /** round 92: a dashed stitch line just inside a piece of clothing's edge (the reference's vests are stitched round) */
  private stitch(path: () => void, cx: number, cy: number, sx: number, sy: number) {
    const c = this.ctx;
    c.save();
    path();
    c.clip();
    c.translate(cx, cy);
    c.scale(sx, sy);
    c.translate(-cx, -cy);
    path();
    c.setLineDash([13, 11]);
    c.lineWidth = 4 / Math.min(sx, sy);
    c.strokeStyle = 'rgba(250,244,230,0.6)';
    c.stroke();
    c.restore();
  }

  /** Shaded cloth: base colour, a soft light-to-shadow gradient, the weave. */
  private fillCloth(color: string, path: () => void, x0: number, y0: number, x1: number, y1: number) {
    const c = this.ctx;
    path();
    c.fillStyle = color;
    c.fill();
    c.save();
    path();
    c.clip();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = this.cloth;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(235,232,240,1)');
    g.addColorStop(1, 'rgba(150,140,165,1)');
    c.fillStyle = g;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.globalCompositeOperation = 'screen';
    const hl = c.createRadialGradient(x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.2, 2, x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.2, (x1 - x0) * 0.6);
    hl.addColorStop(0, 'rgba(255,250,240,0.28)');
    hl.addColorStop(1, 'rgba(255,250,240,0)');
    c.fillStyle = hl;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.restore();
    path();
    c.strokeStyle = INK;
    c.lineWidth = 12;
    c.stroke();
  }

  draw(p: Pose) {
    const key = JSON.stringify(p);
    if (key === this.last) return;
    this.last = key;
    const c = this.ctx;
    const s = this.spec;
    c.setTransform(RES, 0, 0, RES, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const squash = p.squash ?? 1;
    c.translate(W / 2 + (p.shake ?? 0), (p.bob ?? 0));
    c.translate(0, FEET);
    c.rotate(p.lean ?? 0);
    c.scale(1 / Math.sqrt(squash), squash);
    c.translate(0, -FEET);
    const soot = clamp01(p.soot ?? 0);
    const belly = s.belly ?? 0;

    // legs: ink sticks, a little bend; walking swings them
    const legX = 38 + belly * 8;
    const wk = p.walk;
    for (const side of [-1, 1]) {
      let fx = side * (legX + 10);
      let fy = FEET - 14;
      let kx = side * (legX + 4);
      let ky = (T_BOT + FEET) / 2;
      if (wk !== undefined) {
        const a = Math.sin((wk + (side > 0 ? 0.5 : 0)) * Math.PI * 2);
        fx += a * 46;
        fy -= Math.max(0, -Math.cos((wk + (side > 0 ? 0.5 : 0)) * Math.PI * 2)) * 30;
        kx += a * 30 + 10;
      }
      c.strokeStyle = INK;
      c.lineWidth = 18;
      c.beginPath();
      c.moveTo(side * legX * 0.8, T_BOT - 10);
      c.quadraticCurveTo(kx, ky, fx, fy);
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.ellipse(fx + side * 16, fy + 4, 36, 16, side * 0.08, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath();
      c.ellipse(fx + side * 14, fy - 2, 18, 5, side * 0.08, 0, Math.PI * 2);
      c.fill();
    }

    // arms (behind or in front of the torso by pose)
    const arms = p.arms ?? 'down';
    const ph = p.phase ?? 0;
    const shY = T_TOP + 46;
    const dir = (p.turn ?? 0) < 0 ? -1 : 1;
    const handOf = (side: number, pose: Arms = arms): [number, number, number, number] => {
      // returns hand x, y and an elbow offset
      switch (pose) {
        case 'hips':
          return [side * 128, T_TOP + 150, side * 120, T_TOP + 80];
        case 'point':
          return side > 0 ? [235, shY - 70, 160, shY - 40] : [-118, T_BOT - 30, -120, T_TOP + 120];
        case 'up':
          return [side * 180, HEAD_Y - 110, side * 170, T_TOP - 20];
        case 'flail': {
          const a = Math.sin(ph * Math.PI * 2 * 3 + side) * 0.6;
          return [side * (170 + 30 * a), HEAD_Y - 60 + 80 * a, side * 160, T_TOP];
        }
        case 'lantern':
          return side > 0 ? [150, T_TOP + 60 - 90 * ph, 140, T_TOP + 120] : [-112, T_BOT - 40, -120, T_TOP + 120];
        case 'cross':
          return [side * -40, T_TOP + 110, side * 70, T_TOP + 130];
        case 'hammer': {
          const a = Math.sin(ph * Math.PI * 2);
          return side > 0 ? [150 + 40 * a, shY - 60 - 90 * a, 150, T_TOP + 40] : [-112, T_BOT - 40, -120, T_TOP + 120];
        }
        case 'knock': {
          // round 88: a hammer raised over his head and brought down in front of his vest onto a crate in front of him
          // (the blow reads against the white vest; the canvas is 512 wide, so a blow out to the side gets cut off).
          // Phase 0.25 is the hammer up, 0.75 the blow
          if (side < 0) return [-112, T_BOT - 36, -122, T_TOP + 120];
          const u = (1 - Math.sin(ph * Math.PI * 2)) / 2;
          return [125 - 60 * u, HEAD_Y - 130 + (T_BOT - 20 - (HEAD_Y - 130)) * u, 175 - 20 * u, T_TOP - 70 + 120 * u];
        }
        case 'scissors':
          // Himalaya: scissors in the right hand held out in front at chest height, the left hand holding the map's edge
          return side > 0 ? [140, T_TOP + 70, 175, T_TOP + 150] : [-150, T_TOP + 120, -150, T_TOP + 150];
        case 'stir': {
          // Rubber: a long wooden spoon in the right hand, circling in a pot at waist height in front; left hand on the hip
          if (side < 0) return [-128, T_TOP + 150, -120, T_TOP + 80];
          const a = ph * Math.PI * 2 * 2;
          return [150 + 30 * Math.cos(a), T_TOP + 20 + 10 * Math.sin(a), 175, T_TOP + 95];
        }
        case 'stretch': {
          // Rubber: both hands at chest height pulling a rubber strip apart; phase 0 = held close, 1 = pulled wide
          const e = Math.min(1, Math.max(0, ph));
          return [side * (70 + 150 * e), T_TOP - 25, side * (130 + 40 * e), T_TOP + 90];
        }
        case 'paper':
          // Rocket: an open newspaper held in both hands in front of the chest
          return [side * 150, T_TOP + 40, side * 150, T_TOP + 120];
        case 'phone':
          // Rocket: a candlestick telephone: the base in the left hand at the chest, the earpiece at the right ear
          return side > 0 ? [(p.turn ?? 0) * 48 + 132, HEAD_Y + 30, 175, T_TOP + 40] : [-40, T_TOP + 60, -130, T_TOP + 120];
        case 'torch': {
          // Rocket: a long pole with a flame at its tip, raised up and out to the right; phase 0 low, 1 high
          if (side < 0) return [-118, T_BOT - 30, -120, T_TOP + 120];
          const e = Math.min(1, Math.max(0, ph));
          return [150 + 20 * e, T_TOP + 40 - 120 * e, 175, T_TOP + 110 - 60 * e];
        }
        case 'blow':
          return side > 0 ? [80, HEAD_Y + 110, 140, T_TOP + 90] : [-112, T_BOT - 40, -120, T_TOP + 120];
        case 'belly':
          return [side * 50, T_TOP + 165, side * 115, T_TOP + 110];
        case 'coin':
          return side > 0 ? [130, T_TOP + 30, 150, T_TOP + 110] : [-60, T_TOP + 150, -115, T_TOP + 110];
        case 'shrug':
          return [side * 160, T_TOP + 20, side * 140, T_TOP + 90];
        case 'grope': {
          // feeling the way in the dark: both hands out ahead, patting the air
          const w = Math.sin(ph * Math.PI * 2 + (side === dir ? 0 : 1.7));
          return side === dir ? [dir * 225, shY - 34 + 14 * w, dir * 160, shY - 14] : [dir * 165, shY - 2 + 14 * w, dir * 40, shY + 40];
        }
        case 'fan': {
          // waving the flour away from his face; the other hand stays down
          const w = Math.sin(ph * Math.PI * 2 * 3);
          return side > 0 ? [(p.turn ?? 0) * 48 + 120 + 80 * w, HEAD_Y + 40 + 16 * Math.cos(ph * Math.PI * 2 * 6), 190, T_TOP - 10] : [-112, T_BOT - 36, -122, T_TOP + 120];
        }
        case 'match': {
          // a lit match held up, then lowered to the flour pile as phase runs 0 to 1 (round 50)
          if (side < 0) return [-118, T_BOT - 30, -120, T_TOP + 120];
          const e = Math.min(1, Math.max(0, ph));
          return [112 + 110 * e, shY + 10 + (T_BOT - 20 - (shY + 10)) * e, 170 + 30 * e, shY + 90 - 50 * e];
        }
        case 'hang':
          // the lantern lifted high to hook it on a beam (round 46)
          return side > 0 ? [200, HEAD_Y - 150, 236, shY - 90] : [-118, T_BOT - 30, -120, T_TOP + 120];
        case 'raise':
          // one hand up beside the head: making a point ("the air")
          return side < 0 ? [-215, HEAD_Y - 50, -205, T_TOP + 10] : [112, T_BOT - 36, 122, T_TOP + 120];
        case 'cough':
          return side > 0 ? [(p.turn ?? 0) * 48 + 18, HEAD_Y + 66, 150, T_TOP + 70] : [-112, T_BOT - 36, -122, T_TOP + 120];
        default:
          return [side * 112, T_BOT - 36, side * 122, T_TOP + 120];
      }
    };
    const drawArm = (side: number) => {
      let [hx, hy, ex, ey] = handOf(side);
      const k = p.armsFrom !== undefined ? clamp01(p.armsK ?? 1) : 1;
      if (k < 1) {
        const [hx0, hy0, ex0, ey0] = handOf(side, p.armsFrom);
        const e = k * k * (3 - 2 * k);
        hx = hx0 + (hx - hx0) * e;
        hy = hy0 + (hy - hy0) * e;
        ex = ex0 + (ex - ex0) * e;
        ey = ey0 + (ey - ey0) * e;
      }
      const sx = side * 82;
      c.strokeStyle = INK;
      c.lineWidth = 18;
      c.beginPath();
      c.moveTo(sx, shY);
      c.quadraticCurveTo(ex, ey, hx, hy);
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(hx, hy, 17, 0, Math.PI * 2);
      c.fill();
      if (side > 0 && (arms === 'lantern' || arms === 'hang')) this.lantern(hx, hy + 12, p.lanternLit ?? false);
      if (side > 0 && arms === 'hammer') this.hammer(hx, hy, Math.sin(ph * Math.PI * 2));
      if (side > 0 && arms === 'knock') this.hammer(hx, hy, 0, -0.35 + 2.55 * ((1 - Math.sin(ph * Math.PI * 2)) / 2), 1.3);
      if (side > 0 && arms === 'stir') this.spoon(hx, hy);
      if (side > 0 && arms === 'paper') this.paper(hx, hy);
      if (side > 0 && arms === 'phone') this.phone(hx, hy);
      if (side > 0 && arms === 'torch') this.torch(hx, hy, ph);
      if (side > 0 && arms === 'stretch') this.strip(-hx, hx, hy);
      if (side > 0 && arms === 'scissors') this.scissors(hx, hy, Math.sin(ph * Math.PI * 2 * 3));
      if (side > 0 && arms === 'coin') this.coins(hx, hy, p.coinMark ?? '');
      if (side > 0 && (arms === 'match' || (p.armsFrom === 'match' && k < 0.5))) this.match(hx, hy, arms === 'match' ? ph : 1);
    };
    // a hand at the face (fanning, coughing) is drawn over the head; the other arm hangs behind the torso
    const late = arms === 'fan' || arms === 'cough' || arms === 'phone' || arms === 'hang' || arms === 'match'; // 'hang' lifts the lantern over the hat brim; the match's flame rises past the face
    const front = !late && arms !== 'down' && arms !== 'point' && arms !== 'lantern' && arms !== 'hammer' && arms !== 'blow';
    if (late) drawArm(-1);
    else if (!front) {
      drawArm(-1);
      drawArm(1);
    }

    // torso: a rounded vest, wider at the bottom with a belly
    const tw = 92;
    const bw = 100 + belly * 40;
    const torso = () => {
      c.beginPath();
      c.moveTo(-tw, T_TOP + 30);
      c.quadraticCurveTo(-tw, T_TOP, -tw + 30, T_TOP);
      c.lineTo(tw - 30, T_TOP);
      c.quadraticCurveTo(tw, T_TOP, tw, T_TOP + 30);
      c.quadraticCurveTo(bw + 6, (T_TOP + T_BOT) / 2 + 30, bw - 8, T_BOT - 18);
      c.quadraticCurveTo(bw - 10, T_BOT + 4, bw - 40, T_BOT + 4);
      c.lineTo(-bw + 40, T_BOT + 4);
      c.quadraticCurveTo(-bw + 10, T_BOT + 4, -bw + 8, T_BOT - 18);
      c.quadraticCurveTo(-bw - 6, (T_TOP + T_BOT) / 2 + 30, -tw, T_TOP + 30);
      c.closePath();
    };
    if (s.coat) {
      const skirt = () => {
        c.beginPath();
        c.moveTo(-bw + 4, T_TOP + 150);
        c.lineTo(bw - 4, T_TOP + 150);
        c.lineTo(bw + 22, T_BOT + 150);
        c.quadraticCurveTo(0, T_BOT + 162, -bw - 22, T_BOT + 150);
        c.closePath();
      };
      this.fillCloth(s.coat, skirt, -bw - 24, T_TOP + 150, bw + 24, T_BOT + 162);
      c.strokeStyle = 'rgba(67,41,28,0.55)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, T_BOT);
      c.lineTo(0, T_BOT + 156);
      c.stroke();
      if (s.fur) this.furBand(-bw - 22, T_BOT + 150, bw + 22, T_BOT + 150, s.fur, 18);
    }
    if (s.kurta) {
      // a tunic to the knee, flared a little, with a side slit each side
      const kt = () => {
        c.beginPath();
        c.moveTo(-bw + 6, T_TOP + 150);
        c.lineTo(bw - 6, T_TOP + 150);
        c.lineTo(bw + 16, T_BOT + 128);
        c.lineTo(bw - 6, T_BOT + 128);
        c.lineTo(bw - 2, T_BOT + 70);
        c.quadraticCurveTo(0, T_BOT + 150, -bw + 2, T_BOT + 70);
        c.lineTo(-bw + 6, T_BOT + 128);
        c.lineTo(-bw - 16, T_BOT + 128);
        c.closePath();
      };
      this.fillCloth(s.kurta, kt, -bw - 18, T_TOP + 150, bw + 18, T_BOT + 140);
      kt();
      c.strokeStyle = INK;
      c.lineWidth = 9;
      c.stroke();
    }
    if (s.dress) {
      // a long skirt from the waist to the ankles; only the shoes peep out
      const dr = () => {
        c.beginPath();
        c.moveTo(-bw + 8, T_BOT - 70);
        c.lineTo(bw - 8, T_BOT - 70);
        c.quadraticCurveTo(bw + 40, T_BOT + 140, bw + 58, FEET - 34);
        c.quadraticCurveTo(0, FEET - 14, -bw - 58, FEET - 34);
        c.quadraticCurveTo(-bw - 40, T_BOT + 140, -bw + 8, T_BOT - 70);
        c.closePath();
      };
      this.fillCloth(s.dress, dr, -bw - 60, T_BOT - 70, bw + 60, FEET - 14);
      this.stitch(dr, 0, (T_BOT + FEET) / 2, 0.9, 0.93);
      // two soft folds
      c.strokeStyle = 'rgba(67,41,28,0.35)';
      c.lineWidth = 5;
      for (const x of [-40, 44]) {
        c.beginPath();
        c.moveTo(x * 0.6, T_BOT + 40);
        c.quadraticCurveTo(x, T_BOT + 160, x * 1.3, FEET - 30);
        c.stroke();
      }
      dr();
      c.strokeStyle = INK;
      c.lineWidth = 9;
      c.stroke();
    }
    this.fillCloth(s.body, torso, -bw - 10, T_TOP, bw + 10, T_BOT + 6);
    this.stitch(torso, 0, (T_TOP + T_BOT) / 2, 0.86, 0.91);
    // shirt collar and front
    c.save();
    torso();
    c.clip();
    if (s.pinstripes) {
      c.strokeStyle = s.pinstripes;
      c.lineWidth = 3;
      for (let x = -bw - 10; x < bw + 10; x += 22) {
        c.beginPath();
        c.moveTo(x, T_TOP);
        c.lineTo(x * 1.06, T_BOT + 6);
        c.stroke();
      }
    }
    c.fillStyle = s.shirt;
    c.beginPath();
    c.moveTo(-30, T_TOP - 4);
    c.lineTo(30, T_TOP - 4);
    c.lineTo(12, T_TOP + 120);
    c.lineTo(-12, T_TOP + 120);
    c.closePath();
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke();
    if (s.tie) {
      // a necktie down the shirt front: a small knot and a long blade with a point
      c.fillStyle = s.tie;
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-12, T_TOP + 2);
      c.lineTo(12, T_TOP + 2);
      c.lineTo(8, T_TOP + 22);
      c.lineTo(-8, T_TOP + 22);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-8, T_TOP + 22);
      c.lineTo(8, T_TOP + 22);
      c.lineTo(15, T_TOP + 98);
      c.lineTo(0, T_TOP + 116);
      c.lineTo(-15, T_TOP + 98);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.3)';
      c.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(-10, T_TOP + 40 + i * 24);
        c.lineTo(10, T_TOP + 30 + i * 24);
        c.stroke();
      }
    }
    if (s.apron) {
      const ap = () => {
        c.beginPath();
        c.moveTo(-70, T_TOP + 120);
        c.lineTo(70, T_TOP + 120);
        c.lineTo(bw - 6, T_BOT + 10);
        c.lineTo(-bw + 6, T_BOT + 10);
        c.closePath();
      };
      this.fillCloth(s.apron, ap, -bw, T_TOP + 120, bw, T_BOT + 10);
      c.save();
      this.stitch(ap, 0, (T_TOP + 120 + T_BOT) / 2, 0.84, 0.86);
      c.restore();
    }
    if (s.suspenders) {
      // braces: two straps over the shoulders, a small brass clip at each end
      for (const side of [-1, 1]) {
        c.strokeStyle = INK;
        c.lineWidth = 20;
        c.beginPath();
        c.moveTo(side * 52, T_TOP - 6);
        c.lineTo(side * 62, T_BOT + 8);
        c.stroke();
        c.strokeStyle = s.suspenders;
        c.lineWidth = 12;
        c.stroke();
        c.fillStyle = '#e8c35a';
        c.fillRect(side * 57 - 9, T_TOP + 8, 18, 12);
      }
    }
    // buttons, pockets, chain
    c.fillStyle = s.waistcoat ? '#e8c35a' : '#2a2026';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(0, T_TOP + 140 + i * 36, 7, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.stroke();
    }
    if (s.waistcoat) {
      c.strokeStyle = '#f0cf6a';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, T_TOP + 176);
      c.quadraticCurveTo(-40, T_TOP + 215, -78, T_TOP + 168);
      c.stroke();
    } else {
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-70, T_TOP + 150);
      c.lineTo(-36, T_TOP + 150);
      c.stroke();
    }
    c.restore();
    if (s.scarf) {
      const sc = () => {
        c.beginPath();
        c.moveTo(-60, T_TOP - 6);
        c.quadraticCurveTo(0, T_TOP + 34, 60, T_TOP - 6);
        c.lineTo(46, T_TOP + 22);
        c.quadraticCurveTo(0, T_TOP + 56, -46, T_TOP + 22);
        c.closePath();
      };
      this.fillCloth(s.scarf, sc, -60, T_TOP - 6, 60, T_TOP + 56);
      if (s.scarfDots) {
        c.save();
        sc();
        c.clip();
        c.fillStyle = s.scarfDots;
        for (let i = 0; i < 7; i++) {
          c.beginPath();
          c.arc(-48 + i * 16, T_TOP + 8 + 14 * Math.sin(i * 1.7) + (i % 2) * 8, 4.5, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
        sc();
        c.strokeStyle = INK;
        c.lineWidth = 12;
        c.stroke();
      }
    }
    if (s.sash) {
      // a band from the left shoulder to the right hip
      const sh = () => {
        c.beginPath();
        c.moveTo(-tw + 4, T_TOP + 2);
        c.lineTo(-tw + 50, T_TOP - 4);
        c.lineTo(bw + 4, T_BOT - 46);
        c.lineTo(bw - 22, T_BOT - 6);
        c.closePath();
      };
      this.fillCloth(s.sash, sh, -tw, T_TOP - 4, bw + 4, T_BOT - 6);
      sh();
      c.strokeStyle = INK;
      c.lineWidth = 8;
      c.stroke();
    }
    if (s.bowtie) {
      c.fillStyle = s.bowtie;
      c.strokeStyle = INK;
      c.lineWidth = 5;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, T_TOP + 6);
        c.lineTo(side * 38, T_TOP - 12);
        c.quadraticCurveTo(side * 46, T_TOP + 6, side * 38, T_TOP + 24);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.beginPath();
      c.ellipse(0, T_TOP + 6, 10, 12, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    if (front) {
      drawArm(-1);
      drawArm(1);
    }

    // head
    c.save();
    c.translate(0, HEAD_Y);
    c.rotate(p.tilt ?? 0);
    const turn = p.turn ?? 0;
    const headPath = () => {
      c.beginPath();
      c.arc(0, 0, HEAD_R, 0, Math.PI * 2);
    };
    headPath();
    c.fillStyle = SKIN;
    c.fill();
    // soft shade on the side away from the turn
    c.save();
    headPath();
    c.clip();
    const sg = c.createRadialGradient(turn * 60 - 20, -40, HEAD_R * 0.4, turn * 30, 0, HEAD_R * 1.15);
    sg.addColorStop(0, 'rgba(0,0,0,0)');
    sg.addColorStop(0.75, 'rgba(60,55,80,0.05)');
    sg.addColorStop(1, 'rgba(60,55,80,0.22)');
    c.fillStyle = sg;
    c.fillRect(-HEAD_R, -HEAD_R, HEAD_R * 2, HEAD_R * 2);
    // hair: a tuft at the back side, under the hat
    c.fillStyle = s.hair;
    const hs = turn >= 0 ? -1 : 1;
    c.beginPath();
    c.moveTo(hs * HEAD_R, -70);
    c.quadraticCurveTo(hs * (HEAD_R - 70), -60, hs * (HEAD_R - 60), 10);
    c.quadraticCurveTo(hs * (HEAD_R - 40), 40, hs * (HEAD_R - 10), 50);
    c.lineTo(hs * (HEAD_R + 10), 60);
    c.lineTo(hs * (HEAD_R + 10), -80);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(67,41,28,0.5)';
    c.lineWidth = 4;
    c.stroke();
    if (soot > 0) {
      // round 37: cartoon soot is smudges with clean skin showing through (a clean ring round the eyes, the
      // middle of the face), never a flat dark face: flat, it read as a dark-skinned face, not a burnt one
      const smudge = (x: number, y: number, rx: number, ry: number, a: number) => {
        c.save();
        c.translate(x, y);
        c.scale(1, ry / rx);
        const g = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
        g.addColorStop(0, `rgba(48,40,42,${a * soot})`);
        g.addColorStop(0.6, `rgba(48,40,42,${a * soot * 0.75})`);
        g.addColorStop(1, 'rgba(48,40,42,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, rx, 0, Math.PI * 2);
        c.fill();
        c.restore();
      };
      const tx = turn * 48;
      smudge(tx - 10, -118, 150, 60, 0.85); // under the hat brim
      smudge(tx - 108, 46, 62, 50, 0.8); // cheeks
      smudge(tx + 104, 70, 56, 44, 0.75);
      smudge(tx + 18, 128, 70, 34, 0.8); // chin
      smudge(tx - 52, -46, 26, 16, 0.6); // a streak over one brow
      for (const [x, y, r] of [[-70, 96, 9], [64, -30, 7], [96, 6, 6], [-112, -10, 8], [30, 92, 6]]) smudge(tx + x, y, r, r, 0.95);
    }
    if (s.blush && soot < 0.5) {
      // round 131: a soft pink oval low and outside each eye, wider than tall
      const tx = turn * 48;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(tx + side * 72, 34);
        c.scale(1, 0.55);
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 24);
        g.addColorStop(0, 'rgba(240,128,142,0.92)');
        g.addColorStop(0.6, 'rgba(240,128,142,0.65)');
        g.addColorStop(1, 'rgba(240,128,142,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 24, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    c.restore();
    headPath();
    c.strokeStyle = INK;
    // the reference's heads carry a heavy ink line (about 5% of the head's width; strip_lipsync_0012)
    c.lineWidth = 16;
    c.stroke();
    this.details(turn, 'under');
    this.face(p, turn, 0); // ink lines stay ink: the soot is smudges now, the face stays light
    this.details(turn, 'over');
    this.hat(turn, soot);
    c.restore();
    if (late) drawArm(1);
    this.breath(p);
    this.emanata(p);
    c.restore();
    this.tex.needsUpdate = true;
  }

  /** sweat drops, tears, a flush, the anger mark and dread lines, over any face (Dec 2026) */
  private extras(p: Pose, tx: number) {
    const c = this.ctx;
    const auto: Record<string, Partial<Pose>> = {
      scared: { sweat: 2 }, embarrassed: { flush: 1, sweat: 1 }, relieved: { sweat: 1 }, cry: { tears: 1 },
      furious: { vein: true, flush: 0.6 }, shock: { sweat: 1 }, worried: { sweat: 1 },
    };
    const a = auto[p.face] ?? {};
    const sweat = p.sweat ?? a.sweat ?? 0;
    const tears = p.tears ?? a.tears ?? 0;
    const flush = p.flush ?? a.flush ?? 0;
    const vein = p.vein ?? a.vein ?? false;
    const gloom = p.gloom ?? a.gloom ?? 0;
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (flush > 0) {
      for (const side of [-1, 1]) {
        c.save();
        c.translate(tx + side * 74, 36);
        c.scale(1, 0.55);
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 34);
        g.addColorStop(0, `rgba(232,86,96,${0.85 * flush})`);
        g.addColorStop(1, 'rgba(232,86,96,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 34, 0, Math.PI * 2);
        c.fill();
        c.restore();
        c.strokeStyle = `rgba(200,60,70,${0.9 * flush})`;
        c.lineWidth = 4;
        for (let i = -1; i <= 1; i++) {
          c.beginPath();
          c.moveTo(tx + side * 74 + i * 12 - 6, 44);
          c.lineTo(tx + side * 74 + i * 12 + 6, 28);
          c.stroke();
        }
      }
    }
    if (tears > 0) {
      for (const side of [-1, 1]) {
        const x = tx + side * 44;
        const len = 24 + 72 * Math.min(1, tears);
        c.strokeStyle = 'rgba(120,190,245,0.95)';
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(x, 18);
        c.quadraticCurveTo(x + side * 10, 18 + len * 0.5, x + side * 4, 18 + len);
        c.stroke();
        c.fillStyle = 'rgba(120,190,245,0.95)';
        c.beginPath();
        c.arc(x + side * 4, 22 + len, 8, 0, Math.PI * 2);
        c.fill();
      }
    }
    const drops: [number, number, number][] = [[112, -78, 1], [-118, -46, 0.85], [96, -4, 0.75]];
    for (let i = 0; i < Math.min(3, Math.round(sweat)); i++) {
      const [x, y, k] = drops[i];
      const r = 13 * k;
      c.save();
      c.translate(tx * 0.5 + x, y);
      c.beginPath();
      c.moveTo(0, -r * 2.2);
      c.quadraticCurveTo(r * 1.1, -r * 0.4, r, r * 0.3);
      c.arc(0, r * 0.3, r, 0, Math.PI);
      c.quadraticCurveTo(-r * 1.1, -r * 0.4, 0, -r * 2.2);
      c.closePath();
      c.fillStyle = '#cdeafe';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(-r * 0.35, r * 0.1, r * 0.22, r * 0.4, -0.3, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    if (vein) {
      c.save();
      c.translate(tx + 92, -88);
      c.strokeStyle = '#d0343c';
      c.lineWidth = 7;
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        c.beginPath();
        c.arc(16, 16, 11, Math.PI, Math.PI * 1.5);
        c.stroke();
      }
      c.restore();
    }
    if (gloom > 0) {
      c.strokeStyle = `rgba(90,90,170,${0.7 * gloom})`;
      c.lineWidth = 6;
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(tx + i * 18, -128 + Math.abs(i) * 6);
        c.lineTo(tx + i * 18, -70);
        c.stroke();
      }
    }
    c.restore();
  }

  private viseme(k: number, tx: number, soot: number) {
    const c = this.ctx;
    const line = soot > 0.5 ? '#ffffff' : INK;
    c.strokeStyle = line;
    c.lineJoin = 'round';
    if (k === 1) {
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(tx - 20, 62);
      c.quadraticCurveTo(tx, 74, tx + 20, 62);
      c.stroke();
    } else if (k === 2) {
      c.fillStyle = '#4a1a20';
      c.beginPath();
      c.ellipse(tx, 68, 21, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#ffffff';
      c.fillRect(tx - 24, 55, 48, 7);
      c.restore();
      c.lineWidth = 6;
      c.stroke();
    } else if (k === 3) {
      // the teeth grin: a white band with tooth lines, a dark outline
      const x0 = tx - 32;
      const y0 = 54;
      const w = 64;
      const h = 28;
      c.beginPath();
      c.moveTo(x0 + 8, y0);
      c.lineTo(x0 + w - 8, y0);
      c.quadraticCurveTo(x0 + w, y0, x0 + w - 2, y0 + 10);
      c.quadraticCurveTo(x0 + w - 8, y0 + h, x0 + w / 2, y0 + h);
      c.quadraticCurveTo(x0 + 8, y0 + h, x0 + 2, y0 + 10);
      c.quadraticCurveTo(x0, y0, x0 + 8, y0);
      c.closePath();
      c.fillStyle = '#ffffff';
      c.fill();
      c.save();
      c.clip();
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x0, y0 + h * 0.5);
      c.lineTo(x0 + w, y0 + h * 0.5);
      for (let i = 1; i < 6; i++) {
        c.moveTo(x0 + (w * i) / 6, y0);
        c.lineTo(x0 + (w * i) / 6, y0 + h);
      }
      c.stroke();
      c.restore();
      c.lineWidth = 7;
      c.stroke();
    } else {
      c.fillStyle = '#4a1a20';
      c.beginPath();
      c.ellipse(tx, 70, 15, 20, 0, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#e07a78';
      c.beginPath();
      c.ellipse(tx, 88, 13, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.lineWidth = 6;
      c.stroke();
    }
    c.strokeStyle = INK;
  }

  private face(p: Pose, turn: number, soot: number) {
    const c = this.ctx;
    const tx = turn * 48;
    const look = (p.look ?? 0) * 6;
    const ex = 40;
    const ey = 6;
    c.fillStyle = INK;
    c.strokeStyle = INK;
    const line = soot > 0.5 ? '#ffffff' : INK;
    /** dy, dx: where the pupils look (down / sideways) for this expression */
    const eyes = (rx = 10, ry = 15, lid = 0, dy = 0, dx = 0) => {
      for (const side of [-1, 1]) {
        const x = tx + side * ex + look + dx;
        if (soot > 0.5) {
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.ellipse(x, ey, rx + 9, ry + 8, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = INK;
        }
        c.beginPath();
        if (p.blink) c.ellipse(x, ey + 4, rx + 3, 3.5, 0, 0, Math.PI * 2);
        else c.ellipse(x, ey + dy, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
        if (lid > 0 && !p.blink) {
          // a heavy lid: covers the top of the eye with a straight line
          c.fillStyle = soot > 0.5 ? '#2c2628' : SKIN;
          c.fillRect(x - rx - 3, ey - ry - 3, rx * 2 + 6, ry * 2 * lid + 3);
          c.fillStyle = INK;
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(x - rx - 8, ey - ry + ry * 2 * lid);
          c.lineTo(x + rx + 6, ey - ry + ry * 2 * lid - 2);
          c.stroke();
        }
      }
    };
    const brows = (inner: number, outer: number, y = -34, w = 11) => {
      c.lineWidth = w;
      c.strokeStyle = soot > 0.5 ? '#ffffff' : INK;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(tx + side * 20, y + inner);
        c.lineTo(tx + side * 60, y + outer);
        c.stroke();
      }
      c.strokeStyle = INK;
    };
    const mouth = (draw: () => void, w = 7) => {
      if (p.talk) return; // the viseme below replaces it
      c.lineWidth = w;
      c.strokeStyle = soot > 0.5 ? '#ffffff' : INK;
      c.beginPath();
      draw();
      c.stroke();
      c.strokeStyle = INK;
    };
    /** white-ringed eyes with small pupils (shock, fear) */
    const ringEyes = (r: number, pr: number) => {
      for (const side of [-1, 1]) {
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(tx + side * 40, ey - 2, r, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 7;
        c.strokeStyle = INK;
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(tx + side * 40 + look, ey - 2, pr, 0, Math.PI * 2);
        c.fill();
      }
    };
    /** an open grin: flat top lip from (x0,y) to (x1,y), round bottom at yb, a tongue */
    const openMouth = (x0: number, y0: number, x1: number, y1: number, yb: number) => {
      if (p.talk) return;
      const mx = (x0 + x1) / 2;
      c.fillStyle = '#4a1a20';
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo(mx, y0 + 6, x1, y1);
      c.quadraticCurveTo(x1 - 6, yb, mx, yb);
      c.quadraticCurveTo(x0 + 6, yb, x0, y0);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#ffffff';
      c.fillRect(x0, y0 - 4, x1 - x0, 11);
      c.fillStyle = '#e07a78';
      c.beginPath();
      c.ellipse(mx, yb - 8, (x1 - x0) * 0.25, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.stroke();
    };
    switch (p.face) {
      case 'neutral':
        eyes();
        brows(0, -2);
        mouth(() => {
          c.moveTo(tx - 14, 64);
          c.lineTo(tx + 14, 64);
        });
        break;
      case 'smug':
        eyes(10, 14, 0.45);
        brows(-2, 4, -30);
        mouth(() => {
          c.moveTo(tx - 16, 66);
          c.quadraticCurveTo(tx + 4, 70, tx + 20, 58);
        });
        break;
      case 'sleepy':
        eyes(10, 14, 0.55);
        brows(4, 4, -26);
        mouth(() => {
          c.moveTo(tx - 12, 66);
          c.lineTo(tx + 12, 66);
        });
        break;
      case 'determined':
        eyes(10, 14, 0.25);
        brows(12, -6);
        mouth(() => {
          c.moveTo(tx - 18, 66);
          c.lineTo(tx + 18, 62);
        });
        break;
      case 'smirk':
        eyes(10, 15);
        brows(2, -6);
        mouth(() => {
          c.moveTo(tx - 18, 64);
          c.quadraticCurveTo(tx + 6, 72, tx + 24, 54);
        });
        break;
      case 'angry':
        eyes(10, 14);
        brows(22, -10, -36, 13);
        mouth(() => {
          c.moveTo(tx - 22, 74);
          c.quadraticCurveTo(tx, 56, tx + 22, 74);
        });
        break;
      case 'worried':
        eyes(10, 15);
        brows(-14, 6, -38);
        mouth(() => {
          c.moveTo(tx - 20, 70);
          c.bezierCurveTo(tx - 8, 60, tx + 8, 78, tx + 20, 66);
        });
        break;
      case 'laugh': {
        c.lineWidth = 9;
        c.strokeStyle = INK;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey + 10, 14, Math.PI * 1.1, Math.PI * 1.9);
          c.stroke();
        }
        brows(-6, 2, -40);
        c.fillStyle = '#4a1a20';
        c.beginPath();
        c.moveTo(tx - 40, 46);
        c.quadraticCurveTo(tx, 52, tx + 40, 46);
        c.quadraticCurveTo(tx + 34, 104, tx, 106);
        c.quadraticCurveTo(tx - 34, 104, tx - 40, 46);
        c.closePath();
        c.fill();
        c.lineWidth = 7;
        c.stroke();
        c.fillStyle = '#e07a78';
        c.beginPath();
        c.ellipse(tx, 92, 18, 9, 0, 0, Math.PI * 2);
        c.fill();
        break;
      }
      case 'shock': {
        for (const side of [-1, 1]) {
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(tx + side * 40, ey - 2, 24, 0, Math.PI * 2);
          c.fill();
          c.lineWidth = 7;
          c.strokeStyle = INK;
          c.stroke();
          c.fillStyle = INK;
          c.beginPath();
          c.arc(tx + side * 40 + look, ey - 2, 7, 0, Math.PI * 2);
          c.fill();
        }
        brows(-8, -2, -50);
        c.fillStyle = '#4a1a20';
        c.beginPath();
        c.ellipse(tx + look * 0.3, 70, 12, 16, 0, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 6;
        c.strokeStyle = soot > 0.5 ? '#ffffff' : INK;
        c.stroke();
        break;
      }
      case 'blow': {
        eyes(9, 12, 0.3);
        brows(8, -4);
        // puffed cheeks and a small round mouth
        c.fillStyle = '#f4d9d2';
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * 58, 50, 22, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = INK;
        c.beginPath();
        c.ellipse(tx + 22, 62, 9, 8, 0, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'happy': {
        // eyes shut in upturned arcs, a wide open smile
        c.lineWidth = 9;
        c.strokeStyle = line;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey + 8, 13, Math.PI * 1.1, Math.PI * 1.9);
          c.stroke();
        }
        brows(-4, -2, -42);
        openMouth(tx - 30, 52, tx + 30, 52, 92);
        break;
      }
      case 'sad':
        // inner brows up, eyes a little shut and looking down, a small frown
        eyes(9, 13, 0.3, 4);
        brows(-18, 6, -30);
        mouth(() => {
          c.moveTo(tx - 18, 76);
          c.quadraticCurveTo(tx, 62, tx + 18, 76);
        });
        break;
      case 'cry': {
        // eyes squeezed shut, brows up in the middle, a wobbly open wail
        c.lineWidth = 8;
        c.strokeStyle = line;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(tx + side * (ex - 16), ey + 2);
          c.quadraticCurveTo(tx + side * ex, ey - 8, tx + side * (ex + 16), ey + 6);
          c.stroke();
        }
        brows(-20, 8, -30);
        if (!p.talk) {
          c.fillStyle = '#4a1a20';
          c.beginPath();
          c.moveTo(tx - 24, 82);
          c.quadraticCurveTo(tx - 12, 56, tx, 60);
          c.quadraticCurveTo(tx + 12, 56, tx + 24, 82);
          c.quadraticCurveTo(tx, 76, tx - 24, 82);
          c.closePath();
          c.fill();
          c.lineWidth = 6;
          c.stroke();
        }
        break;
      }
      case 'scared': {
        // white-ringed eyes with tiny pupils, brows up and pinched, a shaky zigzag mouth
        ringEyes(20, 5);
        brows(-16, 2, -48);
        mouth(() => {
          c.moveTo(tx - 24, 70);
          for (let i = 1; i <= 6; i++) c.lineTo(tx - 24 + i * 8, 70 + (i % 2 ? -6 : 6));
        }, 6);
        break;
      }
      case 'surprised': {
        // eyes wide open, brows high, a small round "oh"
        eyes(12, 19);
        brows(-4, -4, -52);
        if (!p.talk) {
          c.fillStyle = '#4a1a20';
          c.beginPath();
          c.ellipse(tx, 70, 10, 13, 0, 0, Math.PI * 2);
          c.fill();
          c.lineWidth = 6;
          c.strokeStyle = line;
          c.stroke();
        }
        break;
      }
      case 'confused': {
        // one brow up, one down, one eye smaller, mouth pulled to one side, a question mark
        for (const side of [-1, 1]) {
          c.fillStyle = line;
          c.beginPath();
          c.ellipse(tx + side * ex + look, ey, side < 0 ? 11 : 8, side < 0 ? 16 : 11, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.lineWidth = 11;
        c.strokeStyle = line;
        c.beginPath();
        c.moveTo(tx - 60, -44);
        c.quadraticCurveTo(tx - 40, -60, tx - 18, -48);
        c.stroke();
        c.beginPath();
        c.moveTo(tx + 20, -26);
        c.lineTo(tx + 60, -32);
        c.stroke();
        mouth(() => {
          c.moveTo(tx - 6, 68);
          c.bezierCurveTo(tx + 6, 60, tx + 14, 76, tx + 28, 64);
        });
        c.fillStyle = line;
        c.font = 'bold 70px Arial Black, Arial, sans-serif';
        c.textAlign = 'center';
        c.fillText('?', tx + 128, -118);
        break;
      }
      case 'disgusted': {
        // a squint, a lowered brow, the mouth twisted with the tongue out
        eyes(10, 14, 0.5);
        brows(14, -2, -30);
        if (!p.talk) {
          c.fillStyle = '#e07a78';
          c.beginPath();
          c.ellipse(tx + 10, 76, 10, 12, 0, 0, Math.PI);
          c.fill();
          c.lineWidth = 5;
          c.strokeStyle = line;
          c.stroke();
        }
        mouth(() => {
          c.moveTo(tx - 26, 68);
          c.bezierCurveTo(tx - 12, 58, tx + 4, 80, tx + 26, 64);
        });
        break;
      }
      case 'proud': {
        // eyes closed contentedly, brows raised, a broad closed smile
        c.lineWidth = 8;
        c.strokeStyle = line;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey - 4, 13, Math.PI * 0.15, Math.PI * 0.85);
          c.stroke();
        }
        brows(-6, -8, -44);
        mouth(() => {
          c.moveTo(tx - 30, 58);
          c.quadraticCurveTo(tx, 82, tx + 30, 58);
        }, 8);
        break;
      }
      case 'embarrassed':
        // eyes glancing away, brows up, a wobbly small smile (adds a flush and a sweat drop)
        eyes(9, 13, 0.2, 2, -5);
        brows(-12, 4, -36);
        mouth(() => {
          c.moveTo(tx - 18, 66);
          c.bezierCurveTo(tx - 8, 74, tx + 2, 60, tx + 10, 68);
          c.quadraticCurveTo(tx + 16, 72, tx + 20, 64);
        }, 6);
        break;
      case 'relieved': {
        // eyes shut downward, brows relaxed, a soft smile (adds a sweat drop)
        c.lineWidth = 8;
        c.strokeStyle = line;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey - 2, 12, Math.PI * 0.15, Math.PI * 0.85);
          c.stroke();
        }
        brows(-10, 6, -34);
        mouth(() => {
          c.moveTo(tx - 18, 62);
          c.quadraticCurveTo(tx, 74, tx + 18, 62);
        });
        break;
      }
      case 'thinking':
        // looking up and to the side, one brow raised, mouth pushed to one side
        eyes(10, 14, 0, -6, 7);
        c.lineWidth = 11;
        c.strokeStyle = line;
        c.beginPath();
        c.moveTo(tx - 60, -36);
        c.lineTo(tx - 20, -36);
        c.stroke();
        c.beginPath();
        c.moveTo(tx + 20, -52);
        c.quadraticCurveTo(tx + 40, -62, tx + 60, -50);
        c.stroke();
        mouth(() => {
          c.moveTo(tx + 4, 66);
          c.lineTo(tx + 26, 62);
        });
        break;
      case 'excited': {
        // big shining eyes, brows high, a big open grin
        for (const side of [-1, 1]) {
          const x = tx + side * ex + look;
          c.fillStyle = line;
          c.beginPath();
          c.ellipse(x, ey, 13, 19, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(x + 4, ey - 7, 4.5, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.arc(x - 4, ey + 6, 2.2, 0, Math.PI * 2);
          c.fill();
        }
        brows(-6, -10, -50);
        openMouth(tx - 32, 50, tx + 32, 50, 98);
        break;
      }
      case 'suspicious':
        // heavy lids, eyes slid to one side, flat low brows, a tight mouth to the side
        eyes(10, 14, 0.5, 0, -7);
        brows(4, 4, -24);
        mouth(() => {
          c.moveTo(tx - 22, 66);
          c.lineTo(tx + 2, 64);
        });
        break;
      case 'furious': {
        // steep brows, narrowed eyes, clenched teeth (adds the anger mark)
        eyes(10, 13, 0.3);
        brows(28, -12, -32, 14);
        if (!p.talk) {
          const x0 = tx - 30, y0 = 56, w = 60, h = 24;
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.rect(x0, y0, w, h);
          c.fill();
          c.lineWidth = 4;
          c.strokeStyle = line;
          c.beginPath();
          c.moveTo(x0, y0 + h / 2);
          c.lineTo(x0 + w, y0 + h / 2);
          for (let i = 1; i < 5; i++) {
            c.moveTo(x0 + (w * i) / 5, y0);
            c.lineTo(x0 + (w * i) / 5, y0 + h);
          }
          c.stroke();
          c.lineWidth = 7;
          c.strokeRect(x0, y0, w, h);
        }
        break;
      }
      case 'tired':
        // half-shut eyes with bags under them, droopy brows, a flat wavy mouth
        eyes(10, 14, 0.5, 2);
        brows(2, 10, -28);
        c.lineWidth = 4;
        c.strokeStyle = 'rgba(110,100,150,0.7)';
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey + 14, 14, Math.PI * 0.2, Math.PI * 0.8);
          c.stroke();
        }
        mouth(() => {
          c.moveTo(tx - 16, 68);
          c.bezierCurveTo(tx - 6, 62, tx + 6, 74, tx + 16, 68);
        }, 6);
        break;
    }
    if (p.talk) this.viseme(p.talk, tx, soot);
    this.extras(p, tx);
    const ms = this.spec.mustacheStyle;
    if (ms === 'walrus') {
      // big droopy walrus mustache, in the hair colour, over the top of the mouth
      c.fillStyle = soot > 0.5 ? '#111' : this.spec.hair;
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(tx - 72, 46);
      c.quadraticCurveTo(tx, 6, tx + 72, 46);
      c.quadraticCurveTo(tx + 78, 86, tx + 52, 88);
      c.quadraticCurveTo(tx + 30, 66, tx, 62);
      c.quadraticCurveTo(tx - 30, 66, tx - 52, 88);
      c.quadraticCurveTo(tx - 78, 86, tx - 72, 46);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.25)';
      c.lineWidth = 3;
      for (const x of [-40, -16, 16, 40]) {
        c.beginPath();
        c.moveTo(tx + x, 36);
        c.lineTo(tx + x * 1.15, 64);
        c.stroke();
      }
    } else if (ms === 'handlebar') {
      // a thin waxed mustache with the tips curled up
      c.fillStyle = soot > 0.5 ? '#111' : this.spec.hair;
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(tx, 42);
      c.bezierCurveTo(tx - 24, 32, tx - 50, 48, tx - 70, 36);
      c.bezierCurveTo(tx - 52, 58, tx - 22, 56, tx, 50);
      c.bezierCurveTo(tx + 22, 56, tx + 52, 58, tx + 70, 36);
      c.bezierCurveTo(tx + 50, 48, tx + 24, 32, tx, 42);
      c.closePath();
      c.fill();
      c.stroke();
      c.lineWidth = 8;
      c.strokeStyle = soot > 0.5 ? '#111' : this.spec.hair;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(tx + side * 80, 26, 12, side > 0 ? Math.PI * 0.9 : Math.PI * 0.1, side > 0 ? Math.PI * 2.4 : -Math.PI * 1.4, side < 0);
        c.stroke();
      }
    } else if (this.spec.mustache) {
      c.fillStyle = soot > 0.5 ? '#111' : '#3b2a22';
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(tx, 44);
      c.bezierCurveTo(tx - 20, 34, tx - 46, 40, tx - 62, 30);
      c.bezierCurveTo(tx - 58, 54, tx - 26, 60, tx, 52);
      c.bezierCurveTo(tx + 26, 60, tx + 58, 54, tx + 62, 30);
      c.bezierCurveTo(tx + 46, 40, tx + 20, 34, tx, 44);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }

  /** face details (13 Dec 2026). 'under' is drawn before the face's eyes and mouth (beard, lines, freckles, bindi),
   *  'over' after them (glasses, earrings). Head-local coordinates, like face(). */
  private details(turn: number, layer: 'under' | 'over') {
    const c = this.ctx;
    const s = this.spec;
    const tx = turn * 48;
    if (layer === 'under') {
      if (s.wrinkles) {
        c.strokeStyle = 'rgba(110,85,64,0.55)';
        c.lineWidth = 4;
        for (const [y, w] of [[-74, 46], [-62, 36]]) {
          c.beginPath();
          c.moveTo(tx - w, y + 3);
          c.quadraticCurveTo(tx, y - 5, tx + w, y + 3);
          c.stroke();
        }
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(tx + side * 50, 34);
          c.quadraticCurveTo(tx + side * 64, 60, tx + side * 52, 84);
          c.stroke();
          // crow's feet
          for (const a of [-0.35, 0, 0.35]) {
            c.beginPath();
            c.moveTo(tx + side * 66, 6 + a * 20);
            c.lineTo(tx + side * 80, 6 + a * 34);
            c.stroke();
          }
        }
      }
      if (s.freckles) {
        c.fillStyle = 'rgba(176,110,70,0.75)';
        for (const side of [-1, 1])
          for (const [dx, dy] of [[-14, -6], [0, 4], [14, -4], [-6, 14], [10, 14]]) {
            c.beginPath();
            c.arc(tx + side * 72 + dx, 40 + dy, 3.4, 0, Math.PI * 2);
            c.fill();
          }
      }
      if (s.bindi) {
        c.fillStyle = s.bindi;
        c.beginPath();
        c.arc(tx, -50, 8, 0, Math.PI * 2);
        c.fill();
      }
      const bc = s.hair;
      const otx = tx * 0.5;
      if (s.beard === 'full') {
        c.save();
        const bd = () => {
          c.beginPath();
          c.moveTo(otx - HEAD_R + 6, -20);
          c.quadraticCurveTo(otx - HEAD_R + 4, 130, otx, 182);
          c.quadraticCurveTo(otx + HEAD_R - 4, 130, otx + HEAD_R - 6, -20);
          c.lineTo(otx + HEAD_R - 34, -14);
          c.quadraticCurveTo(tx + 96, 100, tx, 104);
          c.quadraticCurveTo(tx - 96, 100, otx - HEAD_R + 34, -14);
          c.closePath();
        };
        bd();
        c.fillStyle = bc;
        c.fill();
        bd();
        c.clip();
        const g = c.createLinearGradient(0, -20, 0, 182);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0.25)');
        c.fillStyle = g;
        c.fillRect(-HEAD_R, -20, HEAD_R * 2, 210);
        c.restore();
        bd();
        c.strokeStyle = INK;
        c.lineWidth = 9;
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 3;
        for (const x of [-70, -30, 10, 50]) {
          c.beginPath();
          c.moveTo(otx + x, 120);
          c.quadraticCurveTo(otx + x + 6, 140, otx + x * 0.8, 160);
          c.stroke();
        }
      } else if (s.beard === 'goatee') {
        c.fillStyle = bc;
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(tx - 26, 94);
        c.quadraticCurveTo(tx, 86, tx + 26, 94);
        c.quadraticCurveTo(tx + 22, 136, tx, 156);
        c.quadraticCurveTo(tx - 22, 136, tx - 26, 94);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (s.beard === 'mutton') {
        c.fillStyle = bc;
        c.strokeStyle = INK;
        c.lineWidth = 6;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(otx + side * (HEAD_R - 4), -46);
          c.quadraticCurveTo(otx + side * (HEAD_R - 2), 70, otx + side * (HEAD_R - 46), 104);
          c.quadraticCurveTo(tx + side * 70, 70, otx + side * (HEAD_R - 28), -40);
          c.closePath();
          c.fill();
          c.stroke();
        }
      } else if (s.beard === 'stubble') {
        const r = rng(s.seed ?? 7);
        c.fillStyle = 'rgba(70,52,44,0.32)';
        for (let i = 0; i < 260; i++) {
          const x = otx + (r() * 2 - 1) * (HEAD_R - 18);
          const y = 40 + r() * 105;
          if (x * x + y * y > (HEAD_R - 12) ** 2) continue;
          if (Math.abs(x - tx) < 34 && y < 92) continue; // keep the mouth clear
          c.beginPath();
          c.arc(x, y, 1.7, 0, Math.PI * 2);
          c.fill();
        }
      }
    } else {
      if (s.glasses) {
        c.strokeStyle = INK;
        c.lineWidth = 6;
        for (const side of [-1, 1]) {
          const x = tx + side * 40;
          c.beginPath();
          if (s.glasses === 'round') c.arc(x, 8, 30, 0, Math.PI * 2);
          else c.roundRect(x - 32, -14, 64, 46, 9);
          c.fillStyle = 'rgba(200,228,255,0.28)';
          c.fill();
          c.stroke();
          // a glint
          c.strokeStyle = 'rgba(255,255,255,0.85)';
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(x + 8, -8);
          c.lineTo(x + 18, 2);
          c.stroke();
          c.strokeStyle = INK;
          c.lineWidth = 6;
          // the arm to the ear
          c.beginPath();
          c.moveTo(x + side * 31, 4);
          c.lineTo(side * (HEAD_R - 6), -6);
          c.stroke();
        }
        c.beginPath();
        c.moveTo(tx - 10, 2);
        c.quadraticCurveTo(tx, -6, tx + 10, 2);
        c.stroke();
      }
      if (s.earrings) {
        for (const side of [-1, 1]) {
          const x = side * (HEAD_R - 2);
          c.fillStyle = s.earrings;
          c.strokeStyle = INK;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(x, 74, 11, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      }
    }
  }

  private hat(turn: number, soot: number) {
    const c = this.ctx;
    const s = this.spec;
    const tone = (base: string, x0: number, y0: number, x1: number, y1: number, path: () => void, gloss = 0.35) => {
      path();
      c.fillStyle = base;
      c.fill();
      c.save();
      path();
      c.clip();
      c.globalCompositeOperation = 'multiply';
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#d8d4e0');
      g.addColorStop(1, '#7a7090');
      c.fillStyle = g;
      c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
      c.globalCompositeOperation = 'screen';
      const hx = x0 + (x1 - x0) * (0.32 - turn * 0.1);
      const hl = c.createRadialGradient(hx, y0 + (y1 - y0) * 0.3, 1, hx, y0 + (y1 - y0) * 0.3, (x1 - x0) * 0.35);
      hl.addColorStop(0, `rgba(255,255,255,${gloss})`);
      hl.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hl;
      c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
      if (soot > 0) {
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = soot * 0.7;
        c.fillStyle = '#1d1a1b';
        c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
        c.globalAlpha = 1;
      }
      c.restore();
      path();
      c.strokeStyle = INK;
      c.lineWidth = 13;
      c.stroke();
    };
    const tilt = turn * 0.06;
    c.save();
    c.rotate(tilt);
    switch (s.hat) {
      case 'flatcap': {
        // a flat cap: a wide puffy crown with the peak to the turn side
        const crown = () => {
          c.beginPath();
          c.moveTo(-HEAD_R - 6, -48);
          c.bezierCurveTo(-HEAD_R - 10, -150, HEAD_R - 10, -175, HEAD_R + 8, -70);
          c.quadraticCurveTo(HEAD_R - 10, -36, 0, -40);
          c.quadraticCurveTo(-HEAD_R + 20, -36, -HEAD_R - 6, -48);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R, -170, HEAD_R, -36, crown, 0.25);
        if (s.hatStripes) this.stripes(crown, s.hatStripes, -HEAD_R, HEAD_R, -36, -175);
        const ps = turn >= 0 ? 1 : -1;
        const peak = () => {
          c.beginPath();
          c.moveTo(ps * 10, -48);
          c.quadraticCurveTo(ps * (HEAD_R + 30), -70, ps * (HEAD_R + 50), -40);
          c.quadraticCurveTo(ps * (HEAD_R + 10), -26, ps * 10, -38);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R, -70, HEAD_R + 50, -26, peak, 0.2);
        // a stitched seam
        c.strokeStyle = 'rgba(67,41,28,0.45)';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-HEAD_R + 30, -60);
        c.bezierCurveTo(-60, -150, 60, -150, HEAD_R - 20, -80);
        c.stroke();
        break;
      }
      case 'tophat': {
        const brim = () => {
          c.beginPath();
          c.ellipse(0, -HEAD_R + 40, HEAD_R + 34, 24, 0, 0, Math.PI * 2);
        };
        const body = () => {
          c.beginPath();
          c.moveTo(-96, -HEAD_R + 40);
          c.lineTo(-104, -HEAD_R - 118);
          c.quadraticCurveTo(0, -HEAD_R - 140, 104, -HEAD_R - 118);
          c.lineTo(96, -HEAD_R + 40);
          c.quadraticCurveTo(0, -HEAD_R + 60, -96, -HEAD_R + 40);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 34, -HEAD_R + 16, HEAD_R + 34, -HEAD_R + 64, brim, 0.3);
        tone(s.hatColor, -104, -HEAD_R - 140, 104, -HEAD_R + 50, body, 0.55);
        const band = () => {
          c.beginPath();
          c.moveTo(-97, -HEAD_R + 6);
          c.lineTo(-99, -HEAD_R - 26);
          c.quadraticCurveTo(0, -HEAD_R - 10, 99, -HEAD_R - 26);
          c.lineTo(97, -HEAD_R + 6);
          c.quadraticCurveTo(0, -HEAD_R + 26, -97, -HEAD_R + 6);
          c.closePath();
        };
        tone('#7a1f2a', -99, -HEAD_R - 30, 99, -HEAD_R + 26, band, 0.3);
        break;
      }
      case 'cap': {
        const crown = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 4, -40);
          c.bezierCurveTo(-HEAD_R + 4, -190, HEAD_R - 4, -190, HEAD_R - 4, -40);
          c.quadraticCurveTo(0, -60, -HEAD_R + 4, -40);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R, -190, HEAD_R, -40, crown, 0.3);
        if (s.hatStripes) this.stripes(crown, s.hatStripes, -HEAD_R, HEAD_R, -40, -190);
        const ps = turn >= 0 ? 1 : -1;
        const peak = () => {
          c.beginPath();
          c.ellipse(ps * 50, -44, 100, 20, ps * 0.05, 0, Math.PI * 2);
        };
        tone(s.hatColor, ps * 50 - 100, -64, ps * 50 + 100, -24, peak, 0.2);
        c.fillStyle = INK;
        c.beginPath();
        c.arc(0, -158, 12, 0, Math.PI * 2);
        c.fill();
        break;
      }
      case 'beanie': {
        const b = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 2, -40);
          c.bezierCurveTo(-HEAD_R, -200, HEAD_R, -200, HEAD_R - 2, -40);
          c.quadraticCurveTo(0, -54, -HEAD_R + 2, -40);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R, -200, HEAD_R, -40, b, 0.2);
        c.strokeStyle = 'rgba(67,41,28,0.35)';
        c.lineWidth = 5;
        for (let i = -4; i <= 4; i++) {
          c.beginPath();
          c.moveTo(i * 30, -50);
          c.lineTo(i * 26, -150);
          c.stroke();
        }
        const fold = () => {
          c.beginPath();
          c.roundRect(-HEAD_R + 2, -84, HEAD_R * 2 - 4, 44, 16);
        };
        tone(s.hatColor, -HEAD_R, -84, HEAD_R, -40, fold, 0.2);
        break;
      }
      case 'fur': {
        // an Arctic parka hood: the hood's cloth over the crown and down the sides, a thick fur ring round the face
        const hood = () => {
          c.beginPath();
          c.arc(0, 4, HEAD_R + 44, Math.PI * 0.82, Math.PI * 2.18);
          c.quadraticCurveTo(HEAD_R + 30, 150, HEAD_R - 10, 160);
          c.lineTo(-HEAD_R + 10, 160);
          c.quadraticCurveTo(-HEAD_R - 30, 150, -(HEAD_R + 44) * Math.cos(Math.PI * 0.18), 4 + (HEAD_R + 44) * Math.sin(Math.PI * 0.18));
          c.closePath();
        };
        c.save();
        c.globalCompositeOperation = 'destination-over'; // the hood sits behind the head
        hood();
        c.fillStyle = s.hatColor;
        c.fill();
        c.restore();
        hood();
        c.strokeStyle = INK;
        c.lineWidth = 10;
        c.save();
        c.globalCompositeOperation = 'destination-over';
        c.stroke();
        c.restore();
        // the fur ring
        const R = rng(7);
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * Math.PI * 2;
          const r0 = HEAD_R + 4 + R() * 10;
          c.fillStyle = i % 2 ? (s.fur ?? '#efe6d6') : '#d8ccb4';
          c.beginPath();
          c.arc(Math.cos(a) * r0, Math.sin(a) * r0 * 1.02, 22 + R() * 6, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = 'rgba(67,41,28,0.6)';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, HEAD_R + 32, 0, Math.PI * 2);
        c.stroke();
        break;
      }
      case 'sailor': {
        // a white sailor's cap: a round flat top, a dark band
        const top = () => {
          c.beginPath();
          c.ellipse(0, -HEAD_R + 18, HEAD_R + 6, 34, 0, 0, Math.PI * 2);
        };
        const band = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 12, -HEAD_R + 22);
          c.lineTo(-HEAD_R + 20, -HEAD_R + 62);
          c.quadraticCurveTo(0, -HEAD_R + 78, HEAD_R - 20, -HEAD_R + 62);
          c.lineTo(HEAD_R - 12, -HEAD_R + 22);
          c.quadraticCurveTo(0, -HEAD_R + 40, -HEAD_R + 12, -HEAD_R + 22);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R, -HEAD_R + 18, HEAD_R, -HEAD_R + 78, band, 0.2);
        tone('#f6f6f2', -HEAD_R - 6, -HEAD_R - 16, HEAD_R + 6, -HEAD_R + 52, top, 0.4);
        break;
      }
      case 'bonnet': {
        // Rubber: an 1830s cloth bonnet: a deep hood round the back of the head, a stiff brim framing the face, a ribbon
        const hood = () => {
          c.beginPath();
          c.arc(0, 6, HEAD_R + 26, Math.PI * 0.85, Math.PI * 2.15);
          c.quadraticCurveTo(HEAD_R + 20, 90, HEAD_R - 6, 120);
          c.lineTo(-HEAD_R + 6, 120);
          c.quadraticCurveTo(-HEAD_R - 20, 90, -(HEAD_R + 26) * Math.cos(Math.PI * 0.15), 6 + (HEAD_R + 26) * Math.sin(Math.PI * 0.15));
          c.closePath();
        };
        c.save();
        c.globalCompositeOperation = 'destination-over';
        hood();
        c.fillStyle = s.hatColor;
        c.fill();
        c.restore();
        const brim = () => {
          c.beginPath();
          c.arc(0, 10, HEAD_R + 34, Math.PI * 1.08, Math.PI * 1.92);
          c.arc(0, 30, HEAD_R - 4, Math.PI * 1.9, Math.PI * 1.1, true);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 34, -HEAD_R - 34, HEAD_R + 34, -40, brim, 0.4);
        c.strokeStyle = s.hatStripes ?? '#c84a6a';
        c.lineWidth = 14;
        c.beginPath();
        c.moveTo(-HEAD_R + 14, 70);
        c.quadraticCurveTo(-30, 150, 0, 150);
        c.quadraticCurveTo(30, 150, HEAD_R - 14, 70);
        c.stroke();
        break;
      }
      case 'hair':
      case 'bun': {
        // Rocket: hair drawn as a cap over the crown (short hair; 'bun' adds a knot at the back), in hatColor
        if (s.hat === 'bun') {
          c.fillStyle = s.hatColor;
          c.strokeStyle = INK;
          c.lineWidth = 10;
          c.beginPath();
          c.arc(-turn * 70 - (turn >= 0 ? 60 : -60), -HEAD_R + 6, 54, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        const cap = () => {
          c.beginPath();
          c.arc(0, 0, HEAD_R + 6, Math.PI * 1.02, Math.PI * 1.98);
          c.quadraticCurveTo(HEAD_R - 30, -70, HEAD_R * 0.2 + turn * 40, -HEAD_R + 40);
          c.quadraticCurveTo(-HEAD_R * 0.4, -70, -HEAD_R - 6, -10);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 6, -HEAD_R - 6, HEAD_R + 6, -10, cap, 0.35);
        break;
      }
      case 'curly': {
        // a cloud of curls over the crown
        const cap = () => {
          c.beginPath();
          c.arc(0, 0, HEAD_R + 6, Math.PI * 1.02, Math.PI * 1.98);
          c.quadraticCurveTo(HEAD_R - 30, -80, 0, -HEAD_R + 60);
          c.quadraticCurveTo(-HEAD_R + 30, -80, -HEAD_R - 6, -10);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 6, -HEAD_R - 6, HEAD_R + 6, -10, cap, 0.3);
        const curls = () => {
          c.beginPath();
          for (let i = 0; i <= 8; i++) {
            const a = Math.PI * (1.04 + i * 0.115);
            const x = Math.cos(a) * (HEAD_R + 4);
            const y = Math.sin(a) * (HEAD_R + 4) + (i === 0 || i === 8 ? 20 : 0);
            c.moveTo(x + 40, y);
            c.arc(x, y, 40, 0, Math.PI * 2);
          }
          for (const x of [-70, -20, 30, 80]) {
            c.moveTo(x + 34, -HEAD_R + 54);
            c.arc(x, -HEAD_R + 54, 34, 0, Math.PI * 2);
          }
        };
        // one outline round the whole cloud: a wide ink stroke first, the fill over it hides the inner circles
        curls();
        c.strokeStyle = INK;
        c.lineWidth = 24;
        c.stroke();
        curls();
        c.fillStyle = s.hatColor;
        c.fill();
        c.save();
        curls();
        c.clip();
        const cg = c.createLinearGradient(0, -HEAD_R - 46, 0, 0);
        cg.addColorStop(0, 'rgba(255,255,255,0.22)');
        cg.addColorStop(1, 'rgba(40,30,50,0.3)');
        c.fillStyle = cg;
        c.fillRect(-HEAD_R - 50, -HEAD_R - 50, HEAD_R * 2 + 100, HEAD_R + 60);
        c.restore();
        // little curl marks
        c.strokeStyle = 'rgba(255,255,255,0.35)';
        c.lineWidth = 4;
        for (const [x, y] of [[-90, -110], [-30, -150], [40, -146], [100, -100], [-10, -96], [60, -92]]) {
          c.beginPath();
          c.arc(x, y, 12, Math.PI * 0.2, Math.PI * 1.4);
          c.stroke();
        }
        break;
      }
      case 'sidepart': {
        // neat combed hair: a side parting and a swoop over the forehead
        const pt = -50 + turn * 30;
        const cap = () => {
          c.beginPath();
          c.arc(0, 0, HEAD_R + 8, Math.PI * 1.0, Math.PI * 2.0);
          c.lineTo(HEAD_R + 8, -16);
          c.quadraticCurveTo(HEAD_R - 20, -70, pt + 60, -HEAD_R + 74);
          c.quadraticCurveTo(pt - 10, -HEAD_R + 50, pt - 20, -HEAD_R + 44);
          c.quadraticCurveTo(-HEAD_R + 20, -70, -HEAD_R - 8, -10);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 8, -HEAD_R - 8, HEAD_R + 8, -10, cap, 0.5);
        c.strokeStyle = 'rgba(255,255,255,0.5)';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(pt, -HEAD_R - 4);
        c.quadraticCurveTo(pt - 6, -HEAD_R + 20, pt - 16, -HEAD_R + 42);
        c.stroke();
        c.strokeStyle = 'rgba(67,41,28,0.45)';
        c.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(pt + 14 + i * 26, -HEAD_R + 4 + i * 4);
          c.quadraticCurveTo(pt + 70 + i * 22, -HEAD_R + 30, HEAD_R - 30 + i * 8, -60 + i * 10);
          c.stroke();
        }
        break;
      }
      case 'bald': {
        // a shiny bald top, hair left only round the sides (an older man)
        c.fillStyle = 'rgba(255,255,255,0.9)';
        c.beginPath();
        c.ellipse(-36 + turn * 30, -108, 34, 14, -0.3, 0, Math.PI * 2);
        c.fill();
        for (const side of [-1, 1]) {
          const fringe = () => {
            c.beginPath();
            c.moveTo(side * (HEAD_R + 10), -76);
            c.quadraticCurveTo(side * (HEAD_R - 44), -64, side * (HEAD_R - 40), -4);
            c.quadraticCurveTo(side * (HEAD_R - 26), 40, side * (HEAD_R + 6), 44);
            c.quadraticCurveTo(side * (HEAD_R + 22), -20, side * (HEAD_R + 10), -76);
            c.closePath();
          };
          tone(s.hatColor, side > 0 ? HEAD_R - 46 : -HEAD_R - 22, -80, side > 0 ? HEAD_R + 22 : -HEAD_R + 46, 44, fringe, 0.3);
        }
        break;
      }
      case 'long':
      case 'braid':
      case 'gibson': {
        // a centre parting; 'long' lets it fall past the shoulders, 'braid' adds one plait over the shoulder,
        // 'gibson' piles it up in a big soft pouf with a knot on top (1890s-1910s)
        if (s.hat === 'gibson') {
          const knot = () => {
            c.beginPath();
            c.arc(0, -HEAD_R - 58, 44, 0, Math.PI * 2);
          };
          tone(s.hatColor, -44, -HEAD_R - 102, 44, -HEAD_R - 14, knot, 0.35);
          const pouf = () => {
            c.beginPath();
            c.moveTo(-HEAD_R - 12, -10);
            c.bezierCurveTo(-HEAD_R - 50, -200, HEAD_R + 50, -200, HEAD_R + 12, -10);
            c.quadraticCurveTo(HEAD_R - 30, -70, 0, -HEAD_R + 64);
            c.quadraticCurveTo(-HEAD_R + 30, -70, -HEAD_R - 12, -10);
            c.closePath();
          };
          tone(s.hatColor, -HEAD_R - 40, -HEAD_R - 40, HEAD_R + 40, -10, pouf, 0.35);
          c.strokeStyle = 'rgba(67,41,28,0.4)';
          c.lineWidth = 4;
          for (const side of [-1, 1]) {
            c.beginPath();
            c.moveTo(side * 10, -HEAD_R + 30);
            c.quadraticCurveTo(side * 90, -HEAD_R - 10, side * (HEAD_R + 10), -40);
            c.stroke();
          }
          break;
        }
        if (s.hat === 'long') {
          for (const side of [-1, 1]) {
            const lock = () => {
              c.beginPath();
              c.moveTo(side * (HEAD_R - 60), -HEAD_R + 34);
              c.quadraticCurveTo(side * (HEAD_R + 34), -60, side * (HEAD_R + 24), 150);
              c.quadraticCurveTo(side * (HEAD_R + 22), 236, side * (HEAD_R - 26), 252);
              c.quadraticCurveTo(side * (HEAD_R - 6), 120, side * (HEAD_R - 30), 10);
              c.closePath();
            };
            tone(s.hatColor, side > 0 ? HEAD_R - 60 : -HEAD_R - 34, -HEAD_R, side > 0 ? HEAD_R + 34 : -HEAD_R + 60, 252, lock, 0.3);
          }
        }
        const cap = () => {
          c.beginPath();
          c.arc(0, 0, HEAD_R + 6, Math.PI * 1.02, Math.PI * 1.98);
          c.quadraticCurveTo(HEAD_R - 30, -80, 0, -HEAD_R + 52);
          c.quadraticCurveTo(-HEAD_R + 30, -80, -HEAD_R - 6, -10);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 6, -HEAD_R - 6, HEAD_R + 6, -10, cap, 0.35);
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(turn * 20, -HEAD_R - 4);
        c.lineTo(turn * 20, -HEAD_R + 48);
        c.stroke();
        if (s.hat === 'braid') {
          const side = turn >= 0 ? 1 : -1;
          for (let i = 0; i < 7; i++) {
            const x = side * (HEAD_R - 26 + i * 3);
            const y = 30 + i * 36;
            const seg = () => {
              c.beginPath();
              c.ellipse(x, y, 26 - i * 1.2, 24, side * 0.3 * (i % 2 ? 1 : -1), 0, Math.PI * 2);
            };
            tone(s.hatColor, x - 26, y - 24, x + 26, y + 24, seg, 0.3);
          }
          // a ribbon at the end
          const ry = 30 + 7 * 36 - 8;
          const rx = side * (HEAD_R - 26 + 21);
          c.fillStyle = s.hatStripes ?? '#d0504e';
          c.strokeStyle = INK;
          c.lineWidth = 5;
          for (const k of [-1, 1]) {
            c.beginPath();
            c.moveTo(rx, ry);
            c.lineTo(rx + k * 26, ry - 14);
            c.lineTo(rx + k * 26, ry + 14);
            c.closePath();
            c.fill();
            c.stroke();
          }
        }
        break;
      }
      case 'spiky': {
        // messy spiky hair (a young lad)
        const sp = () => {
          c.beginPath();
          c.moveTo(-HEAD_R - 6, -6);
          const n = 9;
          for (let i = 0; i <= n * 2; i++) {
            const a = Math.PI * (1.0 + i / (n * 2));
            const r = i % 2 ? HEAD_R + 50 + (i % 4 === 1 ? 10 : 0) : HEAD_R + 2;
            c.lineTo(Math.cos(a + (i % 2 ? turn * 0.05 : 0)) * r, Math.sin(a) * r);
          }
          c.lineTo(HEAD_R + 6, -6);
          c.quadraticCurveTo(HEAD_R - 30, -80, 0, -HEAD_R + 60);
          c.quadraticCurveTo(-HEAD_R + 30, -80, -HEAD_R - 6, -6);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 56, -HEAD_R - 56, HEAD_R + 56, -6, sp, 0.35);
        break;
      }
      case 'pagdi': {
        // Barf: an Indian pagdi: a tall wound cloth over the crown, wrap lines across, a tail at the back, a front fold
        const body = () => {
          c.beginPath();
          c.moveTo(-HEAD_R - 4, -30);
          c.bezierCurveTo(-HEAD_R - 26, -170, -40, -232, 20, -222);
          c.bezierCurveTo(HEAD_R - 6, -212, HEAD_R + 26, -150, HEAD_R + 4, -30);
          c.quadraticCurveTo(0, -60, -HEAD_R - 4, -30);
          c.closePath();
        };
        const tx = turn >= 0 ? -1 : 1;
        const tail = () => {
          c.beginPath();
          c.moveTo(tx * (HEAD_R - 20), -70);
          c.quadraticCurveTo(tx * (HEAD_R + 40), 10, tx * (HEAD_R + 30), 120);
          c.lineTo(tx * (HEAD_R - 10), 110);
          c.quadraticCurveTo(tx * (HEAD_R + 6), 10, tx * (HEAD_R - 50), -60);
          c.closePath();
        };
        c.save();
        c.globalCompositeOperation = 'destination-over';
        tail();
        c.fillStyle = s.hatColor;
        c.fill();
        c.restore();
        tone(s.hatColor, -HEAD_R - 26, -232, HEAD_R + 26, -30, body, 0.35);
        c.save();
        body();
        c.clip();
        c.strokeStyle = s.hatStripes ?? 'rgba(67,41,28,0.4)';
        c.lineWidth = 7;
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.moveTo(-HEAD_R - 20, -50 - i * 34);
          c.quadraticCurveTo(0, -100 - i * 34 + turn * 20, HEAD_R + 20, -70 - i * 30);
          c.stroke();
        }
        c.restore();
        break;
      }
      case 'straw': {
        // Barf: a wide straw hat (Caribbean dock workers): a pale wide brim, a low round crown, a dark band, weave marks
        const brim = () => {
          c.beginPath();
          c.ellipse(0, -HEAD_R + 46, HEAD_R + 78, 30, 0, 0, Math.PI * 2);
        };
        const crown = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 6, -HEAD_R + 50);
          c.bezierCurveTo(-HEAD_R + 2, -HEAD_R - 80, HEAD_R - 2, -HEAD_R - 80, HEAD_R - 6, -HEAD_R + 50);
          c.quadraticCurveTo(0, -HEAD_R + 62, -HEAD_R + 6, -HEAD_R + 50);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 78, -HEAD_R + 16, HEAD_R + 78, -HEAD_R + 76, brim, 0.35);
        tone(s.hatColor, -HEAD_R, -HEAD_R - 80, HEAD_R, -HEAD_R + 60, crown, 0.45);
        c.save();
        crown();
        c.clip();
        c.strokeStyle = 'rgba(120,80,20,0.35)';
        c.lineWidth = 4;
        for (let i = -6; i <= 6; i++) {
          c.beginPath();
          c.moveTo(i * 24, -HEAD_R + 56);
          c.lineTo(i * 18, -HEAD_R - 80);
          c.stroke();
        }
        c.restore();
        const band = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 8, -HEAD_R + 22);
          c.quadraticCurveTo(0, -HEAD_R + 32, HEAD_R - 8, -HEAD_R + 22);
          c.lineTo(HEAD_R - 7, -HEAD_R + 46);
          c.quadraticCurveTo(0, -HEAD_R + 58, -HEAD_R + 7, -HEAD_R + 46);
          c.closePath();
        };
        tone(s.hatStripes ?? '#3a2a6a', -HEAD_R, -HEAD_R + 22, HEAD_R, -HEAD_R + 58, band, 0.15);
        break;
      }
      case 'wrap': {
        // Barf: a tied head-wrap (a madras cloth): a rounded cloth over the crown, a knot with two ends on top
        const cloth = () => {
          c.beginPath();
          c.moveTo(-HEAD_R - 6, -20);
          c.bezierCurveTo(-HEAD_R - 14, -200, HEAD_R + 14, -200, HEAD_R + 6, -20);
          c.quadraticCurveTo(0, -70, -HEAD_R - 6, -20);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 14, -200, HEAD_R + 14, -20, cloth, 0.3);
        if (s.hatStripes) this.stripes(cloth, s.hatStripes, -HEAD_R, HEAD_R, -20, -200);
        for (const k of [-1, 1]) {
          const ear = () => {
            c.beginPath();
            c.ellipse(k * 46 + turn * 20, -196, 50, 26, k * 0.6, 0, Math.PI * 2);
          };
          tone(s.hatColor, k * 46 - 50, -222, k * 46 + 50, -170, ear, 0.3);
        }
        break;
      }
      case 'fedora': {
        // Rocket: a 1920s felt fedora: a wide brim, a pinched crown, a dark band
        const brim = () => {
          c.beginPath();
          c.ellipse(0, -HEAD_R + 52, HEAD_R + 44, 24, 0, 0, Math.PI * 2);
        };
        const crown = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 16, -HEAD_R + 54);
          c.bezierCurveTo(-HEAD_R + 4, -HEAD_R - 70, -30, -HEAD_R - 92, 0, -HEAD_R - 62);
          c.bezierCurveTo(30, -HEAD_R - 92, HEAD_R - 4, -HEAD_R - 70, HEAD_R - 16, -HEAD_R + 54);
          c.quadraticCurveTo(0, -HEAD_R + 66, -HEAD_R + 16, -HEAD_R + 54);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 44, -HEAD_R + 28, HEAD_R + 44, -HEAD_R + 76, brim, 0.3);
        tone(s.hatColor, -HEAD_R, -HEAD_R - 92, HEAD_R, -HEAD_R + 62, crown, 0.45);
        const band = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 12, -HEAD_R + 22);
          c.quadraticCurveTo(0, -HEAD_R + 34, HEAD_R - 12, -HEAD_R + 22);
          c.lineTo(HEAD_R - 15, -HEAD_R + 52);
          c.quadraticCurveTo(0, -HEAD_R + 64, -HEAD_R + 15, -HEAD_R + 52);
          c.closePath();
        };
        tone(s.hatStripes ?? '#2a2026', -HEAD_R, -HEAD_R + 22, HEAD_R, -HEAD_R + 64, band, 0.15);
        break;
      }
      case 'visor': {
        // Rocket: a newsroom eyeshade: a green see-through peak on a band round the head
        c.save();
        c.globalAlpha = 0.85;
        const peak = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 6, -60);
          c.quadraticCurveTo(0, -20, HEAD_R - 6, -60);
          c.lineTo(HEAD_R + 30, -20);
          c.quadraticCurveTo(0, 40, -HEAD_R - 30, -20);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 30, -60, HEAD_R + 30, 40, peak, 0.5);
        c.restore();
        c.strokeStyle = INK;
        c.lineWidth = 12;
        c.beginPath();
        c.arc(0, 0, HEAD_R - 2, Math.PI * 1.08, Math.PI * 1.92);
        c.stroke();
        break;
      }
      case 'bowler': {
        const brim = () => {
          c.beginPath();
          c.ellipse(0, -HEAD_R + 48, HEAD_R + 30, 22, 0, 0, Math.PI * 2);
        };
        const dome = () => {
          c.beginPath();
          c.moveTo(-HEAD_R + 22, -HEAD_R + 50);
          c.bezierCurveTo(-HEAD_R + 10, -HEAD_R - 110, HEAD_R - 10, -HEAD_R - 110, HEAD_R - 22, -HEAD_R + 50);
          c.quadraticCurveTo(0, -HEAD_R + 64, -HEAD_R + 22, -HEAD_R + 50);
          c.closePath();
        };
        tone(s.hatColor, -HEAD_R - 30, -HEAD_R + 26, HEAD_R + 30, -HEAD_R + 70, brim, 0.3);
        tone(s.hatColor, -HEAD_R, -HEAD_R - 100, HEAD_R, -HEAD_R + 60, dome, 0.5);
        break;
      }
      default:
        break;
    }
    c.restore();
  }

  /** a fuzzy fur band along a line (parka hem) */
  private furBand(x0: number, y0: number, x1: number, y1: number, col: string, r: number) {
    const c = this.ctx;
    const R = rng(3);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.9));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      c.fillStyle = i % 2 ? col : '#d8ccb4';
      c.beginPath();
      c.arc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + (R() - 0.5) * 6, r + R() * 5, 0, Math.PI * 2);
      c.fill();
    }
  }

  /** Rocket: an open newspaper, cream with grey columns and a bold headline bar */
  private paper(x: number, y: number) {
    const c = this.ctx;
    c.save();
    c.fillStyle = '#f4eedc';
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.beginPath();
    c.rect(-x - 6, y - 150, 2 * x + 12, 230);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0, y - 150);
    c.lineTo(0, y + 80);
    c.stroke();
    c.fillStyle = '#2a2026';
    c.fillRect(-x + 14, y - 130, x - 30, 26);
    c.fillRect(16, y - 130, x - 30, 26);
    c.fillStyle = '#9a948a';
    for (let r = 0; r < 6; r++)
      for (const x0 of [-x + 14, 16]) c.fillRect(x0, y - 90 + r * 26, (x - 30) * (r % 3 === 2 ? 0.7 : 1), 10);
    c.restore();
  }
  /** Rocket: a candlestick telephone: a black stand in the left hand, the earpiece at the ear */
  private phone(x: number, y: number) {
    const c = this.ctx;
    c.save();
    c.fillStyle = '#1e1a20';
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(x - 6, y, 22, 32, 0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // the stand, held at the chest (the left hand is at -40, T_TOP + 60)
    c.fillRect(-52, T_TOP - 40, 24, 110);
    c.beginPath();
    c.ellipse(-40, T_TOP - 46, 30, 16, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(-40, T_TOP + 74, 44, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#1e1a20';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x - 6, y + 30);
    c.quadraticCurveTo(40, T_TOP + 120, -40, T_TOP + 74);
    c.stroke();
    c.restore();
  }
  /** Rocket: a long pole with a flame at the top, held in the right fist */
  private torch(x: number, y: number, ph: number) {
    const c = this.ctx;
    c.save();
    c.lineCap = 'round';
    const tx = x + 60;
    const ty = y - 260;
    c.strokeStyle = INK;
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(x - 20, y + 60);
    c.lineTo(tx, ty);
    c.stroke();
    c.strokeStyle = '#a8a8b0';
    c.lineWidth = 8;
    c.stroke();
    const f = 1 + 0.15 * Math.sin(ph * 40);
    c.fillStyle = '#ff9a2a';
    c.beginPath();
    c.ellipse(tx, ty - 26 * f, 22, 40 * f, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffe680';
    c.beginPath();
    c.ellipse(tx, ty - 16 * f, 10, 20 * f, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  /** Rubber: a long wooden spoon held in the fist, bowl down */
  private spoon(x: number, y: number) {
    const c = this.ctx;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 20;
    c.beginPath();
    c.moveTo(x - 10, y - 40);
    c.lineTo(x - 40, y + 150);
    c.stroke();
    c.strokeStyle = '#c89a5a';
    c.lineWidth = 10;
    c.stroke();
    c.restore();
  }
  /** Rubber: a brown rubber strip between two hands at the same height, thinner the wider it's pulled */
  private strip(x0: number, x1: number, y: number) {
    const c = this.ctx;
    const w = Math.abs(x1 - x0);
    const th = Math.max(24, 54 - w * 0.05);
    c.save();
    c.fillStyle = '#8a5a2a';
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x0, y - th / 2);
    c.quadraticCurveTo(0, y - th / 2 + 6, x1, y - th / 2);
    c.lineTo(x1, y + th / 2);
    c.quadraticCurveTo(0, y + th / 2 - 6, x0, y + th / 2);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,230,190,0.35)';
    c.fillRect(Math.min(x0, x1) + 10, y - th / 2 + 4, w - 20, 5);
    for (const x of [x0, x1]) {
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x, y, 18, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /** Himalaya: tailor's scissors, blades pointing up and left from the hand; open 0..1 */
  private scissors(x: number, y: number, open: number) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(-0.9);
    const a = 0.12 + 0.18 * (open * 0.5 + 0.5);
    for (const sd of [-1, 1]) {
      c.save();
      c.rotate(sd * a);
      c.fillStyle = '#c8d0da';
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, -6);
      c.lineTo(0, -120);
      c.lineTo(sd * 12, -10);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#e0473a';
      c.beginPath();
      c.ellipse(sd * -4, 24, 14, 22, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    c.fillStyle = INK;
    c.beginPath();
    c.arc(0, 0, 6, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private match(hx: number, hy: number, ph: number) {
    const c = this.ctx;
    const e = Math.min(1, Math.max(0, ph));
    // held up, then tipped down and out towards the pile
    let dx = 0.45 * e;
    let dy = -1 + 1.9 * e;
    const n = Math.hypot(dx, dy) || 1;
    dx /= n;
    dy /= n;
    const tx = hx + dx * 96;
    const ty = hy + dy * 96;
    c.strokeStyle = INK;
    c.lineWidth = 16;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(tx, ty);
    c.stroke();
    c.strokeStyle = '#e8c48a';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(hx + dx * 6, hy + dy * 6);
    c.lineTo(tx - dx * 4, ty - dy * 4);
    c.stroke();
    // the flame always points up
    const flame = (w: number, h: number, col: string, oy: number) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(tx, ty - h + oy);
      c.quadraticCurveTo(tx + w, ty - h * 0.25 + oy, tx, ty + w * 0.6 + oy);
      c.quadraticCurveTo(tx - w, ty - h * 0.25 + oy, tx, ty - h + oy);
      c.fill();
    };
    c.lineWidth = 6;
    flame(34, 92, INK, 0);
    flame(27, 81, '#ff8a2a', -4);
    flame(14, 48, '#ffe07a', -3);
  }

  private breath(p: Pose) {
    if (p.breath === undefined) return;
    const c = this.ctx;
    const dir = (p.turn ?? 0) >= 0 ? 1 : -1;
    const mx = (p.turn ?? 0) * 48 + dir * 34;
    // each puff is three circles: ink on all of them first, then white over all, so only the outer edge is inked
    for (let i = 0; i < 3; i++) {
      const age = (((p.breath * 0.85 + i / 3) % 1) + 1) % 1;
      const a = (1 - age) * Math.min(1, age / 0.12);
      if (a <= 0.02) continue;
      const x = mx + dir * (50 + 130 * age);
      const y = HEAD_Y + 84 - 74 * age;
      const r = 16 + 30 * age;
      const blobs: [number, number, number][] = [[x, y, r], [x + dir * r * 0.85, y - r * 0.3, r * 0.75], [x - dir * r * 0.55, y + r * 0.25, r * 0.6]];
      c.globalAlpha = a;
      c.fillStyle = INK;
      for (const [bx, by, br] of blobs) {
        c.beginPath();
        c.arc(bx, by, br + 6, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#f3f6ff';
      for (const [bx, by, br] of blobs) {
        c.beginPath();
        c.arc(bx, by, br, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  private emanata(p: Pose) {
    const c = this.ctx;
    const k = clamp01(p.emanata ?? 0);
    if (k <= 0) return;
    c.strokeStyle = INK;
    c.lineWidth = 9;
    if (p.face === 'shock' || p.face === 'angry') {
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.9;
        const r0 = HEAD_R + 30;
        const r1 = r0 + 46 * k;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, HEAD_Y + Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * r1, HEAD_Y + Math.sin(a) * r1);
        c.stroke();
      }
    }
    if (p.face === 'shock' || p.face === 'worried') {
      c.fillStyle = '#8fd0f5';
      const dx = (p.turn ?? 0) >= 0 ? -118 : 118;
      const dy = HEAD_Y - 44 + 26 * (1 - k);
      c.beginPath();
      c.moveTo(dx, dy - 34);
      c.quadraticCurveTo(dx + 24, dy + 6, dx, dy + 16);
      c.quadraticCurveTo(dx - 24, dy + 6, dx, dy - 34);
      c.globalAlpha = k;
      c.fill();
      c.lineWidth = 6;
      c.stroke();
      c.globalAlpha = 1;
    }
    if (p.face === 'laugh') {
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const a = (side > 0 ? -0.45 : Math.PI + 0.45) + (i - 1) * 0.32 * side;
          const r0 = HEAD_R + 22;
          const r1 = r0 + 32 * k;
          c.beginPath();
          c.moveTo(Math.cos(a) * r0, HEAD_Y - 26 + Math.sin(a) * r0);
          c.lineTo(Math.cos(a) * r1, HEAD_Y - 26 + Math.sin(a) * r1);
          c.stroke();
        }
    }
    if (p.face === 'angry') {
      // steam puffs off the top
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 6;
      for (const side of [-1, 1]) {
        const x = side * 120;
        const y = HEAD_Y - HEAD_R - 40 - 30 * k;
        c.beginPath();
        c.arc(x, y, 22 * k, 0, Math.PI * 2);
        c.arc(x + side * 26, y - 22, 16 * k, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }
    if (p.face === 'blow') {
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 7;
      // the puff leaves on the side he's turned to (the hook: Mole blows out the lamp on his left)
      const dir = (p.turn ?? 0) < -0.05 ? -1 : 1;
      for (let i = 0; i < 3; i++) {
        const y = HEAD_Y + 50 + (i - 1) * 22;
        c.beginPath();
        c.moveTo(dir * 110, y);
        c.lineTo(dir * (110 + 70 * k), y + (i - 1) * 10);
        c.stroke();
      }
    }
  }

  private lantern(x: number, y: number, lit: boolean) {
    const c = this.ctx;
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, y - 12);
    c.lineTo(x, y + 4);
    c.stroke();
    c.fillStyle = lit ? '#ffd98a' : '#5a5560';
    c.beginPath();
    c.roundRect(x - 26, y + 4, 52, 66, 10);
    c.fill();
    c.stroke();
    if (lit) {
      c.fillStyle = '#fff6d8';
      c.beginPath();
      c.ellipse(x, y + 40, 9, 16, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#2a2428';
    c.fillRect(x - 30, y + 2, 60, 10);
    c.fillRect(x - 30, y + 66, 60, 10);
  }

  private hammer(x: number, y: number, a: number, rot?: number, size = 1) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(rot ?? -0.6 + a * 0.9);
    c.scale(size, size);
    c.fillStyle = '#8a5a34';
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(-8, -90, 16, 110, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#6a6a72';
    c.beginPath();
    c.roundRect(-34, -112, 68, 30, 6);
    c.fill();
    c.stroke();
    c.restore();
  }

  private coins(x: number, y: number, mark: string) {
    const c = this.ctx;
    c.fillStyle = '#e9c057';
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(x, y - 30, 40, 46, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (mark) {
      c.fillStyle = INK;
      c.font = '900 40px Inter';
      c.textAlign = 'center';
      c.fillText(mark, x, y - 16);
    } else {
      c.lineWidth = 3; // a plain coin: a raised rim
      c.beginPath();
      c.ellipse(x, y - 30, 28, 33, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
}
