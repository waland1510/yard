import { smooth } from './geometry';
import { tree } from './landmark-art';
import { makePen, type Pen, type Spot, type Stroke } from './pen';
import type { Filler } from './scenery-layout';

export const PARKS: readonly (readonly Spot[])[] = [
  [
    [178, 62],
    [206, 20],
    [280, 6],
    [352, 22],
    [372, 72],
    [346, 118],
    [282, 130],
    [212, 122],
  ],
  [
    [388, 262],
    [470, 226],
    [560, 206],
    [632, 232],
    [640, 282],
    [590, 314],
    [500, 322],
    [420, 336],
  ],
  [
    [22, 530],
    [120, 512],
    [236, 520],
    [338, 518],
    [392, 562],
    [372, 612],
    [280, 636],
    [170, 626],
    [60, 634],
    [18, 590],
  ],
];

const blob = (spots: readonly Spot[]) => {
  const around = [spots.at(-1) as Spot, ...spots, spots[0], spots[1]];
  const curves = smooth(around).split(' C ');
  return `M ${spots[0]} C ${curves.slice(2, -1).join(' C ')}Z`;
};
export const PARK_PATH = PARKS.map(blob).join('');

function house(pen: Pen, x: number, y: number, size: number) {
  const [left, wall, style] = [x - size / 2, size * 0.58, pen.random()];
  pen.box('wall', left, y - wall, size, wall);
  if (style < 0.4) pen.gable('roof', left - 1, y - wall, size + 2, size * 0.4);
  else if (style < 0.75) {
    pen.shape(
      'roof',
      [left - 1, y - wall],
      [left + 3, y - size],
      [x + size / 2 - 3, y - size],
      [x + size / 2 + 1, y - wall]
    );
  } else {
    pen.gable('roof', left - 1, y - wall, size / 2 + 1, size * 0.36);
    pen.gable('roof', x, y - wall, size / 2 + 1, size * 0.36);
  }
  pen.windows(left + 2.6, y - wall + 2.4, 3, 1, size * 0.31, 0, 2, 3.2);
}

/** Drawn tone by tone: none of these overlap, so the whole town needs only a handful of paths. */
export function drawTown(town: readonly Filler[]): Stroke[] {
  const pen = makePen(1829);
  for (const { kind, x, y, size } of town) {
    if (kind === 'tree') tree(pen, x, y, size);
    else house(pen, x, y, size);
  }
  const byTone = new Map<Stroke['tone'], string>();
  for (const { tone, d } of pen.strokes) byTone.set(tone, (byTone.get(tone) ?? '') + d);
  return (['line', 'wall', 'roof', 'leaf', 'fine', 'lamp'] as const).flatMap((tone) => {
    const d = byTone.get(tone);
    return d ? [{ tone, d }] : [];
  });
}

export function bridge(pen: Pen) {
  for (const x of [-15, 0, 15]) pen.disc('roof', x, 0, 2.6, 8.4);
  pen.box('face', -33, -5, 66, 10);
  pen.line('line', [-33, -3], [33, -3]);
  pen.line('line', [-33, 3], [33, 3]);
  pen.lights(1, [-24, -4.6], [-8, -4.6], [8, -4.6], [24, -4.6], [-24, 4.6], [-8, 4.6], [8, 4.6], [24, 4.6]);
}

export function scotlandYard(pen: Pen) {
  pen.box('accent', -48, -34, 78, 34);
  for (const y of [-27, -18, -9]) pen.line('fine', [-48, y], [30, y]);
  pen.shape('roof', [-48, -34], [-42, -46], [24, -46], [30, -34]);
  for (const x of [-54, 24]) {
    pen.box('wall', x, -42, 13, 42);
    pen.dome('roof', x + 6.5, -42, 7.6, 14);
    pen.line('line', [x + 6.5, -56], [x + 6.5, -61]);
    pen.windows(x + 3, -36, 2, 4, 4.6, 8.6, 2, 4.6);
  }
  for (const x of [-34, -12, 10]) {
    pen.box('face', x, -44, 8, 9);
    pen.gable('roof', x - 1, -44, 10, 5);
    pen.windows(x + 2.6, -42, 1, 1, 0, 0, 3, 5);
  }
  pen.windows(-37, -30, 9, 1, 6.6, 0, 2.6, 5);
  pen.windows(-37, -20, 9, 1, 6.6, 0, 2.6, 5);
  pen.arch('lamp', -13, 0, 8, 11);
  pen.windows(-37, -9, 3, 1, 6.6, 0, 2.6, 5);
  pen.windows(3, -9, 3, 1, 6.6, 0, 2.6, 5);
  pen.line('line', [-66, 0], [-66, -13]);
  pen.box('face', -77, -25, 21, 12);
  pen.write('NEW', -66.5, -21.2, 3.2);
  pen.write('SCOTLAND', -66.5, -18, 2.7);
  pen.write('YARD', -66.5, -15, 3);
}

export function tallShip(pen: Pen) {
  pen.disc('water', 0, 0, 52, 9);
  pen.path('wall', 'M-38 -8Q-2 -3 34 -9L48 -14L36 2H-30Z');
  pen.path('line', 'M-36 -5Q0 -1 38 -6');
  for (const [x, height] of [
    [-22, 48],
    [0, 58],
    [21, 50],
  ]) {
    pen.line('line', [x, -6], [x, -height]);
    for (const [share, half] of [
      [0.36, 9.6],
      [0.6, 8],
      [0.82, 5.6],
    ]) {
      const y = -height * share;
      pen.path(
        'face',
        `M${x - half} ${y - 8}H${x + half}Q${x + half + 1.6} ${y - 3} ${x + half} ${y + 1}Q${x} ${y - 2.6} ${x - half} ${y + 1}Q${x - half + 1.6} ${y - 3} ${x - half} ${y - 8}Z`
      );
    }
  }
  pen.path('fine', 'M-22 -48L-38 -8M0 -58L-22 -10M21 -50L0 -8M21 -50L48 -14M0 -58L21 -8');
  pen.lights(1.1, [-36, -11], [47, -16]);
  pen.path('fine', 'M-44 4q4 -2.4 8 0t8 0M16 6q4 -2.4 8 0t8 0');
}

export function skyline(pen: Pen) {
  pen.shape('wall', [-9, 0], [1, -124], [4, -128], [13, 0]);
  pen.path('fine', 'M2 -122L0 0M4 -124L8 0M-1 -92H7M-3 -70H8M-5 -46H10M-6 -24H11');
  pen.windows(-3, -60, 3, 6, 4, 9, 1.4, 3);
  pen.box('face', -28, -58, 15, 58);
  pen.path('fine', 'M-28 -58L-13 -44M-13 -58L-28 -44M-28 -44L-13 -30M-13 -44L-28 -30M-28 -30L-13 -16M-13 -30L-28 -16');
  pen.box('wall', 15, -72, 12, 72);
  pen.path('roof', 'M14 -72Q21 -92 28 -72Z');
  pen.windows(17, -66, 3, 7, 3.2, 8.4, 1.5, 3.6);
}

export function deer(pen: Pen) {
  pen.path(
    'face',
    'M-8 -9Q-9 -13 -4 -13H4Q7 -14 8 -18L10 -21L13.6 -19.6L10.8 -17.4Q10.6 -11 7 -8.4L7.4 0H6L4.6 -7H-4L-5.4 0H-6.8L-7 -6Z'
  );
  pen.path('line', 'M10 -21Q8 -24 9 -28M9 -25L6 -27M10.6 -21Q13 -24 13 -28M12.6 -25L16 -27');
}

export function compass(pen: Pen) {
  pen.disc('line', 0, 0, 27);
  pen.disc('line', 0, 0, 24.6);
  for (let i = 0; i < 32; i++) {
    const [cos, sin] = [Math.cos((i / 16) * Math.PI), Math.sin((i / 16) * Math.PI)];
    pen.line('fine', [cos * 24.6, sin * 24.6], [cos * 27, sin * 27]);
  }
  const point = (turn: number, reach: number, waist: number) => {
    const spin = ([x, y]: Spot): Spot => {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      return [x * cos - y * sin, x * sin + y * cos];
    };
    pen.shape('face', [0, 0], spin([-waist, -waist]), spin([0, -reach]));
    pen.shape('roof', [0, 0], spin([waist, -waist]), spin([0, -reach]));
  };
  for (let i = 0; i < 4; i++) point(Math.PI / 4 + (i * Math.PI) / 2, 19, 3.6);
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2, 32, 4.4);
  pen.disc('lamp', 0, 0, 2);
  pen.write('N', 0, -36, 11);
}
