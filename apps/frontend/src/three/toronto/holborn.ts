import type * as THREE from 'three';
import { type Bystander, bystanders } from '../bystanders';
import { treeInStreet } from '../foliage';
import { LAMPS } from '../holborn-night';
import { makeRng } from '../rng';
import { tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { cow, cowFence, GAP } from './holborn-cows';
import { carvedName, osgoodeHall, sash } from './holborn-hall';
import { condo, condoPicture, DARK, postedSign } from './pieces';
import { rocco } from './rocco';
import { notice } from './signs';
import { raze } from './tower-hill-raze';

const [GROUND, FENCE, WALL] = [0.06, -9.5, -28];
const KEPT = /court-leaves|mist|reflections/;
const OLD_RAILS = -8.58;
const MAPLE = [0xd9482b, 0xe9762b, 0xf0a63a, 0xc7352f];

const court = ({ x, y, z }: THREE.Vector3, name: string) =>
  y > 0.1 &&
  !KEPT.test(name) &&
  (Math.abs(z - OLD_RAILS) < 0.012 ||
    !LAMPS.some((lamp) => Math.abs(Math.abs(x) - lamp.x) < 0.8 && Math.abs(z + lamp.y) < 0.75));

const GOWN = { cut: 'robe', coat: 0x17161a, trim: 0xffffff, hat: undefined, scarf: 0xffffff } as const;
const COUNSEL: readonly Bystander[] = [
  { at: [6.1, -15.6], yaw: 1.2, act: 'chat', wears: GOWN },
  { at: [7.1, -15.4], yaw: -1.3, act: 'chat', woman: true, wears: GOWN },
  { at: [-6.6, -16], yaw: 0.4, wears: GOWN },
];

export const holborn: Restyle = {
  atlas: [1024, 512],
  without: [
    'court-name',
    'court-clock',
    'clock-second-hand',
    'night-watchman',
    'chimney-smoke',
    'grove-wood',
    'grove-leaves',
  ],
  *add({ kit, atlas, group, london, fine, quality, onTick }) {
    raze(london, court);
    const windows = [atlas.cell('lit', 90, 200, sash(true)), atlas.cell('dark', 90, 200, sash(false))] as const;
    const name = atlas.cell('osgoode', 760, 64, carvedName);
    const towers = atlas.cell('condo', 128, 240, condoPicture);
    const board = atlas.cell(
      'no-cows',
      300,
      180,
      notice({ lines: ['NO COWS', 'SINCE 1867'], field: '#17402c', ink: '#fff3cf' })
    );
    const trees = makeRng(1867);
    yield;
    osgoodeHall(kit, WALL, windows, name);
    for (const side of [-1, 1]) {
      const [near, far] = [2.5, 30];
      kit.floor(
        'grass',
        0x5f8a48,
        side < 0 ? -far : near,
        WALL + 4.5,
        side < 0 ? -near : far,
        FENCE - 0.1,
        GROUND + 0.05
      );
      for (const [x, z, height] of [
        [12.6, -18.5, 8.5],
        [19, -14.5, 7.5],
      ])
        treeInStreet(kit, trees, { species: 'plane', height, colours: MAPLE, detail: fine ? 0.6 : 0.3 }, [
          side * x,
          GROUND,
          z,
        ]);
      yield;
    }
    cowFence(kit, FENCE, 26);
    cow(kit, [0.05, GROUND, FENCE - 0.25], { size: 1.12, yaw: Math.PI - 0.75, look: -1.55 });
    cow(kit, [3.9, GROUND, -14.2], { size: 1.2, yaw: -0.55, look: 0.25, counsel: true });
    postedSign(kit, board, [-3.45, GROUND, FENCE + 0.34], [2.3, 1.38], 1.05);
    rocco(kit, [GAP, GROUND + 2.3, FENCE], { size: 0.85, yaw: -0.2 });
    kit.box('solid', DARK, [GAP, GROUND + 2.93, FENCE + 0.02], [0.26, 0.09, 0.26]);
    const skyline = [
      [-22, 29, 8],
      [-10.5, 38, 6.6],
      [11, 34, 7],
      [21, 26, 8],
      [31, 32, 7],
    ];
    for (const [x, h, w] of fine ? skyline : skyline.slice(0, 4))
      condo(kit, towers, [x, 0, -46], [w, h, w], tinted(0xffffff, 0.7));
    yield;
    onTick(bystanders(group, { seed: 1867, quality, wardrobe: 'toronto', ground: GROUND, people: COUNSEL }));
  },
};
