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
  day: { exposure: 0.95, gamma: 1.45, lift: 1.25, contrast: 1.04, sat: 0.66 }, // rubber round 1: v1 0.347 / blacks 0.101 / sat 0.461 at gamma 1.95, lift 0.85, sat 0.72; // himalaya round 3: v2 0.468 / blacks 0.166 / sat 0.469 // lift round 3: 0.494 sat; hands round 8: v2 blacks 0.078 (theirs 0.14), sat 0.477; // round 3: 1.75 overshot to 0.54 once the windows came down; round 1: v1 measured brightness 0.594 / sat 0.232 against theirs 0.43-0.45 / 0.36-0.46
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

// ---------------------------------------------------------------- Haath Dho's places (ours: PILES.md colours)
/** The hospital by day: sun through tall windows, mint and lavender walls, warm wood floor. */
export const HOSP: Look = {
  ...DAY,
  hemiSky: '#e8f6ff', hemiGround: '#a8805a', hemi: 1.25, env: 0.8,
  key: 2.3, fog: '#cfe6ea', fogDensity: 0.004, clear: '#bfe0ea',
  ink: 0.55, bloom: 0.2, bloomThreshold: 1.1,
  grade: { exposure: 1.0, lift: 0.06, gain: 1.0, sat: 1.05, contrast: 1.03, gamma: 1.3 }, // round 1: the pale walls read 0.75 at full trim
  shadow: [4, -1, 16],
};
/** The dissection room: cooler, a hanging lamp, slate walls. */
export const DISSL: Look = { ...HOSP, hemiSky: '#c8d8f0', hemiGround: '#4a4a58', hemi: 0.8, key: 1.4, tint: [0.92, 0.96, 1.04], lamp: 1, grade: { exposure: 0.95, lift: 0.07, sat: 0.95, contrast: 1.05, liftTint: [0.9, 0.95, 1.1] } };
/** The ward after he's gone: evening, dim, the warm fill lamps on. */
export const DUSK: Look = { ...ROOM, hemiSky: '#8a8ad0', hemi: 0.9, env: 0.45, tint: [0.88, 0.86, 1.0], grade: { exposure: 1.4, lift: 0.1, sat: 1.0, contrast: 1.0, liftTint: [0.9, 0.85, 1.12] }, shadow: [6, -2, 12], lamp: 1 }; // round 15: 0.31 luma
/** The street at night: royal blue, warm windows and a lamp post. */
export const STREETL_HD: Look = { ...NIGHT, shadow: [60, 0, 14] };
/** The study: a deep blue room, a candle. */
export const STUDY_HD: Look = { ...ROOM, hemiSky: '#8aa8d8', hemiGround: '#5a4030', hemi: 1.4, env: 0.9, tint: [1.0, 0.96, 0.92], shadow: [-60, -1.6, 6], grade: { exposure: 1.45, lift: 0.1, sat: 1.05, contrast: 1.0, gamma: 0.72, liftTint: [0.85, 0.9, 1.15] } }; // round 15: 0.28 luma, then 0.26 with more fill: gamma 0.72
/** Down the microscope and the big hand: flat, unlit drawings, no fog. */
export const FLAT: Look = { ...DAY, fogDensity: 0, clear: '#07060a', ink: 0, bloom: 0.1, sky: { ...DAY.sky, clouds: 0 }, grade: { exposure: 1.0, lift: 0.04, sat: 1.0, contrast: 1.0 } };
/** Today's scrub room: cool, bright, clean. */
export const SCRUBL: Look = { ...HOSP, hemiSky: '#eef8ff', hemiGround: '#6aa8b0', key: 2.0, shadow: [120, -1.5, 8], tint: [0.98, 1.0, 1.03], grade: { exposure: 1.0, lift: 0.06, sat: 1.0, contrast: 1.02, gamma: 1.45 } }; // round 5: the clean room measured 0.6

// ---------------------------------------------------------------- Choolhe Pe Rubber's places
/** The 1830s kitchen by day: blue-grey planks, warm wood, daylight from the window, the stove's glow. */
export const KITL: Look = { ...HOSP, hemiSky: '#fff0dc', hemiGround: '#8a6a4a', hemi: 1.3, key: 1.5, fog: '#e0d8c8', clear: '#e0d8c8', shadow: [0, -1.8, 8], grade: { exposure: 1.0, lift: 0.07, gain: 1.0, sat: 0.95, contrast: 1.03, gamma: 1.1 } };
/** The kitchen at night: the lantern and the stove do the work, navy window. */
export const NIGHTK: Look = { ...ROOM, hemiSky: '#8a9ad0', hemiGround: '#3a2a2a', hemi: 1.1, env: 0.6, lamp: 1, tint: [1.0, 0.95, 0.9], shadow: [0, -1.8, 8], grade: { exposure: 1.4, lift: 0.1, sat: 1.0, contrast: 1.0, gamma: 0.7, liftTint: [0.9, 0.9, 1.12] } };
/** The kitchen after he's gone: dusk, cold stove, lavender. */
export const DUSKK: Look = { ...NIGHTK, hemiSky: '#c8b0e0', hemi: 1.6, tint: [0.9, 0.88, 1.0], lamp: 0.25, grade: { exposure: 1.35, lift: 0.1, sat: 0.9, contrast: 1.0, gamma: 0.72, liftTint: [0.92, 0.88, 1.12] } };
/** The summer street: a hot high sun, warm haze. */
export const STREETL: Look = {
  ...DAY, key: 2.8, keyColor: '#fff0c8', hemiSky: '#fff4dc', hemi: 1.15, fog: '#f4e4c0', fogDensity: 0.008, clear: '#f4e4c0',
  sky: { top: '#3a8ad8', horizon: '#ffe8b8', bottom: '#f4e4c0', clouds: 0.2, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  shadow: [60, -3.5, 12], grade: { exposure: 1.0, lift: 0.06, sat: 0.95, contrast: 1.04, gamma: 1.35 },
};
/** The winter porch: snowing, cool blue-white. */
export const WINL: Look = {
  ...DAY, hemiSky: '#dfe8f8', hemiGround: '#c8d4e4', hemi: 1.0, key: 1.2, keyColor: '#e8f0ff', env: 0.7,
  fog: '#c8d6ea', fogDensity: 0.03, clear: '#c8d6ea', tint: [0.94, 0.97, 1.04], ink: 0.45,
  sky: { top: '#8aa4c8', horizon: '#d8e2f0', bottom: '#c8d6ea', clouds: 0.8, cloudCol: '#f0f4fa', stars: 0, moon: 0, bands: 0 },
  grade: { exposure: 0.95, lift: 0.05, sat: 1.15, contrast: 1.05, gamma: 1.4, liftTint: [0.92, 0.96, 1.1] },
  shadow: [-60, -2, 8], lamp: 0,
};
/** The jail: grey stone, a cold window, one warm lamp outside the bars. */
export const JAILL: Look = { ...ROOM, hemiSky: '#c0cce0', hemiGround: '#3a3a40', hemi: 1.3, env: 0.7, lamp: 1, tint: [0.95, 0.96, 1.0], shadow: [120, -1.5, 8], grade: { exposure: 1.3, lift: 0.1, sat: 0.95, contrast: 1.0, gamma: 0.75, liftTint: [0.9, 0.95, 1.1] } };
/** The diagram: a dark teal board, flat light. */
export const DIAGL: Look = {
  ...DAY, fogDensity: 0, clear: '#1f4a5a', ink: 0.5, hemi: 1.3, key: 1.8, lamp: 1, shadow: [400, 0, 12],
  sky: { ...DAY.sky, clouds: 0 }, grade: { exposure: 1.0, lift: 0.05, sat: 0.95, contrast: 1.02, gamma: 1.05 },
};
/** The road today: bright Indian afternoon. */
export const ROADL: Look = {
  ...DAY, key: 2.6, keyColor: '#fff0d8', hemiSky: '#e8f4ff', fog: '#d8e8f0', fogDensity: 0.006, clear: '#d8e8f0',
  shadow: [600, -2, 22], grade: { exposure: 1.0, lift: 0.06, sat: 1.0, contrast: 1.03, gamma: 1.3 },
};
