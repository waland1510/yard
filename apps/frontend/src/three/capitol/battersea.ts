import * as THREE from 'three';
import { dyeChimneys, dyeRiver } from '../stagecraft/battersea-river';
import type { Point } from '../street-kit';
import type { Restyle } from '../world-set';
import { banner, broadcastPicture, capitolArt, lampCarriage, noticePicture, SOOT, screen } from './pieces';
import { flames, hovercraft, searchlights } from './sky';

const FRONT = 43;
const WALL = -42.5;
const [AMBER, EMBER] = [0xffb84a, 0xff5a3a];
const STACKS = [
  [-14, -43],
  [-14, -63],
  [14, -63],
  [14, -43],
] as const;
const LAMPS: readonly Point[] = [
  [-19.16, 11.2, -46],
  [19.16, 11.2, -46],
  [-33, 1.1, -42.6],
  [33, 1.1, -42.6],
];

export const battersea: Restyle = {
  without: ['turbine-projection', 'power-spotlights', 'station-name'],
  atlas: [2048, 512],
  add: ({ kit, atlas, group, london, onTick }) => {
    const show = atlas.cell(
      'plant-broadcast',
      760,
      400,
      broadcastPicture('THE LIGHTS STAY ON', 'BY ORDER OF THE CAPITOL')
    );
    const { banner: cloth } = capitolArt(atlas);
    const name = atlas.cell(
      'plant-name',
      1000,
      72,
      noticePicture('DISTRICT 5  ·  POWER FOR THE CAPITOL', { size: 0.6 })
    );
    kit.pane(name, 0, 2.95, WALL - 0.07, 19.4, 1.4);
    screen(kit, show, [0, 5.3, WALL + 0.12], [14.4, 7.6]);
    for (const x of [-6.8, 6.8])
      for (const y of [5.6, 12.6]) kit.rod('solid', SOOT, [x, y, WALL - 1.1], [x, y, WALL], 0.07);

    for (const side of [-1, 1]) {
      banner(kit, cloth, [side * 14, 14.6, -41.6], [3.6, 8.2], 0.48);
      banner(kit, cloth, [side * 14, 27.4, -41.95], [1.7, 3.9], 0.85);
      banner(kit, cloth, [side * 19.16, 9.9, -41.6], [2.9, 6.5], 0.42);
    }
    for (const lamp of LAMPS) lampCarriage(kit, lamp);

    dyeChimneys(london, [AMBER, EMBER, EMBER, AMBER]);
    dyeRiver(london, [AMBER, EMBER], [{ x: 0, y: 9.1, colour: 0xc8322a, strength: 1.1, tight: 0.16 }], {
      x: 0,
      y: 24,
      colour: 0xffd9a0,
      strength: 0.5,
      tight: 0.22,
    });

    const flare = flames(
      group,
      STACKS.map(([x, z]) => new THREE.Vector3(x, 29.8, z)),
      3.4
    );
    const sweep = searchlights(
      group,
      LAMPS.map(([x, y, z], i) => ({ at: [x, y + 0.94, z], reach: i < 2 ? 80 : 60, from: i * 1.3 }))
    );
    const patrol = hovercraft(group, [
      { centre: [0, 36, -50], radius: 38, speed: 9, from: 1.4 },
      { centre: [-10, 44, -70], radius: 30, speed: -7, from: 4, scale: 0.8 },
    ]);
    const station = london.getObjectByName('battersea-power-station');
    onTick((t) => {
      const size = station?.scale.x ?? 1;
      group.scale.setScalar(size);
      group.position.z = -FRONT * (1 - size);
      flare(t);
      sweep(t);
      patrol(t);
    });
  },
};
