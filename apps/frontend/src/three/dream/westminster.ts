import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { cord } from '../cord';
import { TRIANGLE } from '../front-shapes';
import { cutAway } from '../stagecraft/bank-reshape';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { daylight, SEASIDE } from './daylight';
import { heartClock, heartDial, wrappedTower } from './westminster-clock';
import { flamingos, mermaidRock } from './westminster-lido';

const UNION_FLAG = new THREE.Box3(new THREE.Vector3(-35, 30.6, -49.5), new THREE.Vector3(-30.5, 33.2, -45.5));

function pennants(kit: StreetKit, a: Point, b: Point, count: number, sag: number) {
  const at = (share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share - sag * 4 * share * (1 - share),
    a[2] + (b[2] - a[2]) * share,
  ];
  for (let i = 0; i < count; i++) {
    cord(kit, 0xfff6ee, at(i / count), at((i + 1) / count), 0.03);
    kit.shape(TRIANGLE, 'trim', SWEETS[i % SWEETS.length], at((i + 0.5) / count), [0.95, -1.35, 1]);
  }
}

export const westminster: Restyle = {
  without: ['hour-hand', 'minute-hand', 'lamp-auras'],
  add: ({ kit, group, london, fine, onTick, keep }) => {
    cutAway(london, UNION_FLAG);
    if (!fine) daylight(london, 'westminster-thames', SEASIDE);
    wrappedTower(kit);
    onTick(heartClock(group, keep(heartDial())));
    kit.at(-34, 32.7, -47.5, 0.2, () => heart(kit, [0, 0, 0], 2.5, 0xff5fa8));
    pennants(kit, [4.6, 22.6, -41.6], [-30, 25.6, -42.6], 26, 2.2);
    mermaidRock(kit, [-2.6, 0, -24], 0.15);
    onTick(
      flamingos(
        group,
        [
          { at: [-8.6, -21.5], size: 1.35, yaw: 0.5 },
          { at: [3.6, -21], size: 1.05, yaw: 2.7 },
          { at: [-15, -31], size: 1.25, yaw: -0.4 },
          { at: [7.5, -30], size: 1.3, yaw: 2.4 },
          { at: [-24, -34], size: 1.1, yaw: 0.2 },
        ],
        fine
      )
    );
  },
};
