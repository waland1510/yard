import { darker, WHOLE } from './court-kit';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom } from './rng';
import { limb } from './stagecraft/bank-limb';
import { bevelled } from './street-furniture';
import type { StreetKit } from './street-kit';

const LEAVES = [0x5a7a3e, 0x486b3a, 0x6f8a44, 0x3f5f36];
const [BARK, STONE, SOIL] = [0x4a3a2a, 0x8c8378, 0x1e1712];

interface Climber {
  edge: number;
  way: 1 | -1;
  height: number;
  jetty: number;
}

export function ivy(kit: StreetKit, leaf: UvRect, { edge, way, height, jetty }: Climber) {
  const luck = kit.extra;
  const x = edge + way * 0.2;
  kit.at(x, 0, 0, 0, () => {
    kit.shape(bevelled(0.42, 0.3, 0.26, 0.02), 'solid', STONE, [0, 0.2, 0.15], WHOLE);
    kit.shape(bevelled(0.46, 0.05, 0.3, 0.012), 'solid', darker(STONE, 1.12), [0, 0.34, 0.15], WHOLE);
    kit.slab('solid', SOIL, [0, 0.36, 0.15], [0.38, 0.02, 0.22]);
    for (const [from, bend] of [
      [-0.07, 0.05],
      [0.05, -0.06],
    ]) {
      const stem = limb(
        [
          [from, 0.34, 0.12, 0.018],
          [from + bend, 0.9, 0.035, 0.015],
          [from - bend, 1.8, 0.03, 0.012],
          [from + bend * 0.6, height - 0.35, 0.03, 0.009],
        ],
        { sides: 5, steps: 9 }
      );
      kit.shape(stem, 'solid', BARK, [0, 0, 0], WHOLE);
      stem.dispose();
    }
  });
  const spray = (at: number, y: number, z: number, size: number, tilt: number) => {
    const turn = luck() * Math.PI * 2;
    const [c, s, lean] = [Math.cos(turn) * size, Math.sin(turn) * size, Math.sin(tilt) * size];
    const flat = Math.cos(tilt);
    const [across, up] = [[c, s * flat, s * lean] as const, [-s, c * flat, c * lean] as const];
    const colour = darker(pickFrom(luck, LEAVES), pickFloat(luck, 0.75, 1.2));
    kit.sheet(
      'cutout',
      colour,
      [at - (across[0] + up[0]) / 2, y - (across[1] + up[1]) / 2, z - (across[2] + up[2]) / 2],
      across,
      up,
      colour,
      leaf
    );
  };
  const low = height - 0.2;
  for (let i = 0; i < 26; i++) {
    const share = i / 25;
    const wide = 0.15 * (1 - share * 0.2);
    spray(
      x + (luck() - 0.5) * wide,
      0.55 + share * (low - 0.6),
      0.035 + luck() * 0.07,
      pickFloat(luck, 0.34, 0.5),
      (luck() - 0.5) * 0.3
    );
  }
  for (let i = 0; i < 6 && jetty > 0.05; i++)
    spray(x + (luck() - 0.4) * 0.3 * way, height - 0.06 - luck() * 0.12, 0.06 + (i / 5) * jetty, 0.42, 0.7);
  for (let i = 0; i < 20; i++) {
    const share = i / 19;
    const reach = 0.42 * (1 - share) ** 0.6;
    spray(
      x + (luck() * reach - 0.06) * way,
      height - 0.05 + share * 1.75,
      jetty + 0.13 + luck() * 0.06,
      pickFloat(luck, 0.3, 0.48),
      (luck() - 0.5) * 0.4
    );
  }
}
