import { emblem } from './capitol/emblem';
import type { Ctx, Painter } from './street-atlas';

interface Line {
  text: string;
  y: number;
  size: number;
}

const SANS = '"Helvetica Neue", Arial, sans-serif';
const SERIF = 'Luminari, "Palatino Linotype", Palatino, Georgia, serif';
const SCRIPT = '"Snell Roundhand", "Brush Script MT", "Segoe Script", cursive';
const STATELY = '"Trajan Pro", "Optima", "Palatino Linotype", serif';

const POLICE_BLUE = '#0d2f7e';
const WHITE = '#f7f8f9';

function letter(ctx: Ctx, w: number, h: number, ink: string, face: string, lines: readonly Line[], wide = 0.88) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  for (const { text, y, size } of lines) {
    ctx.font = `${face.replace('{}', `${h * size}px`)}`;
    ctx.fillText(text, w / 2, h * y, w * wide);
  }
}

function shining(glow: Ctx, by: number, draw: () => void) {
  glow.save();
  glow.globalAlpha = by;
  draw();
  glow.restore();
}

function chequers(ctx: Ctx, x: number, y: number, w: number, h: number, side: number) {
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = POLICE_BLUE;
  for (let row = 0; row * side < h - 1; row++)
    for (let col = row % 2; col * side < w - 1; col += 2)
      ctx.fillRect(x + col * side, y + row * side, Math.min(side, w - col * side), side);
}

export const policePlate: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = POLICE_BLUE;
  ctx.fillRect(0, 0, w, h);
  const wide = h * 1.05;
  for (const x of [0, w - wide]) chequers(ctx, x, 0, wide, h, h / 4);
  const name = [{ text: 'POLICE', y: 0.55, size: 0.8 }];
  letter(ctx, w, h, WHITE, `800 {} ${SANS}`, name, 0.5);
  shining(glow, 0.3, () => letter(glow, w, h, WHITE, `800 {} ${SANS}`, name, 0.5));
};

export const roadClosed: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, w, h);
  chequers(ctx, 0, 0, w, h * 0.1, h * 0.05);
  ctx.fillStyle = POLICE_BLUE;
  ctx.fillRect(0, h * 0.1, w, h * 0.16);
  ctx.fillStyle = '#c4122f';
  ctx.fillRect(0, h * 0.26, w, h * 0.43);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = h * 0.01;
  ctx.strokeRect(w * 0.035, h * 0.285, w * 0.93, h * 0.38);
  const large = [
    { text: 'POLICE', y: 0.186, size: 0.135 },
    { text: 'ROAD', y: 0.39, size: 0.175 },
    { text: 'CLOSED', y: 0.575, size: 0.175 },
  ];
  letter(ctx, w, h, WHITE, `800 {} ${SANS}`, large, 0.8);
  shining(glow, 0.28, () => letter(glow, w, h, WHITE, `800 {} ${SANS}`, large, 0.8));
  letter(ctx, w, h, '#151a22', `700 {} ${SANS}`, [
    { text: 'Manhunt in progress', y: 0.757, size: 0.06 },
    { text: 'Please take a taxi, the bus', y: 0.85, size: 0.047 },
    { text: 'or the Underground', y: 0.915, size: 0.047 },
  ]);
};

const speckles = (ctx: Ctx, w: number, h: number, ink: string, count: number) => {
  ctx.fillStyle = ink;
  for (let i = 0; i < count; i++) {
    const [x, y] = [(i * 0.6180339) % 1, (i * 0.7548776) % 1];
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, h * (0.004 + ((i * 7) % 11) * 0.0016), h * 0.005, i, 0, Math.PI * 2);
    ctx.fill();
  }
};

function lantern(ctx: Ctx, x: number, y: number, r: number) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c4902c';
  ctx.lineWidth = r * 0.09;
  for (const side of [-1, 1])
    for (const lean of [-0.42, 0, 0.42]) {
      const [dx, dy] = [side * Math.cos(lean) * r, Math.sin(lean) * r];
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.95, y + dy * 0.95);
      ctx.lineTo(x + dx * (lean ? 1.4 : 1.65), y + dy * (lean ? 1.4 : 1.65));
      ctx.stroke();
    }
  ctx.fillStyle = '#f0b53f';
  ctx.fillRect(x - r * 0.44, y - r * 0.5, r * 0.88, r);
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.06, r * 0.13, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a1a3e';
  ctx.lineWidth = r * 0.12;
  ctx.strokeRect(x - r * 0.44, y - r * 0.5, r * 0.88, r);
  ctx.beginPath();
  ctx.arc(x, y - r * 1.12, r * 0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5a1a3e';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.64, y - r * 0.5);
  ctx.quadraticCurveTo(x - r * 0.2, y - r * 0.62, x, y - r * 1.02);
  ctx.quadraticCurveTo(x + r * 0.2, y - r * 0.62, x + r * 0.64, y - r * 0.5);
  ctx.fill();
  ctx.fillRect(x - r * 0.6, y + r * 0.5, r * 1.2, r * 0.17);
}

export const lamplightersNotice: Painter = (ctx, glow, w, h) => {
  const paper = ctx.createRadialGradient(w * 0.5, h * 0.46, h * 0.1, w * 0.5, h * 0.5, h * 0.66);
  paper.addColorStop(0, '#eadbb0');
  paper.addColorStop(0.7, '#d5bc83');
  paper.addColorStop(1, '#8d6a38');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  speckles(ctx, w, h, 'rgba(92, 62, 24, 0.16)', 90);
  ctx.strokeStyle = '#3a2412';
  for (const [inset, line] of [
    [0.03, 0.006],
    [0.045, 0.002],
  ]) {
    ctx.lineWidth = h * line;
    ctx.strokeRect(h * inset, h * inset, w - h * inset * 2, h * (1 - inset * 2));
  }
  lantern(ctx, w * 0.5, h * 0.165, h * 0.08);
  const main = [
    { text: 'By Order of the Lamplighters', y: 0.3, size: 0.062 },
    { text: 'STREET CLOSED', y: 0.43, size: 0.105 },
  ];
  letter(ctx, w, h, '#2c1a0e', `700 {} ${SERIF}`, main, 0.82);
  shining(glow, 0.2, () => {
    glow.fillStyle = '#6a4a1c';
    glow.fillRect(0, 0, w, h);
  });
  letter(ctx, w, h, '#3b2616', `600 {} ${SERIF}`, [
    { text: 'until a certain gentleman', y: 0.535, size: 0.052 },
    { text: 'has been found.', y: 0.595, size: 0.052 },
    { text: 'Please go round by coach,', y: 0.71, size: 0.056 },
    { text: 'chimney or sheer luck.', y: 0.775, size: 0.056 },
  ]);
  letter(ctx, w, h, '#8a1f24', `italic 600 {} ${SERIF}`, [
    { text: 'Stray brooms will be swept up.', y: 0.885, size: 0.044 },
  ]);
};

function heartAt(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.5, y, x - r, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r, y - r * 1.1, x + r * 1.5, y, x, y + r);
  ctx.fill();
}

export const poolParty: Painter = (ctx, glow, w, h) => {
  const field = ctx.createLinearGradient(0, 0, w * 0.3, h);
  field.addColorStop(0, '#ffc3dc');
  field.addColorStop(0.55, '#ffe9f1');
  field.addColorStop(1, '#ff9fc9');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ff4f9f';
  const scallop = w / 12;
  for (let i = 0; i <= 12; i++)
    for (const y of [0, h]) {
      ctx.beginPath();
      ctx.arc(i * scallop, y, scallop * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
  for (const [x, y, r] of [
    [0.13, 0.17, 0.04],
    [0.87, 0.15, 0.05],
    [0.1, 0.6, 0.026],
    [0.91, 0.58, 0.032],
    [0.5, 0.925, 0.03],
  ])
    heartAt(ctx, w * x, h * y, h * r);
  const title = [
    { text: 'Oops!', y: 0.17, size: 0.15 },
    { text: 'Street closed', y: 0.335, size: 0.13 },
    { text: 'for a pool party', y: 0.47, size: 0.088 },
  ];
  letter(ctx, w, h, '#d61f7a', `700 {} ${SCRIPT}`, title, 0.84);
  shining(glow, 0.22, () => letter(glow, w, h, '#ff7ab8', `700 {} ${SCRIPT}`, title, 0.84));
  letter(ctx, w, h, '#8a2f62', `800 {} "Avenir Next", "Trebuchet MS", ${SANS}`, [
    { text: 'Hop in a convertible,', y: 0.635, size: 0.052 },
    { text: 'ride with the camper or', y: 0.705, size: 0.052 },
    { text: 'whoosh down the slide!', y: 0.775, size: 0.052 },
  ]);
};

const CRIMSON = '#a3101f';
const GOLD = '#e7c15a';

export const keepBack: Painter = (ctx, glow, w, h) => {
  const field = ctx.createLinearGradient(0, 0, 0, h);
  field.addColorStop(0, '#c01a2b');
  field.addColorStop(1, '#7c0a17');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = h * 0.028;
  ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
  emblem(ctx, w / 2, h / 2, h * 0.31);
  const words = () => {
    for (const layer of [ctx, glow]) {
      layer.fillStyle = GOLD;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.4}px ${STATELY}`;
      layer.fillText('KEEP', w * 0.21, h * 0.53, w * 0.27);
      layer.fillText('BACK', w * 0.79, h * 0.53, w * 0.27);
    }
  };
  shining(glow, 0.35, words);
};

export const sectorSealed: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f3f1ec';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = CRIMSON;
  ctx.fillRect(0, 0, w, h * 0.32);
  ctx.fillRect(0, h * 0.965, w, h * 0.035);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, h * 0.32, w, h * 0.012);
  emblem(ctx, w / 2, h * 0.16, h * 0.115);
  letter(
    ctx,
    w,
    h,
    CRIMSON,
    `700 {} ${STATELY}`,
    [
      { text: 'SECTOR', y: 0.42, size: 0.13 },
      { text: 'SEALED', y: 0.555, size: 0.13 },
    ],
    0.8
  );
  letter(ctx, w, h, '#4a4036', `700 {} ${STATELY}`, [
    { text: 'By order of the Capitol', y: 0.68, size: 0.05 },
    { text: 'Citizens travel by chariot,', y: 0.8, size: 0.046 },
    { text: 'hovercraft or train', y: 0.86, size: 0.046 },
  ]);
  shining(glow, 0.2, () => {
    glow.fillStyle = '#7a1420';
    glow.fillRect(0, 0, w, h * 0.32);
  });
};

const ORANGE = '#f57f1b';
const TAR = '#17140f';

export const hazardStripes: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f7f5ef';
  ctx.fillRect(0, 0, w, h);
  const step = h * 1.5;
  for (const [layer, ink] of [
    [ctx, ORANGE],
    [glow, '#3a1d06'],
  ] as const) {
    layer.fillStyle = ink;
    for (let x = -step; x < w + step; x += step) {
      layer.beginPath();
      layer.moveTo(x, h);
      layer.lineTo(x + step / 2, h);
      layer.lineTo(x + step / 2 + h, 0);
      layer.lineTo(x + h, 0);
      layer.fill();
    }
  }
};

export const foreverWorks: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = TAR;
  ctx.lineWidth = h * 0.018;
  ctx.strokeRect(h * 0.025, h * 0.025, w - h * 0.05, h * 0.95);
  letter(
    ctx,
    w,
    h,
    TAR,
    `900 {} ${SANS}`,
    [
      { text: 'ROAD', y: 0.165, size: 0.2 },
      { text: 'CLOSED', y: 0.355, size: 0.2 },
    ],
    0.84
  );
  ctx.fillStyle = TAR;
  ctx.fillRect(0, h * 0.48, w, h * 0.15);
  const since = [{ text: 'SINCE 2011', y: 0.558, size: 0.105 }];
  letter(ctx, w, h, ORANGE, `800 {} ${SANS}`, since, 0.8);
  shining(glow, 0.4, () => letter(glow, w, h, ORANGE, `800 {} ${SANS}`, since, 0.8));
  letter(ctx, w, h, TAR, `800 {} ${SANS}`, [
    { text: 'TAKE THE STREETCAR,', y: 0.73, size: 0.062 },
    { text: 'THE SUBWAY OR A BIKE', y: 0.805, size: 0.062 },
    { text: 'We thank you for your patience', y: 0.905, size: 0.04 },
  ]);
};
