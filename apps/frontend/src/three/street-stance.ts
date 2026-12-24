import { bearing, type Vec } from './figure-maths';
import type { Physique } from './figure-rig';
import type { Mannequin, Outfit } from './street-mannequin';

type Turn = readonly [pitch: number, turn: number, roll: number];

interface Hold {
  /** The wrist on an upright body; it moves along with the chest unless `still`. */
  at: Vec;
  still?: boolean;
  curl?: number;
  pole?: Vec;
  twist?: number;
}

interface Foot {
  at: Vec;
  toe?: number;
  out?: number;
  pole?: Vec;
}

type Grasp = readonly [left: Hold, right: Hold];

export interface Stance {
  hips?: Vec;
  pelvis?: Turn;
  chest?: Turn;
  head?: Turn;
  feet?: readonly [left: Foot, right: Foot];
  hands: Grasp;
}

/** As a function, `hands` runs once the chest is in place. */
type Pose = Omit<Stance, 'hands'> & { hands: Grasp | (() => Grasp) };

const FLAT_FEET: readonly [Foot, Foot] = [
  { at: [0.1, 0.08, 0.02], out: 0.2 },
  { at: [-0.1, 0.08, -0.02], out: 0.2 },
];

export function strike(figure: Mannequin, { hips = [0, 0, 0], pelvis, chest, head, feet, hands }: Pose): [Vec, Vec] {
  const { rig } = figure;
  const upper = bearing(...(chest ?? pelvis ?? [0, 0, 0]));
  rig.trunk([hips[0], rig.hipHeight + hips[1], hips[2]], bearing(...(pelvis ?? [0, 0, 0])), upper);
  for (const [i, { at, toe = 0, out = 0, pole }] of (feet ?? FLAT_FEET).entries()) rig.leg(i, at, toe, out, pole);
  figure.face(bearing(...(head ?? [0, 0, 0])));
  const holds = typeof hands === 'function' ? hands() : hands;
  const palm = (i: 0 | 1) => {
    const { at, still, curl, pole, twist } = holds[i];
    return rig.arm(i, still ? at : rig.onChest(...at), curl, pole, twist);
  };
  return [palm(0), palm(1)];
}

const MAN: Physique = { girth: 1, shoulders: 1.02, hips: 0.98, legs: 1, head: 1 };
const WOMAN: Physique = { girth: 0.92, shoulders: 0.93, hips: 1.02, legs: 1.01, head: 0.97 };

export const castAs = (sex: 'man' | 'woman', part: Partial<Outfit> & Pick<Outfit, 'cut' | 'coat'>): Outfit => ({
  scale: sex === 'man' ? 1.03 : 0.96,
  physique: sex === 'man' ? MAN : WOMAN,
  stoop: 0,
  skin: 0xc99a78,
  hair: 0x2c211b,
  hairstyle: sex === 'man' ? 'crop' : 'bun',
  beard: false,
  weave: 'plain',
  shirt: 0xe9e4da,
  trim: part.coat,
  legs: 0x1b1c22,
  shoes: 0x121214,
  ...part,
});
