import * as THREE from 'three';
import { RING } from '../front-shapes';
import { type Bar, type Node, nodes, strut, type TrussLook, truss } from '../girders';
import { craft } from '../stagecraft/tower-bridge-craft';
import { prune } from '../stagecraft/tower-bridge-skyline';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { BRIDGE_DEPTH, DECK } from '../tower-bridge-ships';
import type { Restyle } from '../world-set';
import { LABEL, noRaccoons, raidedBin } from './kerb-finds';
import {
  barricade,
  CONCRETE,
  cnTower,
  condo,
  condoPicture,
  crane,
  DARK,
  postedSign,
  screen,
  streetcar,
} from './pieces';
import { rocco } from './rocco';
import { ledBoard, notice } from './signs';
import { saloon } from './vehicle-art-riders';

const RED = 0xd23a30;
const ROAD = 0x343a40;
const HINGE: Node = [-10, DECK + 0.3];
const LENGTH = 25;
const BIG = 1.4;
const RAISED = 1.27;
const TRUNNION: Node = [-18.5, 18.6];
const HEAVY: Bar = { colour: RED, thick: 0.55, deep: 0.5 };
const LIGHT: Bar = { colour: tinted(RED, 0.82), thick: 0.26, deep: 0.3 };
const TRUSS: TrussLook = { chord: HEAVY, web: LIGHT };
const SIDES = [-1, 1] as const;
const JACKETS = [0xf0b22e, 0x2f8fc4, 0xe9762b, 0x58b368, 0xe25b8a, 0xf2f2ee];

type River = THREE.Mesh<THREE.BufferGeometry, THREE.Material & { uniforms: Record<string, THREE.IUniform> }>;

const oldBridge = (x: number, y: number, z: number) =>
  z < -44 && z > -62 && Math.abs(x) < 53 && (y > 5.4 || Math.abs(x) > 15.5);
const oldSkyline = (x: number, y: number, z: number) =>
  (z < -66.5 && z > -94) || (z < -60 && y > 2.4 && x > 9 && x < 50);

function approach(kit: StreetKit, side: number) {
  const [from, to] = [9.5, 56];
  const middle = (side * (from + to)) / 2;
  kit.box('solid', ROAD, [middle, DECK - 0.3, 0], [to - from, 0.32, 5.6]);
  for (const z of [2.8, -2.8]) {
    kit.box('solid', RED, [middle, DECK - 1.5, z], [to - from, 1.3, 0.24], tinted(RED, 1.3));
    kit.box('solid', tinted(RED, 1.1), [middle, DECK + 0.95, z], [to - from, 0.12, 0.14]);
    for (let x = from; x <= to; x += 1.55) kit.box('solid', RED, [side * x, DECK, z], [0.1, 1, 0.1]);
  }
  for (const x of [24, 36, 48]) {
    kit.box('solid', tinted(CONCRETE, 0.62), [side * x, -0.4, 0], [1.5, 5.4, 5.4]);
    kit.box('solid', tinted(CONCRETE, 0.8), [side * x, 4.4, 0], [2.6, 0.5, 6]);
  }
  for (let x = from + 5; x < to; x += 9) {
    kit.rod('solid', DARK, [side * x, DECK, -3], [side * x, DECK + 4.6, -3], 0.07);
    kit.ball('glow', lit(0xffe0b0, 2.2), [side * x, DECK + 4.7, -3], [0.26, 0.2, 0.26]);
  }
}

/** The road leaf, lying flat from its hinge towards +x. */
function leaf(kit: StreetKit) {
  const top = nodes(8, (share) => [share * LENGTH, 4.7 - share ** 1.5 * 2.9]);
  const low = nodes(8, (share) => [share * LENGTH, 0]);
  for (const z of [2.6, -2.6]) truss(kit, TRUSS, top, low, z);
  kit.slab('solid', ROAD, [LENGTH / 2, -0.12, 0], [LENGTH, 0.24, 5]);
  for (const [x, y] of top) kit.rod('solid', tinted(RED, 0.8), [x, y, 2.6], [x, y, -2.6], 0.14);
  for (const z of SIDES) kit.ball('glow', lit(0xff3a30, 2.4), [LENGTH + 0.2, 1, z * 2.6], [0.32, 0.32, 0.32]);
}

function counterweight(kit: StreetKit) {
  const [tx, ty] = TRUNNION;
  const block: Point = [tx - 8.4, ty - 9.2, 0];
  for (const z of [3.1, -3.1]) {
    strut(kit, HEAVY, [-13, DECK], [tx, ty], z);
    strut(kit, HEAVY, [-27.5, DECK], [tx, ty], z);
    strut(kit, HEAVY, [-23.6, DECK + 5.4], [-15.2, DECK + 5.4], z);
    strut(kit, LIGHT, [-27.5, DECK], [-15.2, DECK + 5.4], z);
    strut(kit, HEAVY, [tx, ty], [-9.4, ty + 5.4], z * 0.86);
    strut(kit, HEAVY, [tx, ty], [tx - 9.4, ty - 4.2], z * 0.86);
    strut(kit, HEAVY, [tx, ty + 4], [tx - 9.4, ty - 4.2], z * 0.86);
    strut(kit, HEAVY, [tx, ty + 4], [-9.4, ty + 5.4], z * 0.86);
    strut(kit, HEAVY, [tx, ty], [tx, ty + 4], z * 0.86);
    kit.at(tx, ty, z, 0, () => kit.ball('solid', DARK, [0, 0, 0], [0.8, 0.8, 0.5]));
  }
  kit.box('solid', tinted(CONCRETE, 0.86), block, [6.4, 5.4, 6.6], CONCRETE);
  for (let i = 0; i < 6; i++)
    kit.box(
      'solid',
      i % 2 ? 0xf2f2ee : 0x1c2228,
      [block[0] - 2.67 + i * 1.066, block[1] + 0.3, 3.32],
      [1.06, 0.7, 0.04]
    );
}

function cyclist(kit: StreetKit, x: number, z: number, tone: number) {
  kit.within(new THREE.Matrix4().makeScale(BIG, BIG, BIG).setPosition(x, DECK + 0.03, z), () => {
    for (const wheel of SIDES) {
      const rim = wheel * 0.56;
      kit.shape(RING, 'solid', DARK, [rim, 0.36, 0], [0.34, 0.34, 0.5]);
      kit.rod('solid', 0x8b98a4, [rim, 0.04, 0], [rim, 0.68, 0], 0.012);
      kit.rod('solid', 0x8b98a4, [rim - 0.32, 0.36, 0], [rim + 0.32, 0.36, 0], 0.012);
    }
    kit.rod('solid', tone, [-0.5, 0.4, 0], [0.12, 0.85, 0], 0.05);
    kit.rod('solid', 0x2a3240, [0.12, 0.95, 0.1], [0.02, 0.06, 0.2], 0.09);
    kit.ball('solid', tone, [0.04, 1.28, 0], [0.2, 0.38, 0.2]);
    kit.ball('solid', 0xc99a78, [-0.08, 1.74, 0], [0.13, 0.15, 0.13]);
    kit.ball('solid', 0xf2f2ee, [-0.07, 1.83, 0], [0.17, 0.11, 0.15]);
    kit.ball('glow', lit(0xfff2d0, 2.6), [-0.66, 0.95, 0.06], [0.1, 0.1, 0.1]);
  });
}

export const towerBridge: Restyle = {
  without: ['bascule', 'thames-steamer', 'river-launch'],
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, fine, onTick }) {
    prune(london, (x, y, z) => oldBridge(x, y, z) || oldSkyline(x, y, z));
    yield;
    const glass = atlas.cell('condo', 160, 320, condoPicture);
    const lateShip = atlas.cell('late-ship', 480, 216, ledBoard(['BRIDGE UP', 'SHIP PASSING', 'SINCE TUESDAY']));
    const soon = atlas.cell(
      'back-soon',
      320,
      200,
      notice({ title: 'BRIDGE UP', lines: ['BACK DOWN', 'IN 2 MINUTES'] })
    );
    const aboard = atlas.cell('saloon', 380, 50, saloon);
    const label = atlas.cell('bin-label', ...LABEL, noRaccoons);

    kit.at(0, 0, -BRIDGE_DEPTH, 0, () => {
      for (const side of SIDES) approach(kit, side);
      counterweight(kit);
      for (const x of [12.8, 14.4]) barricade(kit, [x, DECK, 0], 5, Math.PI / 2);
      for (let i = 0; i < 13; i++)
        cyclist(kit, 17 + i * 2.15, i % 3 === 1 ? -1.1 : 1.3 - (i % 2) * 0.7, JACKETS[(i * 5) % 6]);
      for (const x of [21.5, 34.5]) kit.box('solid', DARK, [x, DECK, -2.9], [0.3, 4.4, 0.3]);
      screen(kit, lateShip, [28, DECK + 4.2, -2.7], [14.4, 6.5]);
      streetcar(kit, [-40, DECK, 0], Math.PI / 2, { aboard });
    });

    for (const [x, z, w, h] of [
      [-62, -80, 9, 26],
      [-49, -86, 8, 36],
      [-37, -78, 9, 21],
      [31, -84, 7, 18],
      [47, -84, 9, 32],
      [60, -79, 10, 24],
    ])
      condo(kit, glass, [x, 1.6, z], [w, h, 8]);
    crane(kit, [-27, 1.6, -82], 34, 0.4);
    cnTower(kit, [18, 1.6, -88], 50);

    postedSign(kit, soon, [4.1, 0.07, -12.9], [2.4, 1.5], 1.9, -0.28);
    kit.at(4.1, 3.44, -12.9, -0.28, () => kit.box('solid', 0x9a7248, [0, 0, -0.14], [1, 0.07, 0.62]));
    rocco(kit, [4.14, 3.51, -13.04], { size: 1.35, yaw: -0.2 });
    raidedBin(kit, label, [8.2, 0.07, -12.7], { yaw: -0.4 });

    const lift = craft('cherry-street-leaf', fine, 0.16, leaf);
    lift.position.set(HINGE[0], HINGE[1], -BRIDGE_DEPTH);
    group.add(lift);
    const { uniforms } = (london.getObjectByName('bridge-river') as River).material;
    onTick((t) => {
      const doubt = Math.max(0, Math.sin(t * 0.34 - 1)) ** 6;
      lift.rotation.z = RAISED - doubt * 0.16;
      for (const ship of [uniforms.steamer, uniforms.launch]) if (ship) ship.value.x = 900;
    });
  },
};
