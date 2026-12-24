import type * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { lathed } from '../lathe';
import { flock } from '../stagecraft/camden-market-tools';
import type { StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const GROUND = 0.066;
const HOP = 0.62;

/** Two pale eyes over the rim of the pot, two root-feet under it, and one large flower for a hat. */
function pottedOne(kit: StreetKit, petals: readonly number[], count: number, sides: number) {
  const clay = lathed(
    [
      [0.15, 0],
      [0.23, 0.3],
      [0.265, 0.31],
      [0.265, 0.39],
      [0.23, 0.39],
      [0.21, 0.34],
      [0, 0.34],
    ],
    sides
  );
  kit.shape(clay, 'solid', 0xb8683c, [0, 0.07, 0], [1, 1, 1]);
  clay.dispose();
  for (const side of [-1, 1]) {
    kit.ball('solid', 0x7a5a34, [side * 0.1, 0.035, 0.07], [0.07, 0.045, 0.12]);
    kit.ball('solid', 0xfff6e2, [side * 0.075, 0.25, 0.215], [0.052, 0.06, 0.03]);
    kit.ball('solid', 0x1c1410, [side * 0.07, 0.245, 0.243], [0.022, 0.028, 0.012]);
  }
  kit.rod('solid', 0x4f8a3c, [0, 0.4, 0], [0.03, 0.78, 0.03], 0.025);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    kit.ball(
      'solid',
      i % 2 ? 0x3f7a38 : 0x5a9a44,
      [Math.cos(angle) * 0.15, 0.5 + (i % 3) * 0.05, Math.sin(angle) * 0.15],
      [0.13, 0.03, 0.08]
    );
  }
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    kit.ball(
      'solid',
      petals[i % petals.length],
      [0.03 + Math.cos(angle) * 0.13, 0.84 + Math.sin(angle) * 0.13, 0.06],
      [0.085, 0.085, 0.035]
    );
  }
  kit.ball('solid', 0xf2c23c, [0.03, 0.84, 0.09], [0.075, 0.075, 0.045]);
}

/** They cross the square one behind another, stop when somebody looks, and carry on. */
export function restlessPots({ group, fine, onTick }: Stage) {
  const kinds = fine
    ? [
        { name: 'restless-peonies', petals: [0xff7a9c, 0xe84a78], petal: 9, count: 3 },
        { name: 'restless-irises', petals: [0x9a7cff, 0xc8b4ff], petal: 7, count: 3 },
      ]
    : [{ name: 'restless-peonies', petals: [0xff7a9c, 0xe84a78], petal: 6, count: 5 }];
  const flocks = kinds.map(({ name, petals, petal, count }) =>
    flock(group, name, count, (kit) => pottedOne(kit, petals, petal, fine ? 16 : 8))
  );
  const step = (each: THREE.Object3D, i: number, t: number) => {
    const time = t / HOP;
    const beat = Math.floor(time) + smooth(0.25, 0.9, time % 1);
    const walked = Math.floor(beat / 8) * 5 + Math.min(5, beat % 8);
    const walking = Math.floor(time) % 8 < 5;
    const a = (walked * 0.36 - i * 0.98) / 2.05;
    const lift = walking ? Math.sin(Math.PI * smooth(0.25, 0.9, time % 1)) : 0;
    each.position.set(6.35 + Math.cos(a) * 2.2, GROUND + 0.1 * lift, -9.05 + Math.sin(a) * 0.5);
    const along = Math.atan2(-Math.sin(a) * 2.25, Math.cos(a) * 0.5);
    const look = walking ? 0 : 1;
    each.rotation.set(
      0.12 * lift,
      along * (1 - look * 0.75),
      (Math.floor(time) % 2 ? 0.14 : -0.14) * (walking ? lift : 0)
    );
    each.scale.set(1, 1 - 0.1 * (walking ? 1 - lift : 0), 1);
    each.scale.multiplyScalar(0.9 + ((i * 7) % 5) * 0.06);
  };
  onTick((t) => {
    let first = 0;
    kinds.forEach(({ count }, k) => {
      const from = first;
      flocks[k].pose((each, i) => step(each, fine ? i * kinds.length + k : from + i, t));
      first += count;
    });
  });
}
