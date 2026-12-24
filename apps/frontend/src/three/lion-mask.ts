import type * as THREE from 'three';
import type { Vec } from './figure-maths';
import { blend, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import { tuft } from './figure-tufts';

const TAU = Math.PI * 2;
const SCARLET: Tone = [0.4, 0.012, 0.018];
const WINE: Tone = [0.1, 0.008, 0.016];
const GOLD: Tone = [0.68, 0.4, 0.06];
const IVORY: Tone = [0.74, 0.69, 0.56];
const JADE: Tone = [0.012, 0.21, 0.17];
const INK: Tone = [0.012, 0.01, 0.014];

export const HINGE: Vec = [0, -0.2, 0.06];

const EYE: Vec = [0.215, 0.1, 0.33];
function skin(angle: number, y: number): Vec {
  const t = (y + 0.2) / 0.62;
  const shrink = Math.max(0, 1 - t ** 3) ** 0.45;
  const front = Math.cos(angle);
  const wide = Math.abs(Math.sin(angle));
  const brow = 0.055 * hill(y, 0.21, 0.07) * smooth(0.2, 0.7, front);
  const snout = 0.2 * smooth(0.02, -0.12, y) * smooth(0.72, 0.95, front);
  const socket = -0.06 * hill(wide, 0.5, 0.2) * hill(y, 0.1, 0.1) * smooth(0, 0.5, front);
  const cheek = 0.03 * hill(y, -0.08, 0.1) * hill(wide, 0.75, 0.2);
  const out = brow + snout + socket + cheek;
  return [
    Math.sin(angle) * (0.44 * shrink + cheek),
    y,
    front * ((front > 0 ? 0.4 : 0.3) * shrink) + out * Math.max(0, front) + (front > 0 ? 0 : 0.02),
  ];
}

function paint(angle: number, y: number): Tone {
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  const [across, up] = [Math.abs(turn) - 0.52, (y - 0.1) / 0.3];
  const eye = Math.hypot(across * 0.9, up * 0.62);
  if (eye < 0.36) return blend(blend(IVORY, JADE, smooth(0.19, 0.23, eye)), GOLD, smooth(0.25, 0.3, eye));
  if (Math.cos(turn) < -0.1) return Math.sin(y * 30 + Math.cos(angle * 6) * 2) > 0.5 ? GOLD : SCARLET;
  if (Math.abs(turn) < 0.16 && y > 0.12) return Math.sin(y * 58) > 0.1 ? GOLD : INK;
  const flame = Math.sin(Math.atan2(up, across) * 7 + eye * 15);
  const ground = blend(SCARLET, IVORY, smooth(-0.09, -0.14, y) * smooth(0.6, 0.75, Math.cos(turn)));
  return blend(blend(ground, JADE, smooth(0.2, 0.5, flame)), GOLD, smooth(0.5, 0.8, flame));
}

function eyes(sculpt: Sculpt) {
  const [columns, rows] = [16, 12];
  for (const side of [1, -1]) {
    const [x, y, z] = [EYE[0] * side, EYE[1], EYE[2]];
    sculpt.sheet(rows + 1, columns, (r, c) => {
      const lat = (r / rows) * Math.PI;
      const turn = (c / columns) * TAU;
      const [out, ahead] = [Math.sin(lat) * 0.108, -Math.cos(lat) * 0.108];
      const white: Tone = [0.8, 0.78, 0.72];
      const iris: Tone = [0.2, 0.1, 0.02];
      const tone = lat > 2.66 ? INK : lat > 2.4 ? iris : lat > 2.26 ? GOLD : white;
      return {
        x: x + Math.cos(turn) * out + ahead * 0.12 * side,
        y: y + Math.sin(turn) * out - ahead * 0.05,
        z: z + ahead,
        tone,
      };
    });
    sculpt.ball(x + 0.045 * side, y + 0.035, z + 0.1, 0.012, 0.012, 0.006, 6, 4, [1, 1, 1]);
    const lashes = 13;
    for (let i = 0; i < lashes; i++) {
      const turn = mix(-0.15, Math.PI + 0.15, i / (lashes - 1));
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      tuft(sculpt, true, {
        root: [x + c * 0.11, y + s * 0.1 + 0.02, z + 0.03],
        reach: [c * 0.045, s * 0.055, 0.045],
        wide: 0.032,
        tone: IVORY,
        droop: 0.012,
      });
    }
    sculpt.sheet(6, columns, (r, c) => {
      const lat = mix(0.42, 1.35, r / 5);
      const turn = (c / columns) * TAU;
      const out = Math.cos(lat) * 0.119;
      return {
        x: x + Math.sin(turn) * out,
        y: y + 0.012 + Math.sin(lat) * 0.119,
        z: z + Math.cos(turn) * out * 0.95,
        tone: SCARLET,
      };
    });
  }
}

function snout(sculpt: Sculpt) {
  const columns = 14;
  sculpt.ball(0, -0.07, 0.6, 0.095, 0.058, 0.06, columns, 9, JADE);
  for (const side of [1, -1]) {
    sculpt.ball(side * 0.075, -0.082, 0.6, 0.05, 0.044, 0.05, columns, 8, JADE);
    sculpt.ball(side * 0.07, -0.09, 0.644, 0.017, 0.012, 0.008, 7, 4, INK);
  }
  const teeth = 9;
  for (let i = 0; i < teeth; i++) {
    const turn = mix(-0.62, 0.62, i / (teeth - 1));
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const fang = i === 1 || i === teeth - 2 ? 1.7 : 1;
    sculpt.block([s * 0.4, -0.2 - 0.045 * fang, c * 0.56 - 0.02], [0.05, 0.05 * fang, 0.03], {
      tone: IVORY,
      top: 1.25,
      foot: 1,
    });
  }
}

function trimmings(sculpt: Sculpt) {
  const ruff = 44;
  for (let i = 0; i < ruff; i++) {
    const turn = mix(-0.72, Math.PI + 0.72, i / (ruff - 1));
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    for (const [layer, tone] of [IVORY, GOLD].entries()) {
      const out = 1 - layer * 0.1;
      tuft(sculpt, true, {
        root: [c * 0.43 * out, 0.1 + s * 0.31 * out, 0.02 + layer * 0.07],
        reach: [
          c * 0.105 + 0.016 * Math.sin(i * 7),
          s * 0.1 + 0.016 * Math.cos(i * 5),
          (layer ? 0.05 : -0.04) + 0.02 * Math.sin(i * 3),
        ],
        wide: 0.052,
        tone,
        droop: 0.03,
      });
    }
  }
  const lip = 26;
  for (let i = 0; i < lip; i++) {
    const turn = mix(-1.35, 1.35, i / (lip - 1));
    const [x, y, z] = skin(turn, -0.17);
    tuft(sculpt, true, {
      root: [x, y, z],
      reach: [Math.sin(turn) * 0.04, -0.04 - 0.01 * (i % 2), Math.cos(turn) * 0.035],
      wide: 0.036,
      tone: i % 2 ? IVORY : GOLD,
    });
  }
  const horn = [
    [0, 0.062, GOLD],
    [0.06, 0.056, GOLD],
    [0.061, 0.053, JADE],
    [0.12, 0.043, JADE],
    [0.121, 0.04, GOLD],
    [0.18, 0.028, GOLD],
    [0.181, 0.026, SCARLET],
    [0.235, 0.02, SCARLET],
    [0.25, 0, SCARLET],
  ] as const;
  sculpt.sheet(horn.length, 12, (r, c) => {
    const [up, wide, tone] = horn[r];
    const angle = (c / 12) * TAU;
    return { x: Math.sin(angle) * wide, y: 0.385 + up, z: 0.03 + Math.cos(angle) * wide - up * up * 1.1, tone };
  });
  const disc: readonly (readonly [number, number, Tone])[] = [
    [0.068, 0, GOLD],
    [0.068, 0.016, GOLD],
    [0.05, 0.018, GOLD],
    [0.049, 0.014, [0.62, 0.68, 0.76]],
    [0, 0.018, [0.75, 0.8, 0.88]],
  ];
  sculpt.sheet(disc.length, 18, (r, c) => {
    const [wide, out, tone] = disc[r];
    const angle = (c / 18) * TAU;
    return {
      x: Math.sin(angle) * wide,
      y: 0.262 + Math.cos(angle) * wide,
      z: 0.438 + out - 0.34 * Math.cos(angle) * wide,
      tone,
    };
  });
  for (const [x, y, z, r] of [
    [0.13, 0.51, 0.26, 0.042],
    [-0.13, 0.51, 0.26, 0.042],
    [0.31, 0.45, 0.17, 0.036],
    [-0.31, 0.45, 0.17, 0.036],
  ]) {
    sculpt.bar([x * 0.85, y - 0.16, z - 0.05], [x, y, z], 0.004, 0.003, 4, INK);
    sculpt.ball(x, y, z, r, r, r, 9, 7, [0.5, 0.025, 0.03]);
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 9; i++) {
      const turn = mix(-0.5, 1.5, i / 8);
      tuft(sculpt, true, {
        root: [side * 0.45, 0.17, 0.05],
        reach: [side * (0.1 + 0.09 * Math.cos(turn)), 0.17 * Math.sin(turn), 0.05],
        wide: 0.05,
        tone: i % 2 ? [0.5, 0.1, 0.02] : GOLD,
        droop: 0.03,
      });
    }
  }
}

export function lionMask(): THREE.BufferGeometry {
  const [rows, columns] = [34, 72];
  const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
    const y = r === rows - 1 ? 0.42 : mix(-0.2, 0.42, (r / (rows - 1)) ** 0.9);
    const angle = (c / columns) * TAU;
    const [x, up, z] = skin(angle, y);
    return { x, y: up, z, tone: paint(angle, y) };
  });
  eyes(sculpt);
  snout(sculpt);
  trimmings(sculpt);
  return sculpt.finish();
}

export function lionJaw(): THREE.BufferGeometry {
  const columns = 24;
  const rim = (turn: number, size: number, y: number): Vec => [
    Math.sin(turn) * 0.36 * size,
    y,
    Math.cos(turn) * 0.44 * size * smooth(-0.6, 0.4, Math.cos(turn)) + 0.03,
  ];
  const shell: readonly (readonly [size: number, y: number, tone: Tone])[] = [
    [0, -0.12, SCARLET],
    [0.6, -0.12, SCARLET],
    [0.92, -0.08, SCARLET],
    [1, -0.03, GOLD],
    [1, -0.018, GOLD],
    [0.93, -0.015, WINE],
    [0.7, -0.05, [0.36, 0.05, 0.06]],
    [0, -0.045, [0.42, 0.07, 0.08]],
  ];
  const sculpt = new Sculpt().sheet(shell.length, columns, (r, c) => {
    const [size, y, tone] = shell[r];
    const [x, up, z] = rim((c / columns) * TAU, size, y);
    return { x, y: up, z, tone };
  });
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = rim(mix(-0.75, 0.75, i / 7), 0.9, -0.02);
    sculpt.block([x, y, z], [0.045, 0.036, 0.026], { tone: IVORY, foot: 1, top: 0.8 });
  }
  const beard = 40;
  for (let i = 0; i < beard; i++) {
    const across = (i / (beard - 1) - 0.5) * 2;
    const [x, y, z] = rim(across * 1.15, 0.94, -0.06);
    const long = 0.34 * (1 - 0.55 * across ** 2) * (0.86 + 0.14 * Math.sin(i * 5.3));
    tuft(sculpt, true, {
      root: [x, y, z],
      reach: [across * 0.05, -long, 0.03 + 0.02 * Math.sin(i * 3.7)],
      wide: 0.036,
      tone: i % 4 === 1 ? [0.6, 0.46, 0.2] : IVORY,
    });
  }
  return sculpt.finish();
}
