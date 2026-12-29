import * as THREE from 'three';
import type { Vec } from '../figure-maths';
import { hill, mix, Sculpt } from '../figure-sculpt';
import { CONE, RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { BULB, lit, type StreetKit } from '../street-kit';
import { cloak, harness, plume } from './buckingham-palace-harness';

const STEEL = 0x9aa2b6;
const SHADE = 0x6a7186;
const BRASS = 0xd6a548;
const VOID = 0x06050a;
const CLOAK = 0x55307c;
const PLUME = 0xa8203f;

const EYE = new THREE.SphereGeometry(1, 10, 6);

export const BONE = 0.3;
export const HINGE = 0.15;

type Line = readonly number[];
type Skin = (up: number, turn: number) => Vec;

const pairs = (line: Line) =>
  Array.from({ length: line.length / 2 }, (_, i) => [line[i * 2], line[i * 2 + 1]] as const);

/** Reads a radius off a line of heights and radii. */
function radius(line: Line, y: number) {
  const points = pairs(line);
  const next = Math.max(
    1,
    points.findIndex(([at]) => at >= y)
  );
  const [[y0, r0], [y1, r1]] = [points[next - 1], points[next]];
  return mix(r0, r1, Math.min(1, Math.max(0, (y - y0) / (y1 - y0))));
}

const CHEST = [1.04, 0.174, 1.1, 0.188, 1.2, 0.222, 1.3, 0.238, 1.38, 0.23, 1.45, 0.185, 1.5, 0.115];
const SKULL = [
  -0.03, 0.1, 0, 0.122, 0.06, 0.132, 0.13, 0.136, 0.2, 0.13, 0.27, 0.108, 0.34, 0.068, 0.4, 0.028, 0.43, 0,
];

const chest: Skin = (y, turn) => {
  const r = radius(CHEST, y);
  const keel = 0.022 * hill(turn, 0, 0.16) * hill(y, 1.2, 0.22);
  return [Math.sin(turn) * r, y, Math.cos(turn) * r * 0.84 + keel];
};

const skull =
  (out: number): Skin =>
  (y, turn) => {
    const r = radius(SKULL, y) + out;
    const comb = 0.014 * hill(Math.sin(turn), 0, 0.13) * hill(y, 0.3, 0.14);
    return [Math.sin(turn) * r, y, Math.cos(turn) * (r * 1.1 + comb) - 0.12 * Math.max(0, y) ** 2];
  };

const beak: Skin = (y, turn) => {
  const [x, , z] = skull(0.013)(y, turn);
  return [x, y, z + 0.115 * hill(y, 0.075, 0.062) * Math.max(0, Math.cos(turn)) ** 7];
};

function plates(sides: number, near: boolean) {
  const orb = new THREE.SphereGeometry(1, sides, Math.round(sides * 0.6));
  const ball = (kit: StreetKit, colour: number, at: Vec, size: Vec) => kit.shape(orb, 'solid', colour, at, size);
  const turned = (kit: StreetKit, colour: number, line: Line, flat = 1) =>
    kit.shape(lathed(pairs(line), sides), 'solid', colour, [0, 0, 0], [1, 1, flat]);
  const shell = (
    kit: StreetKit,
    colour: number,
    skin: Skin,
    [low, high, rows]: readonly [number, number, number],
    half = Math.PI,
    middle = 0
  ) => {
    const closed = half === Math.PI;
    const columns = Math.max(6, Math.round((sides * 1.3 * half) / Math.PI));
    const sheet = new Sculpt().sheet(
      rows + 1,
      columns,
      (r, c) => {
        const [x, y, z] = skin(
          mix(low, high, r / rows),
          middle + mix(-half, half, c / (closed ? columns : columns - 1))
        );
        return { x, y, z, tone: 1 };
      },
      closed
    );
    kit.shape(sheet.finish(), 'solid', colour, [0, 0, 0], [1, 1, 1]);
  };
  const trim = (kit: StreetKit, points: readonly Vec[], thick = 0.006) => {
    if (!near && thick < 0.007) return;
    for (let i = 1; i < points.length; i++) kit.rod('solid', BRASS, points[i - 1], points[i], thick);
  };
  const along = (steps: number, at: (share: number) => Vec) =>
    Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
  const hoop = (kit: StreetKit, y: number, r: number, flat = 1) =>
    near && kit.shape(RING, 'solid', BRASS, [0, y, 0], [r, r * flat, 0.13], [Math.PI / 2, 0, 0]);
  return { ball, turned, shell, trim, along, hoop };
}

export function suitOfArmour(near: boolean, dressed = near) {
  const sides = near ? 18 : dressed ? 10 : 7;
  const { ball, turned, shell, trim, along, hoop } = plates(sides, near);
  const rows = near ? 2 : 1;

  const trunk = modelled((kit) => {
    const skirt = [
      0, 0.74, 0.245, 0.74, 0.262, 0.8, 0.24, 0.802, 0.246, 0.866, 0.224, 0.868, 0.228, 0.93, 0.205, 0.932,
    ];
    turned(kit, SHADE, [...skirt, 0.208, 0.99, 0.176, 1.05], 0.84);
    shell(kit, STEEL, chest, [1.04, 1.5, 6 * rows]);
    turned(kit, SHADE, [0.112, 1.49, 0.092, 1.52, 0.1, 1.585, 0, 1.585]);
    hoop(kit, 1.05, 0.178, 0.86);
    hoop(kit, 1.5, 0.115, 0.88);
    for (const side of [-1, 1]) {
      const tasset: Skin = (y, turn) => {
        const r = mix(0.292, 0.262, (y - 0.6) / 0.26) + 0.012 * hill(turn, side * 0.5, 0.1);
        return [Math.sin(turn) * r, y, Math.cos(turn) * r * 0.86];
      };
      shell(kit, STEEL, tasset, [0.6, 0.86, 2], 0.38, side * 0.5);
      const hem = along(6, (s) => tasset(0.605 + 0.045 * Math.abs(s * 2 - 1) ** 2, side * 0.5 + (s - 0.5) * 0.74));
      if (near) trim(kit, hem, 0.008);
      for (const [low, high, wide] of near
        ? [
            [1.09, 1.4, 0.95],
            [1.075, 1.34, 0.6],
            [1.06, 1.22, 0.3],
          ]
        : [])
        trim(
          kit,
          along(6, (s) => chest(mix(low, high, s), side * wide * (0.35 + 0.65 * s ** 0.7))),
          0.005
        );
      ball(kit, SHADE, [side * 0.305, 1.335, 0], [0.094, 0.058, 0.106]);
      ball(kit, STEEL, [side * 0.292, 1.385, 0], [0.114, 0.062, 0.124]);
      ball(kit, STEEL, [side * 0.264, 1.44, 0], [0.128, 0.074, 0.138]);
      if (near)
        kit.shape(RING, 'solid', BRASS, [side * 0.268, 1.436, 0], [0.13, 0.14, 0.1], [Math.PI / 2, side * 0.12, 0]);
    }
    if (near) {
      kit.ball('solid', BRASS, chest(1.33, 0), [0.036, 0.046, 0.016]);
      kit.ball('solid', 0x7b2bd0, [0, 1.33, chest(1.33, 0)[2] + 0.012], [0.018, 0.025, 0.012]);
    }
    if (dressed) cloak(kit, near);
    else {
      const cloth = new THREE.CylinderGeometry(0.2, 0.47, 1.22, sides, 1, true, Math.PI * 0.56, Math.PI * 0.88);
      kit.shape(cloth, 'solid', CLOAK, [0, 0.83, -0.03], [1.12, 1, 0.8]);
      cloth.dispose();
    }
  });

  const helm = modelled((kit) => {
    shell(kit, STEEL, skull(0), [-0.03, 0.43, 6 * rows]);
    shell(kit, VOID, skull(0.004), [0.03, 0.225, 3], 0.9);
    trim(
      kit,
      along(8, (s) => skull(0.006)(0.228, (s - 0.5) * 1.9)),
      0.006
    );
    if (dressed) plume(kit, near);
    for (let i = 0; !dressed && i < 9; i++) {
      const [far, size] = [i * 0.3, 0.034 + 0.022 * Math.sin(0.5 + i * 0.3)];
      kit.bud(
        'solid',
        PLUME,
        [0, 0.43 + 0.055 * Math.sin(far * 1.5) - i * 0.018, -0.03 - i * 0.042],
        size * 1.2,
        i * 0.4
      );
    }
  });

  const visor = modelled((kit) => {
    kit.at(0, -HINGE, 0, 0, () => {
      shell(kit, STEEL, beak, [-0.005, 0.152, 4 * rows], 1.42);
      shell(kit, STEEL, skull(0.013), [0.183, 0.25, 2], 1.42);
      trim(
        kit,
        along(near ? 10 : 5, (s) => beak(0.152, (s - 0.5) * 2.8)),
        0.007
      );
      trim(
        kit,
        along(near ? 10 : 5, (s) => skull(0.014)(0.183, (s - 0.5) * 2.8)),
        0.007
      );
      for (const side of [-1, 1]) {
        kit.ball('solid', STEEL, [side * 0.151, 0.165, 0.005], [0.01, 0.05, 0.05]);
        kit.ball('solid', BRASS, [side * 0.158, HINGE + 0.01, 0], [0.012, 0.024, 0.024]);
        for (let i = 0; i < 6; i++) {
          const [x, y, z] = beak(0.045 + (i % 3) * 0.032, side * (0.24 + Math.floor(i / 3) * 0.16));
          if (near) kit.shape(BULB, 'solid', VOID, [x, y, z], [0.008, 0.011, 0.011]);
        }
      }
    });
  });

  const upper = modelled((kit) => {
    turned(kit, SHADE, [0.05, -BONE, 0.06, -0.2, 0.062, -0.05, 0, 0]);
    ball(kit, BRASS, [0, -BONE, 0], [0.06, 0.058, 0.064]);
  });
  const fore = modelled((kit) => {
    turned(kit, STEEL, [0.05, -0.27, 0.074, -0.17, 0.046, -0.168, 0.056, -0.06, 0.04, 0]);
    hoop(kit, -0.17, 0.074);
    ball(kit, SHADE, [0, -BONE, 0.004], [0.046, 0.056, 0.05]);
    for (let i = 0; near && i < 4; i++)
      kit.ball('solid', STEEL, [0.018, -BONE - 0.02, -0.034 + i * 0.024], [0.036, 0.042, 0.013]);
  });
  const leg = modelled((kit) => {
    if (dressed) {
      harness(kit, near);
      return;
    }
    turned(kit, SHADE, [0.062, -0.42, 0.09, -0.12, 0.08, 0.05]);
    turned(kit, STEEL, [0.046, -0.86, 0.073, -0.62, 0.058, -0.45]);
    ball(kit, BRASS, [0, -0.44, 0.015], [0.066, 0.07, 0.07]);
    ball(kit, SHADE, [0, -0.875, 0.06], [0.056, 0.045, 0.155]);
  });
  const eyes = modelled((kit) => {
    for (const side of [-1, 1])
      kit.shape(near ? EYE : BULB, 'solid', lit(0xffb347, 4), [side * 0.052, 0.168, 0.142], [0.023, 0.012, 0.014]);
  });
  return { trunk, helm, visor, upper, fore, leg, eyes };
}

const axe = new THREE.Shape();
axe.moveTo(0, -0.1);
axe.quadraticCurveTo(0.14, -0.05, 0.25, -0.22);
axe.quadraticCurveTo(0.36, 0.02, 0.25, 0.26);
axe.quadraticCurveTo(0.14, 0.08, 0, 0.12);
axe.lineTo(-0.2, 0.0);

export const halberd = () =>
  modelled((kit) => {
    kit.post('solid', 0x5a3a26, [0, -1.06, 0], 0.018, 2.3);
    const blade = new THREE.ExtrudeGeometry(axe, { depth: 0.014, bevelEnabled: false, curveSegments: 5 });
    kit.shape(blade, 'solid', STEEL, [0, 1.06, -0.007], [0.86, 0.86, 1]);
    kit.shape(CONE, 'solid', STEEL, [0, 1.22, 0], [0.028, 0.34, 0.028]);
    kit.post('solid', BRASS, [0, 1.2, 0], 0.028, 0.05);
    kit.post('solid', BRASS, [0, 0.92, 0], 0.026, 0.04);
  });

/** Hangs point down from its pommel. */
export const sword = () =>
  modelled((kit) => {
    kit.shape(new THREE.CylinderGeometry(1, 1, 1, 4), 'solid', STEEL, [0, -0.56, 0], [0.058, 0.72, 0.016]);
    kit.shape(new THREE.ConeGeometry(1, 1, 4), 'solid', STEEL, [0, -0.97, 0], [0.058, 0.1, 0.016], [Math.PI, 0, 0]);
    kit.slab('solid', SHADE, [0, -0.52, 0], [0.014, 0.58, 0.028]);
    kit.shape(CONE, 'solid', BRASS, [0, -0.21, 0], [0.034, 0.21, 0.03], [0, 0, Math.PI / 2 + 0.08]);
    kit.shape(CONE, 'solid', BRASS, [0, -0.21, 0], [0.034, 0.21, 0.03], [0, 0, -Math.PI / 2 - 0.08]);
    kit.ball('solid', BRASS, [0, -0.21, 0], [0.05, 0.046, 0.04]);
    kit.post('solid', 0x35202a, [0, -0.19, 0], 0.024, 0.2);
    kit.ball('solid', BRASS, [0, 0.02, 0], [0.042, 0.036, 0.042]);
    kit.ball('solid', 0xc41f44, [0, 0.055, 0], [0.034, 0.034, 0.034]);
  });
