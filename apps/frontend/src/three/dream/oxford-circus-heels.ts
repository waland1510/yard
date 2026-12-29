import * as THREE from 'three';
import { LID } from '../dream-lids';
import { DRUM, RING } from '../front-shapes';
import { makeRng } from '../rng';
import { raiseDisplays } from '../shop-window';
import { around } from '../stagecraft/oxford-circus-corner';
import { StreetKit, tinted } from '../street-kit';
import { LONG, stiletto } from './oxford-circus-stiletto';

const [CREAM, BLUSH, GOLD] = [0xfff3e6, 0xffd3e5, 0xf3c14e];
const LEATHERS = [0xf5408f, 0x3dbdab, 0xf6b93f, 0x9b7ae2, 0xff8064];
const BOXES = [0xff8fbe, 0xa8e6dc, 0xffe19a, 0xcdbcf5, 0xffb7a4];
/** The windows of the record shop that stands here in London; see oxford-shops.ts. */
const WINDOW = {
  width: 2.36,
  sill: 0.46,
  bays: [0.208, 0.325, 0.442],
  plinth: { x: 0.74, y: 0.76, z: -0.62 },
} as const;
const SHELVES = [0.62, 1.18, 1.74];

interface Pumps {
  plain: readonly THREE.BufferGeometry[];
  best: readonly THREE.BufferGeometry[];
}

function rack(kit: StreetKit) {
  const { width, sill } = WINDOW;
  for (const x of [-1, 0, 1]) kit.box('solid', GOLD, [x * (width / 2 - 0.05), sill, -1.43], [0.04, 2.36, 0.04]);
  for (const up of SHELVES) {
    kit.box('solid', CREAM, [0, sill + up - 0.035, -1.22], [width - 0.04, 0.035, 0.46]);
    kit.box('solid', GOLD, [0, sill + up - 0.045, -0.985], [width - 0.04, 0.05, 0.016]);
  }
}

function shoes(kit: StreetKit, { plain }: Pumps, bay: number) {
  const size = 0.41 / LONG;
  for (const [row, up] of SHELVES.entries())
    for (let i = 0; i < 5; i++) {
      const pump = plain[(i * 2 + row * 3 + bay) % plain.length];
      const yaw = (row + bay) % 2 ? 0.32 : Math.PI - 0.32;
      kit.shape(pump, 'solid', 0xffffff, [(i - 2) * 0.45, WINDOW.sill + up, -1.17], [size, size, size], [0, yaw, 0]);
    }
}

function boxes(kit: StreetKit, bay: number) {
  const luck = makeRng(640 + bay);
  for (let i = 0; i < 6; i++) {
    const high = 2 + Math.floor(luck() * 2);
    for (let k = 0; k < high; k++)
      kit.at((i - 2.5) * 0.375, WINDOW.sill + k * 0.155, -1.24, (luck() - 0.5) * 0.12, () => {
        const colour = BOXES[(i * 2 + k * 3 + bay) % BOXES.length];
        kit.box('solid', tinted(colour, 0.86), [0, 0, 0], [0.32, 0.11, 0.22]);
        kit.box('solid', colour, [0, 0.105, 0], [0.335, 0.045, 0.235]);
        kit.box('solid', CREAM, [0, 0.03, 0.112], [0.1, 0.05, 0.004]);
      });
  }
}

function favourites(kit: StreetKit, { best }: Pumps, bay: number) {
  const size = 0.52 / LONG;
  const { x, y, z } = WINDOW.plinth;
  for (const [i, side] of [-1, 1].entries()) {
    const pump = best[(bay * 2 + i) % best.length];
    kit.box('solid', CREAM, [side * x, y, z], [0.64, 0.03, 0.44]);
    for (const [dx, dz, turn] of [
      [0.03, -0.09, 0.3],
      [-0.03, 0.09, 0.52],
    ])
      kit.shape(
        pump,
        'solid',
        0xffffff,
        [side * x + dx * side, y + 0.03, z + dz],
        [size, size, size],
        [0, side < 0 ? Math.PI - turn : turn, 0]
      );
  }
  kit.shape(DRUM, 'solid', BLUSH, [0, WINDOW.sill, -0.46], [0.25, 0.5, 0.25]);
  kit.shape(LID, 'solid', CREAM, [0, WINDOW.sill + 0.5, -0.46], [0.25, 0.25, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(RING, 'solid', GOLD, [0, WINDOW.sill + 0.5, -0.46], [0.25, 0.25, 0.3], [-Math.PI / 2, 0, 0]);
  kit.shape(
    best[(bay * 2 + 3) % best.length],
    'solid',
    0xffffff,
    [0, WINDOW.sill + 0.51, -0.46],
    [size, size, size],
    [0, 0.7, 0]
  );
}

export function heelWindows(group: THREE.Group) {
  const kit = new StreetKit(true);
  const cut = { bow: false, sparkle: 0.16 };
  const pumps: Pumps = {
    plain: LEATHERS.map((leather) => stiletto({ leather, steps: 8, around: 6, ...cut })),
    best: LEATHERS.map((leather) => stiletto({ leather, steps: 12, around: 8, bow: true, sparkle: 0.3 })),
  };
  for (const [bay, at] of WINDOW.bays.entries())
    around(kit, (-at * Math.PI) / 2, 0.02, () => {
      rack(kit);
      boxes(kit, bay);
      shoes(kit, pumps, bay);
      favourites(kit, pumps, bay);
    });
  for (const pump of [...pumps.plain, ...pumps.best]) pump.dispose();
  raiseDisplays(kit, new THREE.Color(1.15, 1, 0.9), group);
}
