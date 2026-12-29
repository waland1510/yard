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

const [KERB, ROSE, PEARL] = [0xf0c6d8, 0xd9487a, 0xfff1f6];
const BAY = 2.6;

function pearlRailing(kit: StreetKit, [from, to]: readonly [number, number], z: number, kerbFrom = from) {
  kit.box('trim', KERB, [(kerbFrom + to) / 2, -0.4, z], [to - kerbFrom, 0.62, 0.42]);
  const [length, middle] = [to - from, (from + to) / 2];
  kit.box('iron', ROSE, [middle, 0.36, z], [length, 0.05, 0.06]);
  kit.box('iron', ROSE, [middle, 1.08, z], [length, 0.08, 0.11], PEARL);
  const bays = Math.round(length / BAY);
  for (let i = 0; i <= bays; i++) {
    const x = from + (i / bays) * length;
    const near = Math.abs(x) < 42;
    kit.box('iron', ROSE, [x, 0.2, z], [0.13, 0.98, 0.13]);
    if (near) kit.ball('trim', PEARL, [x, 1.27, z], [0.1, 0.1, 0.1]);
    else kit.box('trim', PEARL, [x, 1.17, z], [0.17, 0.17, 0.17]);
    if (i === bays) continue;
    const bars = kit.fine && near ? 9 : 3;
    for (let k = 1; k < bars; k++) {
      const at = x + ((k / bars) * length) / bays;
      kit.box('iron', ROSE, [at, 0.38, z], [0.028, 0.72, 0.028]);
    }
  }
}

function riversideFront(kit: StreetKit) {
  kit.at(48, 0, 43.72, Math.PI, () => {
    kit.box('trim', KERB, [0, -0.4, 0.8], [9.4, 0.95, 1.7]);
    for (const y of [4.3, 8.4]) kit.box('trim', PEARL, [0, y, 0.02], [8.1, 0.2, 0.16]);
    kit.box('trim', PEARL, [0, 12.35, 0.06], [8.3, 0.36, 0.4]);
    for (const [row, y] of [1.5, 5.3, 9.3].entries())
      for (const x of [-2.6, 0, 2.6]) {
        kit.box('trim', PEARL, [x, y, 0.02], [1.5, 2.2, 0.1]);
        kit.box('trim', 0x6b9dc9, [x, y + 0.16, 0.06], [1.16, 1.88, 0.08]);
        kit.box('trim', PEARL, [x, y + 0.16, 0.08], [0.07, 1.88, 0.1]);
        kit.box('trim', PEARL, [x, y + 1.1, 0.08], [1.16, 0.07, 0.1]);
        kit.box('trim', ROSE, [x, y - 0.3, 0.16], [1.6, 0.3, 0.34], [0x5fae7a, 0xff8fc0, 0xffe08a][row]);
      }
  });
}

export const westminster: Restyle = {
  without: ['hour-hand', 'minute-hand', 'lamp-auras'],
  *add({ kit, group, london, fine, onTick, keep }) {
    cutAway(london, UNION_FLAG);
    yield;
    if (!fine) daylight(london, 'westminster-thames', SEASIDE);
    pearlRailing(kit, [14.4, 74.9], -7.86, 8.3);
    pearlRailing(kit, [38.4, 74.9], -14.12);
    if (fine) riversideFront(kit);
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
