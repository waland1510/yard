import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { QUAY } from '../canal-lock';
import { LANDMARKS } from '../landmarks';
import { cutAway } from '../stagecraft/bank-reshape';
import type { StreetKit } from '../street-kit';
import { through } from '../street-limits';
import type { Restyle } from '../world-set';
import { oldRaccoon, weddings } from './mile-end-art';
import { cask, caskHeap, heartOfLamps, still } from './mile-end-yard';
import { FURRY, uprightRaccoon } from './piccadilly-circus-statue';
import { condo, condoPicture, postedSign } from './pieces';
import { lamplit, notice, shopBoard } from './signs';

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const CANAL = [box(-9.9, -3, -34.1, 9.9, 4.9, -10.4), box(-9.9, -3, -72, 9.9, 4.9, -40.2)];
const GAS = box(1.5, -2, -56, 16.9, 30, -40.2);
const PLAIN = [
  box(1.5, 4, -56, 18.3, 30, -39.2),
  box(-19.6, 1, -30.58, 19.6, 9, -30.4),
  box(-10.5, -1, -23, 10.5, 2, -17),
  box(-9.9, -1, -40.2, -6, 0.4, -34.1),
  box(6, -1, -40.2, 9.9, 0.4, -34.1),
];
const LOW = 0.15;
const BESIDE = 9.82;
const PAVERS = [0xb08a78, 0xa67c69];
const BRIDE = {
  weave: 'plain',
  cut: 'gown',
  coat: 0xfaf7f0,
  trim: 0xffffff,
  shoes: 0xf2eee4,
  hairstyle: 'bun',
} as const;
const GROOM = { weave: 'plain', cut: 'jacket', coat: 0x1b1f2a, shirt: 0xf5f3ee, legs: 0x1b1f2a } as const;
const BARE = { hat: undefined, bag: undefined, scarf: undefined, gloves: undefined };

/** The low tier's mooring lines, which `cutAway` cannot cut: their mesh has no index. */
function castOff(london: THREE.Group) {
  for (const part of london.children) {
    if (!(part instanceof THREE.Mesh) || part instanceof THREE.InstancedMesh || part.name) continue;
    const { geometry }: { geometry: THREE.BufferGeometry } = part;
    if (geometry.index) continue;
    geometry.computeBoundingBox();
    if (geometry.boundingBox && CANAL[0].containsBox(geometry.boundingBox)) part.visible = false;
  }
}

function yard(kit: StreetKit) {
  kit.ground('wall', PAVERS[0], [
    [BESIDE, LOW, -20.6],
    [-BESIDE, LOW, -20.6],
    [-BESIDE, LOW, -20],
    [0, LOW, -9.9],
    [BESIDE, LOW, -20],
  ]);
  kit.box('solid', 0xb9ab95, [0, 0, -20.85], [BESIDE * 2, QUAY - 0.2, 0.6]);
  kit.box('solid', 0xc9bba4, [0, 0, -21.3], [BESIDE * 2, QUAY, 0.5]);
  kit.floor('wall', PAVERS[1], -9.95, -72, 9.95, -21.3, QUAY);
}

export const mileEnd: Restyle = {
  staging: {
    limits: [
      ...(LANDMARKS['mile-end'].limits ?? []),
      { line: through(-23.7, -34, -34, -23.7), ground: () => QUAY },
      { line: through(-17, -26.6, -14.6, -29), only: 'high', ground: () => QUAY },
      { line: through(-26.6, -17, -29, -14.6), only: 'high', ground: () => QUAY },
    ],
  },
  without: ['towpath-mural', 'canal-water', 'towpath', 'narrowboat', 'canal-carriage', 'low-sun'],
  atlas: [1024, 1024],
  *add({ kit, atlas, group, london, fine, quality, onTick }) {
    const raccoon = atlas.cell('raccoon', 480, 300, oldRaccoon);
    yield;
    const murals = [raccoon, atlas.cell('weddings', 480, 300, weddings)];
    yield;
    const name = atlas.cell('name', 640, 92, shopBoard('THE DISTILLERY', '#1c2420', '#ffdf9a', 0.95));
    const casks = atlas.cell('casks', 340, 50, shopBoard('CASKS & BARRELS', '#1c2420', '#f2e2bd', 0.6));
    const makers = atlas.cell('makers', 340, 50, shopBoard('OLD RACCOON CO.', '#1c2420', '#f2e2bd', 0.6));
    const cobbles = atlas.cell(
      'cobbles',
      260,
      170,
      lamplit(notice({ lines: ['MIND THE', 'COBBLES'], field: '#f2c33c', ink: '#1d2a36' }), 0.6)
    );
    const glass = atlas.cell('condo', 128, 256, condoPicture);
    yield;

    for (const place of [...CANAL, GAS, ...(fine ? [] : PLAIN)]) cutAway(london, place);
    yield;
    castOff(london);
    yard(kit);
    for (const [i, side] of [-1, 1].entries()) {
      kit.pane(murals[i], side * 14.79, 1.35, fine ? -30.54 : -30.36, 9.2, 5.75);
    }
    kit.pane(name, 0, 5.3, fine ? -34.86 : -34.66, 9.8, 1.42);
    if (fine) {
      kit.pane(makers, -13.24, 15.42, -30.54, 6.5, 0.92);
      kit.pane(casks, 14.79, 11.95, -30.48, 6.5, 0.92);
    }
    condo(kit, glass, [13, 0, -74], [11, 43, 11], 0xffffff);
    condo(kit, glass, [-1.5, 0, -82], [10, 37, 10], 0xd6e4ea);

    still(kit, [-6.6, QUAY, -26.6], 1.15);
    caskHeap(kit, [6.8, QUAY, -26.8], fine ? 5 : 4, 1.25);
    for (const [x, z] of [
      [9, -23.2],
      [8, -22.6],
      [-8.9, -22.7],
    ])
      cask(kit, [x, QUAY, z], 1.1);
    heartOfLamps(kit, [0, 1, -19.6], 4);
    postedSign(kit, cobbles, [-3.6, LOW, -15.4], [2, 1.3], 0.95, 0.12);
    uprightRaccoon(kit, [1.35, LOW, -17], {
      size: 1.25,
      yaw: 0.05,
      coat: FURRY,
      paws: [
        [-0.24, 0.62, 0.14],
        [0.3, 0.98, 0.02],
      ],
    });

    onTick(
      bystanders(group, {
        seed: 11,
        quality,
        wardrobe: 'toronto',
        ground: LOW,
        people: [
          { at: [-0.4, -16.7], yaw: 0.25, woman: true, act: 'chat', wears: { ...BARE, ...BRIDE } },
          { at: [0.36, -16.7], yaw: -0.25, act: 'chat', wears: { ...BARE, ...GROOM } },
          { at: [2.5, -13.6], yaw: -2.45, act: 'wait', wears: { ...BARE, phone: true } },
          { at: [3.2, -19.2], yaw: -0.7, woman: true, act: 'queue', wears: { ...BARE, ...BRIDE } },
          { at: [3.95, -19.4], yaw: -0.7, act: 'queue', wears: { ...BARE, ...GROOM } },
          ...(fine
            ? ([
                { at: [4.95, -19.8], yaw: -0.9, woman: true, act: 'queue', wears: { ...BARE, ...BRIDE } },
                { at: [5.7, -20], yaw: -0.9, act: 'queue', wears: { ...BARE, ...GROOM } },
              ] as const)
            : []),
        ],
      })
    );
  },
};
