import type { CamdenArt } from './camden-art';
import { rack, rail } from './camden-goods';
import { pendant } from './camden-stalls';
import { peg, STREET_CANVAS } from './court-kit';
import { canopy, price } from './market-stall';
import { curtain } from './pleats';
import { bevelled } from './street-furniture';
import { type Point, type StreetKit, tinted } from './street-kit';

const STEEL = 0x9da2a6;
const CLAMP = 0x2b2c31;
const WHOLE: Point = [1, 1, 1];
const HALF = 1.75;
const FRAME = [
  { z: 0, high: 2.5 },
  { z: -2, high: 2.78 },
] as const;
const TABLE = { x: 0.3, z: -0.5, wide: 2.3, deep: 0.82, top: 0.78 } as const;
const FOLDED = [0x35557c, 0x2b2f3a, 0x8c2f3a, 0xc79a3a, 0x5c7a46, 0xb8b0a0];

export function clothesTent(kit: StreetKit, stripes: readonly [number, number]) {
  for (const { z, high } of FRAME) {
    for (const x of [-HALF, HALF]) {
      peg(kit, 'iron', STEEL, [x, 0, z], [x, high, z], 0.024);
      kit.box('iron', CLAMP, [x, 0, z], [0.14, 0.014, 0.14]);
      kit.box('iron', CLAMP, [x, high - 0.12, z], [0.066, 0.14, 0.066]);
    }
    peg(kit, 'iron', STEEL, [-HALF, high, z], [HALF, high, z], 0.024);
  }
  for (const x of [-HALF, HALF]) {
    const [front, back] = FRAME;
    peg(kit, 'iron', STEEL, [x, front.high - 0.06, front.z], [x, back.high - 0.06, back.z], 0.024);
    peg(kit, 'iron', STEEL, [x, 0.28, front.z], [x, 0.28, back.z], 0.018);
  }
  canopy(kit, stripes, HALF * 2 + 0.36, [2.59, 0.45], [2.87, -2.08], STREET_CANVAS);
}

function table(kit: StreetKit, cloth: number) {
  const { x, z, wide, deep, top } = TABLE;
  const [l, r, front, back] = [x - wide / 2, x + wide / 2, z + deep / 2, z - deep / 2];
  kit.box('trim', 0x7a5a3c, [x, top - 0.05, z], [wide - 0.04, 0.035, deep - 0.04]);
  kit.box('solid', cloth, [x, top - 0.012, z], [wide + 0.02, 0.012, deep + 0.02]);
  const drop = [0.05, top - 0.004] as const;
  curtain(kit, cloth, [l, front], [r, front], drop, 0.11, 0.05);
  curtain(kit, cloth, [r, front], [r, back], drop, 0.11, 0.05);
  curtain(kit, cloth, [l, back], [l, front], drop, 0.11, 0.05);
  for (const side of [-1, 1]) {
    const foot = x + side * (wide / 2 - 0.3);
    for (const out of [-1, 1])
      kit.slab('trim', 0x8f6d48, [foot, 0.36, z + out * 0.2], [0.05, 0.76, 0.035], [out * 0.22, 0, 0]);
    kit.box('trim', 0x8f6d48, [foot, 0.3, z], [0.03, 0.05, 0.46]);
  }
  for (const [at, size] of [
    [-0.42, [0.5, 0.34, 0.42]],
    [0.16, [0.42, 0.28, 0.4]],
  ] as const) {
    kit.box('trim', 0xa88358, [x + at, 0.005, z - 0.08], size);
    kit.box('trim', 0xc4a878, [x + at, 0.006, z - 0.08], [0.06, size[1] + 0.001, size[2] + 0.004]);
  }
  for (let i = 0; i < 6; i++) {
    const tall = 2 + Math.floor(kit.extra() * 4);
    for (let k = 0; k < tall; k++) {
      const tone = tinted(FOLDED[(i + k * 2) % FOLDED.length], 0.8 + kit.extra() * 0.4);
      const at: Point = [x - 0.96 + i * 0.385, top + 0.024 + k * 0.047, z + 0.08 + (kit.extra() - 0.5) * 0.02];
      kit.shape(bevelled(0.31, 0.044, 0.38, 0.016), 'solid', tone, at, WHOLE, [0, (kit.extra() - 0.5) * 0.08, 0]);
      kit.box('solid', tone.clone().multiplyScalar(0.7), [at[0], at[1] + 0.021, at[2] + 0.06], [0.1, 0.003, 0.05]);
    }
    if (i % 2) price(kit, [x - 0.96 + i * 0.385, top + 0.05 + tall * 0.047, z + 0.2]);
  }
  kit.box('iron', 0x4a4f55, [x + wide / 2 - 0.2, top, z - 0.27], [0.26, 0.1, 0.18]);
  kit.box('iron', 0x9a9ea1, [x + wide / 2 - 0.2, top + 0.1, z - 0.27], [0.1, 0.012, 0.02]);
}

export function clothesStall(kit: StreetKit, art: CamdenArt, stripes: readonly [number, number]) {
  curtain(kit, tinted(stripes[0], 0.8), [-HALF, -2.04], [HALF, -2.04], [0.06, 2.76]);
  table(kit, stripes[0]);
  kit.light({ colour: 0xffc283, intensity: 0.5, reach: 6, size: 1 }, [0, 2.1, 0.2]);
  for (const x of [-1.1, 0.2, 1.3]) pendant(kit, [x, 2.16, -0.25], 0.4, 0x2f4a44);
  peg(kit, 'iron', STEEL, [-HALF, 2.56, -0.25], [HALF, 2.56, -0.25], 0.012);
  rail(kit, art, ['shirt', 'jacket', 'shirt', 'frock'], [0, 2.36, -1.7], 3.2, 0.5, 0.4);
  for (const x of [-1.2, 1.2]) peg(kit, 'iron', STEEL, [x, 2.36, -1.7], [x, 2.74, -1.7], 0.01);
  rail(kit, art, ['jacket', 'shirt', 'frock'], [0, 2.38, 0.06], 3.3, 0.5, 0.62);
  for (const x of [-1.6, 1.6]) peg(kit, 'iron', STEEL, [x, 2.38, 0.06], [x, 2.52, 0.02], 0.01);
  for (const side of [-1, 1]) {
    kit.at(side * HALF, 0, -1, (side * Math.PI) / 2, () => {
      rail(kit, art, ['shirt', 'frock'], [0, 2.3, 0.06], 1.6, 0.6, 0.32);
      for (const x of [-0.7, 0.7]) peg(kit, 'iron', STEEL, [x, 2.3, 0.06], [x, 2.58 + x * side * 0.14, 0], 0.01);
    });
  }
  rack(kit, art, ['jacket', 'frock', 'shirt', 'coat'], -1.05, 0.72, 1.5);
}
