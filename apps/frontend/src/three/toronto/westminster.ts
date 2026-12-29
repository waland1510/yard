import * as THREE from 'three';
import { cutAway } from '../stagecraft/bank-reshape';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { postedSign, streetcar } from './pieces';
import { rocco } from './rocco';
import { lamplit, notice, shopBoard } from './signs';
import { cityHall, officePicture } from './trafalgar-square-hall';
import { saloon } from './vehicle-art-riders';
import { hallCells, oldCityHall, wrongHands } from './westminster-hall';

const PALACE = new THREE.Box3(new THREE.Vector3(-47, -3, -58), new THREE.Vector3(17, 40, -41.45));
const PAVING = 0.075;

export const westminster: Restyle = {
  without: ['hour-hand', 'minute-hand'],
  atlas: [1024, 1024],
  *add({ kit, atlas, group, london, onTick }) {
    const cells = hallCells(atlas);
    const name = atlas.cell('name', 640, 80, shopBoard('OLD CITY HALL', '#2c1710', '#ffdf9a', 0.95));
    const advice = atlas.cell(
      'advice',
      300,
      200,
      lamplit(
        notice({ title: 'NOTICE', lines: ['SET YOUR WATCH', 'BY THE CLOCK', '(ANY OF THEM)'], band: '#8c1f2a' }),
        0.6
      )
    );
    const offices = atlas.cell('offices', 128, 256, officePicture);
    yield;

    cutAway(london, PALACE);
    yield;
    oldCityHall(kit, cells);
    onTick(wrongHands(group));
    kit.pane(name, -13, 1.5, -41.3, 19, 2.4);

    kit.at(46, 0, -26, -0.45, () => cityHall(kit, offices));
    const aboard = atlas.cell('saloon', 380, 50, saloon);
    for (const x of [23, 36.5, 50]) streetcar(kit, [x, 5.2, -35], -Math.PI / 2, { aboard }, 12.4);

    postedSign(kit, advice, [4.9, PAVING, -12.7], [3.3, 2.2], 1.35, -0.2);
    kit.at(4.9, PAVING + 3.6, -12.76, -0.2, () => {
      rocco(kit, [0.7, 0, 0], { size: 1.7, yaw: 0.1 });
      kit.ball('solid', 0xe0aa45, [0.74, 0.46, 0.46], [0.21, 0.21, 0.03]);
      kit.ball('glow', lit(0xfff0c0, 1), [0.74, 0.46, 0.48], [0.17, 0.17, 0.03]);
    });
  },
};
