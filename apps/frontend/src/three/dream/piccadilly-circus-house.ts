import { makeRng } from '../rng';
import { blob, type Ctx, line, oval, shaded } from '../stagecraft/piccadilly-circus-brush';

export const [SCENE_W, SCENE_H] = [1192, 816];

function palm(c: Ctx, x: number, y: number, tall: number, tone: string) {
  line(c, '#d99a86', 13, [
    [x, y],
    [x + 8, y - tall * 0.5],
    [x + 26, y - tall],
  ]);
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * (i / 7);
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    blob(c, tone, [
      [x + 26, y - tall],
      [x + 26 + dx * 40, y - tall + dy * 52 - 10],
      [x + 26 + dx * 92, y - tall + dy * 40 + 26],
      [x + 26 + dx * 44, y - tall + dy * 34 + 4],
    ]);
  }
}

export function sky(c: Ctx) {
  const rng = makeRng(59);
  c.fillStyle = shaded(c, [0, 0, 0, SCENE_H], '#7fd0f2', '#b9e6f7', '#ffe3ec', '#ffc3da');
  c.fillRect(0, 0, SCENE_W, SCENE_H);
  for (const [tone, y, rise] of [
    ['#ffb0cf', 620, 110],
    ['#ff93bd', 680, 70],
  ] as const) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(-20, SCENE_H);
    for (let i = 0; i <= 6; i++) c.quadraticCurveTo(i * 200 - 100, y - rise * (0.6 + rng() * 0.8), i * 200, y);
    c.lineTo(SCENE_W + 20, SCENE_H);
    c.fill();
  }
  palm(c, 70, 730, 330, '#58c4a4');
  palm(c, 1060, 730, 390, '#4fbb9b');
  c.fillStyle = '#ffd9e6';
  c.fillRect(0, 716, SCENE_W, 100);
  c.fillStyle = '#ffffff';
  for (let x = 20; x < SCENE_W; x += 120) c.fillRect(x, 762, 66, 9);
}

export function sun(c: Ctx) {
  c.translate(130, 130);
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    blob(c, i % 2 ? '#ffd35e' : '#ffe9a0', [
      [-15, -70],
      [0, -132],
      [15, -70],
    ]);
  }
  oval(c, shaded(c, [-60, -60, 60, 60], '#fff3b8', '#ffc64a'), 0, 0, 72);
  for (const side of [-1, 1]) {
    line(c, '#a5552a', 5, [
      [side * 24 - 9, -8],
      [side * 24, -16],
      [side * 24 + 9, -8],
    ]);
    oval(c, 'rgba(255, 120, 130, 0.55)', side * 38, 12, 11, 8);
  }
  c.beginPath();
  c.arc(0, 8, 24, 0.3, Math.PI - 0.3);
  c.strokeStyle = '#a5552a';
  c.lineWidth = 5;
  c.stroke();
}

const ROOMS: readonly (readonly [wall: string, stripe: string])[] = [
  ['#ffd6e6', '#ffc2da'],
  ['#d8f3ec', '#c3ebe1'],
  ['#fff0c9', '#ffe5aa'],
  ['#e6dcfb', '#d6c8f6'],
  ['#ffe1d4', '#ffd0bd'],
  ['#d6eefb', '#c0e2f6'],
];

function furnish(c: Ctx, kind: number) {
  const pink = '#ff5fa2';
  if (kind === 0) {
    c.fillStyle = '#ff9cc4';
    c.fillRect(34, 104, 150, 34);
    c.fillStyle = '#ffffff';
    c.fillRect(34, 92, 46, 18);
    blob(c, pink, [
      [20, 140],
      [20, 50],
      [48, 40],
      [44, 140],
    ]);
  } else if (kind === 1) {
    c.fillStyle = '#ffffff';
    c.fillRect(30, 96, 170, 42);
    c.fillStyle = '#ffd36e';
    c.fillRect(30, 90, 170, 9);
    for (let i = 0; i < 3; i++) oval(c, pink, 60 + i * 50, 80, 11);
  } else if (kind === 2) {
    blob(c, '#ffffff', [
      [24, 138],
      [30, 92],
      [130, 92],
      [192, 92],
      [200, 138],
    ]);
    for (let i = 0; i < 6; i++) oval(c, 'rgba(160, 220, 240, 0.8)', 50 + i * 26, 82 - (i % 3) * 15, 11);
  } else if (kind === 3) {
    c.fillStyle = '#ff8dbb';
    c.fillRect(26, 34, 178, 8);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = ['#ff5fa2', '#ffd36e', '#a8e6dc', '#c6b2f2', '#ffffff', '#ff9d76'][i];
      c.fillRect(36 + i * 28, 42, 20, 66);
    }
  } else if (kind === 4) {
    oval(c, '#ffe9a0', 150, 60, 30);
    blob(c, pink, [
      [22, 138],
      [22, 92],
      [70, 78],
      [120, 92],
      [120, 138],
    ]);
  } else {
    c.fillStyle = '#ffffff';
    c.fillRect(90, 44, 12, 94);
    oval(c, '#ff9cc4', 96, 44, 40, 26);
    oval(c, '#ffd36e', 168, 118, 26, 20);
  }
}

export function house(c: Ctx) {
  const [w, floor] = [760, 152];
  c.fillStyle = '#ff5fa2';
  c.beginPath();
  c.moveTo(40, 170);
  c.lineTo(150, 26);
  c.lineTo(610, 26);
  c.lineTo(w - 40, 170);
  c.fill();
  c.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let row = 0; row < 5; row++)
    for (let x = 160 - row * 20; x < 610 + row * 20; x += 40) {
      c.beginPath();
      c.arc(x + (row % 2) * 20, 40 + row * 28, 18, 0, Math.PI);
      c.fill();
    }
  oval(c, '#ffffff', 380, 98, 58);
  c.font = '92px Georgia, serif';
  c.fillStyle = '#ff2f86';
  c.textAlign = 'center';
  c.fillText('♥', 380, 132);
  for (let i = 0; i < 6; i++) {
    const [column, row] = [i % 2, Math.floor(i / 2)];
    const [x, y] = [70 + column * 390, 170 + row * floor];
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, 230, floor);
    c.clip();
    const [wall, stripe] = ROOMS[i];
    c.fillStyle = wall;
    c.fillRect(0, 0, 230, floor);
    c.fillStyle = stripe;
    for (let k = 0; k < 6; k++) c.fillRect(k * 40 + 6, 0, 18, floor);
    furnish(c, i);
    c.restore();
  }
  c.fillStyle = '#fff6fa';
  c.fillRect(300, 170, 160, floor * 3);
  c.fillStyle = '#ffc7de';
  c.fillRect(324, 178, 112, floor * 3 - 8);
  c.fillStyle = '#ffffff';
  for (let row = 0; row <= 3; row++) c.fillRect(46, 162 + row * floor, w - 92, 16);
  for (const x of [54, 296, 452, 692]) c.fillRect(x, 170, 16, floor * 3);
}

export function lift(c: Ctx) {
  c.fillStyle = '#ff8fbe';
  c.fillRect(0, 0, 104, 122);
  c.fillStyle = '#ffeaf3';
  c.fillRect(8, 8, 88, 106);
  oval(c, '#f2c08f', 52, 46, 14, 16);
  blob(c, '#f6c54e', [
    [36, 40],
    [40, 22],
    [66, 22],
    [80, 44],
    [76, 66],
    [66, 38],
  ]);
  blob(c, '#ff3f94', [
    [36, 112],
    [44, 64],
    [60, 64],
    [70, 112],
  ]);
}

export function car(c: Ctx) {
  blob(c, shaded(c, [0, 30, 0, 100], '#ff7db5', '#f03f8e'), [
    [6, 86],
    [6, 56],
    [70, 48],
    [170, 46],
    [262, 58],
    [272, 88],
    [140, 94],
  ]);
  line(c, '#ffffff', 6, [
    [168, 48],
    [146, 18],
  ]);
  for (const [x, hair, dress] of [
    [92, '#7a4a2c', '#a8e6dc'],
    [124, '#f6c54e', '#ffffff'],
  ] as const) {
    oval(c, hair, x - 4, 24, 15, 17);
    oval(c, '#f0be92', x, 26, 11, 13);
    oval(c, dress, x, 50, 15, 12);
  }
  for (const x of [58, 214]) {
    oval(c, '#ffffff', x, 90, 25);
    oval(c, '#5c4a58', x, 90, 19);
    oval(c, '#ffd36e', x, 90, 9);
  }
}

export function cloud(c: Ctx) {
  for (const [x, y, r] of [
    [50, 62, 34],
    [96, 44, 42],
    [146, 58, 36],
    [176, 70, 22],
  ])
    oval(c, '#fffafc', x, y, r, r * 0.8);
}
