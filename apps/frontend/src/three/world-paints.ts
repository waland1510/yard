import * as THREE from 'three';
import type { Paint, Part } from './repaint';

const PLANT = /lea(?:f|ves)|grass|hedge|bark|foliage|tree/;
const GOODS = /^(?:set|shop)-ware$/;
/** Lifts dark London paving to pale pink stone. */
const BLUSH = new THREE.Color(1.75, 1.36, 1.42);
const PAINTED_BRICK = new THREE.Color(2.3, 1.42, 1.66);
const hsl = { h: 0, s: 0, l: 0 };
const mix = THREE.MathUtils.lerp;

/** Lamps and neon are brighter than white, so their strength is put back after the hue changes. */
function recolour(colour: THREE.Color, change: (h: number, s: number, l: number) => readonly [number, number, number]) {
  const strength = Math.max(1, colour.r, colour.g, colour.b);
  colour.multiplyScalar(1 / strength).getHSL(hsl, THREE.SRGBColorSpace);
  colour.setHSL(...change(hsl.h, hsl.s, hsl.l), THREE.SRGBColorSpace).multiplyScalar(strength);
}

const isWarm = (h: number) => h < 0.14 || h > 0.9;
/** Wine reds sit just under 1, a step from gold at 0.1 and not a whole turn away. */
const towardsGold = (h: number, gold: number, by: number) => (mix(h > 0.9 ? h - 1 : h, gold, by) + 1) % 1;
const isGreen = (h: number) => h > 0.2 && h < 0.45;
const isTarnish = (h: number, s: number) => h >= 0.14 && h <= 0.2 && s < 0.4;
const isGilding = (h: number, s: number, l: number) => h > 0.09 && h < 0.13 && s > 0.45 && l < 0.62;
const isStrong = (s: number, l: number) => s * (1 - Math.abs(2 * l - 1)) > 0.42;
/** Paving is grey, so whatever is strongly coloured on the ground was strewn there. */
const isStrewn = (colour: THREE.Color) => {
  const { s, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
  return isStrong(s, l);
};
const lifted = (l: number, foot: number, gain: number) =>
  mix(l * 1.5, foot + l * gain, THREE.MathUtils.smoothstep(l, 0.13, 0.32));
const isWine = (h: number, s: number, l: number) => (h < 0.03 || h > 0.92) && s > 0.3 && l < 0.36;
/** The brightest channel of underLeaves(): the filling of a hedge lies among stone parts, so no name gives it away. */
const UNDER_LEAVES = 0.3406;
const isUnderLeaves = (h: number, s: number, l: number) => isGreen(h) && Math.abs(l * (1 + s) - UNDER_LEAVES) < 0.002;

function dreamed({ glows, pictured }: Part, h: number, s: number, l: number): readonly [number, number, number] {
  if (glows) return s < 0.2 ? [0.08, 0.5, l] : [isWarm(h) ? 0.94 : h, Math.min(1, s * 1.05), mix(l, 0.72, 0.35)];
  if (pictured) return [isWarm(h) ? mix(0.95, 1, 0.4) : h, Math.min(0.5, s * 0.6 + 0.16), mix(l, 1, 0.42)];
  if (s < 0.14) return [0.96, 0.42, 0.6 + l * 0.36];
  if (isUnderLeaves(h, s, l)) return [h, s, l * 0.8];
  if (isGilding(h, s, l)) return [0.115, 0.7, 0.5 + l * 0.3];
  if (isWine(h, s, l)) return [0.93, 0.74, 0.46 + l * 0.5];
  if (isWarm(h) || isTarnish(h, s)) return [0.945, 0.58, 0.56 + l * 0.38];
  if (isGreen(h)) return [0.42, 0.34, lifted(l, 0.5, 0.42)];
  return [h, Math.min(0.62, s), 0.56 + l * 0.38];
}

/** Nothing here is so dark that it would pass for black. */
const leafy = (h: number, s: number, l: number) =>
  [
    h,
    Math.min(0.62, s * 1.05),
    Math.min(0.72, l * 1.18 + 0.06 * (1 - THREE.MathUtils.smoothstep(l, 0.1, 0.5))),
  ] as const;

export const dreamPaint: Paint = (colour, part) => {
  if (part.ground && part.pictured && !part.glows) {
    if (isStrewn(colour)) return;
    colour.lerp(BLUSH, 0.75);
    return;
  }
  if (part.pictured && /wall/.test(part.name)) {
    colour.lerp(PAINTED_BRICK, 0.62);
    return;
  }
  if (PLANT.test(part.name)) recolour(colour, leafy);
  else recolour(colour, (h, s, l) => dreamed(part, h, s, l));
};

function enchanted({ glows, pictured }: Part, h: number, s: number, l: number): readonly [number, number, number] {
  if (glows) return isWarm(h) || s < 0.25 ? [0.09, Math.max(0.7, s), l] : [mix(h, 0.76, 0.35), s * 0.62, l * 0.86];
  if (pictured) return [towardsGold(h, 0.08, 0.3), s * 0.7, l * 0.9];
  if (s < 0.14) return [0.72, 0.09, l * 0.78];
  return [h, Math.min(0.46, s * 0.72), l * 0.8];
}

export const wizardingPaint: Paint = (colour, part) => {
  if (PLANT.test(part.name)) recolour(colour, (h, s, l) => [h, s * 0.72, l * 0.82]);
  else recolour(colour, (h, s, l) => enchanted(part, h, s, l));
};

const MARBLE = new THREE.Color(1.5, 1.47, 1.42);
const WHITEWASH = new THREE.Color(1.9, 1.84, 1.74);

function gilded({ glows, pictured }: Part, h: number, s: number, l: number): readonly [number, number, number] {
  if (glows) return isWarm(h) || s < 0.25 ? [0.075, Math.max(0.75, s), l] : [h, s * 0.8, l];
  if (pictured) return [h, s * 0.6, mix(l, 1, 0.3)];
  if (s < 0.14) return [0.1, 0.07, 0.46 + l * 0.5];
  if (isStrong(s, l) || isWine(h, s, l - 0.12)) return [h, s * 0.92, l * 0.98];
  if (isWarm(h))
    return s > 0.6 && l < 0.5 ? [0.01, 0.7, l * 0.95] : [towardsGold(h, 0.1, 0.5), s * 0.4, 0.5 + l * 0.44];
  if (isGreen(h)) return [h, Math.min(0.5, s * 0.8), lifted(l, 0.42, 0.5)];
  return [h, Math.min(0.5, s * 0.8), 0.42 + l * 0.5];
}

export const capitolPaint: Paint = (colour, part) => {
  if (GOODS.test(part.name)) return;
  if (part.ground && part.pictured && !part.glows) {
    if (isStrewn(colour)) return;
    colour.lerp(MARBLE, 0.6);
    return;
  }
  if (part.pictured && /wall/.test(part.name)) {
    colour.lerp(WHITEWASH, 0.55);
    return;
  }
  if (PLANT.test(part.name)) recolour(colour, (h, s, l) => [h, s * 0.9, Math.min(0.8, l * 1.12)]);
  else recolour(colour, (h, s, l) => gilded(part, h, s, l));
};

const TRAVERTINE = new THREE.Color(1.5, 1.37, 1.18);
const DRESSED_STONE = new THREE.Color(1.66, 1.5, 1.28);

function burnished({ glows, pictured }: Part, h: number, s: number, l: number): readonly [number, number, number] {
  if (glows) return isWarm(h) || s < 0.25 ? [0.085, Math.max(0.78, s), l] : [mix(h, 0.5, 0.6), Math.min(0.7, s), l];
  if (pictured) return [towardsGold(h, 0.1, 0.4), s * 0.6, mix(l, 1, 0.24)];
  if (s < 0.14) return [0.105, 0.2, 0.34 + l * 0.54];
  if (isWarm(h)) return s > 0.55 ? [0.035, 0.6, 0.26 + l * 0.42] : [0.1, 0.36, 0.34 + l * 0.48];
  if (isGreen(h)) return [mix(h, 0.36, 0.5), Math.min(0.4, s), 0.16 + l * 0.66];
  return [mix(h, 0.5, 0.35), Math.min(0.44, s * 0.8), 0.2 + l * 0.6];
}

/** The Capitol's show grounds: warm travertine where the rest of the city is white marble. */
export const capitolShowPaint: Paint = (colour, part) => {
  if (GOODS.test(part.name)) return;
  if (part.ground && part.pictured && !part.glows) {
    if (isStrewn(colour)) return;
    colour.lerp(TRAVERTINE, 0.7);
    return;
  }
  if (part.pictured && /wall/.test(part.name)) {
    colour.lerp(DRESSED_STONE, 0.62);
    return;
  }
  if (PLANT.test(part.name)) recolour(colour, (h, s, l) => [mix(h, 0.31, 0.3), Math.min(0.52, s), l * 0.92]);
  else recolour(colour, (h, s, l) => burnished(part, h, s, l));
};

const PALE_CONCRETE = new THREE.Color(1.2, 1.22, 1.24);
const RED_BRICK = new THREE.Color(1.12, 0.62, 0.5);

const towardsBrick = (h: number) => (mix(h > 0.5 ? h - 1 : h, 0.03, 0.45) + 1) % 1;

function weathered({ glows, pictured }: Part, h: number, s: number, l: number): readonly [number, number, number] {
  if (glows) return [h, s, l];
  if (pictured) return [h, s * 0.96, l];
  if (s < 0.14) return [0.57, 0.08, 0.1 + l * 0.86];
  if (isWarm(h)) return s > 0.55 ? [0.995, Math.min(0.68, s), l] : [towardsBrick(h), Math.min(0.5, s * 1.15), l];
  return [h, s * 0.92, l];
}

/** Red brick, grey concrete and blue glass. London's hour stays over it, so its light is left alone. */
export const torontoPaint: Paint = (colour, part) => {
  if (part.ground && part.pictured && !part.glows) {
    colour.lerp(PALE_CONCRETE, 0.3);
    return;
  }
  if (part.pictured && /wall/.test(part.name)) {
    colour.lerp(RED_BRICK, 0.42);
    return;
  }
  if (!PLANT.test(part.name)) recolour(colour, (h, s, l) => weathered(part, h, s, l));
};
