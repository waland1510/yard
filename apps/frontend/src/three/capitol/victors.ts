import * as THREE from 'three';
import type { Grain } from '../figure-sculpt';
import { CONE, RING } from '../front-shapes';
import { modelled } from '../modelled';
import { GRANITE } from '../panem-houses-parts';
import { LAUREL } from '../panem-houses-shapes';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import { bevelled } from '../street-furniture';
import { BULB, type Layer, type Point, type StreetKit, tinted } from '../street-kit';
import { BOW, GILT, MARBLE } from './pieces';

const WHOLE: Point = [1, 1, 1];
const WHITE = 0xffffff;

export type Arms = 'spear' | 'trident' | 'bow';

const CLAY = {
  skin: 0xf2f2f2,
  hair: 0xb8b8b8,
  coat: 0xdedede,
  legs: 0xc8c8c8,
  shoes: 0x9a9a9a,
  shirt: WHITE,
  trim: 0xa4a4a4,
} as const;
const LOOKS: Record<Arms, Pick<StillLook, 'cut' | 'hairstyle'>> = {
  spear: { cut: 'jacket', hairstyle: 'crop' },
  trident: { cut: 'tee', hairstyle: 'curls' },
  bow: { cut: 'skater', hairstyle: 'tail' },
};
const TRIUMPH: StillPose = {
  hips: 0.93,
  lean: -0.04,
  nod: -0.14,
  glance: 0.16,
  feet: [
    [0.15, 0.08, 0.1],
    [-0.14, 0.08, -0.08],
  ],
  hands: [
    [0.4, 1.94, 0.16],
    [-0.42, 1.12, 0.2],
  ],
};
const CROWN: Point = [0.35, 2.14, 0.1];
const GRIP: Point = [-0.44, 1.08, 0.26];

export function wreath(kit: StreetKit, layer: Layer, colour: number, r: number, leaves: number) {
  kit.shape(RING, layer, tinted(colour, 0.8), [0, 0, 0], [r, r, r * 0.6]);
  for (let i = 0; i < leaves * 2; i++) {
    const [turn, side] = [(Math.floor(i / 2) / leaves) * Math.PI * 2, i % 2 ? 1 : -1];
    const at: Point = [Math.cos(turn) * r, Math.sin(turn) * r, r * 0.07];
    const size = r * 0.56;
    kit.shape(LAUREL, layer, tinted(colour, side > 0 ? 1.05 : 0.9), at, [size, size, size], [0, 0, turn + side * 0.52]);
  }
}

function weapon(kit: StreetKit, arms: Arms) {
  const [x, y, z] = GRIP;
  if (arms === 'bow') {
    kit.shape(BOW, 'solid', 0xd4d4d4, [x - 0.03, y, z], [0.2, 0.72, 0.7], [0, 0.5, 0]);
    kit.rod('solid', WHITE, [x - 0.03, y - 0.72, z], [x - 0.03, y + 0.72, z], 0.007);
    kit.rod('solid', 0x8c8c8c, [x + 0.132, y - 0.09, z - 0.09], [x + 0.132, y + 0.09, z - 0.09], 0.032);
    return;
  }
  kit.rod('solid', 0xbdbdbd, [x, 0, z], [x, 2.06, z], 0.021);
  kit.post('solid', 0x8c8c8c, [x, 1.96, z], 0.034, 0.1);
  if (arms === 'spear') return kit.shape(BULB, 'solid', WHITE, [x, 2.24, z], [0.062, 0.24, 0.022]);
  kit.rod('solid', WHITE, [x - 0.17, 2.09, z], [x + 0.17, 2.09, z], 0.02);
  for (const [dx, tall] of [
    [-0.16, 0.3],
    [0, 0.4],
    [0.16, 0.3],
  ])
    kit.shape(CONE, 'solid', WHITE, [x + dx, 2.08, z], [0.03, tall, 0.02]);
}

function cast(part: THREE.BufferGeometry) {
  const { color } = part.attributes;
  for (let i = 0; i < color.count; i++) {
    const tone = 0.3 + 0.7 * (color.getX(i) * 0.3 + color.getY(i) * 0.6 + color.getZ(i) * 0.1);
    color.setXYZ(i, tone, tone, tone);
  }
}

const casts = new Map<string, THREE.BufferGeometry>();

function victor(grain: Grain, arms: Arms) {
  const name = `${grain} ${arms}`;
  const known = casts.get(name);
  if (known) return known;
  const made = modelled((kit) => {
    const { body, head } = stillFigure({ ...CLAY, ...LOOKS[arms] }, TRIUMPH, grain);
    for (const part of [body, ...head]) {
      cast(part);
      kit.shape(part, 'solid', WHITE, [0, 0, 0], WHOLE);
      part.dispose();
    }
    weapon(kit, arms);
    const aloft = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.3, 0.3, 0)).setPosition(...CROWN);
    kit.within(aloft, () => wreath(kit, 'solid', WHITE, 0.17, grain === 'near' ? 14 : 7));
  });
  casts.set(name, made);
  return made;
}

const PLINTH = 1.37;

function plinth(kit: StreetKit, metal: Layer) {
  if (!kit.fine) {
    kit.box('solid', MARBLE, [0, 0, 0], [1.2, 0.2, 1.2]);
    kit.box('solid', MARBLE, [0, 0.2, 0], [0.98, 0.96, 0.98]);
    kit.box('solid', GILT, [0, 1.16, 0], [1.16, 0.21, 1.16], MARBLE);
    return;
  }
  const block = (wide: number, high: number, from: number, colour: number, layer: Layer = 'solid') =>
    kit.shape(bevelled(wide, high, wide, 0.018), layer, colour, [0, from + high / 2, 0], WHOLE);
  block(1.3, 0.11, 0, GRANITE);
  block(1.16, 0.1, 0.11, MARBLE);
  block(0.98, 0.9, 0.21, MARBLE);
  block(1.06, 0.05, 1.11, GILT, metal);
  block(1.22, 0.11, 1.16, MARBLE);
  block(1.02, 0.1, 1.27, MARBLE);
  for (let side = 0; side < 4; side++)
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      const panel = new THREE.Matrix4().makeTranslation(0, 0.66, 0.5);
      kit.shape(bevelled(0.76, 0.7, 0.016, 0.007), 'solid', tinted(MARBLE, 0.86), [0, 0.66, 0.49], WHOLE);
      kit.within(panel, () => wreath(kit, metal, GILT, 0.24, side === 0 ? 14 : 9));
    });
}

export function victorStatue(
  kit: StreetKit,
  [x, y, z]: Point,
  size = 1,
  yaw = 0,
  { arms = 'spear', leftHanded = false }: { arms?: Arms; leftHanded?: boolean } = {}
) {
  const metal: Layer = kit.fine ? 'iron' : 'solid';
  const frame = new THREE.Matrix4()
    .makeRotationY(yaw)
    .setPosition(x, y, z)
    .multiply(new THREE.Matrix4().makeScale(size, size, size));
  kit.within(frame, () => {
    plinth(kit, metal);
    const [form, across] = [victor(kit.fine ? 'near' : 'far', arms), leftHanded ? -1 : 1];
    kit.shape(form, metal, GILT, [0, PLINTH, 0], [across, 1, 1]);
  });
}
