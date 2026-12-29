import { line, oval } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, INK, letter, PAPER, pane, paragraph, SANS, screws, strip } from '../print-kit';
import type { Ctx } from '../street-atlas';

const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;
const [GREEN, ORANGE, LAKE, BRICK] = ['#1f5b45', '#d9551f', '#8fc1cf', '#7a1f2a'];

function goose(ctx: Ctx, x: number, y: number, size: number, ink = '#17181b') {
  const at = (dx: number, dy: number) => [x + dx * size, y + dy * size] as const;
  oval(ctx, '#7a6650', at(0.1, 0.3), size * 0.34, size * 0.2, 0.12);
  oval(ctx, '#f4f0e6', at(0.4, 0.24), size * 0.1, size * 0.09);
  line(ctx, ink, size * 0.1, [at(-0.16, 0.36), at(-0.26, 0.58), at(-0.2, 0.8), at(-0.24, 0.94)]);
  oval(ctx, ink, at(-0.27, 0.96), size * 0.11, size * 0.075, 0.1);
  oval(ctx, '#f4f0e6', at(-0.22, 0.93), size * 0.04, size * 0.045);
  line(ctx, ink, size * 0.05, [at(-0.34, 0.95), at(-0.48, 0.92)]);
  for (const dx of [0.02, 0.16]) line(ctx, ink, size * 0.03, [at(dx, 0.14), at(dx, -0.02), at(dx - 0.08, -0.03)]);
}

function harbour(ctx: Ctx) {
  const [wide, tall] = [1.0, 0.46];
  enamel(ctx, wide, tall, LAKE, GREEN);
  ctx.fillStyle = '#e8dcbc';
  ctx.fillRect(-0.494, 0.35, 0.988, 0.104);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 3 ? '#8d8471' : '#a3553d';
    ctx.fillRect(-0.46 + i * 0.078, 0.35, 0.046, 0.03 + ((i * 7) % 5) * 0.011);
  }
  line(ctx, '#6d6a66', 0.008, [
    [0.2, 0.35],
    [0.2, 0.446],
  ]);
  oval(ctx, '#6d6a66', [0.2, 0.42], 0.017, 0.008);
  oval(ctx, '#7fae6a', [-0.05, 0.075], 0.3, 0.036);
  oval(ctx, '#7fae6a', [0.26, 0.1], 0.13, 0.03);
  const route = Array.from({ length: 26 }, (_, i) => {
    const t = i / 25;
    const loop = Math.sin(t * Math.PI * 4) * 0.09;
    return [-0.3 + t * 0.42 + loop, 0.34 - t * 0.21 + Math.sin(t * Math.PI * 3) * 0.045] as const;
  });
  ctx.save();
  ctx.setLineDash([0.018, 0.012]);
  line(ctx, BRICK, 0.007, route);
  ctx.restore();
  oval(ctx, BRICK, route[14], 0.013, 0.013);
  line(ctx, BRICK, 0.0035, [route[14], [0.165, 0.181]]);
  letter(ctx, 'YOU ARE HERE, OR WERE', [0.315, 0.181], 0.024, BRICK, { ...HEAVY, wide: 0.28 });
  letter(ctx, 'DOWNTOWN', [-0.34, 0.425], 0.026, INK, { ...HEAVY, wide: 0.2 });
  letter(ctx, 'WARD ISLAND, ISH', [-0.05, 0.075], 0.026, PAPER, { ...HEAVY, wide: 0.4 });
  letter(ctx, 'More lake', [0.38, 0.24], 0.022, '#2b6476', { ...PLAIN, wide: 0.16 });
  letter(ctx, 'Rochester (by accident)', [0.33, 0.03], 0.02, '#2b6476', { ...PLAIN, wide: 0.28 });
  screws(ctx, wide, tall);
}

const pictures = {
  harbour: pane(1.0, 0.46, 640, harbour),
  lower: pane(0.6, 0.26, 700, (ctx) => {
    enamel(ctx, 0.6, 0.26, PAPER, GREEN);
    letter(ctx, 'CAPTAIN', [0, 0.2], 0.07, GREEN, { ...HEAVY, wide: 0.5 });
    letter(ctx, 'lower half', [0, 0.135], 0.045, GREEN, { ...HEAVY, wide: 0.5 });
    paragraph(ctx, ['For the upper half,', 'see the upper deck.'], 0.085, 0.03, 0.036, 0.52);
    screws(ctx, 0.6, 0.26);
  }),
  upper: pane(0.74, 0.3, 700, (ctx) => {
    enamel(ctx, 0.74, 0.3, PAPER, GREEN);
    letter(ctx, 'CAPTAIN', [0, 0.232], 0.08, GREEN, { ...HEAVY, wide: 0.62 });
    letter(ctx, 'upper half', [0, 0.158], 0.052, GREEN, { ...HEAVY, wide: 0.62 });
    paragraph(ctx, ['For the lower half,', 'see the saloon.'], 0.1, 0.034, 0.042, 0.62);
    screws(ctx, 0.74, 0.3);
  }),
  relief: pane(0.74, 0.3, 700, (ctx) => {
    enamel(ctx, 0.74, 0.3, PAPER, GREEN);
    letter(ctx, 'RELIEF CAPTAIN', [0, 0.226], 0.064, GREEN, { ...HEAVY, wide: 0.66 });
    paragraph(ctx, ['Knows the way back.', 'Will not say to where.'], 0.145, 0.04, 0.054, 0.64);
    screws(ctx, 0.74, 0.3);
  }),
  tickle: pane(0.46, 0.4, 700, (ctx) => {
    enamel(ctx, 0.46, 0.4, '#f3c53c', BRICK);
    letter(ctx, 'PLEASE DO NOT', [0, 0.338], 0.046, BRICK, { ...HEAVY, wide: 0.4 });
    letter(ctx, 'TICKLE THE CAPTAIN', [0, 0.286], 0.046, BRICK, { ...HEAVY, wide: 0.4 });
    line(ctx, BRICK, 0.004, [
      [-0.18, 0.252],
      [0.18, 0.252],
    ]);
    paragraph(
      ctx,
      ['Last time somebody did,', 'we docked in Rochester.', 'It was a long Tuesday.'],
      0.205,
      0.031,
      0.046,
      0.41
    );
    screws(ctx, 0.46, 0.4);
  }),
  jackets: pane(0.92, 0.09, 700, strip('Life jackets: 40.  Passengers: 41.  Be nice.', 0.92, 0.09, ORANGE, PAPER)),
  priority: pane(0.78, 0.09, 700, strip('Priority seating for the goose', 0.78, 0.09, GREEN, PAPER)),
  feet: pane(0.58, 0.08, 800, strip('Mind your head and the captain’s feet', 0.58, 0.08, '#f3c53c', INK)),
  sailings: pane(0.4, 0.62, 700, (ctx) => {
    enamel(ctx, 0.4, 0.62, PAPER, GREEN);
    letter(ctx, 'SAILINGS', [0, 0.56], 0.058, GREEN, { ...HEAVY, wide: 0.34 });
    const rows = [
      ['8:00', 'leaves'],
      ['8:10', 'really leaves'],
      ['9:00', 'goose crossing'],
      ['10:30', 'lunch'],
      ['12:00', 'also lunch'],
      ['4:15', 'the one you missed'],
      ['5:00', 'fog, or paint'],
    ];
    rows.forEach(([time, what], i) => {
      const y = 0.485 - i * 0.053;
      letter(ctx, time, [-0.125, y], 0.032, BRICK, { ...HEAVY, wide: 0.1 });
      letter(ctx, what, [0.055, y], 0.029, INK, { ...PLAIN, wide: 0.23 });
      line(ctx, '#c9bfa5', 0.0018, [
        [-0.18, y - 0.024],
        [0.18, y - 0.024],
      ]);
    });
    paragraph(ctx, ['Every sailing is subject', 'to the lake.'], 0.095, 0.025, 0.034, 0.34, GREEN);
    screws(ctx, 0.4, 0.62);
  }),
  incase: pane(0.42, 0.6, 700, (ctx) => {
    enamel(ctx, 0.42, 0.6, PAPER, BRICK);
    letter(ctx, 'IN CASE OF GOOSE', [0, 0.545], 0.05, BRICK, { ...HEAVY, wide: 0.37 });
    goose(ctx, 0.02, 0.29, 0.2);
    paragraph(
      ctx,
      ['1. Do not run.', '2. Do not argue.', '3. Give up the seat.', '4. Apologize.'],
      0.235,
      0.034,
      0.049,
      0.36
    );
    screws(ctx, 0.42, 0.6);
  }),
  coffee: pane(0.5, 0.3, 700, (ctx) => {
    enamel(ctx, 0.5, 0.3, BRICK, '#e9c873');
    letter(ctx, 'COFFEE', [0, 0.222], 0.088, '#fff3d2', { ...HEAVY, wide: 0.42 });
    paragraph(
      ctx,
      ['Hot, brown and on board.', 'Two out of three', 'is the usual.'],
      0.14,
      0.031,
      0.044,
      0.44,
      '#fff3d2'
    );
    screws(ctx, 0.5, 0.3);
  }),
  upstairs: pane(0.34, 0.34, 700, (ctx) => {
    enamel(ctx, 0.34, 0.34, GREEN, PAPER);
    letter(ctx, 'UPPER DECK', [0, 0.284], 0.05, PAPER, { ...HEAVY, wide: 0.29 });
    line(ctx, '#f3c53c', 0.014, [
      [0, 0.15],
      [0, 0.24],
    ]);
    line(ctx, '#f3c53c', 0.014, [
      [-0.036, 0.205],
      [0, 0.243],
      [0.036, 0.205],
    ]);
    paragraph(ctx, ['View. Wind. Goose.', 'In that order.'], 0.112, 0.032, 0.046, 0.3, PAPER);
    screws(ctx, 0.34, 0.34);
  }),
  gate: pane(0.5, 0.2, 700, (ctx) => {
    enamel(ctx, 0.5, 0.2, '#f3c53c', INK);
    letter(ctx, 'NO JUMPING', [0, 0.142], 0.058, INK, { ...HEAVY, wide: 0.44 });
    paragraph(ctx, ['The lake is not', 'where it looks.'], 0.086, 0.032, 0.04, 0.44);
    screws(ctx, 0.5, 0.2);
  }),
  locker: pane(0.46, 0.13, 700, (ctx) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(-0.23, 0, 0.46, 0.13);
    letter(ctx, 'LIFE JACKETS', [0, 0.083], 0.05, PAPER, { ...HEAVY, wide: 0.42 });
    letter(ctx, 'and somebody’s lunch', [0, 0.034], 0.026, PAPER, { ...PLAIN, wide: 0.4 });
  }),
} satisfies Record<string, Picture>;

export type FerryPrint = keyof typeof pictures;
export const ferryPrints = printBook<FerryPrint>('toronto-ferry', pictures);
