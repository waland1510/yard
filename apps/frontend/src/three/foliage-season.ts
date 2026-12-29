import * as THREE from 'three';
import type { Season, TimeOfYear } from '../core/seasons';
import type { Steps } from './in-turns';

let growing: TimeOfYear | null = null;

/** Trees are planted deep inside every street and set, all built in one go, so the season is held here meanwhile. */
export function growIn<T>(time: TimeOfYear | null, build: () => T): T {
  const before = growing;
  growing = time;
  try {
    return build();
  } finally {
    growing = before;
  }
}

/** Set anew for every step, because what is built in the pauses grows in its own season. */
export function* growInTurns<T>(time: TimeOfYear | null, steps: Steps<T>): Steps<T> {
  for (;;) {
    const step = growIn(time, () => steps.next());
    if (step.done) return step.value;
    yield;
  }
}

export const seasonNow = (): TimeOfYear | null => growing;

/** For what a place always sheds, like leaves in a park: true in that season, and in any world without seasons. */
export const isTimeFor = (season: Season): boolean => !growing || growing.season === season;

const FROST = new THREE.Color(0xe9f0f8);
const TWIGS = [0xc9ced2, 0xe4eaf0, 0xb4b3b0, 0xf2f6fb] as const;
/** A willow drops its leaves and keeps its long golden strands. */
const WITHIES = [0xe6c79a, 0xd9b98f, 0xf0e2cc] as const;
const BLOSSOM = [0xf7bcd0, 0xfbd9e4, 0xfff3f6, 0xf39bbb] as const;

const TURNED = {
  classic: [0xd98a24, 0xc2601f, 0xe5b23a, 0xa8481f, 0xcf7a28],
  toronto: [0xc92f1a, 0xe0561c, 0xb8261d, 0xef8f26, 0xf2b43a],
} as const;

const frosted = (colour: number, by: number) => new THREE.Color(colour).lerp(FROST, by).getHex();

function leaning(colour: number, hue: number, more: number, lighter: number): number {
  const tone = new THREE.Color(colour);
  const { h, s, l } = tone.getHSL({ h: 0, s: 0, l: 0 });
  return tone.setHSL(h + (hue - h) * 0.6, Math.min(1, s * more), Math.min(0.9, l * lighter)).getHex();
}

const IN_BLOOM = 0.4;

/** Whether a tree has blossom on it this spring, by where it stands. */
export const inBloom = (luck: number): boolean => growing?.season === 'spring' && luck < IN_BLOOM;

export const withyColours = (): readonly number[] => WITHIES;

/** What a tree wears. `luck`, from 0 to 1, keeps neighbours from turning the same colour. */
export function crownColours(colours: readonly number[], luck: number): readonly number[] {
  if (!growing) return colours;
  const { season, world } = growing;
  if (season === 'winter') return TWIGS;
  if (season === 'summer') return colours.map((colour) => leaning(colour, 0.29, 1.25, 0.92));
  if (season === 'spring') {
    return inBloom(luck) ? BLOSSOM : colours.map((colour) => leaning(colour, 0.24, 1.2, 1.3));
  }
  const turned = TURNED[world];
  const first = Math.floor(luck * turned.length) % turned.length;
  return [turned[first], turned[first], turned[(first + 1) % turned.length]];
}

/** Bushes, hedges and flowers keep their leaves all year, and only catch the frost. */
export const bushColours = (colours: readonly number[]): readonly number[] =>
  growing?.season === 'winter' ? colours.map((colour) => frosted(colour, 0.5)) : colours;

/** The same number for the same spot, without a draw from anybody's rng. */
export function luckAt(x: number, z: number): number {
  const wave = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return wave - Math.floor(wave);
}

/** Toronto's High Park is known for its cherries: in spring every tree there is in blossom. */
export const parkLuckAt = (x: number, z: number): number =>
  growing?.world === 'toronto' ? luckAt(x, z) * IN_BLOOM : luckAt(x, z);

/** One tone for a crown drawn as plain shapes. */
export function crownTone(colour: number, luck: number): number {
  const colours = crownColours([colour], luck);
  return colours[Math.floor(luck * 97) % colours.length];
}
