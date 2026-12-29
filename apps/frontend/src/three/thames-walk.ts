import type * as THREE from 'three';
import type { Grove, Trunk } from './foliage';
import { markLamp } from './lamp-light';
import { pickFloat } from './rng';
import { fishLamp, slattedBench } from './street-furniture';
import { BULB, type Point, type StreetKit, tinted } from './street-kit';
import { festoon } from './street-props';
import { BANK_DEPTH, QUAY } from './thames';

type Rng = () => number;

const GRANITE = 0x928b81;
const IRON = 0x181b22;
const TEAK = 0x5d4632;
const WALK = (BANK_DEPTH - QUAY) * Math.SQRT2;
const LAMPS = [0.2, 0.5, 0.8].map((share) => share * WALK);
/** The road's closing crosses the last stretch, 38 to 44.4 m out: no bench may stand there. */
const BENCHES = [
  [0.3, 0.7],
  [0.165, 0.405],
] as const;
export const SEATS_ALONG = BENCHES.flatMap((shares, i) =>
  shares.map((share) => LAMPS[i] + (LAMPS[i + 1] - LAMPS[i]) * share)
);
const TREES = [
  { distance: 31, height: 8.4 },
  { distance: 40, height: 10.8 },
  { distance: 50, height: 11.6 },
  { distance: 62, height: 11 },
] as const;

function parapet(kit: StreetKit) {
  kit.box('solid', tinted(GRANITE, 0.72), [WALK / 2, 0, 0], [WALK, 0.32, 0.44], GRANITE);
  kit.box('solid', tinted(GRANITE, 1.08), [WALK / 2, 0.32, 0], [WALK, 0.09, 0.54]);
  for (const y of [0.52, 1.05]) kit.slab('iron', IRON, [WALK / 2, y, 0], [WALK, 0.045, 0.05]);
  kit.slab('solid', TEAK, [WALK / 2, 1.13, 0], [WALK, 0.055, 0.13]);
  const bars = Math.round(WALK / 0.15);
  for (let i = 0; i < bars; i++) kit.slab('iron', IRON, [((i + 0.5) / bars) * WALK, 0.74, 0], [0.018, 0.66, 0.018]);
  const posts = Math.round(WALK / 2.96);
  for (let i = 0; i <= posts; i++) {
    const x = (i / posts) * WALK;
    kit.box('solid', tinted(GRANITE, 0.94), [x, 0, 0], [0.34, 1.16, 0.34]);
    kit.box('solid', tinted(GRANITE, 1.1), [x, 1.16, 0], [0.42, 0.1, 0.42]);
  }
}

function lightsRound(kit: StreetKit, { top, at }: Trunk, near: boolean) {
  const warm = tinted(0xffd196, 1.25);
  const spot = (i: number): Point => {
    const y = 0.9 + (i / 33) * (top - 1);
    const { x, z, radius } = at(y);
    return [x + Math.cos(i * 0.92) * (radius + 0.02), y, z + Math.sin(i * 0.92) * (radius + 0.02)];
  };
  for (let i = 0; i < 34; i++) {
    if (!near) {
      kit.shape(BULB, 'glow', warm, spot(i), [0.034, 0.034, 0.034]);
      continue;
    }
    kit.ball('glow', warm, spot(i), [0.024, 0.03, 0.024]);
    for (const from of i > 0 ? [i - 1, i - 0.5] : []) kit.rod('iron', IRON, spot(from), spot(from + 0.5), 0.006);
  }
}

function lightsIn(kit: StreetKit, [x, z]: readonly [number, number], height: number, rng: Rng) {
  const warm = tinted(0xffd196, 1.25);
  const bulb = (at: Point, size: number) => kit.shape(BULB, 'glow', warm, at, [size, size, size]);
  for (let i = 0; i < 70; i++) {
    const angle = rng() * Math.PI * 2;
    const level = rng();
    const reach = height * 0.36 * Math.sqrt(Math.sin(Math.PI * (0.16 + level * 0.72))) * pickFloat(rng, 0.5, 1.04);
    bulb([x + Math.cos(angle) * reach, height * (0.42 + level * 0.5), z + Math.sin(angle) * reach], 0.04);
  }
}

export function thamesWalk(kit: StreetKit, grove: Grove, group: THREE.Group, rng: Rng): void {
  for (const side of [-1, 1]) {
    const [x, z] = side > 0 ? [0, -QUAY] : [QUAY - BANK_DEPTH, -BANK_DEPTH];
    const along = (from: number) => (side > 0 ? from : WALK - from);
    kit.at(x, 0, z, (side * Math.PI) / 4, () => {
      parapet(kit);
      for (const from of LAMPS) {
        const spot = along(from);
        kit.box('solid', tinted(GRANITE, 0.9), [spot, 0, 0], [1.02, 1.2, 0.98], GRANITE);
        kit.box('solid', tinted(GRANITE, 1.1), [spot, 1.2, 0], [1.14, 0.1, 1.1]);
        kit.at(spot, 1.3, 0, 0, () => fishLamp(kit, IRON));
        markLamp(group, { colour: 0xffc684, intensity: 1.05, reach: 13 }, kit.world(spot, 5.06, 0.02));
      }
      LAMPS.forEach((from, i) => {
        const to = LAMPS[i + 1];
        if (!to) return;
        kit.at((along(from) + along(to)) / 2, 0, 0, 0, () =>
          festoon(
            (to - from) / 2 - 0.1,
            4.5,
            0.85,
            26,
            (at, up) => kit.shape(BULB, 'glow', tinted(0xffcf90, 1.3), [at, up - 0.06, 0], [0.045, 0.06, 0.045]),
            (a, b) => kit.rod('iron', IRON, a, b, 0.008)
          )
        );
      });
      for (const at of SEATS_ALONG) kit.at(along(at), 0, 1.25, Math.PI, () => slattedBench(kit, 0, 0, 0x6b4a30));
    });
    for (const { distance, height } of TREES) {
      const spot = [side * (distance - QUAY + 1.36), -distance] as const;
      const trunk = grove.tree('plane', [spot[0], 0, spot[1]], height, 0x56663a, 0.6);
      if (trunk) lightsRound(kit, trunk, distance < 45);
      lightsIn(kit, spot, height, rng);
    }
  }
}
