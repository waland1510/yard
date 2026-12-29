import { line, oval } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, INK, letter, PAPER, pane, paragraph, SANS, screws, strip } from '../print-kit';
import type { Ctx } from '../street-atlas';
import { ADVERTS, snout } from './room-adverts';

const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;
const [BRICK, TEAL, AMBER] = ['#7a1f2a', '#1f5b54', '#ffb81c'];

const STOPS = ['Lake', 'More lake', 'Condos', 'A hole', 'More condos', 'Detour', 'Still detour', 'Beach'];
const MAP = { wide: 1.5, tall: 0.22 };

function routeMap(ctx: Ctx) {
  const { wide, tall } = MAP;
  enamel(ctx, wide, tall, PAPER, BRICK);
  ctx.fillStyle = BRICK;
  ctx.fillRect(-wide / 2 + 0.006, 0.006, 0.17, tall - 0.012);
  letter(ctx, '501', [-wide / 2 + 0.091, 0.135], 0.09, PAPER, { ...HEAVY, wide: 0.15 });
  letter(ctx, 'the long way', [-wide / 2 + 0.091, 0.06], 0.026, PAPER, { ...PLAIN, wide: 0.15 });
  const [from, to] = [-wide / 2 + 0.25, wide / 2 - 0.08];
  const at = (i: number) => from + ((to - from) * i) / (STOPS.length - 1);
  line(ctx, BRICK, 0.012, [
    [from, 0.07],
    [at(5), 0.07],
    [at(5.3), 0.1],
    [at(5.7), 0.045],
    [at(6), 0.07],
    [to, 0.07],
  ]);
  STOPS.forEach((name, i) => {
    oval(ctx, BRICK, [at(i), 0.07], 0.016, 0.016);
    oval(ctx, PAPER, [at(i), 0.07], 0.009, 0.009);
    ctx.save();
    ctx.translate(at(i) + 0.004, 0.105);
    ctx.rotate(0.42);
    letter(ctx, name, [0.055, 0.012], 0.028, INK, { ...PLAIN, wide: 0.15 });
    ctx.restore();
  });
}

const pictures = {
  ...ADVERTS,
  map: pane(MAP.wide, MAP.tall, 620, routeMap),
  quiet: pane(0.44, 0.24, 700, (ctx) => {
    enamel(ctx, 0.44, 0.24, PAPER, BRICK);
    letter(ctx, 'PLEASE DO NOT SPEAK', [0, 0.196], 0.036, BRICK, { ...HEAVY, wide: 0.39 });
    letter(ctx, 'TO THE OPERATOR', [0, 0.152], 0.036, BRICK, { ...HEAVY, wide: 0.39 });
    line(ctx, BRICK, 0.003, [
      [-0.18, 0.125],
      [0.18, 0.125],
    ]);
    paragraph(
      ctx,
      ['He already agrees with you', 'about the weather, the team', 'and the construction.'],
      0.1,
      0.026,
      0.031,
      0.38
    );
    screws(ctx, 0.44, 0.24);
  }),
  back: pane(0.3, 0.36, 700, (ctx) => {
    enamel(ctx, 0.3, 0.36, '#f3c53c', BRICK);
    letter(ctx, 'PLEASE', [0, 0.318], 0.034, BRICK, { ...HEAVY, wide: 0.26 });
    letter(ctx, 'MOVE BACK', [0, 0.278], 0.042, BRICK, { ...HEAVY, wide: 0.26 });
    paragraph(
      ctx,
      ['Thank you.', 'A bit more.', 'You may now meet', 'the people who', 'got on in 1987.'],
      0.23,
      0.026,
      0.035,
      0.26
    );
    snout(ctx, 0.095, 0.05, 0.06);
  }),
  doors: pane(0.56, 0.06, 900, strip('Doors open on whichever side they like', 0.56, 0.06, TEAL, PAPER)),
  down: pane(0.4, 0.06, 900, strip('Step down to open. Then step down.', 0.4, 0.06, '#f3c53c', INK)),
  pull: pane(0.36, 0.05, 900, strip('Pull once. We heard you.', 0.36, 0.05, '#f3c53c', INK)),
  stop: pane(0.62, 0.15, 620, (ctx) => {
    ctx.fillStyle = '#0c0e11';
    ctx.fillRect(-0.31, 0, 0.62, 0.15);
    letter(ctx, 'STOP REQUESTED', [0, 0.095], 0.062, AMBER, { ...HEAVY, wide: 0.57 });
    letter(ctx, 'and thought about', [0, 0.036], 0.032, AMBER, { ...PLAIN, wide: 0.5 });
  }),
  fares: pane(0.24, 0.32, 700, (ctx) => {
    enamel(ctx, 0.24, 0.32, PAPER, TEAL);
    letter(ctx, 'FARES', [0, 0.282], 0.04, TEAL, { ...HEAVY, wide: 0.2 });
    paragraph(
      ctx,
      ['Exact change', 'or an exact excuse.', '', 'Raccoons: two', 'for one, hidden', 'in one coat.'],
      0.235,
      0.023,
      0.033,
      0.21
    );
  }),
  lost: pane(0.24, 0.32, 700, (ctx) => {
    ctx.fillStyle = '#f7f1df';
    ctx.fillRect(-0.12, 0, 0.24, 0.32);
    letter(ctx, 'FOUND', [0, 0.28], 0.046, BRICK, { ...HEAVY, wide: 0.2 });
    ctx.fillStyle = '#2f6f8f';
    ctx.fillRect(-0.03, 0.13, 0.062, 0.085);
    oval(ctx, '#2f6f8f', [0.001, 0.213], 0.031, 0.026);
    oval(ctx, '#2f6f8f', [0.046, 0.185], 0.014, 0.024, -0.5);
    ctx.fillStyle = '#f1e6cc';
    ctx.fillRect(-0.034, 0.12, 0.07, 0.022);
    paragraph(ctx, ['One mitten, left.', 'It misses you too.'], 0.09, 0.024, 0.034, 0.21);
  }),
} satisfies Record<string, Picture>;

export type StreetcarPrint = keyof typeof pictures;
export const streetcarPrints = printBook<StreetcarPrint>('toronto-streetcar-inside', pictures);
