import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { flock } from '../stagecraft/camden-market-tools';
import type { StreetAtlas } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { raccoon } from './pieces';
import { dial, sandstone } from './westminster-art';

const STONE = 0xb98563;
const COPPER = 0x86bd9f;
const GOLD = 0xe0aa45;
const GROUND = 1.3;
const SIDES = [-1, 1] as const;
const QUARTER = Math.PI / 2;
/** Turned a little, so that two of the four clocks can be compared. */
const TOWER = { x: -13, z: -48.5, yaw: -0.34, half: 4.3, shaft: 25.5, clock: 8.6 } as const;
const DIAL = { y: GROUND + TOWER.shaft + TOWER.clock / 2, size: 7, out: TOWER.half + 0.42 } as const;
const PYRAMID = new THREE.ConeGeometry(Math.SQRT1_2 * 2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);

export function hallCells(atlas: StreetAtlas) {
  return {
    tower: atlas.cell(
      'tower',
      172,
      510,
      sandstone(8.6, 25.5, [
        [4.3, 0, 3.4, 5.2, 'door'],
        [2.5, 8, 1.1, 5.4],
        [6.1, 8, 1.1, 5.4],
        [4.3, 8, 1.1, 5.4, 'dark'],
        [2.2, 16.4, 1, 6.8, 'dark'],
        [4.3, 16.4, 1, 6.8],
        [6.4, 16.4, 1, 6.8, 'dark'],
      ])
    ),
    gable: atlas.cell(
      'gable',
      240,
      408,
      sandstone(10, 17, [
        [2.8, 0.8, 2.3, 4.2],
        [7.2, 0.8, 2.3, 4.2],
        [2.2, 6.6, 1.3, 4],
        [5, 6.6, 1.8, 4.6],
        [7.8, 6.6, 1.3, 4, 'dark'],
        [3.2, 12.8, 0.9, 2.8, 'dark'],
        [5, 12.8, 0.9, 3.2],
        [6.8, 12.8, 0.9, 2.8],
      ])
    ),
    wing: atlas.cell(
      'wing',
      304,
      304,
      sandstone(14, 14, [
        ...[2.4, 7, 11.6].map((x) => [x, 0.8, 2.6, 4.2] as const),
        ...[1.6, 3.8, 7, 10.2, 12.4].map((x, i) => [x, 6.4, 1.4, 3.6, i % 3 === 1 ? 'dark' : undefined] as const),
        ...[1.4, 3.2, 5, 9, 10.8, 12.6].map((x, i) => [x, 11.2, 0.9, 1.9, i % 2 ? 'dark' : undefined] as const),
      ])
    ),
    dial: atlas.cell('dial', 200, 200, dial),
  };
}

type Cells = ReturnType<typeof hallCells>;

function turret(kit: StreetKit, skin: UvRect, [x, y, z]: Point, r: number, tall: number, roof: number) {
  kit.shape(DRUM, 'pane', 0xffffff, [x, y, z], [r, tall, r], [0, 0, 0], skin);
  kit.shape(DRUM, 'solid', STONE, [x, y + tall - 0.3, z], [r * 1.12, 0.5, r * 1.12]);
  kit.shape(CONE, 'solid', COPPER, [x, y + tall + 0.2, z], [r * 1.25, roof, r * 1.25]);
  kit.ball('solid', GOLD, [x, y + tall + 0.2 + roof, z], [r * 0.12, r * 0.2, r * 0.12]);
}

/** Ten metres of front under a gable. */
function pavilion(kit: StreetKit, { gable, tower }: Cells, x: number, z: number) {
  const top = GROUND + 17;
  kit.pane(gable, x, GROUND, z, 10, 17);
  kit.sheet('pane', tinted(0xffffff, 0.6), [x + 5, GROUND, z], [0, 0, -3], [0, 17, 0], undefined, gable);
  kit.at(x, top, z, 0, () => {
    kit.outline('glow', lit(0x9a6448, 0.72), [
      [-5.2, 0],
      [5.2, 0],
      [0, 7.4],
    ]);
    kit.at(0, 0, 0.05, 0, () => {
      kit.shape(DRUM, 'solid', STONE, [0, 2.7, -0.1], [1.25, 0.24, 1.25], [QUARTER, 0, 0]);
      kit.ball('glow', lit(0xffc878, 0.95), [0, 2.7, 0.02], [1, 1, 0.05]);
    });
    for (const side of SIDES) {
      kit.rod('solid', tinted(STONE, 1.1), [side * 5.4, -0.1, 0.15], [0, 7.6, 0.15], 0.26);
      kit.sheet(
        'solid',
        COPPER,
        side < 0 ? [-5.2, 0, -9] : [5.2, 0, 0],
        [0, 0, side < 0 ? 9 : -9],
        [-side * 5.2, 7.4, 0]
      );
    }
    kit.ball('solid', GOLD, [0, 8, 0.1], [0.2, 0.4, 0.2]);
  });
  for (const side of SIDES) turret(kit, tower, [x + side * 5, GROUND, z], 1, 18.5, 4.4);
}

function clockTower(kit: StreetKit, { tower, dial: face }: Cells) {
  const { half, shaft, clock } = TOWER;
  kit.at(TOWER.x, GROUND, TOWER.z, TOWER.yaw, () => {
    for (const turn of [0, QUARTER])
      kit.at(0, 0, 0, turn, () => {
        kit.pane(tower, 0, 0, half, half * 2, shaft, turn ? tinted(0xffffff, 0.72) : 0xffffff);
        kit.box('solid', tinted(STONE, 1.1), [0, shaft - 0.4, half], [half * 2 + 1, 0.9, 0.9]);
        kit.box('solid', tinted(STONE, 0.7), [0, shaft + 0.5, half + 0.1], [half * 2 + 0.4, clock - 0.5, 0.4]);
        kit.pane(
          face,
          0,
          DIAL.y - GROUND - DIAL.size / 2,
          half + 0.36,
          DIAL.size,
          DIAL.size,
          turn ? tinted(0xffffff, 0.86) : 0xffffff
        );
        kit.box('solid', tinted(STONE, 1.1), [0, shaft + clock, half + 0.1], [half * 2 + 1.2, 0.8, 1.2]);
        kit.at(0, shaft + clock + 0.8, half * 0.72, 0, () => {
          kit.box('solid', tinted(STONE, 0.9), [0, 0, 0], [2.4, 2.6, 1]);
          kit.shape(PYRAMID, 'solid', COPPER, [0, 2.6, 0], [1.4, 2, 0.8]);
          kit.box('glow', lit(0xffc878, 1), [0, 0.5, 0.52], [1.1, 1.6, 0.04]);
        });
      });
    kit.shape(PYRAMID, 'solid', COPPER, [0, shaft + clock + 0.7, 0], [half + 0.1, 13.5, half + 0.1]);
    kit.ball('solid', GOLD, [0, shaft + clock + 14.6, 0], [0.35, 0.7, 0.35]);
    for (const [cx, cz] of [
      [-1, 1],
      [1, 1],
      [1, -1],
    ]) {
      const corner: Point = [cx * (half + 0.1), 0, cz * (half + 0.1)];
      kit.shape(DRUM, 'solid', STONE, corner, [0.7, shaft + clock, 0.7]);
      raccoon(kit, [corner[0], shaft + clock + 0.75, corner[2]], {
        size: 4,
        yaw: Math.atan2(cx, cz),
        fur: 0xc79a76,
      });
    }
  });
}

export function oldCityHall(kit: StreetKit, cells: Cells) {
  kit.box('solid', tinted(STONE, 0.5), [-14, -1, -50], [62, GROUND + 1, 17]);
  for (const x of [-31, -24, -2, 5]) kit.pane(cells.wing, x, GROUND, -46.5, 14, 14, tinted(0xffffff, 0.92));
  for (const [from, to] of [
    [-39, -17],
    [-9, 12],
  ]) {
    kit.sheet('solid', COPPER, [from, GROUND + 14, -46.3], [to - from, 0, 0], [0, 7, -7]);
    kit.box('solid', tinted(STONE, 1.1), [(from + to) / 2, GROUND + 13.6, -46.4], [to - from, 0.6, 0.7]);
  }
  for (const x of [-38, -23.5, -3.5, 9]) pavilion(kit, cells, x, x < -30 || x > 5 ? -44.6 : -45.6);
  clockTower(kit, cells);
}

/** The front clock runs backwards. The one round the corner is in a hurry. */
export function wrongHands(group: THREE.Group) {
  const tower = new THREE.Group();
  tower.position.set(TOWER.x, 0, TOWER.z);
  tower.rotation.y = TOWER.yaw;
  group.add(tower);
  const hands = flock(
    tower,
    'wrong-hands',
    4,
    (kit) => {
      kit.box('solid', 0x1c1512, [0, -0.5, 0], [0.26, 3, 0.05]);
      kit.shape(CONE, 'solid', 0x1c1512, [0, 2.3, 0], [0.32, 0.6, 0.05]);
    },
    'glow'
  );
  const clocks = [
    { at: [0, DIAL.out] as const, yaw: 0, hours: 10.15, pace: -40 },
    { at: [DIAL.out, 0] as const, yaw: QUARTER, hours: 4.7, pace: 600 },
  ];
  const tick = (time: number) =>
    hands.pose((hand, i) => {
      const { at, yaw, hours, pace } = clocks[i >> 1];
      const now = hours + (time * pace) / 3600;
      const short = i % 2 === 1;
      hand.position.set(at[0], DIAL.y, at[1]);
      hand.rotation.set(0, yaw, -(short ? now / 12 : now) * Math.PI * 2, 'YXZ');
      hand.scale.set(short ? 1.3 : 1, short ? 0.62 : 0.95, 1);
    });
  tick(0);
  return tick;
}
