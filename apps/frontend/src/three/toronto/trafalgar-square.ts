import { clearOut } from '../stagecraft/camden-market-tools';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { hangBlinds, type Parked, park } from './parked';
import { barricade, CONCRETE, postedSign, streetcar } from './pieces';
import { rocco } from './rocco';
import { lamplit, ledBoard, roadworks } from './signs';
import { cityHall, officePicture } from './trafalgar-square-hall';
import { bigLetters, letterAt, reflections } from './trafalgar-square-letters';
import { saloon } from './vehicle-art-riders';

const WATER = 0x12384e;
const POOL = { half: 19, near: -11.6, far: -20.2, rim: 0.42 };
const ON_THE_PAVING = 2.3;
const LOST: Parked = { kind: 'streetcar', at: [17, 0.05, -25.6], yaw: -0.95 };
const WORD = { at: [-14.4, 0.5, -21.8], wide: 2.45, tall: 3.5, gap: 0.42 } as const;

function pool(kit: StreetKit) {
  const { half, near, far, rim } = POOL;
  const middle = (near + far) / 2;
  kit.floor('glow', WATER, -half, far, half, near, 0.3);
  for (const z of [near, far]) kit.box('trim', CONCRETE, [0, 0.05, z], [half * 2 + 0.9, rim, 0.5]);
  for (const side of [-1, 1]) kit.box('trim', CONCRETE, [side * half, 0.05, middle], [0.5, rim, near - far]);
}

/** Thin concrete arches from one side of the pool to the other, lit from below. */
function arches(kit: StreetKit) {
  const steps = kit.fine ? 22 : 12;
  const high = (t: number) => 4.3 * (1 - (2 * t - 1) ** 2);
  for (const z of [-12.4, -17.4])
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i / steps, (i + 1) / steps];
      const [ax, bx] = [(a - 0.5) * 52, (b - 0.5) * 52];
      const [ay, by] = [high(a), high(b)];
      const tilt = Math.atan2(by - ay, bx - ax);
      const spot = [(ax + bx) / 2, (ay + by) / 2 + 0.05, z] as const;
      const long = Math.hypot(bx - ax, by - ay) + 0.08;
      kit.slab('trim', 0xe4e0d6, spot, [long, 0.2, 0.36], [0, 0, tilt]);
      kit.slab('glow', lit(0xffdca8, 1.1), [spot[0], spot[1] - 0.12, z], [long, 0.04, 0.24], [0, 0, tilt]);
    }
}

export const trafalgarSquare: Restyle = {
  without: ['trafalgar-fountain', 'landseer-lions'],
  *add({ kit, atlas, london, fine, group }) {
    clearOut(london, (x, y, z) => {
      const column = Math.abs(x) < 7.2 && z < -13 && z > -37 && y > 0.12;
      return column || (z < -44.2 && y > 2.68);
    });
    yield;
    cityHall(kit, atlas.cell('offices', 128, 244, officePicture));
    const blind = atlas.cell('blind', 256, 48, ledBoard(['TORONTO?']));
    const closed = atlas.cell('closed', 300, 180, lamplit(roadworks('TORONTO', 'IS CLOSED', 'THIS WEEKEND')));

    london.getObjectByName('resting-pigeons')?.position.setZ(ON_THE_PAVING);
    pool(kit);
    arches(kit);
    kit.box('trim', CONCRETE, [-4.6, 0.05, WORD.at[2]], [21.4, 0.45, 1.6]);
    bigLetters(kit, 'TORONTO', WORD);
    reflections(kit, 7, WORD, WATER, [0.31, -14.2, POOL.far + 0.25]);
    rocco(kit, [letterAt(WORD, 3), 1.2, WORD.at[2] + 0.1], { size: 1.75 });

    if (fine) {
      yield* park(group, [LOST]);
      hangBlinds(kit, blind, LOST);
    } else streetcar(kit, LOST.at, LOST.yaw, { blind, aboard: atlas.cell('saloon', 380, 50, saloon) }, 11);
    barricade(kit, [3.95, 0.06, -10], 2.1, -0.2);
    postedSign(kit, closed, [3.95, 0.06, -10.3], [2.2, 1.32], 1.35, -0.2);
  },
};
