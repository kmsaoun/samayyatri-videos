// The starter's light: one Look per place and time of day (YOURS: a Look for each of your places), the film-wide
// grade trim, and the image-based light. A new place's Look is usually a spread of another: { ...NIGHT, fog: '#...' }.
// DAY is the one this kit doesn't ship elsewhere (films/mill is all night and lamp-lit rooms); NIGHT and ROOM are
// mill's EXT and INT_LIT in these fields.
import * as THREE from 'three';
import { Grade } from '../../engine/core';
import { MOON_DIR, SUN_DIR } from './world';

export type Mode = 'day' | 'night';
/** The image-based light: one per kind of light (skyLight below). 'warm' is for lamp-lit rooms. */
export type EnvKind = Mode | 'warm';

/** The sky dome (engine/sky.ts's uniforms). By day: a blue gradient and white clouds, stars, moon and bands at 0. At night:
 *  royal blue, stars, the moon's disc (placed by uMoonDir, set once in the constructor), thin pale bands near it.
 *  `bottom` is below the horizon: match it to the fog so the ground's far edge melts into the sky. sky.ts also has
 *  uRanges (far mountains with the worked example's castle drawn in at one bearing): left at 0 here. */
export interface SkyLook { top: string; horizon: string; bottom: string; clouds: number; cloudCol: string; stars: number; moon: number; bands: number }
export interface Look {
  hemiSky: string; hemiGround: string; hemi: number; // the fill: a hemisphere light, one colour from above, one from below
  envKind: EnvKind; env: number; // the image-based light (skyLight below) and its strength: soft fill and gloss
  key: number; keyColor: string; keyDir: THREE.Vector3; // the sun or the moon: the one light that casts shadows
  fog: string; fogDensity: number; clear: string; // clear: behind everything, where nothing is drawn
  tint: [number, number, number]; // the cast are unlit cartoons: this multiplies them so they sit in the place's light
  ink: number; bloom: number; bloomThreshold: number; // the set's ink lines (0 to 1); bloom on what's over the threshold
  grade: Partial<Grade>; // core.ts: exposure, lift (the black floor), liftTint, gain, sat, warm, contrast, gamma
  shadow: [number, number, number]; // the key's shadow box: centre x, z and half size in metres (keep it tight: sharper)
  sky: SkyLook;
  lamp: number; // the set's practical lights (the lamp post, the window): 0 off, 1 on
}
/** Daylight (as solved by a daylight test film built on this kit): a high warm sun, a pale blue fill and haze. The
 *  set's ink is lighter than at night (daylight reads as soft 3D); the cast keep their own outlines. */
export const DAY: Look = {
  hemiSky: '#cfe8f4', hemiGround: '#7a6a52', hemi: 1.1, envKind: 'day', env: 0.9,
  key: 2.6, keyColor: '#fff1dc', keyDir: SUN_DIR,
  fog: '#b4d8ea', fogDensity: 0.006, clear: '#9fcde6', tint: [1, 1, 1],
  ink: 0.5, bloom: 0.15, bloomThreshold: 1.2,
  grade: { exposure: 1.0, lift: 0.07, gain: 1.0, sat: 1.0, contrast: 1.0 },
  shadow: [0, 2, 12],
  sky: { top: '#2f86d0', horizon: '#9ccfe6', bottom: '#b4d8ea', clouds: 0.45, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
};
/** Moonlit night (the worked example's EXT): royal blue, a cool moon behind, warm practicals, blacks lifted to lavender. */
export const NIGHT: Look = {
  hemiSky: '#5a6cd0', hemiGround: '#3a3050', hemi: 0.8, envKind: 'night', env: 0.9,
  key: 1.6, keyColor: '#a9b8ff', keyDir: MOON_DIR,
  fog: '#3a4a9e', fogDensity: 0.012, clear: '#3a4a9e', tint: [0.8, 0.84, 1.04],
  ink: 0.9, bloom: 0.4, bloomThreshold: 0.95,
  // mill's EXT has exposure 1.15, set for its dark stone and snow: this pale plaster front read as a dull afternoon at
  // that. 0.8 here (x1.52 in TRIM). A light-coloured set wants less exposure at night, a dark one more
  grade: { exposure: 0.8, lift: 0.1, gain: 0.9, sat: 1.3, contrast: 1.0, liftTint: [0.85, 0.85, 1.15] },
  shadow: [0, 2, 12],
  sky: { top: '#16297e', horizon: '#4f63c4', bottom: '#3a4a9e', clouds: 0.3, cloudCol: '#3a4aa0', stars: 1, moon: 1, bands: 0.45 },
  lamp: 1,
};
/** A lamp-lit room at night (the worked example's INT_LIT): warm lamps, little fill, plum shadows (the reference's darks
 *  are plum, #3F323E, not brown), the cast warmed. Every film in this genre has a room like this. The starter has no
 *  room, so none of its shots use it: build the room in world.ts (point lights for the lamps, decay 2, so they pool)
 *  and give its shots ROOM in a night film, so the night TRIM, measured on mill's renders with rooms like this, applies.
 *  A lamp-lit room by day starts from it too ({ ...ROOM, hemiSky: '#ffe0bc', hemi: 1.0, env: 0.55 }, the
 *  candle-auction test film's sale room). The moon is the key, through the windows; the lamps do the work. */
export const ROOM: Look = {
  hemiSky: '#6a4a3a', hemiGround: '#1e1418', hemi: 0.3, envKind: 'warm', env: 0.35,
  key: 1.0, keyColor: '#a9b8ff', keyDir: MOON_DIR,
  fog: '#3a2228', fogDensity: 0.015, clear: '#3a2228', tint: [1.04, 0.95, 0.86],
  ink: 0.9, bloom: 0.35, bloomThreshold: 1.1,
  grade: { exposure: 0.95, lift: 0.115, gain: 0.9, sat: 1.06, contrast: 0.97, warm: -0.015, liftTint: [1.02, 0.84, 1.04] },
  shadow: [0, 0, 8],
  sky: NIGHT.sky,
  lamp: 1,
};
export const LOOKS: Record<Mode, Look> = { day: DAY, night: NIGHT };

/** The film-wide trim, multiplied onto every shot's grade in frame(): where your measured brightness and blacks get
 *  matched to the reference, on full-size renders only. gamma (after the tone curve) is the brightness lever: under 1
 *  lifts the mids, black and white stay. exposure sits before the ACES curve and barely moves the brights (in the
 *  daylight test, x0.92 took brightness only 0.608 to 0.593). lift is the black floor. */
export const TRIM: Record<Mode, Partial<Grade>> = {
  day: { exposure: 0.95, gamma: 2.15, lift: 0.95, contrast: 1.04, sat: 1.0 }, // round 2: v2 0.459 / blacks 0.174 / sat 0.364 at lift 1.3; rocket round 1: v1 0.553 / blacks 0.181 / sat 0.274 at gamma 1.45, lift 1.25, sat 0.66; // rubber round 1: v1 0.347 / blacks 0.101 / sat 0.461 at gamma 1.95, lift 0.85, sat 0.72; // himalaya round 3: v2 0.468 / blacks 0.166 / sat 0.469 // lift round 3: 0.494 sat; hands round 8: v2 blacks 0.078 (theirs 0.14), sat 0.477; // round 3: 1.75 overshot to 0.54 once the windows came down; round 1: v1 measured brightness 0.594 / sat 0.232 against theirs 0.43-0.45 / 0.36-0.46
  night: { exposure: 1.52, gamma: 0.86, lift: 0.9, contrast: 1.03, sat: 1 }, // the worked example's, measured on its renders
};

/** The image-based light (soft fill and gloss on every surface): a gradient sky with a glow where the sun or the moon
 *  is, blurred into an environment map, one per kind of light. Look.envKind picks one, Look.env sets its strength.
 *  'warm' (mill's, for ROOM): an orange dome with lantern glows overhead and to either side. */
export function skyLight(renderer: THREE.WebGLRenderer) {
  const env = (top: string, horizon: string, ground: string, glows: [THREE.Vector3, string, number, number][]) => {
    const s = new THREE.Scene();
    const dome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) } },
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `uniform vec3 uTop, uHor, uGround; varying vec3 vDir;
        void main(){ float y = normalize(vDir).y;
          vec3 c = y > 0.0 ? mix(uHor, uTop, pow(y, 0.55)) : mix(uHor, uGround, smoothstep(0.0, 0.12, -y));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), dome));
    for (const [dir, color, size, i] of glows) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) }));
      m.position.copy(dir).setLength(40);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    return tex;
  };
  return {
    day: env('#4a9ad8', '#e2f0f8', '#6a7458', [[SUN_DIR, '#fff2d8', 4, 3.0]]),
    night: env('#16204a', '#3a4880', '#1a1a2a', [[MOON_DIR, '#dfe6ff', 2.5, 3.0], [new THREE.Vector3(1, 0.1, 0.4), '#ffc27a', 2.0, 1.4]]),
    warm: env('#3a2418', '#7a4a28', '#20140e', [[new THREE.Vector3(0, 0.6, 0), '#ffb066', 6, 3.0], [new THREE.Vector3(1, 0.3, 0.3), '#ffc27a', 4, 2.0], [new THREE.Vector3(-1, 0.3, -0.4), '#ffb066', 4, 2.0]]),
  };
}

// ---------------------------------------------------------------- Chaand Wali Rocket's places
const FLATSKY = { ...DAY.sky, clouds: 0 };
/** A bright interior by day (Haath Dho's hospital): the base for the newsroom. */
export const HOSP: Look = {
  ...DAY,
  hemiSky: '#e8f6ff', hemiGround: '#a8805a', hemi: 1.25, env: 0.8,
  key: 2.3, fog: '#cfe6ea', fogDensity: 0.004, clear: '#bfe0ea',
  ink: 0.55, bloom: 0.2, bloomThreshold: 1.1,
  grade: { exposure: 1.0, lift: 0.06, gain: 1.0, sat: 1.05, contrast: 1.03, gamma: 1.3 },
  shadow: [4, -1, 16],
};
/** The farm, a snowy March morning (1926): pale blue sky, white snow, a low cool sun. */
export const FARMW: Look = {
  ...DAY, hemiSky: '#e4ecf8', hemiGround: '#c8d4e4', hemi: 1.05, key: 1.6, keyColor: '#fff4e8', env: 0.75,
  fog: '#d4e0ee', fogDensity: 0.012, clear: '#d4e0ee', tint: [0.96, 0.98, 1.03], ink: 0.45,
  sky: { top: '#5a8ed0', horizon: '#dce8f4', bottom: '#d4e0ee', clouds: 0.5, cloudCol: '#f4f8fc', stars: 0, moon: 0, bands: 0 },
  grade: { exposure: 0.95, lift: 0.05, sat: 1.35, contrast: 1.05, gamma: 1.75, liftTint: [0.94, 0.97, 1.08] }, // round 1: snow read 0.59 at gamma 1.45
  shadow: [0, -4, 14], lamp: 1,
};
/** The same farm in July 1929: green grass, a warm summer sun. */
export const FARMS: Look = {
  ...DAY, key: 2.5, keyColor: '#fff0d0', hemiSky: '#f0f6ff', hemi: 1.1, fog: '#d8ecd8', fogDensity: 0.008, clear: '#d8ecd8',
  sky: { top: '#3a8ad8', horizon: '#d8ecf4', bottom: '#d8ecd8', clouds: 0.5, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  shadow: [-2, -6, 14], grade: { exposure: 1.0, lift: 0.06, sat: 1.0, contrast: 1.03, gamma: 1.3 }, lamp: 1,
};
/** The newsroom by day: mustard walls, a window, a green lamp. */
export const NEWSL: Look = { ...HOSP, hemiSky: '#fff0d8', hemiGround: '#8a6a4a', hemi: 1.2, key: 1.4, fog: '#e8d8b0', clear: '#e8d8b0', shadow: [60, -1, 8], lamp: 1, grade: { exposure: 1.0, lift: 0.07, gain: 1.0, sat: 0.95, contrast: 1.03, gamma: 1.15 } };
/** The newsroom in 1969: cooler, the TV's glow. */
export const NEWS69: Look = { ...NEWSL, hemiSky: '#e8f0ff', tint: [0.97, 0.99, 1.03], grade: { ...NEWSL.grade, liftTint: [0.95, 0.98, 1.06] } };
/** The New Mexico desert by day: a deep blue sky, hot orange sand. */
export const DESL: Look = {
  ...DAY, key: 2.6, keyColor: '#fff0d0', hemiSky: '#e8f0ff', hemiGround: '#c88a5a', hemi: 1.1, fog: '#f0d8b8', fogDensity: 0.006, clear: '#f0d8b8',
  sky: { top: '#2a6ad0', horizon: '#f4dcb8', bottom: '#f0d8b8', clouds: 0.25, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  shadow: [120, -4, 14], grade: { exposure: 1.0, lift: 0.06, sat: 0.95, contrast: 1.04, gamma: 1.3 },
};
/** The desert at dusk: violet sky, the sun gone, warm low light. */
export const DESD: Look = {
  ...DESL, key: 1.2, keyColor: '#ffb888', hemiSky: '#b8a0e0', hemiGround: '#a86a5a', hemi: 1.2, fog: '#c8a0c0', clear: '#c8a0c0', tint: [0.95, 0.88, 0.98],
  sky: { top: '#3a3a8a', horizon: '#f0a080', bottom: '#c8a0c0', clouds: 0.3, cloudCol: '#f0b8c0', stars: 0.3, moon: 0, bands: 0 },
  grade: { exposure: 1.1, lift: 0.08, sat: 0.95, contrast: 1.0, gamma: 1.05, liftTint: [0.95, 0.9, 1.1] },
};
/** The 1969 launch pad: a bright Florida morning. */
export const PADL: Look = {
  ...DAY, key: 2.6, hemi: 1.15, fog: '#cfe4f0', fogDensity: 0.004, clear: '#cfe4f0', shadow: [200, -20, 30],
  sky: { top: '#2a7ad8', horizon: '#cfe4f0', bottom: '#cfe4f0', clouds: 0.35, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  grade: { exposure: 1.0, lift: 0.06, sat: 1.1, contrast: 1.03, gamma: 1.5 }, // round 1: 0.62 at gamma 1.25
};
/** The explainer board: cream, flat light. */
export const DIAGL: Look = {
  ...DAY, fogDensity: 0, clear: '#b8d4e4', ink: 0.5, hemi: 1.3, key: 1.6, lamp: 1, shadow: [300, 0, 14],
  sky: FLATSKY, grade: { exposure: 1.0, lift: 0.05, sat: 1.05, contrast: 1.04, gamma: 1.15 }, // round 1: the cream board read 0.76
};
/** Space: black with stars, the Earth lit by the sun. */
export const SPACEL: Look = {
  ...DAY, hemiSky: '#c8d8ff', hemiGround: '#2a2a4a', hemi: 0.9, key: 2.4, keyColor: '#ffffff', fogDensity: 0, clear: '#0a0a1e', ink: 0.4,
  envKind: 'night', env: 0.8, tint: [1, 1, 1], shadow: [400, -4, 20], bloom: 0.35, bloomThreshold: 0.9,
  sky: { top: '#0a0a24', horizon: '#1a1a44', bottom: '#0a0a24', clouds: 0, cloudCol: '#000000', stars: 1, moon: 0, bands: 0 },
  grade: { exposure: 1.1, lift: 0.13, sat: 1.1, contrast: 1.0, gamma: 0.7, liftTint: [0.9, 0.9, 1.15] }, // round 1: space read 0.18
};
/** The rooftop in India at dusk: violet and orange sky, warm light. */
export const ROOFL: Look = {
  ...DAY, key: 1.5, keyColor: '#ffc890', hemiSky: '#d8b8f0', hemiGround: '#a87a6a', hemi: 1.25, fog: '#e8b8b0', fogDensity: 0.008, clear: '#e8b8b0', tint: [1.0, 0.94, 0.96],
  sky: { top: '#4a4aa8', horizon: '#ffb890', bottom: '#e8b8b0', clouds: 0.3, cloudCol: '#ffc8c8', stars: 0.2, moon: 0, bands: 0 },
  shadow: [500, -1, 10], grade: { exposure: 1.05, lift: 0.07, sat: 1.0, contrast: 1.02, gamma: 1.1 },
};
