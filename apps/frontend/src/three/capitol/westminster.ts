import * as THREE from 'three';
import { cutAway } from '../stagecraft/bank-reshape';
import type { Painter } from '../street-atlas';
import type { Point } from '../street-kit';
import { CLOCK_DEPTH, CLOCK_X } from '../westminster-clock';
import type { Restyle } from '../world-set';
import { bannerPicture, emblem } from './emblem';
import { banner, brazier, broadcastPicture, lampCarriage, screen, standard } from './pieces';
import { flames, hovercraft, searchlights } from './sky';

const QUAY = 0.075;
const TERRACE = 1.56;
const TOWER_FOOT = -2.46;
const TOWER_TURN = 0.235;
const SHAFT = 2.52;
const UNION_FLAG = new THREE.Box3(new THREE.Vector3(-35, 30.6, -49.5), new THREE.Vector3(-30.5, 33.2, -45.5));

const ensign: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#a3231f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  emblem(ctx, w / 2, h / 2, h * 0.33);
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, w, h);
};

const RIVER_TOWERS: readonly (readonly [x: number, top: number, width: number, drop: number])[] = [
  [-34, 21.2, 3, 8.4],
  [-23, 14, 2.2, 6.2],
  [-7.7, 14, 2.2, 6.2],
  [13.4, 14, 2.2, 6.2],
];
const RIVER_FRONT = [-28.5, -1.5, 1.5];
const TERRACE_FIRES = [-27.4, -18.2, -12.6, -2.8, 2.2];
const QUAY_FIRES = [-10.2, 4.3];
const QUAY_LIGHTS: readonly Point[] = [
  [-24.6, QUAY, -12.9],
  [20.2, QUAY, -12.9],
];
const ROOF_LIGHTS: readonly Point[] = [
  [-23, 15.2, -46],
  [-7.7, 15.2, -46],
];

export const westminster: Restyle = {
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, onTick }) {
    cutAway(london, UNION_FLAG);
    yield;
    const drape = atlas.cell('justice-drape', 150, 420, bannerPicture());
    const address = atlas.cell(
      'justice-broadcast',
      480,
      270,
      broadcastPicture('JUSTICE BUILDING', 'THE PRESIDENT SPEAKS AT NOON')
    );
    const pennon = atlas.cell('justice-pennon', 96, 208, bannerPicture());
    const flag = atlas.cell('justice-ensign', 180, 100, ensign);

    kit.at(CLOCK_X, TOWER_FOOT, -CLOCK_DEPTH, TOWER_TURN, () => {
      for (const face of [0, -Math.PI / 2])
        kit.at(0, 0, 0, face, () => banner(kit, drape, [0, 16.9, SHAFT + 0.5], [3.2, 9], 0.5));
    });
    for (const [x, top, width, drop] of RIVER_TOWERS) banner(kit, drape, [x, top, -43.05], [width, drop], 0.67);
    for (const x of RIVER_FRONT) banner(kit, drape, [x, 10.6, -45.7], [2, 5.6], 0.82);
    kit.at(-34, 30.6, -47.5, 0.35, () =>
      kit.sheet('cloth', 0xffffff, [0.1, 0, 0], [3.6, 0, 0], [0, 2, 0], 0xffffff, flag)
    );
    screen(kit, address, [-15.35, 4.6, -45.5], [9.6, 5.4]);

    const fires = [
      ...TERRACE_FIRES.map((x) => brazier(kit, [x, TERRACE, -42.2], 2.2)),
      ...QUAY_FIRES.map((x) => brazier(kit, [x, QUAY, -12.2], 1.7)),
    ];
    onTick(flames(group, fires, 2));

    for (const x of [-22.3, -13.3]) standard(kit, pennon, [x, QUAY, -13.5]);
    for (const x of [13.3, 22.3]) standard(kit, pennon, [x, QUAY, -13.5], 6, Math.PI);

    for (const spot of QUAY_LIGHTS) lampCarriage(kit, spot);
    onTick(
      searchlights(group, [
        ...QUAY_LIGHTS.map(([x, y, z], i) => ({ at: [x, y + 0.95, z] as const, reach: 60, from: i * 2.4 })),
        ...ROOF_LIGHTS.map((at, i) => ({ at, reach: 80, speed: 0.17, from: 1.2 + i * 1.9 })),
      ])
    );
    onTick(
      hovercraft(group, [
        { centre: [-6, 27, -30], radius: 22, speed: 7, from: 1.2 },
        { centre: [-22, 36, -74], radius: 30, speed: -6, from: 3.4, scale: 1.3 },
      ])
    );
  },
};
