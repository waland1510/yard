import type { Pen, Spot, Tone } from './pen';

const round = (n: number) => Math.round(n * 10) / 10;

/** Moves and sizes a path written in pairs, "x y"; `flip` -1 turns it round to face the other way. */
const placed = (d: string, [x, y]: Spot, size: number, flip = 1) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${round(x + a * size * flip)} ${round(y + b * size)}`);

type Glyph = readonly (readonly [tone: Tone, d: string])[];

const stamp = (pen: Pen, glyph: Glyph, at: Spot, size: number, flip = 1) => {
  for (const [tone, d] of glyph) pen.path(tone, placed(d, at, size, flip));
};

const RACCOON: Glyph = [
  ['face', 'M3 -1C9 -1 12.6 -5 10.4 -10C9 -12 5.6 -11 6.6 -7.6C7 -5.4 6 -4 3 -4Z'],
  ['line', 'M9 -2.6L7 -4.8M11.2 -5.8L7.4 -6.4M11 -8.8L6.8 -8.6'],
  ['face', 'M-5 0C-6.6 -5 -4 -9 0 -9C4 -9 6.6 -5 5 0Z'],
  ['roof', 'M-6 -13C-7.4 -18 -3.4 -19 -1.4 -15.6ZM6 -13C7.4 -18 3.4 -19 1.4 -15.6Z'],
  [
    'face',
    'M-7 -11.6C-6.6 -15 -3 -16.8 0 -16.8C3 -16.8 6.6 -15 7 -11.6C4.4 -8.6 1.8 -7.4 0 -7.4C-1.8 -7.4 -4.4 -8.6 -7 -11.6Z',
  ],
  [
    'roof',
    'M-6 -12.4C-3.8 -14.6 -1.4 -13.6 0 -12.6C1.4 -13.6 3.8 -14.6 6 -12.4C4.6 -9.6 2 -9.8 0 -11C-2 -9.8 -4.6 -9.6 -6 -12.4Z',
  ],
];

export function raccoon(pen: Pen, x: number, y: number, size = 1, flip = 1) {
  stamp(pen, RACCOON, [x, y], size, flip);
  pen.lights(0.75 * size, [x - 2.7 * size, y - 12.1 * size], [x + 2.7 * size, y - 12.1 * size]);
}

const GOOSE: Glyph = [
  ['line', 'M-2 -4L-2 0L1 0M2.6 -4.4L2.6 0L5.6 0'],
  ['face', 'M-12 -10C-8 -13.6 1 -14.6 6 -11C9 -9 8 -5 4 -4C-1 -3 -6 -4 -8 -7Z'],
  ['roof', 'M3 -11.6C6 -13 4.6 -19 6.4 -22C8 -24.4 11.8 -24 12 -21.4L15.4 -20.4L11.6 -19.2C9.6 -17 10.4 -12 7.6 -9.4Z'],
  ['fine', 'M-8 -9.6C-4 -7 0 -7.4 3 -9.6'],
];

export const goose = (pen: Pen, x: number, y: number, size = 1, flip = 1) => stamp(pen, GOOSE, [x, y], size, flip);

const CAPYBARA: Glyph = [
  [
    'face',
    'M-11 0C-11 -3 -12 -5 -12 -8C-11 -13 -4 -13.4 1 -12.4C2.4 -15.6 6 -16.6 10.4 -15.4C14 -14.4 14 -10.4 12 -9.4C10 -8.6 8.4 -8 7.6 -5.4L7.4 0L4.8 0L4 -4L-6 -4L-7.6 0Z',
  ],
  ['line', 'M3.4 -15.4C3 -17.6 5.4 -17.6 5.6 -16M11 -11.4L13.4 -11.8'],
  ['lamp', 'M7.4 -13.4L8.8 -13.4L8.8 -12.2L7.4 -12.2Z'],
];

export const capybara = (pen: Pen, x: number, y: number, size = 1, flip = 1) =>
  stamp(pen, CAPYBARA, [x, y], size, flip);

const COW: Glyph = [
  ['line', 'M-11 -12C-14 -11 -13 -7 -14 -4'],
  [
    'face',
    'M-11 -12.6C-6 -13.6 2 -13 6 -13L9 -17L14 -16.4L16.6 -11.6L13.6 -9.6L10 -10.4L8.6 -6L8 0L5.4 0L4.6 -4.6L-5.6 -4.6L-6.4 0L-9 0L-10 -6Z',
  ],
  ['roof', 'M-9 -13C-5 -13.6 -3 -13 -2 -13C-1 -9.4 -5 -7.6 -7.6 -9ZM1.4 -5C1 -8.4 4.4 -9.4 7 -7.6L6 -4.8Z'],
  ['line', 'M9.4 -17L7.6 -19.4M13 -16.6L14 -19.4M-3 -4.4L-1.4 -3L0 -4.4'],
  ['lamp', 'M11 -14.4L12.6 -14.4L12.6 -13L11 -13Z'],
];

export const cow = (pen: Pen, x: number, y: number, size = 1) => stamp(pen, COW, [x, y], size);

/** Bodywork over two wheels; the bonnet points to the right. */
const CARS = {
  old: 'M-21 -4L-21 -10C-20 -13 -15 -13.6 -12 -14L-7 -21L8 -21L12 -14C18 -13.6 21 -12 21 -9L21 -4Z',
  sports: 'M-18 -3L-18 -7C-14 -9.4 -10 -9 -7 -9.4L-2 -13L5 -12.6L9 -9C14 -8.6 18 -7 18 -3Z',
} as const;

export function car(pen: Pen, kind: keyof typeof CARS, tone: Tone, [x, y]: Spot) {
  pen.path(tone, placed(CARS[kind], [x, y], 1));
  const [axle, wheel] = kind === 'old' ? [12.5, 4.2] : [11, 3.2];
  for (const side of [-1, 1]) {
    pen.disc('roof', x + side * axle, y - wheel, wheel);
    pen.disc('line', x + side * axle, y - wheel, wheel * 0.4);
  }
}

export function cyclist(pen: Pen, x: number, y: number) {
  for (const side of [-4, 4]) pen.disc('line', x + side, y - 2.8, 2.8);
  pen.line('line', [x - 4, y - 2.8], [x - 1, y - 7], [x + 3, y - 6.6], [x + 4, y - 2.8]);
  pen.line('line', [x - 1, y - 7], [x + 1.4, y - 12], [x + 4, y - 7.8]);
  pen.disc('line', x + 2.2, y - 13.8, 1.5);
}

export function crane(pen: Pen, x: number, y: number, height: number, reach: number) {
  const [top, way] = [y - height, Math.sign(reach)];
  pen.line('line', [x - 1.2, y], [x - 1.2, top]);
  pen.line('line', [x + 1.2, y], [x + 1.2, top]);
  for (let rung = y - 3; rung > top; rung -= 4) pen.line('fine', [x - 1.2, rung], [x + 1.2, rung - 3]);
  pen.line('line', [x - way * 8, top], [x + reach, top]);
  pen.line('fine', [x - way * 8, top], [x, top - 5], [x + reach, top]);
  pen.box('roof', x - way * 8 - 2, top, 4, 3);
  pen.line('fine', [x + reach * 0.8, top], [x + reach * 0.8, top + 7]);
}

export function condo(pen: Pen, x: number, y: number, width: number, height: number, tone: Tone = 'face') {
  pen.box(tone, x, y - height, width, height);
  const columns = Math.max(2, Math.floor(width / 4));
  const rows = Math.floor((height - 4) / 5.4);
  pen.windows(x + 1.8, y - height + 3, columns, rows, (width - 2) / columns, 5.4, 1.7, 2.8);
}

export function awning(pen: Pen, x: number, y: number, width: number, tones: readonly [Tone, Tone], drop = 5) {
  const stripes = Math.round(width / 3.2);
  const step = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const [from, to] = [x + i * step, x + (i + 1) * step];
    const lean = (at: number) => at + ((at - x) / width - 0.5) * 3;
    pen.shape(tones[i % 2], [from, y], [to, y], [lean(to), y + drop], [lean(from), y + drop]);
  }
}

/** Bulbs on a wire that sags between two hooks. */
export function festoon(pen: Pen, [ax, ay]: Spot, [bx, by]: Spot, sag: number, bulbs: number) {
  pen.path('fine', `M${ax} ${ay}Q${round((ax + bx) / 2)} ${round((ay + by) / 2 + sag * 2)} ${bx} ${by}`);
  for (let i = 1; i <= bulbs; i++) {
    const t = i / (bulbs + 1);
    pen.lights(0.85, [round(ax + (bx - ax) * t), round(ay + (by - ay) * t + sag * 4 * t * (1 - t))]);
  }
}

export function battlements(pen: Pen, tone: Tone, x: number, y: number, width: number, step = 4) {
  for (let i = 0; i + step * 0.6 <= width + 0.1; i += step) pen.box(tone, x + i, y - 2.6, step * 0.55, 2.8);
}

export function cone(pen: Pen, x: number, y: number, size: number) {
  pen.gable('accent', x - size * 0.36, y, size * 0.72, size);
  pen.line('line', [x - size * 0.2, y - size * 0.42], [x + size * 0.2, y - size * 0.42]);
}

export function sailboat(pen: Pen, x: number, y: number, height: number) {
  pen.line('line', [x, y - 3], [x, y - height]);
  pen.shape('face', [x - 1.4, y - height + 2], [x - 1.4, y - 6], [x - height * 0.32, y - 6]);
  pen.shape('face', [x + 1.4, y - height + 6], [x + 1.4, y - 6], [x + height * 0.26, y - 6]);
  pen.shape('wall', [x - 11, y - 4], [x + 11, y - 4], [x + 7.4, y], [x - 8, y]);
}
