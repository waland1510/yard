import { craft } from '../stagecraft/tower-bridge-craft';
import { prune } from '../stagecraft/tower-bridge-skyline';
import type { StreetKit } from '../street-kit';
import { BRIDGE_DEPTH } from '../tower-bridge-ships';
import { TOWER_CENTER } from '../tower-bridge-structure';
import type { Restyle } from '../world-set';
import { bannerPicture } from './emblem';
import {
  barrier,
  CRIMSON,
  capitolArt,
  GILT,
  mastScreen,
  noticePicture,
  STEEL,
  scoresPicture,
  screen,
  sentryBox,
  torch,
} from './pieces';
import { flames, hovercraft, searchlights } from './sky';
import { gangway, hoverLiner, landingPad } from './tower-bridge-craft';

const QUAY = 0.07;
const PAD = { x: -3, z: -22.6, radius: 3.4 };
const OUTER_PAD = { x: 17, z: -30, radius: 3 };
const LANE = [-4.3, -1.7];
const LAUNCH_SCALE = [0.84, 0.83, 1.28];

const cityFlag = (x: number, y: number, z: number) =>
  y > 32.3 && y < 33.2 && Math.abs(Math.abs(x) - 11.6) < 2.4 && z < -50 && z > -54;

function pennants(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      kit.slab(
        'trim',
        i % 2 ? GILT : CRIMSON,
        [side * TOWER_CENTER + 0.42 + i * 0.72, 32.95 - i * 0.05, -BRIDGE_DEPTH + Math.sin(i * 1.3) * 0.12],
        [0.74, 0.94 - i * 0.2, 0.05],
        [0, Math.sin(i * 1.3 + 0.8) * 0.18, -0.06]
      );
  }
}

function cargo(kit: StreetKit, x: number, z: number) {
  kit.box('solid', STEEL, [x, QUAY, z], [1.1, 0.9, 0.9], 0xa9b6c0);
  kit.box('solid', 0x5a6247, [x + 1.2, QUAY, z + 0.2], [0.9, 0.7, 0.8], 0x69724f);
  kit.box('solid', 0x5a6247, [x + 0.1, QUAY + 0.9, z], [0.8, 0.6, 0.7], 0x69724f);
  kit.box('solid', CRIMSON, [x, QUAY + 0.4, z + 0.455], [1.1, 0.12, 0.01]);
}

export const towerBridge: Restyle = {
  atlas: [1024, 512],
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    prune(london, cityFlag);
    pennants(kit);

    const { seal } = capitolArt(atlas);
    const long = atlas.cell('tower-banner', 72, 288, bannerPicture());
    const departures = atlas.cell(
      'departures',
      256,
      160,
      scoresPicture(
        [
          ['THE ARENA', 1],
          ['DISTRICT TWO', 2],
          ['DISTRICT FOUR', 4],
          ['DISTRICT TWELVE', 12],
        ],
        'DEPARTURES  ·  PIER'
      )
    );

    const board = atlas.cell('river-gate', 768, 96, noticePicture('CAPITOL  RIVER  GATE', { size: 0.62 }));
    screen(kit, board, [0, 18.72, -BRIDGE_DEPTH + 2.95], [12.4, 1.55]);
    for (const side of [-1, 1]) {
      kit.at(side * TOWER_CENTER, 17.1, -BRIDGE_DEPTH + 3.5, 0, () => {
        kit.rod('solid', GILT, [-1.3, 0, 0], [1.3, 0, 0], 0.05);
        kit.sheet('cloth', 0xffffff, [-1.15, -9.2, 0], [2.3, 0, 0], [0, 9.2, 0], 0xffffff, long);
      });
    }

    landingPad(kit, seal, PAD.x, PAD.z, PAD.radius);
    landingPad(kit, seal, OUTER_PAD.x, OUTER_PAD.z, OUTER_PAD.radius);
    gangway(kit, PAD.x, -14.2, PAD.z + PAD.radius - 0.2);
    for (const x of LANE) barrier(kit, [x, QUAY, -11.4], 4.6, Math.PI / 2);
    onTick(
      flames(
        group,
        LANE.map((x) => torch(kit, [x, QUAY, -8.6]))
      )
    );
    sentryBox(kit, [5.4, QUAY, -11.8], -0.35);
    mastScreen(kit, departures, [9.6, QUAY, -12.7], [3.2, 2], 2.5, -0.5);
    cargo(kit, -10.4, -11.9);

    const liner = craft('hoverport-liner', fine, 0.1, hoverLiner, { roughness: 0.45, metalness: 0.35 });
    liner.scale.setScalar(1.2);
    const steamer = london.getObjectByName('thames-steamer');
    steamer?.clear();
    steamer?.add(liner);
    const shuttle = craft('hoverport-shuttle', fine, 0.1, hoverLiner, { roughness: 0.45, metalness: 0.35 });
    shuttle.scale.set(0.7 / LAUNCH_SCALE[0], 0.7 / LAUNCH_SCALE[1], 0.7 / LAUNCH_SCALE[2]);
    const launch = london.getObjectByName('river-launch');
    launch?.clear();
    launch?.add(shuttle);

    const fly = hovercraft(group, [
      { centre: [PAD.x, 4.4, PAD.z], radius: 0.05, speed: 0.0004, from: -Math.PI / 2 },
      { centre: [-TOWER_CENTER, 27.5, -BRIDGE_DEPTH], radius: 11, speed: 5.5 },
      { centre: [TOWER_CENTER, 24.6, -BRIDGE_DEPTH], radius: 12.5, speed: -5, from: 2 },
    ]);
    const sweep = searchlights(group, [
      { at: [-TOWER_CENTER, 5.7, -BRIDGE_DEPTH + 5.4], reach: 64, speed: 0.19 },
      { at: [TOWER_CENTER, 5.7, -BRIDGE_DEPTH + 5.4], reach: 64, speed: 0.23, from: 2.6 },
    ]);
    onTick((t) => {
      fly(t);
      sweep(t);
      liner.position.y = 7.6 + Math.sin(t * 0.6) * 0.25;
      shuttle.position.y = (4.6 + Math.sin(t * 0.7 + 2) * 0.2) / LAUNCH_SCALE[1];
    });
  },
};
