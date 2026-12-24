import * as THREE from 'three';
import { paintedLater } from './paint-later';
import type { Ctx } from './street-atlas';

export type Guest = 'cat' | 'plant' | 'reader' | 'pianist' | 'dancers' | 'telly' | 'lookout' | 'drinkers';

type Spot = readonly [number, number];

interface Pose {
  /** The picture is this wide as well as tall, in metres; the rest is cut off. */
  tall: number;
  back: number;
  onSill?: boolean;
  /** In metres: x from the middle, y up from the feet. */
  draw: (ctx: Ctx) => void;
}

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, turn = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
};

const shape = (ctx: Ctx, points: readonly Spot[]) => {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
};

const limb = (ctx: Ctx, width: number, points: readonly Spot[]) => {
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
};

function bust(ctx: Ctx, x: number, y: number, way: number, broad = 0.2) {
  oval(ctx, x + way * 0.015, y + 0.21, 0.082, 0.108, -way * 0.12);
  limb(ctx, 0.1, [
    [x, y - 0.06],
    [x + way * 0.01, y + 0.12],
  ]);
  ctx.beginPath();
  ctx.moveTo(x - broad, y - 0.62);
  ctx.quadraticCurveTo(x - broad * 1.12, y - 0.02, x - 0.06, y + 0.04);
  ctx.lineTo(x + 0.06, y + 0.04);
  ctx.quadraticCurveTo(x + broad * 1.12, y - 0.02, x + broad, y - 0.62);
  ctx.fill();
}

const POSES: Record<Guest, Pose> = {
  cat: {
    tall: 0.56,
    back: 0.07,
    onSill: true,
    draw: (ctx) => {
      oval(ctx, 0.02, 0.13, 0.085, 0.14);
      oval(ctx, 0, 0.3, 0.066, 0.058);
      for (const side of [-1, 1])
        shape(ctx, [
          [side * 0.062, 0.31],
          [side * 0.052, 0.39],
          [side * 0.012, 0.345],
        ]);
      limb(ctx, 0.03, [
        [0.08, 0.03],
        [0.17, 0.02],
        [0.21, 0.07],
        [0.2, 0.15],
        [0.225, 0.19],
      ]);
      for (const x of [-0.04, 0.03]) oval(ctx, x, 0.012, 0.03, 0.014);
    },
  },
  plant: {
    tall: 0.72,
    back: 0.07,
    onSill: true,
    draw: (ctx) => {
      shape(ctx, [
        [-0.075, 0],
        [0.075, 0],
        [0.1, 0.17],
        [-0.1, 0.17],
      ]);
      for (let i = -4; i <= 4; i++) {
        const lean = i * 0.21;
        const reach = 0.34 - Math.abs(i) * 0.018 + (i % 2 ? 0.05 : 0);
        const [x, y] = [Math.sin(lean) * reach * 0.62, 0.17 + Math.cos(lean) * reach * 0.62];
        limb(ctx, 0.012, [
          [0, 0.16],
          [x, y],
        ]);
        oval(ctx, x, y, 0.036, reach * 0.42, -lean);
      }
    },
  },
  reader: {
    tall: 1.86,
    back: 0.75,
    draw: (ctx) => {
      bust(ctx, -0.12, 1.42, 1);
      shape(ctx, [
        [-0.32, 0.9],
        [0.08, 0.9],
        [0.06, 0],
        [-0.3, 0],
      ]);
      limb(ctx, 0.095, [
        [-0.02, 1.36],
        [0.06, 1.1],
        [0.24, 1.2],
      ]);
      shape(ctx, [
        [0.14, 1.04],
        [0.3, 1.1],
        [0.36, 1.46],
        [0.2, 1.42],
      ]);
      shape(ctx, [
        [0.3, 1.1],
        [0.5, 1.02],
        [0.56, 1.4],
        [0.36, 1.46],
      ]);
      oval(ctx, -0.155, 1.7, 0.075, 0.06);
    },
  },
  pianist: {
    tall: 1.7,
    back: 0.85,
    draw: (ctx) => {
      ctx.fillRect(0.2, 0, 0.5, 1.22);
      ctx.fillRect(0.16, 1.2, 0.58, 0.05);
      ctx.fillRect(-0.02, 0.68, 0.26, 0.1);
      shape(ctx, [
        [0.2, 1.25],
        [0.26, 1.25],
        [0.4, 1.5],
        [0.34, 1.52],
      ]);
      ctx.fillRect(0.52, 1.25, 0.03, 0.2);
      oval(ctx, 0.535, 1.47, 0.03, 0.05);
      kneel(ctx);
      bust(ctx, -0.36, 1.12, 1, 0.19);
      oval(ctx, -0.42, 1.42, 0.055, 0.05);
      limb(ctx, 0.085, [
        [-0.28, 1.02],
        [-0.14, 0.82],
        [0.06, 0.84],
      ]);
    },
  },
  dancers: {
    tall: 1.95,
    back: 0.95,
    draw: (ctx) => {
      bust(ctx, -0.2, 1.48, 1);
      bust(ctx, 0.17, 1.36, -1, 0.17);
      shape(ctx, [
        [-0.38, 0.95],
        [-0.02, 0.95],
        [-0.06, 0],
        [-0.34, 0],
      ]);
      shape(ctx, [
        [0.02, 0.9],
        [0.33, 0.9],
        [0.56, 0.28],
        [0.02, 0.22],
      ]);
      limb(ctx, 0.085, [
        [-0.04, 1.42],
        [0.36, 1.42],
        [0.56, 1.66],
      ]);
      limb(ctx, 0.075, [
        [0.06, 1.3],
        [-0.12, 1.28],
      ]);
      oval(ctx, 0.23, 1.55, 0.07, 0.085);
      for (const x of [0.12, 0.3])
        limb(ctx, 0.06, [
          [x, 0.3],
          [x + 0.02, 0],
        ]);
    },
  },
  telly: {
    tall: 1.62,
    back: 0.9,
    draw: (ctx) => {
      bust(ctx, 0.04, 1.02, -1);
      ctx.beginPath();
      ctx.moveTo(-0.42, 0);
      ctx.lineTo(-0.42, 0.86);
      ctx.quadraticCurveTo(-0.4, 1.06, -0.24, 1);
      ctx.quadraticCurveTo(0, 0.86, 0.24, 1);
      ctx.quadraticCurveTo(0.42, 1.06, 0.44, 0.86);
      ctx.lineTo(0.44, 0);
      ctx.fill();
    },
  },
  lookout: {
    tall: 1.95,
    back: 0.55,
    draw: (ctx) => {
      bust(ctx, -0.08, 1.44, 1, 0.23);
      shape(ctx, [
        [-0.34, 0.95],
        [0.16, 0.95],
        [0.2, 0.1],
        [-0.36, 0.1],
      ]);
      shape(ctx, [
        [-0.2, 1.47],
        [-0.17, 1.6],
        [-0.05, 1.5],
        [0.05, 1.6],
        [0.06, 1.47],
      ]);
      oval(ctx, -0.07, 1.735, 0.17, 0.026);
      shape(ctx, [
        [-0.165, 1.735],
        [-0.15, 1.86],
        [-0.06, 1.84],
        [0.02, 1.86],
        [0.035, 1.735],
      ]);
      limb(ctx, 0.095, [
        [0.06, 1.34],
        [0.24, 1.38],
        [0.12, 1.62],
      ]);
      limb(ctx, 0.05, [
        [0.03, 1.64],
        [0.24, 1.655],
      ]);
      limb(ctx, 0.066, [
        [0.24, 1.655],
        [0.4, 1.665],
      ]);
    },
  },
  drinkers: {
    tall: 1.95,
    back: 0.8,
    draw: (ctx) => {
      for (const side of [-1, 1] as const) {
        const tall = side < 0 ? 1.46 : 1.36;
        bust(ctx, side * 0.36, tall, -side as 1 | -1);
        shape(ctx, [
          [side * 0.36 - 0.18, 0.95],
          [side * 0.36 + 0.18, 0.95],
          [side * 0.36 + 0.14, 0],
          [side * 0.36 - 0.14, 0],
        ]);
        limb(ctx, 0.085, [
          [side * 0.24, tall - 0.08],
          [side * 0.16, 1.12],
          [side * 0.07, side < 0 ? 1.34 : 1.24],
        ]);
        const cup = side < 0 ? 1.32 : 1.22;
        shape(ctx, [
          [side * 0.07 - 0.032, cup],
          [side * 0.07 + 0.032, cup],
          [side * 0.07 + 0.042, cup + 0.15],
          [side * 0.07 - 0.042, cup + 0.15],
        ]);
      }
      ctx.fillRect(-0.3, 1.02, 0.6, 0.035);
      ctx.fillRect(-0.02, 0, 0.04, 1.02);
    },
  },
};

function kneel(ctx: Ctx) {
  limb(ctx, 0.15, [
    [-0.38, 0.52],
    [-0.02, 0.54],
    [0, 0.06],
  ]);
  ctx.fillRect(-0.58, 0.4, 0.42, 0.07);
  for (const x of [-0.55, -0.22]) ctx.fillRect(x, 0, 0.04, 0.42);
}

const NAMES = Object.keys(POSES) as Guest[];
const COLUMNS = 4;
const ROWS = Math.ceil(NAMES.length / COLUMNS);
const CELL = 256;

export const guestNumber = (guest: Guest | undefined): number => (guest ? NAMES.indexOf(guest) + 1 : 0);

const inOrder = (value: (pose: Pose) => number) =>
  NAMES.map((name, i) => `who < ${i + 1}.5 ? ${value(POSES[name]).toFixed(3)} : `).join('');

export const GUEST_LOOK = /* glsl */ `
  uniform sampler2D roomGuests;
  float roomGuestTall(float who) { return ${inOrder(({ tall }) => tall)} 1.; }
  float roomGuestBack(float who) { return ${inOrder(({ back }) => back)} 1.; }
  float roomGuestSill(float who) { return ${inOrder(({ onSill }) => (onSill ? 1 : 0))} 0.; }
  float roomGuestLit(float who) { return step(abs(who - ${guestNumber('telly')}.), .5); }

  float roomGuest(vec2 at, float who, float middle, float foot, float way, float soft) {
    float tall = roomGuestTall(who);
    vec2 spot = vec2((at.x - middle) * way / tall + .5, (at.y - foot) / tall);
    if (min(spot.x, spot.y) < 0. || max(spot.x, spot.y) > 1.) return 0.;
    vec2 cell = vec2(mod(who - 1., ${COLUMNS}.), floor((who - 1.) / ${COLUMNS}.));
    float blur = log2(max(1., soft * 2. / tall * ${CELL}.));
    vec2 inside = clamp(spot, .012, .988);
    return textureLod(roomGuests, vec2((cell.x + inside.x) / ${COLUMNS}., 1. - (cell.y + 1. - inside.y) / ${ROWS}.), blur).r;
  }`;

let sheet: THREE.CanvasTexture | undefined;

export function guestSheet(): THREE.CanvasTexture {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  sheet = paintedLater(new THREE.CanvasTexture(canvas), () => paintGuests(canvas));
  sheet.format = THREE.RedFormat;
  sheet.colorSpace = THREE.NoColorSpace;
  return sheet;
}

function paintGuests(canvas: HTMLCanvasElement) {
  [canvas.width, canvas.height] = [COLUMNS * CELL, ROWS * CELL];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  NAMES.forEach((name, i) => {
    const { tall, draw } = POSES[name];
    ctx.save();
    ctx.translate((i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL);
    ctx.beginPath();
    ctx.rect(0, 0, CELL, CELL);
    ctx.clip();
    ctx.translate(CELL / 2, CELL);
    ctx.scale(CELL / tall, -CELL / tall);
    draw(ctx);
    ctx.restore();
  });
  return canvas;
}
