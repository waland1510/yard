import { type CarvedFront, carvedFront } from './carved-front';
import { gableEnd } from './gable-end';
import { chimneyStack } from './set-fronts';
import type { StreetKit } from './street-kit';

type Rng = () => number;

const BRICK = 0x7d4a3f;
const STONE = 0xb5aa92;
const STOCK = [0x8a7458, 0x7c5a48, 0x86664c, 0x6f5447];
const TALL = 2.4;
const PIERS = 3.4;

const GARDEN_WALLS = [
  [16.4, -28.4, 16.4, -44.1],
  [16.4, -44.1, 6.4, -44.1],
] as const;
export const YARD_WALLS = [
  [15.1, -28.4, 28.4, -28.4],
  [28.4, -28.4, 28.4, -17.4],
] as const;

const TERRACE = { side: 31, back: -61, width: 9 } as const;
const ROOF = { deep: 7, eaves: 9.2, rise: 2.4, set: 0.3 } as const;

function gardenWall(kit: StreetKit, [x0, z0, x1, z1]: readonly [number, number, number, number]) {
  const long = Math.hypot(x1 - x0, z1 - z0);
  kit.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0), () => {
    kit.box('wall', BRICK, [0, 0, 0], [long, TALL, 0.34]);
    kit.box('trim', 0x6d665a, [0, 0, 0], [long, 0.3, 0.44]);
    kit.box('trim', STONE, [0, TALL, 0], [long, 0.13, 0.5]);
    const count = Math.max(1, Math.round(long / PIERS));
    for (let i = 0; i <= count; i++) {
      const x = (i / count - 0.5) * long;
      kit.box('wall', BRICK, [x, 0, 0], [0.54, TALL + 0.28, 0.54]);
      kit.box('trim', STONE, [x, TALL + 0.28, 0], [0.7, 0.16, 0.7]);
    }
  });
}

function terraceHouse(kit: StreetKit, width: number, rng: Rng) {
  const panes = [2, 4] as const;
  const front: CarvedFront = {
    width,
    storeys: [
      { height: 3.3, columns: 3, opening: { width: 1.2, height: 1.9, sill: 0.8, panes } },
      { height: 3.1, columns: 3, opening: { width: 1.2, height: 1.9, sill: 0.6, panes } },
      { height: 2.8, columns: 3, opening: { width: 1.2, height: 1.4, sill: 0.6, panes } },
    ],
    wall: STOCK[Math.floor(rng() * STOCK.length)],
    trim: STONE,
    frame: 0xe3d9c6,
    home: 0.4,
    cornice: 'plain',
    near: false,
  };
  const { deep, eaves, rise, set } = ROOF;
  carvedFront(kit, front, rng);
  kit.sheet('trim', 0x2b3440, [-width / 2, eaves, -set], [width, 0, 0], [0, rise, set - deep / 2], 0x37424f);
  chimneyStack(kit, front.wall, [width / 2, eaves + rise - 0.7, -deep / 2], 4);
  kit.post('iron', 0x15161a, [width / 2 - 0.4, 0, 0.1], 0.06, eaves - 0.6);
}

function terrace(kit: StreetKit, houses: number, rng: Rng) {
  const { width } = TERRACE;
  for (let i = 0; i < houses; i++) kit.at((i - (houses - 1) / 2) * width, 0, 0, 0, () => terraceHouse(kit, width, rng));
  for (const end of [-1, 1])
    kit.at((end * houses * width) / 2, 0, -ROOF.deep / 2, (end * Math.PI) / 2, () =>
      gableEnd(kit, { ...ROOF, wall: STOCK[1], trim: STONE })
    );
}

export function gardens(kit: StreetKit, rng: Rng): void {
  const { side: x, back } = TERRACE;
  for (const side of [-1, 1]) {
    for (const [x0, z0, x1, z1] of [...GARDEN_WALLS, ...YARD_WALLS]) gardenWall(kit, [side * x0, z0, side * x1, z1]);
    kit.at(side * x, 0, -43.5, (-side * Math.PI) / 2, () => terrace(kit, 3, rng));
  }
  kit.at(0, 0, back, 0, () => terrace(kit, 7, rng));
}
