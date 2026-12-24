import * as THREE from 'three';
import { BANK } from './mile-end-canal';
import { stack } from './roof-tops';
import { type Point, type StreetKit, tinted, wallUv } from './street-kit';

type Rng = () => number;

const STEEL = 0x3a4250;
const HOLDER = { x: 9.4, z: -47.5, r: 6.6, tall: 25 };

export function gasholder(kit: StreetKit) {
  const { x, z, r, tall } = HOLDER;
  const count = 16;
  const at = (i: number, y: number, out = 0): Point => {
    const angle = (i / count) * Math.PI * 2;
    return [x + (r + out) * Math.sin(angle), y, z + (r + out) * Math.cos(angle)];
  };
  const tiers = [0, 8.4, 16.7, tall];
  for (let i = 0; i < count; i++) {
    for (const out of [-0.13, 0.13]) kit.rod('iron', STEEL, at(i, 0, out), at(i, tall, out), 0.075);
    for (let y = 0.8; y < tall; y += 1.05) kit.rod('iron', STEEL, at(i, y, -0.13), at(i, y + 0.5, 0.13), 0.03);
    kit.ball('iron', STEEL, at(i, tall + 0.25), [0.2, 0.28, 0.2]);
    for (let tier = 1; tier < tiers.length; tier++) {
      const [low, high] = [tiers[tier - 1], tiers[tier]];
      for (const y of [high, high - 0.62]) kit.rod('iron', STEEL, at(i, y), at(i + 1, y), 0.075);
      const steps = 4;
      for (let k = 0; k < steps; k++) {
        const up = k % 2 ? 0.62 : 0;
        const [a, b] = [at(i, high - up), at(i + 1, high - 0.62 + up)];
        const mix = (share: number): Point => [a[0] + (b[0] - a[0]) * share, 0, a[2] + (b[2] - a[2]) * share];
        const [from, to] = [mix(k / steps), mix((k + 1) / steps)];
        kit.rod('iron', STEEL, [from[0], high - up, from[2]], [to[0], high - 0.62 + up, to[2]], 0.035);
      }
      kit.rod('iron', STEEL, at(i, low), at(i + 1, high - 0.62), 0.028);
      kit.rod('iron', STEEL, at(i + 1, low), at(i, high - 0.62), 0.028);
    }
  }
}

export function mill(kit: StreetKit, x: number, z: number, tall: number) {
  const brick = 0x8a5b48;
  const shaft = new THREE.CylinderGeometry(0.74, 1.3, tall, 20, 6, true).translate(0, tall / 2, 0);
  kit.shape(shaft, 'wall', brick, [x, 0, z], [1, 1, 1], [0, 0, 0], wallUv(0, 0, 6.6, tall));
  shaft.dispose();
  for (const [below, r, h] of [
    [0.3, 1.02, 0.34],
    [0.62, 0.9, 0.3],
    [2.5, 0.86, 0.26],
  ])
    kit.post('solid', tinted(brick, 0.82), [x, tall - below, z], r, h);
  for (let y = tall - 4; y > tall * 0.55; y -= 2.1)
    kit.post('iron', 0x2a2726, [x, y, z], 0.76 + ((tall - y) / tall) * 0.56, 0.09);
}

const TERRACE = [0x7d6353, 0x8a7059, 0x6f5a50, 0x94785e];
const TOWERS = [
  { x: -27, wide: 9, tall: 27 },
  { x: -15.5, wide: 7, tall: 19 },
  { x: 22.5, wide: 8, tall: 24 },
  { x: 33, wide: 10, tall: 31 },
];

export function farBank(kit: StreetKit, rng: Rng) {
  for (const side of [-1, 1]) {
    kit.box('wall', 0x6d5748, [side * (BANK + 20), -0.2, -56.2], [40, 0.65, 27.6], 0x4b463a);
    kit.slab('trim', 0x8f8778, [side * (BANK + 0.2), 0.46, -56.2], [0.46, 0.12, 27.6]);
  }
  const wall = { width: 0.05, colour: new THREE.Color(0xb8b0a2) };
  for (let x = -41; x < 41; ) {
    const [w, tall] = [5.4 + rng() * 2.6, 6.4 + Math.floor(rng() * 3) * 2.9];
    const z = Math.abs(x + w / 2) < 9 ? -69 : -57 - Math.abs(x) * 0.12;
    const brick = TERRACE[Math.floor(rng() * TERRACE.length)];
    kit.at(x + w / 2, 0, z, 0, () => {
      kit.box('wall', brick, [0, 0, -4], [w, tall, 8]);
      kit.box('trim', 0x9d9483, [0, tall - 0.1, 0.06], [w, 0.26, 0.2]);
      kit.at(w / 2 - 0.8, tall, -2, 0, () => stack(kit, [1.1, 1.7, 0.7], 3, brick));
      const columns = Math.round(w / 2.1);
      for (let y = 0.8; y < tall - 2; y += 2.9)
        for (let i = 0; i < columns; i++)
          kit.room(
            {
              kind: 'home',
              room: [2, 2.9, 3.5, 0.8],
              panes: [2, 4],
              light: rng() < 0.4 ? 1 : 0,
              drapes: 1,
              bars: wall,
            },
            [((i + 0.5) / columns - 0.5) * w, y, 0.03],
            [1.05, 1.65],
            rng()
          );
    });
    x += w;
  }
  for (const { x, wide, tall } of TOWERS) {
    kit.at(x, 0, -82, x * 0.012, () => {
      kit.box('trim', 0x6f7078, [0, 0, -4], [wide, tall, 8]);
      kit.box('trim', 0x5d5e66, [wide * 0.2, tall, -4], [wide * 0.36, 1.6, 4]);
      for (let y = 1; y < tall - 1.6; y += 2.8) {
        kit.sheet('trim', 0x54555d, [-wide / 2, y - 0.75, 0.06], [wide, 0, 0], [0, 0.42, 0]);
        for (let i = 0; i < wide / 1.6 - 0.5; i++)
          kit.room(
            {
              kind: 'home',
              room: [1.6, 2.7, 4, 0.5],
              panes: [2, 1],
              light: rng() < 0.34 ? 1 : 0,
              drapes: 0.8,
              bars: wall,
            },
            [-wide / 2 + 0.8 + i * 1.6, y, 0.05],
            [1.3, 1.5],
            rng()
          );
      }
    });
  }
}
