import type { Ctx, Painter } from '../street-atlas';

const AMBER = '#ffb84a';
const CYAN = '#5fd6ff';
const TAU = Math.PI * 2;

function label(layer: Ctx, text: string, x: number, y: number, size: number, ink: string, width: number) {
  layer.fillStyle = ink;
  layer.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`;
  layer.textAlign = 'center';
  layer.textBaseline = 'middle';
  layer.fillText(text, x, y, width);
}

const TRACKED: readonly (readonly [turn: number, reach: number])[] = [
  [0.4, 0.8],
  [1.3, 0.5],
  [2.2, 0.88],
  [2.9, 0.42],
  [3.8, 0.7],
  [4.4, 0.9],
  [5.5, 0.55],
];

export const arenaMap: Painter = (ctx, glow, w, h) => {
  const [cx, cy, r] = [w * 0.36, h * 0.52, h * 0.42];
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#06141c';
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = 'rgba(255, 90, 74, 0.4)';
    layer.beginPath();
    layer.moveTo(cx, cy);
    layer.arc(cx, cy, r, (TAU * 3) / 12, (TAU * 4) / 12);
    layer.fill();
    layer.strokeStyle = CYAN;
    layer.lineWidth = h * 0.012;
    for (const ring of [1, 0.62, 0.22]) {
      layer.beginPath();
      layer.arc(cx, cy, r * ring, 0, TAU);
      layer.stroke();
    }
    layer.beginPath();
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * TAU;
      layer.moveTo(cx + Math.cos(turn) * r * 0.22, cy + Math.sin(turn) * r * 0.22);
      layer.lineTo(cx + Math.cos(turn) * r, cy + Math.sin(turn) * r);
    }
    layer.stroke();
    layer.fillStyle = AMBER;
    for (const [turn, reach] of TRACKED) {
      layer.beginPath();
      layer.arc(cx + Math.cos(turn) * r * reach, cy + Math.sin(turn) * r * reach, h * 0.024, 0, TAU);
      layer.fill();
    }
    layer.fillStyle = '#e7c15a';
    layer.beginPath();
    layer.arc(cx, cy, h * 0.04, 0, TAU);
    layer.fill();
    label(layer, 'ARENA', w * 0.8, h * 0.16, h * 0.13, '#e9edf2', w * 0.34);
    label(layer, 'WEDGE 4', w * 0.8, h * 0.44, h * 0.12, '#ff5a4a', w * 0.34);
    label(layer, 'ARMED', w * 0.8, h * 0.6, h * 0.12, '#ff5a4a', w * 0.34);
    label(layer, '7 TRACKED', w * 0.8, h * 0.86, h * 0.09, AMBER, w * 0.34);
  }
};

const PULSES = [7, 11, 4, 12] as const;

export const vitals: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#07120c';
    layer.fillRect(0, 0, w, h);
    label(layer, 'TRIBUTE VITALS', w / 2, h * 0.11, h * 0.12, AMBER, w * 0.9);
    PULSES.forEach((district, row) => {
      const y = h * (0.32 + row * 0.19);
      const stopped = row === PULSES.length - 1;
      label(layer, `D${district}`, w * 0.1, y, h * 0.1, '#e9edf2', w * 0.16);
      layer.strokeStyle = stopped ? '#ff5a4a' : '#5cf08a';
      layer.lineWidth = h * 0.016;
      layer.beginPath();
      layer.moveTo(w * 0.2, y);
      for (let step = 1; step <= 44; step++) {
        const beat = (step + row * 3) % 11;
        const kick = stopped ? 0 : beat === 4 ? -1 : beat === 5 ? 0.7 : 0;
        layer.lineTo(w * (0.2 + (step / 44) * 0.74), y + kick * h * 0.06);
      }
      layer.stroke();
    });
  }
};

const [ACROSS, DOWN, STANDING] = [8, 3, 9];

export const tally: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#14101c';
    layer.fillRect(0, 0, w, h);
    label(layer, `${STANDING} TRIBUTES REMAIN`, w / 2, h * 0.12, h * 0.13, AMBER, w * 0.9);
    const side = Math.min((w * 0.88) / ACROSS, (h * 0.7) / DOWN);
    const [left, top] = [(w - side * ACROSS) / 2, h * 0.25];
    for (let i = 0; i < ACROSS * DOWN; i++) {
      const [x, y] = [left + (i % ACROSS) * side, top + Math.floor(i / ACROSS) * side];
      const standing = (i * 7) % (ACROSS * DOWN) < STANDING;
      layer.fillStyle = standing ? '#e9edf2' : '#3a2326';
      layer.fillRect(x + side * 0.1, y + side * 0.1, side * 0.8, side * 0.8);
      if (standing) continue;
      layer.strokeStyle = '#ff5a4a';
      layer.lineWidth = side * 0.08;
      layer.beginPath();
      layer.moveTo(x + side * 0.16, y + side * 0.84);
      layer.lineTo(x + side * 0.84, y + side * 0.16);
      layer.stroke();
    }
  }
};

const HAZARDS = [
  ['FOG', 'ARMED'],
  ['WAVE', 'READY'],
  ['STORM', 'AT 12'],
  ['MUTTS', 'HELD'],
] as const;

export const hazards: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#1a0f10';
    layer.fillRect(0, 0, w, h);
    label(layer, 'HAZARDS', w / 2, h * 0.12, h * 0.13, AMBER, w * 0.9);
    HAZARDS.forEach(([hazard, state], row) => {
      const y = h * (0.33 + row * 0.18);
      const live = state === 'ARMED';
      layer.fillStyle = live ? '#ff5a4a' : CYAN;
      layer.beginPath();
      layer.arc(w * 0.1, y, h * 0.045, 0, TAU);
      layer.fill();
      label(layer, hazard, w * 0.38, y, h * 0.11, '#e9edf2', w * 0.4);
      label(layer, state, w * 0.78, y, h * 0.11, live ? '#ff5a4a' : AMBER, w * 0.34);
    });
  }
};
