import * as THREE from 'three';
import { clearOut } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs, clearBoxes, isUpright } from '../stagecraft/notting-hill-boards';
import type { Point } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { balloons, butterflies } from './notting-hill-flutter';
import { iceCreamHouses, meltedRoofs } from './notting-hill-houses';
import { hangSweetBoards, nameBoard } from './notting-hill-signs';
import { gelatoVan } from './notting-hill-van';
import { bow } from './ribbon-bow';

const BOARD = { y: 4.7, z: -8.9, wide: 5.2, high: 0.92 };

/** The whole of the right middle stall, which the van has taken over. */
const pitch = (x: number, y: number, z: number) => x > 2.95 && x < 7.5 && z > -13.9 && z < -11 && y > 0.092 && y < 3.15;

/** What the right-hand bough of an upright picture would hang in front of the van. */
const lowLeaves = (x: number, y: number, z: number, part: string) =>
  (part === 'set-leaf' || part === 'set-bark') &&
  x / -z > 0.16 &&
  x / -z < 0.42 &&
  (y - 1.34) / -z < 0.265 + 0.015 * Math.sin(x * 9);

function ribbonSign({ kit, atlas }: Stage) {
  const { y, z, wide, high } = beforeTheBoughs(BOARD);
  const size = wide / BOARD.wide;
  kit.box('solid', 0xffffff, [0, y - 0.05, z - 0.05], [wide + 0.12, high + 0.1, 0.08]);
  kit.pane(atlas.cell('notting hill', 800, 142, nameBoard), 0, y, z, wide, high);
  for (const side of [-1, 1]) {
    const eye: Point = [side * wide * 0.46, y + high, z - 0.04];
    for (const drop of [0, 0.05])
      kit.rod('trim', 0xff5fa8, [eye[0], eye[1] - drop, eye[2]], [side * 6.1, 7.1 - drop, -9.6], 0.022);
    bow(kit, [side * wide * 0.47, y + high + 0.08 * size, z + 0.06], 0.62 * size, 0xff3f94);
  }
}

export const nottingHill: Restyle = {
  atlas: [1024, 512],
  paint: (colour, { ground, pictured }) => {
    if (ground && pictured) colour.lerp(new THREE.Color(1.5, 1.28, 1.36), 0.5);
  },
  *add(stage) {
    const { london, fine } = stage;
    if (fine) clearOut(london, pitch);
    else clearBoxes(london, pitch);
    yield;
    if (isUpright()) clearOut(london, lowLeaves);
    hangSweetBoards(stage);
    iceCreamHouses(stage);
    meltedRoofs(stage);
    ribbonSign(stage);
    gelatoVan(stage);
    butterflies(stage);
    balloons(stage);
  },
};
