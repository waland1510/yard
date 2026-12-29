import { line, oval, shaded } from '../painted-people';
import { printBook } from '../print-book';
import { enamel, INK, letter, PAPER, pane, paragraph, SANS } from '../print-kit';
import { snout } from './room-adverts';

const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;
const [TEAL, RED, NIGHT, SUN] = ['#1b8389', '#a5222b', '#101a1c', '#f0b323'];

const pictures = {
  dial: pane(0.15, 0.086, 3600, (ctx) => {
    ctx.fillStyle = shaded(ctx, NIGHT, [0, 0.086], [0, 0], 1.7, 1);
    ctx.fillRect(-0.075, 0, 0.15, 0.086);
    letter(ctx, 'SPEED', [-0.043, 0.0755], 0.0105, '#8fc9c4', { ...HEAVY, wide: 0.05 });
    letter(ctx, 'GEAR: WOOL', [0.034, 0.0755], 0.0105, SUN, { ...HEAVY, wide: 0.07 });
    letter(ctx, 'HOPE', [-0.05, 0.0105], 0.0105, '#8fc9c4', { ...HEAVY, wide: 0.036 });
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < 2 ? '#e4553c' : '#2b3b3d';
      ctx.fillRect(-0.026 + i * 0.016, 0.006, 0.0125, 0.009);
    }
  }),
  basket: pane(0.29, 0.15, 1900, (ctx) => {
    enamel(ctx, 0.29, 0.15, PAPER, RED);
    snout(ctx, -0.082, 0.077, 0.034);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 0.011;
    ctx.beginPath();
    ctx.arc(-0.082, 0.076, 0.054, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, RED, 0.011, [
      [-0.12, 0.114],
      [-0.044, 0.038],
    ]);
    letter(ctx, 'NOT IN', [0.076, 0.113], 0.029, RED, { ...HEAVY, wide: 0.11 });
    letter(ctx, 'THE BASKET', [0.076, 0.08], 0.021, INK, { ...HEAVY, wide: 0.11 });
    letter(ctx, 'We have said', [0.076, 0.049], 0.0148, INK, { ...PLAIN, wide: 0.11 });
    letter(ctx, 'this before.', [0.076, 0.03], 0.0148, INK, { ...PLAIN, wide: 0.11 });
  }),
  plate: pane(0.17, 0.08, 1700, (ctx) => {
    enamel(ctx, 0.17, 0.08, '#f7f3e6', '#1f4f8f');
    letter(ctx, '416 • 07', [0, 0.045], 0.038, '#1f4f8f', { ...HEAVY, wide: 0.15 });
    letter(ctx, 'YOURS TO RECOVER FROM', [0, 0.014], 0.0095, RED, { ...HEAVY, wide: 0.145 });
  }),
  chain: pane(0.44, 0.07, 1300, (ctx) => {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(-0.22, 0, 0.44, 0.07);
    letter(ctx, 'Sorry about the squeak', [0, 0.035], 0.036, TEAL, { face: SANS, weight: 800, wide: 0.42 });
  }),
  dozen: pane(0.18, 0.24, 1500, (ctx) => {
    ctx.fillStyle = '#f3c3b4';
    ctx.fillRect(-0.09, 0, 0.18, 0.24);
    ctx.fillStyle = RED;
    ctx.fillRect(-0.09, 0.204, 0.18, 0.018);
    ctx.fillRect(-0.09, 0.016, 0.18, 0.008);
    letter(ctx, 'ONE', [0, 0.17], 0.046, RED, { ...HEAVY, wide: 0.15 });
    letter(ctx, 'DOZEN', [0, 0.126], 0.046, RED, { ...HEAVY, wide: 0.16 });
    letter(ctx, '(eleven)', [0, 0.083], 0.027, INK, { ...PLAIN, wide: 0.15 });
    letter(ctx, 'Not for wildlife', [0, 0.046], 0.0185, INK, { ...PLAIN, wide: 0.15 });
  }),
  tag: pane(0.085, 0.13, 2200, (ctx) => {
    ctx.fillStyle = SUN;
    ctx.fillRect(-0.0425, 0, 0.085, 0.13);
    oval(ctx, INK, [0, 0.119], 0.005, 0.005);
    snout(ctx, 0, 0.088, 0.019);
    paragraph(ctx, ['Return', 'before', 'the thaw'], 0.055, 0.016, 0.019, 0.076);
  }),
  bottle: pane(0.22, 0.09, 1300, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.11, 0, 0.22, 0.09);
    ctx.fillStyle = RED;
    ctx.fillRect(-0.11, 0.074, 0.22, 0.016);
    ctx.fillRect(-0.11, 0, 0.22, 0.01);
    for (const x of [-0.055, 0.055]) {
      letter(ctx, 'SYRUP', [x, 0.053], 0.027, RED, { ...HEAVY, wide: 0.095 });
      letter(ctx, 'for emergencies', [x, 0.026], 0.0125, INK, { ...PLAIN, wide: 0.095 });
    }
  }),
};

export type BikePrint = keyof typeof pictures;
export const bikePrints = printBook('toronto-bike', pictures);
