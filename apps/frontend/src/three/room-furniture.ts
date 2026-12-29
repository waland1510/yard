import {
  area,
  arm,
  CROWD,
  face,
  limb,
  line,
  NECK,
  nape,
  oval,
  profile,
  type Spot,
  shaded,
  tone,
  torso,
} from './painted-people';
import { makeRng } from './rng';
import { tableForTwo } from './room-guests';
import type { Picture, RoomKind } from './room-picture';
import { block, bouquet, dialFace, spines, vessel, write } from './stock-art';
import type { Ctx } from './street-atlas';
import { drawingOf, type PrintName, sizeOf } from './window-prints';

type Draw = Picture['draw'];

const NEAR = 170;
const FAR = 150;
const [OAK, WALNUT, CREAM] = ['#80583a', '#4a2e1e', '#e9e1cf'];

function lamp(ctx: Ctx, [x, y]: Spot, colour: string) {
  oval(ctx, tone(colour, 0.6), [x, y + 0.008], 0.07, 0.016);
  line(ctx, tone(colour, 0.9), 0.014, [
    [x, y],
    [x, y + 0.28],
    [x + 0.09, y + 0.4],
  ]);
  area(ctx, shaded(ctx, colour, [x, y + 0.44], [x + 0.18, y + 0.32]), [
    [x + 0.05, y + 0.44],
    [x + 0.13, y + 0.44],
    [x + 0.2, y + 0.33],
    [x + 0.03, y + 0.33],
  ]);
  area(ctx, 'rgba(255, 236, 188, 0.95)', [
    [x + 0.035, y + 0.33],
    [x + 0.195, y + 0.33],
    [x + 0.16, y + 0.318],
    [x + 0.07, y + 0.318],
  ]);
}

function screen(ctx: Ctx, [x, y]: Spot, variant: number) {
  block(ctx, '#2a2c31', x - 0.11, y, 0.22, 0.016);
  block(ctx, '#2a2c31', x - 0.022, y, 0.044, 0.1);
  block(ctx, '#1b1d22', x - 0.27, y + 0.08, 0.54, 0.34);
  ctx.fillStyle = variant % 2 ? '#dfe9f2' : '#1f3b58';
  ctx.fillRect(x - 0.252, y + 0.1, 0.504, 0.302);
  if (variant % 2) {
    ctx.fillStyle = '#3f6fa0';
    ctx.fillRect(x - 0.252, y + 0.376, 0.504, 0.026);
    ctx.fillStyle = 'rgba(50, 60, 74, 0.75)';
    for (let i = 0; i < 9; i++) ctx.fillRect(x - 0.22, y + 0.128 + i * 0.026, 0.2 + ((i * 7) % 5) * 0.045, 0.01);
    return;
  }
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 3 ? '#6fb7d9' : '#f0c25a';
    ctx.fillRect(x - 0.22 + i * 0.056, y + 0.125, 0.036, 0.04 + ((i * 5) % 7) * 0.028);
  }
  line(ctx, '#f27a5a', 0.01, [
    [x - 0.21, y + 0.24],
    [x - 0.09, y + 0.29],
    [x + 0.03, y + 0.26],
    [x + 0.21, y + 0.36],
  ]);
}

function papers(ctx: Ctx, x: number, y: number, count: number) {
  for (let i = 0; i < count; i++)
    block(ctx, i % 4 === 2 ? '#c9b27a' : '#ece6d8', x + ((i * 7) % 3) * 0.008, y + i * 0.012, 0.22, 0.011);
}

function desk(ctx: Ctx, from: number, wide: number, colour: string) {
  for (const x of [from + 0.02, from + wide - 0.44]) {
    block(ctx, colour, x, 0, 0.42, 0.7);
    for (const y of [0.05, 0.27, 0.49]) {
      ctx.strokeStyle = tone(colour, 0.45, 0.8);
      ctx.lineWidth = 0.007;
      ctx.strokeRect(x + 0.03, y, 0.36, 0.18);
      block(ctx, '#c8a45c', x + 0.17, y + 0.085, 0.08, 0.018);
    }
  }
  block(ctx, colour, from - 0.03, 0.7, wide + 0.06, 0.045);
}

function officeChair(ctx: Ctx, x: number, colour: string) {
  line(ctx, '#33363c', 0.03, [
    [x, 0.1],
    [x, 0.45],
  ]);
  for (const side of [-1, 1])
    line(ctx, '#33363c', 0.025, [
      [x, 0.12],
      [x + side * 0.24, 0.05],
    ]);
  for (const at of [-0.24, 0, 0.24]) oval(ctx, '#17181b', [x + at, 0.03], 0.03, 0.03);
  ctx.fillStyle = shaded(ctx, colour, [x - 0.2, 0.55], [x + 0.2, 0.42]);
  ctx.beginPath();
  ctx.roundRect(x - 0.24, 0.43, 0.48, 0.09, 0.04);
  ctx.fill();
  ctx.fillStyle = shaded(ctx, colour, [x - 0.2, 1.08], [x + 0.2, 0.6]);
  ctx.beginPath();
  ctx.roundRect(x - 0.21, 0.58, 0.42, 0.52, 0.1);
  ctx.fill();
}

const palm = (ctx: Ctx, x: number, y: number, size: number) => {
  for (let i = -4; i <= 4; i++) {
    const lean = i * 0.3;
    const reach = size * (1 - Math.abs(i) * 0.05);
    const tip: Spot = [x + Math.sin(lean) * reach, y + Math.cos(lean) * reach * (1 - Math.abs(i) * 0.07)];
    line(ctx, '#3c5e36', 0.012, [[x, y], tip]);
    for (let k = 3; k < 10; k++) {
      const at: Spot = [x + ((tip[0] - x) * k) / 9, y + ((tip[1] - y) * k) / 9];
      for (const side of [-1, 1])
        oval(
          ctx,
          k % 2 ? '#5b8a4d' : '#477341',
          [at[0] + side * 0.035 * Math.cos(lean), at[1] - side * 0.035 * Math.sin(lean)],
          0.045,
          0.012,
          -lean + side * 0.7
        );
    }
  }
  vessel(ctx, '#c9bfa8', x, 0, [
    [0.11, 0],
    [0.16, y],
  ]);
};

const sofa: Draw = (ctx) => {
  const cloth = '#4d6a6c';
  for (const x of [-0.86, 0.86]) block(ctx, WALNUT, x - 0.03, 0, 0.06, 0.12);
  ctx.fillStyle = shaded(ctx, cloth, [-0.8, 0.9], [0.8, 0.2], 1.2, 0.62);
  ctx.beginPath();
  ctx.roundRect(-0.88, 0.16, 1.76, 0.7, 0.12);
  ctx.fill();
  for (const x of [-0.42, 0.42]) {
    ctx.fillStyle = shaded(ctx, cloth, [x - 0.3, 0.52], [x + 0.4, 0.3], 1.3, 0.66);
    ctx.beginPath();
    ctx.roundRect(x - 0.4, 0.3, 0.8, 0.2, 0.06);
    ctx.fill();
    line(ctx, tone(cloth, 0.45, 0.8), 0.008, [
      [x - 0.38, 0.305],
      [x + 0.38, 0.305],
    ]);
  }
  for (const [x, colour, turn] of [
    [-0.56, '#c9863a', 0.2],
    [0.55, '#a8453c', -0.24],
    [0.3, '#e2d6bb', 0.1],
  ] as const) {
    ctx.save();
    ctx.translate(x, 0.62);
    ctx.rotate(turn);
    ctx.fillStyle = shaded(ctx, colour, [-0.14, 0.14], [0.16, -0.14]);
    ctx.beginPath();
    ctx.roundRect(-0.16, -0.14, 0.32, 0.28, 0.06);
    ctx.fill();
    for (const y of [-0.06, 0, 0.06])
      line(ctx, tone(colour, 0.6, 0.6), 0.008, [
        [-0.13, y],
        [0.13, y],
      ]);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = shaded(ctx, cloth, [side * 0.9 - 0.12, 0.64], [side * 0.9 + 0.12, 0.1], 1.32, 0.56);
    ctx.beginPath();
    ctx.roundRect(side * 0.88 - 0.12, 0.1, 0.24, 0.56, 0.1);
    ctx.fill();
  }
  area(ctx, shaded(ctx, '#d9cdb0', [-0.3, 0.88], [0.1, 0.4]), [
    [-0.24, 0.87],
    [0.12, 0.87],
    [0.16, 0.36],
    [-0.2, 0.34],
  ]);
  for (let i = 0; i < 5; i++)
    line(ctx, i % 2 ? '#a8453c' : '#c9863a', 0.014, [
      [-0.23 + i * 0.008, 0.78 - i * 0.09],
      [0.125 + i * 0.008, 0.78 - i * 0.09],
    ]);
};

const table: Draw = (ctx) => {
  for (const side of [-1, 1]) {
    const x = side * 0.72;
    for (const at of [-0.17, 0.17])
      limb(ctx, OAK, 0.035, [
        [x + at, 0],
        [x + at * 0.9, 0.46],
      ]);
    block(ctx, '#8a4a34', x - 0.21, 0.45, 0.42, 0.045);
    for (const at of [-0.17, 0.17])
      limb(ctx, OAK, 0.032, [
        [x + at, 0.48],
        [x + at * 0.86, 0.98],
      ]);
    for (const y of [0.64, 0.8, 0.95]) block(ctx, OAK, x - 0.155, y, 0.31, 0.05);
  }
  line(ctx, WALNUT, 0.07, [
    [0, 0.04],
    [0, 0.7],
  ]);
  oval(ctx, WALNUT, [0, 0.04], 0.26, 0.04);
  area(ctx, shaded(ctx, '#eee6d6', [-0.5, 0.74], [0.6, 0.5], 1, 0.74), [
    [-0.6, 0.735],
    [0.6, 0.735],
    [0.64, 0.5],
    [0.42, 0.53],
    [0.2, 0.48],
    [-0.05, 0.53],
    [-0.3, 0.48],
    [-0.64, 0.51],
  ]);
  for (let i = -5; i <= 5; i++)
    line(ctx, 'rgba(168, 69, 60, 0.45)', 0.012, [
      [i * 0.11, 0.735],
      [i * 0.115, 0.52],
    ]);
  oval(ctx, '#f6efe0', [0, 0.74], 0.61, 0.045);
  bouquet(ctx, makeRng(21), [0.02, 0.98], 0.3, '#d9743f');
  vessel(ctx, '#3f6c7c', 0.02, 0.75, [
    [0.05, 0],
    [0.085, 0.09],
    [0.045, 0.19],
    [0.06, 0.23],
  ]);
  vessel(ctx, '#d8cdb6', -0.36, 0.75, [
    [0.05, 0],
    [0.09, 0.06],
    [0.075, 0.12],
    [0.03, 0.15],
  ]);
  line(ctx, '#c6baa1', 0.018, [
    [-0.29, 0.8],
    [-0.21, 0.87],
  ]);
  for (const x of [0.28, 0.46]) {
    oval(ctx, '#dfe6e8', [x, 0.755], 0.075, 0.012);
    vessel(ctx, '#ece5d4', x, 0.76, [
      [0.026, 0],
      [0.042, 0.065],
    ]);
  }
};

const armchairAndLamp: Draw = (ctx) => {
  const cloth = '#7c4336';
  line(ctx, '#a9843f', 0.022, [
    [0.72, 0.03],
    [0.72, 1.34],
  ]);
  oval(ctx, '#8a6a30', [0.72, 0.025], 0.15, 0.025);
  area(ctx, shaded(ctx, '#f0d9a6', [0.6, 1.66], [0.9, 1.3], 1.3, 0.92), [
    [0.62, 1.64],
    [0.82, 1.64],
    [0.95, 1.32],
    [0.49, 1.32],
  ]);
  for (const x of [-0.5, 0.2]) block(ctx, WALNUT, x, 0, 0.05, 0.12);
  ctx.fillStyle = shaded(ctx, cloth, [-0.5, 1.1], [0.3, 0.2], 1.2, 0.6);
  ctx.beginPath();
  ctx.moveTo(-0.52, 0.12);
  ctx.lineTo(-0.52, 0.9);
  ctx.bezierCurveTo(-0.5, 1.2, 0.2, 1.2, 0.24, 0.9);
  ctx.lineTo(0.24, 0.12);
  ctx.fill();
  for (const [x, y] of [
    [-0.3, 0.9],
    [-0.14, 0.98],
    [0.02, 0.9],
    [-0.14, 0.78],
  ])
    oval(ctx, tone(cloth, 0.45), [x, y], 0.013, 0.013);
  ctx.fillStyle = shaded(ctx, '#8f5140', [-0.4, 0.56], [0.2, 0.3], 1.24, 0.7);
  ctx.beginPath();
  ctx.roundRect(-0.42, 0.34, 0.56, 0.2, 0.07);
  ctx.fill();
  for (const x of [-0.53, 0.25]) {
    ctx.fillStyle = shaded(ctx, cloth, [x - 0.1, 0.68], [x + 0.1, 0.1], 1.3, 0.55);
    ctx.beginPath();
    ctx.roundRect(x - 0.1, 0.1, 0.2, 0.58, 0.09);
    ctx.fill();
  }
  area(ctx, '#ece4d2', [
    [-0.26, 0.55],
    [-0.02, 0.55],
    [0.02, 0.6],
    [-0.13, 0.57],
    [-0.29, 0.61],
  ]);
  for (const y of [0.24, 0.48]) block(ctx, OAK, 0.42, y, 0.24, 0.022);
  for (const x of [0.43, 0.625]) block(ctx, OAK, x, 0, 0.022, 0.5);
  spines(ctx, makeRng(31), 0.45, 0.62, 0.262, 0.19);
  vessel(ctx, '#d9d0bb', 0.54, 0.502, [
    [0.028, 0],
    [0.044, 0.07],
  ]);
};

const sideboard: Draw = (ctx) => {
  for (const x of [-0.8, 0.74]) block(ctx, WALNUT, x, 0, 0.06, 0.16);
  block(ctx, '#6a4329', -0.85, 0.14, 1.7, 0.66);
  for (const x of [-0.82, -0.27, 0.28]) {
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.lineWidth = 0.01;
    ctx.strokeRect(x, 0.18, 0.54, 0.38);
    ctx.strokeRect(x, 0.6, 0.54, 0.16);
    block(ctx, '#c8a45c', x + 0.24, 0.67, 0.06, 0.02);
    oval(ctx, '#c8a45c', [x + (x < 0 ? 0.49 : 0.05), 0.38], 0.014, 0.014);
  }
  block(ctx, '#7d5233', -0.88, 0.8, 1.76, 0.04);
  block(ctx, '#8d5a34', -0.72, 0.84, 0.5, 0.3);
  ctx.fillStyle = '#d8c393';
  ctx.fillRect(-0.7, 0.88, 0.27, 0.23);
  for (let i = 0; i < 9; i++)
    line(ctx, 'rgba(90, 60, 30, 0.6)', 0.006, [
      [-0.69 + i * 0.03, 0.88],
      [-0.69 + i * 0.03, 1.1],
    ]);
  oval(ctx, '#f6e2a4', [-0.33, 1.04], 0.066, 0.05);
  for (const x of [-0.38, -0.28]) oval(ctx, '#2a1a12', [x, 0.91], 0.022, 0.022);
  for (const [x, w, h] of [
    [-0.08, 0.15, 0.2],
    [0.1, 0.12, 0.15],
  ]) {
    block(ctx, '#b9924a', x, 0.84, w, h);
    ctx.fillStyle = '#dcd2bf';
    ctx.fillRect(x + 0.014, 0.855, w - 0.028, h - 0.03);
    oval(ctx, '#7a5a44', [x + w / 2, 0.86 + h * 0.52], w * 0.17, h * 0.17);
    oval(ctx, '#3d4a5e', [x + w / 2, 0.865 + h * 0.14], w * 0.3, h * 0.14);
  }
  bouquet(ctx, makeRng(14), [0.46, 1.08], 0.27, '#8f68b4');
  vessel(ctx, CREAM, 0.46, 0.84, [
    [0.05, 0],
    [0.08, 0.1],
    [0.04, 0.22],
    [0.055, 0.25],
  ]);
  for (const x of [0.68, 0.78]) {
    line(ctx, '#c8a45c', 0.018, [
      [x, 0.84],
      [x, 1.0],
    ]);
    block(ctx, '#f2ead6', x - 0.012, 1.0, 0.024, 0.13);
    oval(ctx, '#ffd98a', [x, 1.155], 0.011, 0.024);
  }
};

const deskAtWork =
  (who: number, variant: number): Draw =>
  (ctx) => {
    const look = CROWD[who];
    officeChair(ctx, -0.3, '#3f4a55');
    torso(ctx, [-0.28, 1.12], look, { broad: 0.2, long: 0.5, turn: 0.5 });
    if (variant) profile(ctx, [-0.265, 1.12 + NECK], look);
    else face(ctx, [-0.275, 1.12 + NECK], look, 0.55);
    desk(ctx, -0.86, 1.72, variant ? '#8f6a45' : '#5d3c26');
    screen(ctx, [0.36, 0.745], variant);
    papers(ctx, -0.8, 0.745, 7);
    arm(ctx, look, [
      [-0.12, 1],
      [-0.06, 0.82],
      [0.02, 0.8],
    ]);
    arm(ctx, look, [
      [-0.46, 1],
      [-0.48, 0.84],
      [-0.3, 0.79],
    ]);
    block(ctx, '#2a2c31', -0.14, 0.747, 0.26, 0.018);
    vessel(ctx, '#b8433a', -0.5, 0.745, [
      [0.034, 0],
      [0.036, 0.08],
    ]);
    if (!variant) lamp(ctx, [0.72, 0.745], '#2f6a4c');
  };

const drawingDesk: Draw = (ctx) => {
  desk(ctx, -0.86, 1.72, '#6d4a30');
  screen(ctx, [-0.42, 0.745], 1);
  screen(ctx, [0.14, 0.745], 0);
  papers(ctx, 0.5, 0.745, 12);
  for (let i = 0; i < 4; i++)
    block(ctx, ['#a8473d', '#2f6170', '#6f8052', '#c79a4a'][i], -0.84 + i * 0.055, 0.745, 0.05, 0.28);
  officeChair(ctx, 0.1, '#5a2f34');
  vessel(ctx, '#3f6c7c', 0.79, 0.745, [
    [0.034, 0],
    [0.034, 0.09],
  ]);
  for (const x of [-0.016, 0, 0.018])
    line(ctx, x ? '#c9a14c' : '#a8473d', 0.008, [
      [0.79 + x, 0.8],
      [0.79 + x * 2.2, 0.92],
    ]);
};

const meeting: Draw = (ctx) => {
  palm(ctx, 0.74, 0.32, 0.86);
  for (const x of [-0.62, 0, 0.42]) officeChair(ctx, x, '#4b5663');
  oval(ctx, tone(OAK, 0.6), [-0.1, 0.72], 0.8, 0.06);
  oval(ctx, tone(OAK, 1.25), [-0.1, 0.745], 0.8, 0.055);
  line(ctx, '#3a2a1f', 0.09, [
    [-0.1, 0.06],
    [-0.1, 0.68],
  ]);
  oval(ctx, '#3a2a1f', [-0.1, 0.04], 0.34, 0.04);
  papers(ctx, -0.62, 0.76, 4);
  papers(ctx, 0.16, 0.76, 3);
  vessel(ctx, '#a9c0c8', -0.14, 0.76, [
    [0.05, 0],
    [0.066, 0.13],
    [0.04, 0.2],
    [0.05, 0.24],
  ]);
  for (const x of [-0.3, 0.02])
    vessel(ctx, '#c3d2d6', x, 0.76, [
      [0.024, 0],
      [0.032, 0.09],
    ]);
};

const chesterfield: Draw = (ctx) => {
  const hide = '#6a2a24';
  for (const x of [-0.84, 0.84]) block(ctx, WALNUT, x - 0.03, 0, 0.06, 0.12);
  ctx.fillStyle = shaded(ctx, hide, [0, 0.86], [0, 0.44], 1.2, 0.7);
  ctx.beginPath();
  ctx.roundRect(-0.94, 0.4, 1.88, 0.46, 0.1);
  ctx.fill();
  for (const [row, count] of [
    [0.66, 9],
    [0.54, 8],
  ])
    for (let i = 0; i < count; i++) oval(ctx, tone(hide, 0.42), [((i + 0.5) / count - 0.5) * 1.62, row], 0.014, 0.014);
  block(ctx, '#4a1d19', -0.86, 0.1, 1.72, 0.22);
  for (const x of [-0.46, 0.46]) {
    ctx.fillStyle = shaded(ctx, hide, [x, 0.5], [x, 0.3], 1.25, 0.8);
    ctx.beginPath();
    ctx.roundRect(x - 0.44, 0.3, 0.88, 0.18, 0.06);
    ctx.fill();
  }
  for (const side of [-1, 1]) {
    block(ctx, '#612721', side * 0.92 - 0.09, 0.1, 0.18, 0.5);
    oval(ctx, shaded(ctx, hide, [0, 0.8], [0, 0.55], 1.3, 0.8), [side * 0.92, 0.66], 0.12, 0.12);
    oval(ctx, tone(hide, 0.6), [side * 0.92, 0.66], 0.03, 0.03);
  }
  ctx.save();
  ctx.translate(-0.58, 0.46);
  ctx.rotate(0.14);
  block(ctx, '#2f4a5a', -0.2, 0, 0.4, 0.36);
  ctx.restore();
  block(ctx, WALNUT, -0.51, 0.38, 1.02, 0.036);
  for (const x of [-0.46, 0.44]) block(ctx, WALNUT, x, 0, 0.03, 0.38);
  block(ctx, '#3b2518', -0.45, 0.14, 0.9, 0.02);
  papers(ctx, -0.4, 0.416, 3);
  for (const [x, colour] of [
    [0.2, '#e9e1cf'],
    [0.34, '#3b6b7a'],
  ] as const)
    block(ctx, colour, x, 0.416, 0.075, 0.09);
};

const KEEPER = {
  ...CROWD[5],
  garment: 'apron',
  cloth: '#ece4d4',
  under: '#ece4d4',
  accent: '#3f5a48',
  scarf: undefined,
} as const;

function keeper(ctx: Ctx, x: number) {
  torso(ctx, [x, 1.42], KEEPER, { long: 0.6 });
  face(ctx, [x, 1.42 + NECK], KEEPER, 0.2);
}

function hands(ctx: Ctx, x: number) {
  for (const side of [-1, 1])
    arm(ctx, KEEPER, [
      [x + side * 0.19, 1.3],
      [x + side * 0.3, 1.1],
      [x + side * 0.17, 1.02],
    ]);
}

const counter: Draw = (ctx) => {
  keeper(ctx, -0.2);
  block(ctx, '#5f3d26', -1.1, 0, 2.2, 0.94);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = 'rgba(16, 8, 4, 0.6)';
    ctx.lineWidth = 0.012;
    ctx.strokeRect(-1.04 + i * 0.53, 0.12, 0.47, 0.7);
    line(ctx, 'rgba(255, 214, 160, 0.22)', 0.01, [
      [-1.02 + i * 0.53, 0.8],
      [-0.6 + i * 0.53, 0.8],
    ]);
  }
  block(ctx, '#8a5f3c', -1.14, 0.94, 2.28, 0.05);
  block(ctx, '#8d2f2a', 0.32, 0.99, 0.42, 0.18);
  area(ctx, shaded(ctx, '#a63a33', [0.34, 1.4], [0.7, 1.16]), [
    [0.34, 1.17],
    [0.72, 1.17],
    [0.66, 1.36],
    [0.4, 1.36],
  ]);
  block(ctx, '#17140f', 0.4, 1.36, 0.26, 0.11);
  write(ctx, '£4.20', [0.53, 1.415], 0.07, '#ffd98a', 0.22, '700 40px monospace');
  for (let i = 0; i < 12; i++)
    oval(ctx, '#f0e6d0', [0.4 + (i % 4) * 0.085, 1.21 + Math.floor(i / 4) * 0.045], 0.018, 0.014);
  for (const [x, colour] of [
    [-0.95, '#c8465a'],
    [-0.78, '#e0a63c'],
  ] as const) {
    vessel(ctx, '#b4c2c4', x, 0.99, [
      [0.066, 0],
      [0.072, 0.17],
      [0.05, 0.2],
    ]);
    for (let i = 0; i < 14; i++)
      oval(
        ctx,
        tone(colour, 0.85 + (i % 3) * 0.15),
        [x - 0.045 + (i % 4) * 0.03, 1.01 + Math.floor(i / 4) * 0.032],
        0.018,
        0.016
      );
    block(ctx, '#8d6a3a', x - 0.05, 1.185, 0.1, 0.03);
  }
  block(ctx, '#c6a877', 0.84, 0.99, 0.2, 0.26);
  for (const x of [0.9, 0.98])
    line(ctx, '#8d6f45', 0.01, [
      [x, 1.25],
      [x, 1.32],
    ]);
  hands(ctx, -0.2);
};

const taps: Draw = (ctx) => {
  keeper(ctx, 0.12);
  block(ctx, '#6b3f26', -1.1, 0, 2.2, 1);
  for (let i = 0; i < 4; i++) block(ctx, '#7d4c2e', -1.02 + i * 0.53, 0.24, 0.45, 0.64);
  line(ctx, '#b98d3e', 0.03, [
    [-1, 0.2],
    [1, 0.2],
  ]);
  block(ctx, '#8f5a38', -1.13, 1, 2.26, 0.06);
  hands(ctx, 0.12);
  for (const [i, badge] of ['#b8372f', '#2f6a4c', '#2f4a8a'].entries()) {
    block(ctx, '#1d1a18', -0.77 + i * 0.16, 1.06, 0.04, 0.32);
    oval(ctx, badge, [-0.75 + i * 0.16, 1.16], 0.045, 0.045);
  }
  for (const x of [-0.24, 0.62]) {
    vessel(ctx, '#c98a2e', x, 1.06, [
      [0.034, 0],
      [0.044, 0.13],
    ]);
    oval(ctx, '#f1e8d2', [x, 1.19], 0.044, 0.016);
  }
};

const cakes: Draw = (ctx) => {
  keeper(ctx, -0.02);
  block(ctx, CREAM, -1.1, 0, 2.2, 0.96);
  for (let i = 0; i < 4; i++) block(ctx, '#d8cdb4', -1.02 + i * 0.53, 0.16, 0.45, 0.68);
  block(ctx, OAK, -1.13, 0.96, 2.26, 0.045);
  hands(ctx, -0.02);
  block(ctx, '#a9554e', 0.35, 1, 0.66, 0.05);
  for (const [row, y] of [1.05, 1.27].entries()) {
    block(ctx, '#cfd6d6', 0.36, y - 0.012, 0.64, 0.012);
    for (const [i, icing] of ['#e8c9c4', '#7a4a2c', '#f3ead6'].entries()) {
      block(ctx, '#c08a4e', 0.4 + i * 0.2, y, 0.16, 0.06);
      block(ctx, icing, 0.395 + ((i + row) % 3) * 0.2, y + 0.06, 0.17, 0.035);
    }
  }
  ctx.fillStyle = 'rgba(214, 232, 236, 0.22)';
  ctx.fillRect(0.35, 1.05, 0.66, 0.42);
  for (const x of [-0.92, -0.76]) {
    vessel(ctx, '#f3efe4', x, 1, [
      [0.026, 0],
      [0.04, 0.07],
    ]);
  }
};

const customers: Draw = (ctx) => {
  const [one, two] = [CROWD[9], CROWD[10]];
  for (const [look, x, collar] of [
    [one, -0.52, 1.4],
    [two, 0.5, 1.47],
  ] as const) {
    for (const side of [-1, 1]) {
      limb(ctx, '#2f2c33', 0.13, [
        [x + side * 0.07, collar - 0.6],
        [x + side * 0.075, 0.08],
      ]);
      oval(ctx, '#15110f', [x + side * 0.08, 0.035], 0.07, 0.035);
    }
    torso(ctx, [x, collar], look, { behind: true, long: 0.68 });
    nape(ctx, [x, collar + NECK], look);
    arm(ctx, look, [
      [x + 0.2, collar - 0.12],
      [x + 0.25, collar - 0.38],
      [x + 0.22, collar - 0.56],
    ]);
    arm(ctx, look, [
      [x - 0.2, collar - 0.12],
      [x - 0.25, collar - 0.38],
      [x - 0.22, collar - 0.56],
    ]);
  }
  block(ctx, '#a63a33', -0.42, 0.44, 0.26, 0.32);
  write(ctx, 'SALE', [-0.29, 0.6], 0.09, '#f3ead6', 0.22, '800 40px Arial, sans-serif');
};

const pyramid: Draw = (ctx) => {
  block(ctx, '#74502f', -0.62, 0.6, 1.24, 0.05);
  for (const x of [-0.57, 0.52]) block(ctx, '#5b3d24', x, 0, 0.05, 0.6);
  area(ctx, shaded(ctx, '#7c2a34', [-0.5, 0.64], [0.5, 0.2], 1.1, 0.6), [
    [-0.63, 0.65],
    [0.63, 0.65],
    [0.63, 0.24],
    [-0.63, 0.24],
  ]);
  for (let i = -5; i <= 5; i++)
    line(ctx, 'rgba(30, 4, 8, 0.5)', 0.012, [
      [i * 0.115, 0.62],
      [i * 0.115, 0.25],
    ]);
  const dyes = ['#2f6170', '#c79a4a', '#d8ccb0', '#a8473d', '#6f8052'];
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - row; i++) {
      const [x, y] = [-0.44 + row * 0.11 + i * 0.22, 0.65 + row * 0.17];
      block(ctx, dyes[(row * 2 + i) % 5], x, y, 0.21, 0.165);
      line(ctx, '#efe0b4', 0.014, [
        [x + 0.105, y + 0.005],
        [x + 0.105, y + 0.158],
      ]);
      oval(ctx, '#efe0b4', [x + 0.105, y + 0.16], 0.03, 0.014);
    }
  block(ctx, CREAM, 0.2, 1.2, 0.34, 0.24);
  line(ctx, '#8d9095', 0.012, [
    [0.37, 0.98],
    [0.37, 1.2],
  ]);
  write(ctx, 'NEW IN', [0.37, 1.35], 0.07, '#7c1f1c', 0.3, '800 40px Arial, sans-serif');
  write(ctx, 'from £12', [0.37, 1.26], 0.055, '#2a2320', 0.3);
};

const pictureFrame = (ctx: Ctx, x: number, y: number, w: number, h: number, scene: number, frame = '#a98443') => {
  block(ctx, frame, x, y, w, h);
  const [l, b, iw, ih] = [x + 0.035, y + 0.035, w - 0.07, h - 0.07];
  ctx.save();
  ctx.beginPath();
  ctx.rect(l, b, iw, ih);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, b + ih, 0, b);
  sky.addColorStop(0, ['#7fa0b4', '#d9a46a', '#c8c2b0', '#4f6478'][scene % 4]);
  sky.addColorStop(1, ['#dfd7bf', '#f0d9a8', '#8f8a78', '#b9b7a4'][scene % 4]);
  ctx.fillStyle = sky;
  ctx.fillRect(l, b, iw, ih);
  if (scene % 4 === 2) {
    const sitter = CROWD[scene % CROWD.length];
    ctx.save();
    ctx.translate(l + iw / 2, b + ih * 0.42);
    ctx.scale(iw * 1.5, iw * 1.5);
    torso(ctx, [0, 0], sitter);
    face(ctx, [0, NECK], sitter, 0.4);
    ctx.restore();
  } else {
    for (let ridge = 0; ridge < 3; ridge++) {
      const height = b + ih * (0.52 - ridge * 0.16);
      area(ctx, ['#7f8f7c', '#5f7a55', '#3f5a3a'][ridge], [
        [l, b],
        ...Array.from(
          { length: 9 },
          (_, i): Spot => [l + (iw * i) / 8, height + Math.sin(i * 1.3 + ridge * 2 + scene) * ih * 0.07]
        ),
        [l + iw, b],
      ]);
    }
    if (scene % 2) {
      area(ctx, '#f1e8d2', [
        [l + iw * 0.55, b + ih * 0.3],
        [l + iw * 0.55, b + ih * 0.74],
        [l + iw * 0.76, b + ih * 0.34],
      ]);
      area(ctx, '#5b3a26', [
        [l + iw * 0.4, b + ih * 0.28],
        [l + iw * 0.8, b + ih * 0.28],
        [l + iw * 0.72, b + ih * 0.18],
        [l + iw * 0.46, b + ih * 0.18],
      ]);
    } else
      for (const at of [0.2, 0.32, 0.72]) {
        line(ctx, '#4a3323', iw * 0.02, [
          [l + iw * at, b + ih * 0.12],
          [l + iw * at, b + ih * 0.42],
        ]);
        oval(ctx, '#46683d', [l + iw * at, b + ih * 0.5], iw * 0.085, ih * 0.17);
      }
  }
  ctx.restore();
};

const bookcase: Draw = (ctx) => {
  block(ctx, '#5d3b24', -0.62, 0, 1.24, 2.2);
  ctx.fillStyle = '#22150d';
  ctx.fillRect(-0.57, 0.1, 1.14, 2.02);
  for (let row = 0; row < 6; row++) {
    const y = 0.1 + row * 0.335;
    if (row === 3) {
      spines(ctx, makeRng(40), -0.56, -0.1, y + 0.024, 0.27);
      vessel(ctx, '#5c93a0', 0.02, y + 0.024, [
        [0.04, 0],
        [0.07, 0.08],
        [0.03, 0.17],
        [0.04, 0.2],
      ]);
      dialFace(ctx, [0.22, y + 0.12], 0.07, 4.4);
      spines(ctx, makeRng(41), 0.33, 0.56, y + 0.024, 0.27);
    } else spines(ctx, makeRng(50 + row), -0.56, 0.56, y + 0.024, 0.28);
    block(ctx, '#7a5133', -0.57, y, 1.14, 0.024);
  }
  block(ctx, '#6e472c', -0.66, 2.18, 1.32, 0.07);
  block(ctx, '#4b2f1d', -0.64, 0, 1.28, 0.09);
};

const fireplace: Draw = (ctx) => {
  block(ctx, '#ddd4c2', -0.75, 0, 0.26, 1.08);
  block(ctx, '#ddd4c2', 0.49, 0, 0.26, 1.08);
  block(ctx, '#ddd4c2', -0.75, 0.86, 1.5, 0.24);
  for (const x of [-0.7, 0.54]) {
    ctx.strokeStyle = 'rgba(90, 80, 64, 0.55)';
    ctx.lineWidth = 0.01;
    ctx.strokeRect(x, 0.12, 0.16, 0.68);
  }
  ctx.fillStyle = '#4e6a5e';
  ctx.fillRect(-0.49, 0, 0.98, 0.86);
  for (let i = 0; i < 7; i++)
    for (const x of [-0.49, 0.35]) {
      ctx.strokeStyle = 'rgba(12, 24, 20, 0.5)';
      ctx.strokeRect(x, i * 0.123, 0.14, 0.123);
    }
  ctx.fillStyle = '#0d0a09';
  ctx.beginPath();
  ctx.moveTo(-0.33, 0);
  ctx.lineTo(-0.33, 0.44);
  ctx.quadraticCurveTo(0, 0.86, 0.33, 0.44);
  ctx.lineTo(0.33, 0);
  ctx.fill();
  const heat = ctx.createRadialGradient(0, 0.16, 0.02, 0, 0.18, 0.34);
  heat.addColorStop(0, 'rgba(255, 176, 70, 0.95)');
  heat.addColorStop(0.5, 'rgba(214, 84, 24, 0.6)');
  heat.addColorStop(1, 'rgba(120, 30, 8, 0)');
  ctx.fillStyle = heat;
  ctx.fillRect(-0.33, 0, 0.66, 0.5);
  for (const [x, h] of [
    [-0.12, 0.24],
    [-0.03, 0.36],
    [0.06, 0.28],
    [0.14, 0.2],
  ])
    area(ctx, '#ffd27a', [
      [x - 0.045, 0.1],
      [x - 0.02, 0.1 + h * 0.6],
      [x + 0.005, 0.1 + h],
      [x + 0.03, 0.1 + h * 0.5],
      [x + 0.045, 0.1],
    ]);
  for (const x of [-0.16, 0, 0.14])
    limb(ctx, '#3a2114', 0.06, [
      [x - 0.1, 0.07],
      [x + 0.1, 0.1],
    ]);
  for (let i = 0; i < 8; i++)
    line(ctx, '#2a2a2c', 0.012, [
      [-0.26 + i * 0.075, 0],
      [-0.26 + i * 0.075, 0.15],
    ]);
  block(ctx, '#ebe3d2', -0.82, 1.1, 1.64, 0.06);
  block(ctx, '#4b2f1d', -0.14, 1.16, 0.28, 0.05);
  block(ctx, '#5d3b24', -0.11, 1.2, 0.22, 0.22);
  dialFace(ctx, [0, 1.31], 0.08, 5.2);
  for (const x of [-0.62, 0.62]) {
    line(ctx, '#c8a45c', 0.02, [
      [x, 1.16],
      [x, 1.32],
    ]);
    block(ctx, '#f2ead6', x - 0.014, 1.32, 0.028, 0.13);
  }
  vessel(ctx, '#3f6c7c', -0.36, 1.16, [
    [0.04, 0],
    [0.07, 0.08],
    [0.035, 0.19],
  ]);
  block(ctx, '#b48c44', -0.52, 1.5, 1.04, 0.86);
  const glass = ctx.createLinearGradient(-0.45, 2.3, 0.45, 1.56);
  glass.addColorStop(0, '#9fb0b4');
  glass.addColorStop(0.48, '#6f7f84');
  glass.addColorStop(0.52, '#a9b8ba');
  glass.addColorStop(1, '#5b686c');
  ctx.fillStyle = glass;
  ctx.fillRect(-0.45, 1.57, 0.9, 0.72);
};

const dresser: Draw = (ctx) => {
  block(ctx, '#6f8a80', -0.68, 0, 1.36, 0.88);
  for (const x of [-0.64, 0.02]) {
    ctx.strokeStyle = 'rgba(20, 40, 34, 0.6)';
    ctx.lineWidth = 0.01;
    ctx.strokeRect(x, 0.08, 0.62, 0.5);
    ctx.strokeRect(x, 0.64, 0.62, 0.18);
    oval(ctx, '#e4d6b0', [x + 0.31, 0.73], 0.02, 0.02);
  }
  block(ctx, '#8f6a45', -0.72, 0.88, 1.44, 0.04);
  block(ctx, '#5f7a70', -0.64, 0.92, 1.28, 1.2);
  for (const [row, y] of [0.94, 1.32, 1.7].entries()) {
    ctx.fillStyle = '#3f554d';
    ctx.fillRect(-0.6, y, 1.2, 0.34);
    for (let i = 0; i < 5; i++) {
      const x = -0.48 + i * 0.24;
      if (row === 0 && i % 2) {
        vessel(ctx, ['#d9d2c0', '#b56a44'][i % 4 === 1 ? 0 : 1], x, y + 0.02, [
          [0.04, 0],
          [0.075, 0.07],
          [0.05, 0.16],
          [0.06, 0.19],
        ]);
        continue;
      }
      oval(ctx, '#eee8da', [x, y + 0.135], 0.108, 0.115);
      ctx.strokeStyle = row % 2 ? '#a8473d' : '#3f6f9a';
      ctx.lineWidth = 0.014;
      ctx.beginPath();
      ctx.ellipse(x, y + 0.135, 0.088, 0.094, 0, 0, Math.PI * 2);
      ctx.stroke();
      oval(ctx, row % 2 ? '#c98a5a' : '#7f9fbc', [x, y + 0.135], 0.032, 0.034);
    }
    block(ctx, '#87a196', -0.62, y - 0.02, 1.24, 0.03);
  }
  block(ctx, '#7c978c', -0.7, 2.1, 1.4, 0.07);
};

const gallery: Draw = (ctx) => {
  pictureFrame(ctx, -0.72, 1.34, 0.78, 0.6, 1);
  pictureFrame(ctx, 0.14, 1.5, 0.42, 0.5, 2, '#4b2f1d');
  pictureFrame(ctx, 0.14, 1.12, 0.52, 0.34, 0, '#7a7466');
  pictureFrame(ctx, -0.52, 0.98, 0.4, 0.32, 4);
  block(ctx, WALNUT, -0.74, 0.7, 1.46, 0.05);
  for (const x of [-0.7, 0.64]) block(ctx, WALNUT, x, 0, 0.05, 0.72);
  bouquet(ctx, makeRng(23), [-0.62, 0.86], 0.17, '#e0b04a');
  vessel(ctx, '#8a9aa0', -0.62, 0.75, [
    [0.04, 0],
    [0.055, 0.1],
  ]);
};

const binders: Draw = (ctx) => {
  block(ctx, '#7b838a', -0.7, 0, 1.4, 2.06);
  ctx.fillStyle = '#2c3034';
  ctx.fillRect(-0.67, 0.04, 1.34, 1.98);
  const rng = makeRng(61);
  for (let row = 0; row < 5; row++) {
    const y = 0.06 + row * 0.395;
    let x = -0.65;
    while (x < 0.55) {
      const colour = ['#2f4a6a', '#8a2f2c', '#3d3f45', '#556b4a', '#b98a34'][Math.floor(rng() * 5)];
      if (x < 0.36 && rng() < 0.12) {
        block(ctx, '#b89a6a', x, y, 0.26, 0.22);
        block(ctx, CREAM, x + 0.07, y + 0.08, 0.12, 0.07);
        x += 0.28;
        continue;
      }
      block(ctx, colour, x, y, 0.07, 0.32);
      ctx.fillStyle = CREAM;
      ctx.fillRect(x + 0.014, y + 0.17, 0.042, 0.1);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(x + 0.02, y + 0.215, 0.03, 0.008);
      oval(ctx, '#15171a', [x + 0.035, y + 0.07], 0.016, 0.016);
      x += 0.074;
    }
    block(ctx, '#9aa1a7', -0.68, y - 0.02, 1.36, 0.024);
  }
};

const whiteboard: Draw = (ctx) => {
  block(ctx, '#9aa1a6', -0.75, 0.94, 1.5, 0.98);
  ctx.fillStyle = '#eff1ef';
  ctx.fillRect(-0.72, 0.97, 1.44, 0.92);
  write(ctx, 'CASE 24: MR X', [-0.3, 1.8], 0.085, '#26415f', 0.7, '700 40px "Comic Sans MS", Arial, sans-serif');
  const stops: Spot[] = [
    [-0.6, 1.56],
    [-0.36, 1.44],
    [-0.14, 1.62],
    [0.1, 1.38],
    [0.38, 1.56],
  ];
  line(ctx, '#b13a32', 0.012, stops);
  for (const at of stops) oval(ctx, '#26415f', at, 0.03, 0.03);
  oval(ctx, '#b13a32', [0.38, 1.56], 0.046, 0.046);
  write(ctx, '?', [0.55, 1.6], 0.16, '#b13a32', 0.2, '700 40px Arial, sans-serif');
  for (const [i, colour] of ['#f0d25a', '#f0a07a', '#9fd0a8', '#f0d25a'].entries()) {
    block(ctx, colour, -0.64 + i * 0.17, 1.08, 0.14, 0.14);
    ctx.fillStyle = 'rgba(50, 44, 36, 0.6)';
    for (const y of [1.18, 1.15, 1.12]) ctx.fillRect(-0.62 + i * 0.17, y, 0.09, 0.008);
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#3f7a9a' : '#6fa07a';
    ctx.fillRect(0.2 + i * 0.085, 1.04, 0.06, 0.08 + ((i * 3) % 5) * 0.035);
  }
  block(ctx, '#7e858b', -0.5, 0.92, 1, 0.03);
  for (const [x, colour] of [
    [-0.3, '#b13a32'],
    [-0.16, '#26415f'],
    [0.02, '#2f7a4a'],
  ] as const)
    block(ctx, colour, x, 0.95, 0.1, 0.018);
  for (const x of [-0.7, 0.2]) block(ctx, '#737b74', x, 0, 0.5, 0.72);
  papers(ctx, -0.6, 0.72, 8);
};

const cityMap: Draw = (ctx) => {
  block(ctx, '#4b2f1d', -0.72, 1.02, 1.44, 0.98);
  ctx.fillStyle = '#e4dabd';
  ctx.fillRect(-0.68, 1.06, 1.36, 0.9);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-0.68, 1.06, 1.36, 0.9);
  ctx.clip();
  line(ctx, '#7fa6b8', 0.06, [
    [-0.7, 1.24],
    [-0.42, 1.36],
    [-0.2, 1.22],
    [0.02, 1.44],
    [0.24, 1.38],
    [0.42, 1.54],
    [0.72, 1.42],
  ]);
  for (const [colour, route] of [
    [
      '#b13a32',
      [
        [-0.7, 1.7],
        [-0.2, 1.62],
        [0.3, 1.74],
        [0.7, 1.66],
      ],
    ],
    [
      '#2f5a8a',
      [
        [-0.5, 1.06],
        [-0.3, 1.5],
        [-0.1, 1.96],
      ],
    ],
    [
      '#3f8a55',
      [
        [0.1, 1.06],
        [0.18, 1.5],
        [0.46, 1.96],
      ],
    ],
    [
      '#c9963a',
      [
        [-0.7, 1.5],
        [0, 1.52],
        [0.7, 1.9],
      ],
    ],
  ] as [string, Spot[]][]) {
    line(ctx, colour, 0.014, route);
    for (const at of route) oval(ctx, '#ffffff', at, 0.014, 0.014);
  }
  for (const at of [
    [-0.46, 1.8],
    [0.34, 1.2],
    [-0.04, 1.3],
  ] as Spot[])
    oval(ctx, '#9cb585', at, 0.09, 0.06);
  ctx.restore();
  for (const at of [
    [-0.28, 1.53],
    [0.2, 1.58],
    [0.48, 1.7],
  ] as Spot[]) {
    oval(ctx, '#d0342c', at, 0.02, 0.02);
    line(ctx, '#4a4a4a', 0.005, [at, [at[0] + 0.02, at[1] - 0.04]]);
  }
  dialFace(ctx, [0.46, 2.2], 0.13, 8.35, '#33363b');
  block(ctx, OAK, -0.7, 0, 1.4, 0.8);
  for (const x of [-0.67, -0.2, 0.27]) {
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.6)';
    ctx.lineWidth = 0.01;
    ctx.strokeRect(x, 0.06, 0.42, 0.66);
    oval(ctx, '#c8a45c', [x + 0.36, 0.4], 0.016, 0.016);
  }
  spines(ctx, makeRng(71), -0.64, -0.1, 0.8, 0.2);
  vessel(ctx, '#b56a44', 0.4, 0.8, [
    [0.05, 0],
    [0.07, 0.09],
  ]);
  bouquet(ctx, makeRng(9), [0.4, 0.88], 0.15, '#e6dfee');
};

const officeDoor: Draw = (ctx) => {
  block(ctx, '#6b4629', -0.56, 0, 1.12, 2.24);
  block(ctx, '#8a5f3c', -0.46, 0, 0.92, 2.12);
  ctx.strokeStyle = 'rgba(24, 12, 4, 0.6)';
  ctx.lineWidth = 0.012;
  ctx.strokeRect(-0.35, 0.14, 0.7, 0.68);
  const pane = ctx.createLinearGradient(-0.34, 1.96, 0.34, 0.98);
  pane.addColorStop(0, '#e9e4cc');
  pane.addColorStop(1, '#b9b498');
  ctx.fillStyle = pane;
  ctx.fillRect(-0.34, 0.98, 0.68, 0.98);
  write(ctx, 'CHIEF', [0, 1.56], 0.13, '#2a2118', 0.5);
  write(ctx, 'INSPECTOR', [0, 1.4], 0.095, '#2a2118', 0.58);
  oval(ctx, '#d2ac5a', [0.4, 0.96], 0.034, 0.034);
  block(ctx, '#c8a45c', -0.16, 0.86, 0.32, 0.04);
};

function pinned(ctx: Ctx, name: PrintName, [x, y]: Spot, scale = 1, tilt = 0) {
  const [wide, tall] = sizeOf(name);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(-wide / 2, 0, wide, tall);
  ctx.clip();
  drawingOf(name)(ctx);
  ctx.restore();
}

function hung(ctx: Ctx, name: PrintName, at: Spot, scale = 1) {
  const [wide, tall] = sizeOf(name);
  block(ctx, '#a98443', at[0] - (wide * scale) / 2 - 0.06, at[1] - 0.06, wide * scale + 0.12, tall * scale + 0.12);
  pinned(ctx, name, at, scale);
}

const evidence: Draw = (ctx) => {
  block(ctx, OAK, -0.78, 1.1, 1.56, 1.08);
  ctx.fillStyle = '#b48a5a';
  ctx.fillRect(-0.72, 1.16, 1.44, 0.96);
  for (const [name, x, y, scale, tilt] of [
    ['plan', -0.14, 1.52, 0.8, 0.03],
    ['mugOne', -0.5, 1.8, 1.1, -0.06],
    ['mugTwo', 0.22, 1.83, 1, 0.05],
    ['mugThree', 0.53, 1.47, 1, -0.07],
    ['mugFour', -0.5, 1.28, 1, 0.06],
    ['page', 0.5, 1.75, 0.8, 0.04],
    ['envelope', 0.1, 1.28, 0.95, -0.05],
    ['report', 0.32, 1.22, 0.75, 0.05],
    ['photoOne', -0.3, 1.24, 0.9, -0.03],
  ] as const)
    pinned(ctx, name, [x, y], scale, tilt);
  line(ctx, '#c22a22', 0.009, [
    [-0.5, 1.46],
    [-0.5, 1.96],
    [-0.16, 1.72],
    [0.22, 1.99],
    [0.53, 1.62],
    [0.08, 1.4],
    [-0.16, 1.72],
  ]);
  block(ctx, '#5a3a26', -0.75, 0.72, 1.5, 0.04);
  for (const x of [-0.73, 0.675]) block(ctx, '#4a2f1f', x, 0, 0.055, 0.72);
  for (const [x, y] of [
    [-0.64, 0.76],
    [-0.64, 0],
    [-0.12, 0],
  ]) {
    block(ctx, '#b89a6a', x, y, 0.38, 0.28);
    block(ctx, '#937b55', x - 0.01, y + 0.2, 0.4, 0.08);
    block(ctx, CREAM, x + 0.1, y + 0.07, 0.18, 0.08);
  }
  papers(ctx, -0.08, 0.76, 6);
  lamp(ctx, [0.44, 0.76], '#1f4660');
};

const portraits: Draw = (ctx) => {
  hung(ctx, 'officer', [-0.6, 1.5]);
  hung(ctx, 'judge', [0, 1.58], 1.06);
  hung(ctx, 'inspector', [0.6, 1.5]);
  block(ctx, '#e9e1cf', -0.7, 0.78, 1.4, 0.035);
  for (let i = 0; i < 15; i++) {
    ctx.fillStyle = shaded(ctx, '#d8d2c2', [-0.62 + i * 0.083, 0], [-0.55 + i * 0.083, 0], 1.1, 0.7);
    ctx.beginPath();
    ctx.roundRect(-0.62 + i * 0.083, 0.08, 0.07, 0.62, 0.03);
    ctx.fill();
  }
  vessel(ctx, '#b98d3e', -0.42, 0.81, [
    [0.05, 0],
    [0.016, 0.04],
    [0.08, 0.13],
    [0.09, 0.2],
  ]);
  for (const [i, colour] of ['#5d2a26', '#2f4a5a', '#8a6a34'].entries())
    block(ctx, colour, 0.32 + i * 0.01, 0.81 + i * 0.035, 0.24, 0.033);
};

const pigeonholes: Draw = (ctx) => {
  const rng = makeRng(83);
  block(ctx, '#7a5232', -0.68, 0, 1.36, 0.84);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.6)';
    ctx.lineWidth = 0.01;
    ctx.strokeRect(-0.66 + i * 0.334, 0.08, 0.31, 0.68);
    oval(ctx, '#c8a45c', [-0.38 + i * 0.334, 0.44], 0.016, 0.016);
  }
  ctx.fillStyle = '#3b2617';
  ctx.fillRect(-0.68, 0.84, 1.36, 1.24);
  for (let i = 0; i < 6; i++)
    for (let row = 0; row < 5; row++) {
      const [x, y] = [-0.665 + i * 0.2235, 0.86 + row * 0.2444];
      const what = rng();
      if (what < 0.22) continue;
      if (what < 0.5)
        for (let k = 0; k < 6; k++) block(ctx, k % 2 ? '#d8d0bd' : '#e9e1cf', x + 0.02, y + k * 0.014, 0.17, 0.012);
      else if (what < 0.72)
        for (let k = 0; k < 4; k++)
          oval(
            ctx,
            k % 2 ? '#e4d8bd' : '#cdbf9f',
            [x + 0.05 + (k % 3) * 0.055, y + 0.028 + Math.floor(k / 3) * 0.05],
            0.025,
            0.025
          );
      else spines(ctx, rng, x + 0.02, x + 0.17, y, 0.17);
    }
  for (let i = 0; i <= 6; i++) block(ctx, '#7a5232', -0.68 + i * 0.2235, 0.84, 0.018, 1.24);
  for (let i = 0; i <= 5; i++) block(ctx, '#7a5232', -0.68, 0.84 + i * 0.2444, 1.36, 0.018);
  block(ctx, '#8c5f3a', -0.72, 2.08, 1.44, 0.045);
};

const notices: Draw = (ctx) => {
  dialFace(ctx, [0, 2.36], 0.15, 8.35, '#33363b');
  block(ctx, WALNUT, -0.67, 1.07, 1.34, 1.04);
  ctx.fillStyle = '#3a5446';
  ctx.fillRect(-0.62, 1.12, 1.24, 0.94);
  for (const [name, x, y, scale] of [
    ['wanted', -0.38, 1.36, 0.95],
    ['rota', 0.04, 1.62, 1.1],
    ['memo', 0.3, 1.68, 0.95],
    ['page', 0.02, 1.2, 1.1],
    ['coffee', 0.4, 1.16, 0.7],
    ['envelope', -0.4, 1.18, 1],
  ] as const)
    pinned(ctx, name, [x, y], scale);
  block(ctx, '#e3e6e6', -0.565, 0, 0.33, 0.94);
  block(ctx, '#2a2c31', -0.5, 0.62, 0.2, 0.16);
  vessel(ctx, '#7fb0c9', -0.4, 0.94, [
    [0.07, 0],
    [0.135, 0.12],
    [0.14, 0.38],
    [0.05, 0.43],
  ]);
  ctx.fillStyle = shaded(ctx, '#7a4a3a', [0.05, 0.5], [0.45, 0.42]);
  ctx.fillRect(0.03, 0.43, 0.42, 0.06);
  block(ctx, '#7a4a3a', 0.05, 0.62, 0.38, 0.28);
  for (const x of [0.04, 0.41]) block(ctx, '#4a3426', x, 0, 0.035, 0.9);
};

const near = (draw: Draw, wide = 2, tall = 1.7): Picture => ({ wide, tall, scale: NEAR, draw });
const far = (draw: Draw, wide = 1.5, tall = 2.42): Picture => ({ wide, tall, scale: FAR, draw });

export const FURNITURE: Record<RoomKind, readonly Picture[]> = {
  home: [near(sofa, 2.1, 0.92), near(table, 2.1, 1.34), near(armchairAndLamp), near(sideboard, 1.9, 1.42)],
  office: [
    near(deskAtWork(2, 0)),
    near(deskAtWork(3, 1)),
    near(drawingDesk, 1.9, 1.3),
    near(meeting),
    near(chesterfield, 2.14, 0.9),
  ],
  shop: [
    near(counter, 2.3, 1.76),
    near(customers, 1.7, 1.86),
    near(pyramid, 1.4, 1.5),
    near(taps, 2.3, 1.76),
    near(cakes, 2.3, 1.76),
    near(tableForTwo(CROWD[10], CROWD[4], 'pint'), 1.24, 1.86),
    near(tableForTwo({ ...CROWD[7], hat: undefined }, CROWD[3], 'pint'), 1.24, 1.86),
  ],
};

export const ON_WALLS: Record<'home' | 'office', readonly Picture[]> = {
  home: [far(bookcase), far(fireplace, 1.7), far(dresser), far(gallery)],
  office: [
    far(binders),
    far(whiteboard, 1.6, 2.1),
    far(cityMap),
    far(officeDoor, 1.2),
    far(evidence, 1.6, 2.22),
    far(portraits, 1.7, 2.3),
    far(pigeonholes, 1.46, 2.14),
    far(notices, 1.4, 2.54),
  ],
};
