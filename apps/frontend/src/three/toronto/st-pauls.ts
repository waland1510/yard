import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { balloons, CONCRETE, cnTower, DARK, greenBin, raccoon, STEEL, screen } from './pieces';
import { ledBoard, shopBoard } from './signs';
import { raze } from './tower-hill-raze';

const CENTRE = { x: -2, z: -34 };
const [RADIUS, WALL, RISE] = [16.4, 6.6, 11.6];
const BLUE = 0x2f6fc4;
const SHELL = 0xf6f7f4;
const GORE = 0.13 * Math.PI;
const SIDES = [-1, 1] as const;
const roofing = new THREE.SphereGeometry(1, 3, 9, 0, GORE, 0, Math.PI / 2);

/** Runs of roof that slide under one another: where each starts, how many gores it has, and its size. */
const PANELS = [
  [0.97 * Math.PI, 10, 1],
  [0.22 * Math.PI, 1, 0.965],
  [0.31 * Math.PI, 1, 0.93],
] as const;

const ribbed: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c3cad0';
  for (let i = 0; i < 4; i++) ctx.fillRect((i / 4) * w, 0, w * 0.035, h);
  ctx.fillStyle = '#dfe3e6';
  for (let i = 1; i < 10; i++) ctx.fillRect(0, (i / 10) * h, w, 2);
};

function roof(kit: StreetKit, skin: UvRect) {
  for (const [from, gores, size] of PANELS) {
    const [r, rise] = [RADIUS * size, RISE * size];
    for (let i = 0; i < gores; i++)
      kit.shape(roofing, 'cloth', SHELL, [0, WALL + 0.5, 0], [r, rise, r], [0, from + i * GORE, 0], skin);
    for (const phi of [from, from + gores * GORE]) {
      const at = (step: number): Point => {
        const tilt = (step / 10) * (Math.PI / 2);
        const out = Math.sin(tilt) * r;
        return [-Math.cos(phi) * out, WALL + 0.5 + Math.cos(tilt) * rise, Math.sin(phi) * out];
      };
      for (let step = 0; step < 10; step++) kit.rod('solid', 0xdde2e6, at(step), at(step + 1), 0.32);
    }
  }
}

function bowl(kit: StreetKit) {
  const facets = 36;
  const turn = (Math.PI * 2) / facets;
  const wide = 2 * RADIUS * Math.tan(turn / 2);
  for (let i = -11; i <= 11; i++)
    kit.at(0, 0, 0, i * turn, () => {
      const door = Math.abs(i) < 6;
      kit.box('solid', tinted(CONCRETE, 0.96), [0, 0, RADIUS], [wide, WALL, 0.3]);
      kit.box('solid', tinted(CONCRETE, 1.1), [wide / 2, 0, RADIUS + 0.3], [0.5, WALL, 0.9]);
      kit.sheet(
        'glow',
        lit(0xffd9a0, door ? 1.05 : 0.6),
        [-wide * 0.34, door ? 0.1 : 1.4, RADIUS + 0.17],
        [wide * 0.68, 0, 0],
        [0, door ? 2.3 : 1, 0]
      );
      kit.sheet('solid', 0x35506a, [-wide * 0.36, 3.1, RADIUS + 0.17], [wide * 0.72, 0, 0], [0, 0.5, 0]);
      if (door && kit.fine) kit.box('solid', DARK, [0, 0.1, RADIUS + 0.18], [0.09, 2.3, 0.06]);
    });
  for (const [y, h, out] of [
    [2.55, 0.3, 1.5],
    [WALL - 0.1, 0.9, 1.05],
  ])
    kit.shape(DRUM, 'solid', y > 3 ? SHELL : BLUE, [0, y, 0], [RADIUS + out, h, RADIUS + out]);
  kit.shape(DRUM, 'solid', SHELL, [0, WALL + 0.8, 0], [RADIUS + 1.05, 0.01, RADIUS + 1.05]);
}

function foamFinger(kit: StreetKit, [x, y, z]: Point) {
  kit.at(x, y, z, 0, () => {
    kit.box('solid', BLUE, [0, 0, 0], [0.72, 0.7, 0.2], tinted(BLUE, 1.4));
    kit.box('solid', BLUE, [-0.16, 0.7, 0], [0.26, 0.86, 0.2], tinted(BLUE, 1.4));
    kit.ball('solid', BLUE, [-0.16, 1.56, 0], [0.13, 0.13, 0.1]);
    kit.slab('solid', BLUE, [0.4, 0.58, 0], [0.2, 0.42, 0.2], [0, 0, -0.55]);
    for (const at of [-0.1, 0.06, 0.22]) kit.box('solid', tinted(BLUE, 0.6), [at, 0.5, 0.105], [0.03, 0.2, 0.01]);
    kit.box('solid', 0xffffff, [0, 0.1, 0.105], [0.1, 0.34, 0.01]);
  });
}

export const stPauls: Restyle = {
  without: ['cathedral-pigeons', 'pigeon-wings'],
  atlas: [1024, 512],
  add: ({ kit, atlas, group, london, quality, onTick }) => {
    raze(london, ({ y, z }) => y > 0.12 && z > -58);
    const skin = atlas.cell('roofing', 96, 160, ribbed);
    const name = atlas.cell('skydome', 560, 96, shopBoard('THE SKYDOME', '#2a5fa8', '#ffffff', 0.7));
    const delays = atlas.cell('delays', 400, 200, ledBoard(['RAIN DELAY', 'ROOF DELAY', 'GAME DELAY']));

    kit.at(CENTRE.x, 0, CENTRE.z, 0, () => {
      bowl(kit);
      roof(kit, skin);
      for (const x of [2.4, 10.4]) kit.box('solid', STEEL, [x, WALL, 7.4], [0.4, 4.6, 0.4]);
      screen(kit, delays, [6.2, WALL + 4.3, 7.8], [10.6, 5.3]);
      kit.slab('solid', DARK, [0, 4.6, RADIUS + 1.2], [11.7, 1.9, 0.14]);
      kit.pane(name, 0, 3.7, RADIUS + 1.29, 11.5, 1.8);
      for (const way of SIDES) kit.rod('solid', STEEL, [way * 5, 4.6, RADIUS], [way * 5, 4.6, RADIUS + 1.2], 0.1);
    });
    cnTower(kit, [13, 0, -51], 56);

    raccoon(kit, [-3.1, 0.06, -11.4], { size: 1.5, yaw: 0.15 });
    foamFinger(kit, [-2.55, 0.7, -11.3]);
    greenBin(kit, [4.7, 0.06, -12.9], { open: true, yaw: -0.3 });
    raccoon(kit, [4.7, 0.42, -12.9], { pose: 'peeking', size: 1.1, yaw: -0.3 });
    balloons(kit, [-3.9, 0.06, -11.5], [BLUE, 0xffffff, BLUE], 2.4);
    onTick(
      bystanders(group, {
        seed: 416,
        quality,
        wardrobe: 'toronto',
        ground: 0.06,
        people: [
          { at: [3.1, -12.2], yaw: 1.9, act: 'queue' },
          { at: [2.1, -12.5], yaw: 1.7, act: 'queue', woman: true },
          { at: [1.1, -12.8], yaw: 1.8, act: 'queue' },
          { at: [-6, -14.6], yaw: 2.6, act: 'chat', woman: true },
          { at: [-5, -15], yaw: -1.2, act: 'chat' },
        ],
      })
    );
  },
};
