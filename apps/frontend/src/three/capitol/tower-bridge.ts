import { craft } from '../stagecraft/tower-bridge-craft';
import { prune } from '../stagecraft/tower-bridge-skyline';
import type { StreetKit } from '../street-kit';
import { BRIDGE_DEPTH } from '../tower-bridge-ships';
import { TOWER_CENTER } from '../tower-bridge-structure';
import type { Restyle } from '../world-set';
import { crate } from './arena-gear';
import { bannerPicture } from './emblem';
import {
  banner,
  barrier,
  CRIMSON,
  capitolArt,
  GILT,
  mastScreen,
  noticePicture,
  scoresPicture,
  screen,
  sentryBox,
  torch,
} from './pieces';
import { flames, hovercraft, searchlights } from './sky';
import { gangway, hoverLiner, landingPad } from './tower-bridge-craft';

const QUAY = 0.07;
const PAD = { x: 5.6, z: -22.4, radius: 3.3 };
/** Must pass between the river boat (x -4.4 to -0.4) and London's railing (from x 1.84). */
const GANGWAY = { x: 0.7, z: -14 };
const OUTER_PAD = { x: 17, z: -30, radius: 3 };
const LANE = [-0.62, 1.62];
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

export const towerBridge: Restyle = {
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, fine, onTick }) {
    prune(london, cityFlag);
    yield;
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
      banner(kit, long, [side * TOWER_CENTER, 17.1, -BRIDGE_DEPTH + 3.5], [2.3, 9.2], 0.4);
    }

    landingPad(kit, seal, PAD.x, PAD.z, PAD.radius);
    landingPad(kit, seal, OUTER_PAD.x, OUTER_PAD.z, OUTER_PAD.radius);
    const reach = Math.hypot(PAD.x - GANGWAY.x, PAD.z - GANGWAY.z);
    const landing = 1 - (PAD.radius - 0.15) / reach;
    const pier = [GANGWAY.x + (PAD.x - GANGWAY.x) * landing, GANGWAY.z + (PAD.z - GANGWAY.z) * landing] as const;
    gangway(kit, [GANGWAY.x, GANGWAY.z], pier, QUAY);
    for (const x of LANE) barrier(kit, [x, QUAY, -11.2], 3.9, Math.PI / 2);
    onTick(
      flames(
        group,
        LANE.map((x) => torch(kit, [x, QUAY, -8.6]))
      )
    );
    sentryBox(kit, [4.6, QUAY, -12.3], -0.35);
    mastScreen(kit, departures, [8.3, QUAY, -12.4], [3.2, 2], 3.1, -0.4);
    crate(kit, [-10.5, QUAY, -11.9], [1.1, 0.72, 0.8], 0x69724f, 0.06);
    crate(kit, [-9.35, QUAY, -11.7], [0.8, 0.6, 0.7], 0x8a6a44, -0.16);
    crate(kit, [-10.35, QUAY + 0.73, -11.9], [0.72, 0.5, 0.6], 0x8a6a44, -0.2);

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
      { centre: [PAD.x, 5.6, PAD.z], radius: 0.05, speed: 0.0004, from: -Math.PI / 2 },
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
