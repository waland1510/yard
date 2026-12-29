import * as THREE from 'three';
import { CONE, FINE_RING, RING } from '../front-shapes';
import { BALL, PEA, PUMP } from '../goods-shapes';
import { type Joint, limb } from '../stagecraft/bank-limb';
import type { Point, Shade, StreetKit } from '../street-kit';
import { GOLD, gem, PEARL } from './buckingham-palace-crown';
import { TERRET, TRACE } from './buckingham-palace-horse';

const ROSE = 0xff7ab8;
const HOT = 0xf0408f;
const LEAF = 0x7fd6b4;
const LOBES = 9;
const MIDDLE = 1.95;
const WHOLE: Point = [1, 1, 1];

export const TEAM = [
  { x: -3.55, z: 0.42 },
  { x: -3.85, z: -0.5 },
];
const POLE = { x: -4.95, y: 1.07 };
const BAR = TEAM[0].x - TRACE.z;

/** The skin of the pumpkin: `up` from -1 to 1. */
function rind(turn: number, up: number, out = 0): Point {
  const lean = (up * Math.PI) / 2;
  const lobe = 0.9 + 0.13 * Math.abs(Math.cos((turn * LOBES) / 2)) ** 0.7;
  const wide = (1.36 * Math.cos(lean) ** 0.85 + 0.02) * lobe + out;
  const pinch = 0.16 * Math.max(0, 1 - Math.cos(lean) * 2.4);
  return [Math.sin(turn) * wide, MIDDLE + Math.sin(lean) * 1.12 - Math.sign(up) * pinch, Math.cos(turn) * wide * 0.92];
}

export function pumpkinGlass(fine: boolean) {
  const glass = new THREE.PlaneGeometry(1, 1, fine ? LOBES * 8 : LOBES * 4, fine ? 14 : 8);
  const { position, uv } = glass.attributes;
  for (let i = 0; i < position.count; i++)
    position.setXYZ(i, ...rind(uv.getX(i) * Math.PI * 2, uv.getY(i) * 1.98 - 0.99));
  glass.computeVertexNormals();
  return glass;
}

interface Parts {
  hoop: THREE.BufferGeometry;
  orb: THREE.BufferGeometry;
}

function wheel(kit: StreetKit, x: number, z: number, r: number, { hoop, orb }: Parts) {
  kit.at(x, r + 0.09, z, 0, () => {
    kit.shape(hoop, 'solid', GOLD, [0, 0, 0], [r, r, 1.1]);
    kit.shape(hoop, 'solid', ROSE, [0, 0, 0], [r * 0.86, r * 0.86, 0.6]);
    kit.shape(orb, 'solid', HOT, [0, 0, 0], [0.13, 0.13, 0.12]);
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8) * Math.PI * 2;
      const [u, v] = [Math.sin(turn), Math.cos(turn)];
      kit.rod('solid', GOLD, [u * 0.1, v * 0.1, 0], [u * r * 0.86, v * r * 0.86, 0], 0.024);
      kit.clump('solid', PEARL, [u * r * 0.5, v * r * 0.5, 0], [0.05, 0.05, 0.05], i);
    }
  });
}

function scroll([x, y, z]: Point, r: number, way: number, foot: number): Joint[] {
  const line: Joint[] = [
    [x + way * r * 0.55, foot, z, 0.055],
    [x - way * r * 0.55, foot + 0.12, z, 0.055],
  ];
  const turns = 11;
  for (let i = 0; i <= turns; i++) {
    const [turn, reach] = [Math.PI - (7.36 * i) / turns, r * 0.185 ** (i / turns)];
    line.push([x + way * Math.cos(turn) * reach, y + Math.sin(turn) * reach, z, 0.052 - (0.024 * i) / turns]);
  }
  return line;
}

/** Drives towards minus x. The glass itself is a mesh of its own. */
export function carriage(kit: StreetKit, fine: boolean) {
  const steps = fine ? 14 : 6;
  const parts: Parts = { hoop: fine ? FINE_RING : RING, orb: fine ? BALL : PEA };
  const { hoop, orb } = parts;
  const [thick, thin] = [fine ? 7 : 4, fine ? 6 : 3];
  const line = (joints: readonly Joint[], colour: Shade, sides: number, count: number) =>
    kit.shape(limb(joints, { sides, steps: count }), 'solid', colour, [0, 0, 0], WHOLE);
  for (let i = 0; i < LOBES; i++) {
    const turn = ((i + 0.5) / LOBES) * Math.PI * 2;
    const rib = Array.from(
      { length: steps + 1 },
      (_, k): Joint => [...rind(turn, (k / steps) * 1.96 - 0.98, 0.01), 0.036]
    );
    line(rib, GOLD, thick, steps);
  }
  kit.shape(hoop, 'solid', GOLD, [0, 0.96, 0], [0.62, 0.62, 1], [Math.PI / 2, 0, 0]);
  kit.shape(orb, 'solid', HOT, [0, 1.02, 0], [0.75, 0.16, 0.68]);
  kit.shape(orb, 'solid', ROSE, [0.25, 1.36, 0], [0.62, 0.24, 0.56]);
  kit.shape(orb, 'solid', ROSE, [0.72, 1.85, 0], [0.2, 0.55, 0.5]);
  kit.shape(orb, 'solid', PEARL, [-0.1, 1.62, 0.1], [0.24, 0.05, 0.2]);
  if (fine)
    kit.at(-0.08, 1.665, 0.12, 1.9, () => {
      for (const part of [PUMP.upper, PUMP.sole]) kit.shape(part, 'solid', 0xc4f0f4, [0, 0, 0], [1.5, 1.5, 1.5]);
    });

  line(
    [
      [0, 2.84, 0, 0.19],
      [0.01, 3, 0, 0.14],
      [0.06, 3.17, 0, 0.11],
      [0.19, 3.33, 0, 0.1],
      [0.27, 3.38, 0, 0.115],
      [0.285, 3.387, 0, 0.004],
    ],
    LEAF,
    fine ? 10 : 6,
    fine ? 16 : 7
  );
  for (const side of [-1, 1])
    kit.shape(CONE, 'solid', LEAF, [side * 0.06, 2.96, 0.1], [0.16, 0.62, 0.04], [0.3, 0, -side * 1.15]);
  kit.shape(gem(fine), 'solid', HOT, [0, 1.7, 1.31], [0.62, 0.6, 0.5]);
  kit.shape(hoop, 'solid', GOLD, [0, 2.0, 1.3], [0.44, 0.47, 0.6]);

  for (const z of [-0.82, 0.82]) {
    wheel(kit, 1.25, z, 0.78, parts);
    wheel(kit, -1.35, z, 0.58, parts);
    kit.rod('solid', GOLD, [1.3, 0.87, z * 0.8], [-1.4, 0.7, z * 0.8], 0.055);
    for (const [at, r, way, foot] of [
      [[1.62, 1.6, z * 0.8], 0.62, -1, 0.9],
      [[-1.72, 1.42, z * 0.8], 0.55, 1, 0.72],
    ] as const) {
      const curl = scroll(at, r, way, foot);
      line(curl, GOLD, thick, fine ? 36 : 14);
      const [x, y] = curl[curl.length - 1];
      kit.shape(orb, 'solid', PEARL, [x, y, at[2]], [0.075, 0.075, 0.075]);
    }
    const lamp: Point = [-1.2, 2.05, z * 0.9];
    const turn = Math.atan2(lamp[0], lamp[2] / 0.92);
    line(
      [
        [...rind(turn, 0.5), 0.022],
        [lamp[0] * 0.97, 2.52, lamp[2] * 0.97, 0.022],
        [lamp[0], 2.24, lamp[2], 0.018],
      ],
      GOLD,
      thin,
      fine ? 9 : 4
    );
    kit.shape(hoop, 'solid', GOLD, lamp, [0.14, 0.2, 0.5]);
    kit.shape(orb, 'solid', 0xffe9b8, lamp, [0.11, 0.17, 0.11]);
  }
  for (const x of [1.25, -1.35])
    kit.rod('solid', GOLD, [x, x > 0 ? 0.87 : 0.67, -0.82], [x, x > 0 ? 0.87 : 0.67, 0.82], 0.06);
  kit.shape(orb, 'solid', HOT, [-1.62, 1.3, 0], [0.3, 0.1, 0.5]);
  for (const x of [-1.78, -1.46]) kit.slab('solid', GOLD, [x, 1.24, 0], [0.05, 0.05, 0.86]);
  for (const z of [-0.4, 0.4])
    line(
      [
        [-1.38, 0.66, z, 0.03],
        [-1.48, 0.98, z, 0.03],
        [-1.62, 1.25, z, 0.03],
      ],
      GOLD,
      thin,
      fine ? 6 : 3
    );
  harness(line, thin, fine);
  kit.rod('solid', GOLD, [-1.4, 0.72, 0], [POLE.x, POLE.y, 0], 0.045);
  for (const [x, y, z] of [
    [POLE.x, POLE.y, 0],
    [BAR, TRACE.y, TEAM[0].z + TRACE.side + 0.06],
    [BAR, TRACE.y, TEAM[1].z - TRACE.side - 0.06],
  ])
    kit.shape(orb, 'solid', GOLD, [x, y, z], z ? [0.05, 0.05, 0.05] : [0.08, 0.08, 0.08]);
  kit.rod(
    'solid',
    GOLD,
    [BAR, TRACE.y, TEAM[0].z + TRACE.side + 0.06],
    [BAR, TRACE.y, TEAM[1].z - TRACE.side - 0.06],
    0.034
  );
}

type Draw = (joints: readonly Joint[], colour: Shade, sides: number, count: number) => void;

function harness(line: Draw, sides: number, fine: boolean) {
  for (const [i, { x, z }] of TEAM.entries()) {
    if (i)
      for (const side of [-1, 1])
        line(
          [
            [x - TRACE.z, TRACE.y, z + side * TRACE.side, 0.02],
            [BAR, TRACE.y, z + side * TRACE.side, 0.02],
          ],
          HOT,
          sides,
          1
        );
    line(
      [
        [x - 0.68, 1.06, z * 0.86, 0.016],
        [(x - 0.68 + POLE.x) / 2 - 0.05, 0.98, z * 0.42, 0.016],
        [POLE.x + 0.06, POLE.y, 0, 0.016],
      ],
      HOT,
      sides,
      fine ? 8 : 4
    );
    line(
      [
        [x - TERRET[2], TERRET[1], z, 0.012],
        [x + 1.05, 1.6, z * 0.62, 0.012],
        [-1.75, 1.41, z * 0.25, 0.012],
      ],
      HOT,
      sides,
      fine ? 8 : 4
    );
  }
}
