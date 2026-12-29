import type { UvRect } from './mesh-batch';
import type { Ctx, Painter } from './street-atlas';
import type { Point, StreetKit } from './street-kit';
import { lettering } from './street-shops';

const blob = (ctx: Ctx, colour: string, x: number, y: number, rx: number, ry: number) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};

const shape = (ctx: Ctx, colour: string, points: readonly (readonly [number, number])[]) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
};

const [ABOVE, BELOW] = [115, 40];
const TALL = ABOVE + 500 + BELOW;

const onWall =
  (draw: (ctx: Ctx) => void): Painter =>
  (ctx, _, w, h) => {
    ctx.scale(w / 500, h / TALL);
    ctx.translate(0, ABOVE);
    draw(ctx);
  };

const ground = (ctx: Ctx, colour: string) => {
  ctx.fillStyle = colour;
  ctx.fillRect(0, -ABOVE, 500, TALL);
};

const POSTER = 'Futura, "Trebuchet MS", sans-serif';

function rays(ctx: Ctx, [dark, light]: readonly [string, string], x: number, y: number, count: number) {
  ground(ctx, dark);
  for (let i = 0; i < count; i++) {
    const [a, b] = [i, i + 0.5].map((at) => (at / count) * Math.PI * 2);
    shape(ctx, light, [
      [x, y],
      [x + Math.cos(a) * 760, y + Math.sin(a) * 760],
      [x + Math.cos(b) * 760, y + Math.sin(b) * 760],
    ]);
  }
}

const caption = (ctx: Ctx, text: string, size: number, ink: string, band: string) => {
  ctx.fillStyle = band;
  ctx.fillRect(0, 414, 500, 126);
  ctx.fillStyle = ink;
  lettering(ctx, text, 250, 463, 450, size, POSTER);
};

const fox = onWall((ctx) => {
  ground(ctx, '#1f8f96');
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(250, 300);
    ctx.rotate((i * Math.PI) / 6);
    ctx.fillStyle = '#26a6a6';
    ctx.fillRect(-22, -480, 44, 480);
    ctx.restore();
  }
  shape(ctx, '#3a2f4a', [
    [60, 545],
    [130, 396],
    [250, 440],
    [370, 396],
    [440, 545],
  ]);
  shape(ctx, '#f6e7c8', [
    [190, 412],
    [250, 545],
    [310, 412],
  ]);
  shape(ctx, '#c8372f', [
    [232, 440],
    [268, 440],
    [278, 545],
    [222, 545],
  ]);
  shape(ctx, '#d9622b', [
    [96, 250],
    [92, 96],
    [196, 180],
  ]);
  shape(ctx, '#d9622b', [
    [404, 250],
    [408, 96],
    [304, 180],
  ]);
  shape(ctx, '#3a2029', [
    [116, 210],
    [112, 134],
    [168, 182],
  ]);
  shape(ctx, '#3a2029', [
    [384, 210],
    [388, 134],
    [332, 182],
  ]);
  shape(ctx, '#ee7a34', [
    [84, 252],
    [150, 176],
    [350, 176],
    [416, 252],
    [296, 408],
    [250, 432],
    [204, 408],
  ]);
  shape(ctx, '#fff3dc', [
    [84, 252],
    [190, 292],
    [250, 432],
    [204, 408],
  ]);
  shape(ctx, '#fff3dc', [
    [416, 252],
    [310, 292],
    [250, 432],
    [296, 408],
  ]);
  blob(ctx, '#241a26', 250, 410, 26, 19);
  blob(ctx, '#ffd44a', 180, 268, 24, 18);
  blob(ctx, '#1b1420', 184, 268, 8, 16);
  ctx.strokeStyle = '#1b1420';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(322, 258, 24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  blob(ctx, '#6b4a35', 250, 172, 190, 27);
  shape(ctx, '#7f5a40', [
    [140, 168],
    [160, 70],
    [226, 48],
    [250, 62],
    [274, 48],
    [340, 70],
    [360, 168],
  ]);
  ctx.fillStyle = '#c8372f';
  ctx.fillRect(144, 136, 212, 26);
});

const TICKETS = ['#f2b632', '#3a9a5c', '#d8433a', '#1d1a22', '#f7f0e0'];

const octopus = (tickets: readonly string[]) =>
  onWall((ctx) => {
    ground(ctx, '#f3a548');
    for (let i = 0; i < 40; i++) blob(ctx, '#f7bb68', (i * 191) % 500, ((i * 103) % TALL) - ABOVE, 11, 11);
    ctx.lineCap = 'round';
    const ends = [-1, 1].flatMap((side) =>
      [0, 1, 2, 3].map((k) => ({ side, k, x: 250 + side * (90 + k * 36), y: 462 - k * 104 }))
    );
    for (const { side, k, x, y } of ends) {
      ctx.strokeStyle = '#7d3f8c';
      ctx.lineWidth = 34 - k * 3;
      ctx.beginPath();
      ctx.moveTo(250 + side * 50, 290);
      ctx.bezierCurveTo(250 + side * 120, 420 - k * 40, 250 + side * (186 + k * 8), 440 - k * 30, x, y);
      ctx.stroke();
    }
    for (const [i, { side, k, x, y }] of ends.entries()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(side * (0.2 + k * 0.16));
      ctx.fillStyle = TICKETS[i % 5];
      ctx.fillRect(-42, -30, 84, 50);
      ctx.fillStyle = i % 5 === 3 ? '#fff' : '#1d1a22';
      lettering(ctx, tickets[i % 5], 0, -4, 74, 28, 'Helvetica, sans-serif');
      blob(ctx, '#7d3f8c', 0, 24, 19, 11);
      ctx.restore();
    }
    blob(ctx, '#9250a2', 250, 210, 116, 134);
    for (const side of [-1, 1]) {
      blob(ctx, '#fff6e2', 250 + side * 46, 236, 32, 38);
      blob(ctx, '#1b1420', 250 + side * 40, 242, 14, 22);
      blob(ctx, '#ffffff', 250 + side * 36, 232, 5, 6);
    }
    ctx.strokeStyle = '#1b1420';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(250, 280, 26, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    blob(ctx, '#241c28', 250, 104, 104, 15);
    ctx.fillRect(196, 24, 108, 80);
    blob(ctx, '#241c28', 250, 28, 54, 26);
    ctx.fillStyle = '#f2b632';
    ctx.fillRect(196, 82, 108, 14);
  });

const missing = onWall((ctx) => {
  const bands = ['#ef5b4c', '#f58a4b', '#f8bd55', '#7cc0a4', '#3f86a8', '#4a4a86'];
  ground(ctx, bands[0]);
  bands.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(250, 500, 560 - i * 78, 0, Math.PI * 2);
    ctx.fill();
  });
  blob(ctx, '#1d1826', 250, 520, 176, 190);
  blob(ctx, '#1d1826', 250, 268, 74, 88);
  blob(ctx, '#1d1826', 250, 212, 148, 19);
  shape(ctx, '#1d1826', [
    [178, 212],
    [190, 118],
    [310, 118],
    [322, 212],
  ]);
  ctx.fillStyle = '#ef5b4c';
  ctx.fillRect(182, 184, 136, 18);
  for (const side of [-1, 1]) blob(ctx, '#fff6e2', 250 + side * 28, 262, 13, 8);
  shape(ctx, '#2b2438', [
    [176, 372],
    [214, 316],
    [250, 372],
    [214, 420],
  ]);
  shape(ctx, '#2b2438', [
    [324, 372],
    [286, 316],
    [250, 372],
    [286, 420],
  ]);
  ctx.fillStyle = '#fff6e2';
  lettering(ctx, 'WHERE IS X?', 250, 60, 430, 84, POSTER);
});

const pigeon = onWall((ctx) => {
  rays(ctx, ['#e9877c', '#f09a86'], 214, 230, 14);
  shape(ctx, '#5c6b86', [
    [70, 500],
    [96, 392],
    [150, 318],
    [262, 318],
    [330, 402],
    [352, 500],
  ]);
  shape(ctx, '#4a5872', [
    [70, 500],
    [96, 392],
    [150, 340],
    [178, 420],
    [170, 500],
  ]);
  shape(ctx, '#3f8f7d', [
    [150, 322],
    [158, 268],
    [272, 262],
    [276, 330],
    [214, 356],
  ]);
  shape(ctx, '#7d5a96', [
    [156, 290],
    [160, 262],
    [270, 254],
    [274, 286],
    [214, 312],
  ]);
  blob(ctx, '#7687a3', 214, 212, 82, 78);
  shape(ctx, '#33394a', [
    [276, 208],
    [330, 216],
    [368, 242],
    [280, 246],
  ]);
  blob(ctx, '#f6ead4', 298, 208, 19, 11);
  for (const x of [186, 246]) {
    blob(ctx, '#fff4dc', x, 206, 25, 27);
    blob(ctx, '#e0632c', x + 3, 208, 18, 20);
    blob(ctx, '#1b1420', x + 5, 209, 9, 11);
    blob(ctx, '#ffffff', x + 9, 204, 3, 4);
  }
  shape(ctx, '#8a6242', [
    [126, 168],
    [142, 92],
    [212, 62],
    [284, 90],
    [304, 166],
  ]);
  for (const [x, y] of [
    [158, 108],
    [212, 84],
    [262, 108],
    [184, 134],
    [240, 134],
  ])
    shape(ctx, '#74502f', [
      [x - 15, y],
      [x, y - 14],
      [x + 15, y],
      [x, y + 14],
    ]);
  shape(ctx, '#6b4a2f', [
    [296, 150],
    [372, 178],
    [300, 184],
  ]);
  shape(ctx, '#6b4a2f', [
    [132, 150],
    [66, 172],
    [130, 184],
  ]);
  blob(ctx, '#c8372f', 212, 62, 15, 9);
  ctx.strokeStyle = '#2a2230';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(392, 366);
  ctx.lineTo(350, 430);
  ctx.stroke();
  blob(ctx, 'rgba(255, 250, 232, 0.55)', 420, 324, 54, 54);
  ctx.strokeStyle = '#f0b83c';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(420, 324, 54, 0, Math.PI * 2);
  ctx.stroke();
  caption(ctx, 'SAW NOTHING', 60, '#fff3dc', '#3a2f4a');
});

const cat = onWall((ctx) => {
  ground(ctx, '#23305c');
  for (let i = 0; i < 38; i++)
    blob(ctx, '#f6e7c8', (i * 193) % 500, ((i * 97) % 420) - ABOVE, 2 + (i % 3), 2 + (i % 3));
  blob(ctx, '#f4c65a', 268, 210, 172, 172);
  blob(ctx, '#e9b445', 330, 150, 30, 24);
  blob(ctx, '#e9b445', 196, 270, 22, 17);
  shape(ctx, '#a4513c', [
    [0, 500],
    [0, 372],
    [500, 372],
    [500, 500],
  ]);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = (row + i) % 3 ? '#8f4433' : '#b65e46';
      ctx.fillRect(i * 100 - (row % 2) * 50 + 3, 376 + row * 24, 94, 19);
    }
  ctx.strokeStyle = '#17131f';
  ctx.lineCap = 'round';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(330, 360);
  ctx.bezierCurveTo(430, 366, 452, 270, 398, 240);
  ctx.bezierCurveTo(356, 218, 330, 262, 366, 272);
  ctx.stroke();
  blob(ctx, '#17131f', 250, 322, 84, 78);
  blob(ctx, '#17131f', 250, 204, 72, 62);
  for (const side of [-1, 1]) {
    shape(ctx, '#17131f', [
      [250 + side * 68, 190],
      [250 + side * 74, 108],
      [250 + side * 20, 150],
    ]);
    shape(ctx, '#c9667a', [
      [250 + side * 60, 172],
      [250 + side * 64, 128],
      [250 + side * 34, 152],
    ]);
    blob(ctx, '#d9f07a', 250 + side * 29, 204, 19, 17);
    blob(ctx, '#17131f', 250 + side * 29, 204, 5, 15);
    blob(ctx, '#17131f', 250 + side * 42, 384, 26, 15);
    ctx.strokeStyle = '#f6e7c8';
    ctx.lineWidth = 3;
    for (const lift of [-8, 2, 12]) {
      ctx.beginPath();
      ctx.moveTo(250 + side * 22, 232 + lift * 0.4);
      ctx.lineTo(250 + side * 92, 226 + lift);
      ctx.stroke();
    }
  }
  shape(ctx, '#c9667a', [
    [240, 222],
    [260, 222],
    [250, 234],
  ]);
  caption(ctx, 'NINE ALIBIS', 60, '#fff3dc', '#17131f');
});

export const MURALS: readonly Painter[] = [fox, octopus(['TAXI', 'BUS', 'TUBE', 'X', 'X2']), missing, pigeon, cat];

const TOQUE = '#c8372f';

function bandit(ctx: Ctx, x: number, y: number, fur = '#8f8d8a') {
  for (const side of [-1, 1]) {
    blob(ctx, fur, x + side * 104, y - 92, 40, 46);
    blob(ctx, '#2a2730', x + side * 104, y - 86, 24, 30);
  }
  blob(ctx, fur, x, y, 142, 118);
  blob(ctx, '#efe8da', x, y - 24, 124, 60);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x + side * 60, y - 4);
    ctx.rotate(side * 0.35);
    blob(ctx, '#2a2730', 0, 0, 62, 42);
    ctx.restore();
    blob(ctx, '#ffffff', x + side * 52, y - 6, 21, 23);
    blob(ctx, '#17131f', x + side * 48, y - 4, 13, 16);
    blob(ctx, '#ffffff', x + side * 44, y - 10, 4, 5);
  }
  blob(ctx, '#efe8da', x, y + 52, 58, 46);
  shape(ctx, fur, [
    [x - 14, y - 70],
    [x + 14, y - 70],
    [x + 9, y + 22],
    [x - 9, y + 22],
  ]);
  blob(ctx, '#17131f', x, y + 34, 22, 16);
  ctx.strokeStyle = '#17131f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 48);
  ctx.quadraticCurveTo(x + 8, y + 74, x + 36, y + 66);
  ctx.stroke();
}

const innocent = onWall((ctx) => {
  rays(ctx, ['#f0b23a', '#f6c35a'], 250, 250, 16);
  shape(ctx, '#3f4a5e', [
    [60, 500],
    [112, 392],
    [388, 392],
    [440, 500],
  ]);
  bandit(ctx, 250, 268);
  shape(ctx, TOQUE, [
    [122, 196],
    [140, 96],
    [250, 56],
    [360, 96],
    [378, 196],
  ]);
  shape(ctx, '#f7f0e0', [
    [130, 146],
    [138, 112],
    [362, 112],
    [370, 146],
  ]);
  for (let i = 0; i < 7; i++)
    shape(ctx, '#23507f', [
      [146 + i * 32, 142],
      [160 + i * 32, 118],
      [174 + i * 32, 142],
    ]);
  blob(ctx, '#a92a26', 250, 192, 136, 22);
  blob(ctx, '#f7f0e0', 250, 50, 30, 28);
  caption(ctx, "WASN'T ME", 68, '#fff3dc', '#23304a');
});

const goose = onWall((ctx) => {
  rays(ctx, ['#1c7f86', '#24929a'], 330, 160, 14);
  blob(ctx, '#8a6a4c', 196, 430, 210, 120);
  blob(ctx, '#7a5a3e', 130, 420, 130, 70);
  blob(ctx, '#e9dcc2', 306, 420, 92, 96);
  shape(ctx, '#1b1a20', [
    [256, 372],
    [282, 190],
    [356, 190],
    [364, 380],
    [310, 412],
  ]);
  blob(ctx, '#1b1a20', 330, 178, 66, 56);
  blob(ctx, '#fbf6ea', 322, 200, 26, 34);
  shape(ctx, '#1b1a20', [
    [378, 152],
    [474, 186],
    [382, 206],
  ]);
  ctx.strokeStyle = '#6b6a70';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(388, 180);
  ctx.lineTo(462, 186);
  ctx.stroke();
  blob(ctx, '#fbf6ea', 352, 160, 13, 14);
  blob(ctx, '#17131f', 356, 162, 7, 8);
  ctx.strokeStyle = '#17131f';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(332, 136);
  ctx.lineTo(372, 150);
  ctx.stroke();
  shape(ctx, '#23304a', [
    [256, 132],
    [264, 74],
    [330, 50],
    [396, 80],
    [398, 134],
  ]);
  ctx.fillStyle = TOQUE;
  ctx.fillRect(257, 112, 142, 20);
  shape(ctx, '#17131f', [
    [330, 132],
    [440, 138],
    [398, 156],
    [330, 148],
  ]);
  blob(ctx, '#f0b83c', 334, 96, 15, 13);
  caption(ctx, 'MIND THE GOOSE', 54, '#17313a', '#f6e7c8');
});

const moose = onWall((ctx) => {
  rays(ctx, ['#b3402f', '#c04c38'], 250, 210, 14);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    shape(ctx, '#d9b27a', [
      [250 + side * 52, 172],
      [250 + side * 128, 160],
      [250 + side * 214, 60],
      [250 + side * 232, 150],
      [250 + side * 196, 222],
      [250 + side * 120, 214],
      [250 + side * 54, 200],
    ]);
    for (const [dx, y] of [
      [118, 82],
      [152, 52],
      [188, 34],
    ]) {
      ctx.strokeStyle = '#d9b27a';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(250 + side * (dx + 6), 172);
      ctx.lineTo(250 + side * dx, y);
      ctx.stroke();
    }
    for (const [dx, tone] of [
      [128, '#f0b83c'],
      [172, '#4aa58c'],
      [214, '#f7f0e0'],
    ] as const) {
      ctx.strokeStyle = '#3a2029';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(250 + side * dx, 212);
      ctx.lineTo(250 + side * dx, 246);
      ctx.stroke();
      blob(ctx, tone, 250 + side * dx, 262, 17, 19);
    }
    blob(ctx, '#5a3b2a', 250 + side * 92, 226, 42, 20);
  }
  shape(ctx, '#6f4a34', [
    [176, 176],
    [324, 176],
    [306, 300],
    [326, 372],
    [290, 424],
    [210, 424],
    [174, 372],
    [194, 300],
  ]);
  blob(ctx, '#6f4a34', 250, 184, 76, 48);
  blob(ctx, '#8d6448', 250, 368, 78, 56);
  for (const side of [-1, 1]) {
    blob(ctx, '#3a2029', 250 + side * 34, 362, 13, 17);
    blob(ctx, '#fff6e2', 250 + side * 40, 226, 18, 20);
    blob(ctx, '#17131f', 250 + side * 36, 230, 10, 12);
    ctx.strokeStyle = '#3a2029';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(250 + side * 18, 202);
    ctx.lineTo(250 + side * 60, 206);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(220, 400);
  ctx.lineTo(280, 400);
  ctx.stroke();
  caption(ctx, 'STILL WAITING', 58, '#fff3dc', '#2a2730');
});

const whereIsRocco = onWall((ctx) => {
  const [coat, faint] = ['#1d1826', '#4b4462'];
  const bands = ['#3f86a8', '#5aa7b0', '#8cc9a2', '#f8d06a', '#f59a4b', '#e8604c'];
  ground(ctx, bands[0]);
  for (const [i, colour] of bands.entries()) blob(ctx, colour, 250, 500, 560 - i * 78, 560 - i * 78);
  ctx.lineCap = 'butt';
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = i % 2 ? faint : coat;
    ctx.lineWidth = 62 - Math.abs(i - 5) * 3;
    ctx.beginPath();
    ctx.arc(330, 400, 104, 1.1 - i * 0.29, 0.8 - i * 0.29, true);
    ctx.stroke();
  }
  blob(ctx, coat, 250, 560, 158, 196);
  for (const side of [-1, 1]) {
    blob(ctx, coat, 250 + side * 92, 226, 34, 40);
    blob(ctx, faint, 250 + side * 92, 230, 18, 23);
    shape(ctx, coat, [
      [250 + side * 60, 250],
      [250 + side * 122, 266],
      [250 + side * 166, 330],
      [250 + side * 126, 336],
      [250 + side * 128, 372],
      [250 + side * 40, 392],
    ]);
  }
  blob(ctx, coat, 250, 300, 118, 100);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(250 + side * 56, 306);
    ctx.rotate(side * 0.38);
    blob(ctx, faint, 0, 0, 58, 36);
    ctx.restore();
    blob(ctx, '#fff6e2', 250 + side * 48, 302, 19, 16);
    blob(ctx, coat, 250 + side * 44, 304, 8, 11);
  }
  blob(ctx, faint, 250, 362, 40, 28);
  blob(ctx, coat, 250, 348, 19, 13);
  shape(ctx, coat, [
    [172, 224],
    [186, 142],
    [250, 156],
    [314, 142],
    [328, 224],
  ]);
  ctx.fillStyle = TOQUE;
  ctx.fillRect(175, 198, 150, 22);
  blob(ctx, coat, 250, 226, 142, 17);
  ctx.fillStyle = '#fff6e2';
  lettering(ctx, 'WHERE IS ROCCO?', 250, 60, 450, 68, POSTER);
});

export const TORONTO_MURALS: readonly Painter[] = [
  innocent,
  octopus(['BIKE', '501', 'SUBWAY', 'X', 'X2']),
  goose,
  whereIsRocco,
  moose,
];

export function mural(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  const wide = Math.min(w, h);
  const tall = Math.min(h, (wide * TALL) / 500);
  const spare = 1 - (tall / wide - 1) / (TALL / 500 - 1);
  const [u0, v0, u1, v1] = picture;
  const part = (v1 - v0) / TALL;
  const seen: UvRect = [u0, v0 + part * BELOW * spare, u1, v1 - part * ABOVE * spare];
  kit.sheet('cutout', 0xffffff, [x - wide / 2, y, z], [wide, 0, 0], [0, tall, 0], 0xffffff, seen);
}
