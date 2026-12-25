import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { bloom } from './piccadilly-circus-broadcasts';
import { fade, mirrored, oval, SERIF, shape, stroke, words } from './piccadilly-circus-brush';

const GOLD = '#ffd27a';
const CREAM = '#fff3dc';
const ITALIC = `italic 700 {} ${SERIF}`;

/** The wig stretches between these, as shares of the picture's height from its top. */
export const WIG = { top: 330 / 1180, foot: 900 / 1180 };

const TIERS = [
  [900, 210, '#f2894a', '#a8431f'],
  [800, 196, '#f6a24a', '#b0521f'],
  [702, 178, '#f2894a', '#a8431f'],
  [608, 158, '#f6a24a', '#b0521f'],
  [520, 136, '#f2894a', '#a8431f'],
  [440, 108, '#f6a24a', '#b0521f'],
] as const;

export function hair(ctx: Ctx) {
  words(ctx, 'Effortless.', 519, 128, 190, CREAM, 940, ITALIC);
  words(ctx, 'Four hours.', 560, 290, 100, GOLD, 900, ITALIC);
  const x = 519;
  for (const [y, r, light, dark] of TIERS) {
    for (let i = -2; i <= 2; i++) {
      const [cx, cr] = [x + i * r * 0.44, r * 0.36];
      oval(ctx, dark, cx, y + 6, cr + 7, cr * 0.94);
      oval(ctx, light, cx, y, cr, cr * 0.86);
      stroke(
        ctx,
        dark,
        7,
        `M ${cx - cr * 0.5} ${y + cr * 0.2} C ${cx - cr * 0.5} ${y - cr * 0.6} ${cx + cr * 0.6} ${y - cr * 0.6} ${cx + cr * 0.4} ${y + cr * 0.1} C ${cx + cr * 0.2} ${y + cr * 0.4} ${cx - cr * 0.2} ${y + cr * 0.3} ${cx - cr * 0.1} ${y - cr * 0.05}`
      );
      oval(ctx, CREAM, cx + cr * 0.62, y + cr * 0.62, 12, 11);
    }
  }
  oval(ctx, '#2fa6c4', x + 20, 356, 44, 28, -0.2);
  oval(ctx, '#2fa6c4', x + 58, 338, 18, 18);
  shape(ctx, '#ffc24a', `M ${x + 72} 332 L ${x + 98} 340 L ${x + 72} 346 Z`);
  shape(ctx, '#1d7892', `M ${x - 10} 352 L ${x - 76} 330 L ${x - 60} 366 Z`);
  shape(
    ctx,
    '#a8431f',
    `M ${x - 210} 880 C ${x - 230} 960 ${x - 200} 1040 ${x - 150} 1060 L ${x + 150} 1060 C ${x + 200} 1040 ${x + 230} 960 ${x + 210} 880 Z`
  );
  shape(
    ctx,
    fade(ctx, 880, 1180, '#fbe0cc', '#efb99a'),
    `M ${x - 142} 930 C ${x - 142} 890 ${x + 142} 890 ${x + 142} 930 C ${x + 150} 1050 ${x + 80} 1150 ${x} 1156 C ${x - 80} 1150 ${x - 150} 1050 ${x - 142} 930 Z`
  );
  mirrored(ctx, x, () => {
    shape(ctx, '#2fc1b2', 'M 24 990 C 50 944 110 944 128 986 C 100 1010 50 1010 24 990 Z');
    stroke(ctx, '#1c2a44', 8, 'M 24 992 C 52 1014 100 1014 126 988');
    stroke(ctx, '#a8431f', 11, 'M 30 938 C 58 916 100 918 124 938');
    oval(ctx, 'rgba(244,90,120,.4)', 92, 1054, 34, 20);
    oval(ctx, GOLD, 158, 1080, 17, 25);
  });
  shape(
    ctx,
    '#d62f55',
    `M ${x - 44} 1086 C ${x - 20} 1068 ${x - 8} 1070 ${x} 1080 C ${x + 8} 1070 ${x + 20} 1068 ${x + 44} 1086 C ${x + 20} 1118 ${x - 20} 1118 ${x - 44} 1086 Z`
  );
}

const BOARD = [
  ['KATNISS', 'aiming', '3–1', 1],
  ['PEETA', 'icing', '5–1', 1],
  ['FINNICK', 'posing', '4–1', -1],
  ['JOHANNA', 'glaring', '6–1', -1],
  ['GALE', 'brooding', 'EVENS', 1],
] as const;

export function odds(ctx: Ctx) {
  ctx.fillStyle = '#0a1417';
  ctx.fillRect(0, 0, 1038, 1180);
  ctx.fillStyle = '#c8371f';
  ctx.fillRect(0, 0, 1038, 218);
  words(ctx, 'TODAY’S ODDS', 519, 116, 158, CREAM, 940);
  BOARD.forEach(([name, mood, price, way], i) => {
    const y = 308 + i * 150;
    ctx.fillStyle = i % 2 ? '#0f2126' : '#143036';
    ctx.fillRect(24, y - 68, 990, 136);
    words(ctx, name, 0, y, 0, CREAM, 1);
    ctx.textAlign = 'left';
    ctx.font = '800 82px "Gill Sans", "Trebuchet MS", sans-serif';
    ctx.fillText(name, 52, y - 16, 480);
    ctx.fillStyle = '#7fd8d0';
    ctx.font = `italic 600 42px ${SERIF}`;
    ctx.fillText(mood, 56, y + 42, 420);
    ctx.textAlign = 'right';
    ctx.fillStyle = GOLD;
    ctx.font = '800 96px "Gill Sans", "Trebuchet MS", sans-serif';
    ctx.fillText(price, 884, y + 4, 330);
    shape(ctx, way > 0 ? '#5fe08a' : '#ff6a4e', `M 912 ${y + way * 28} L 988 ${y + way * 28} L 950 ${y - way * 34} Z`);
  });
  words(ctx, 'May they be ever in yours', 519, 1100, 74, CREAM, 940, ITALIC);
}

export function wanted(ctx: Ctx) {
  words(ctx, 'WANTED', 519, 122, 214, '#ff6a3c', 900);
  shape(
    ctx,
    '#dedbd3',
    'M 352 600 C 330 420 420 300 524 300 C 630 300 716 420 694 600 C 692 650 676 690 652 704 L 396 704 C 372 690 354 650 352 600 Z'
  );
  shape(ctx, '#2a2430', 'M 170 1010 C 200 860 330 812 420 790 L 630 790 C 720 812 846 860 872 1010 Z', '#141018', 8);
  shape(ctx, '#f4f1ea', 'M 440 720 L 606 720 L 620 812 L 522 900 L 426 812 Z');
  shape(ctx, '#8c1f2b', 'M 492 800 L 554 800 L 540 838 L 560 930 L 523 968 L 486 930 L 506 838 Z');
  shape(ctx, '#3d3446', 'M 400 800 L 436 776 L 524 890 L 470 960 Z');
  shape(ctx, '#3d3446', 'M 646 800 L 608 776 L 524 890 L 578 960 Z');
  shape(
    ctx,
    fade(ctx, 360, 780, '#f2d8c4', '#e2bea6'),
    'M 390 520 C 390 420 450 390 524 390 C 598 390 656 420 656 520 C 658 640 612 760 524 768 C 436 760 388 640 390 520 Z'
  );
  shape(
    ctx,
    '#f6f4ee',
    'M 372 580 C 356 410 440 322 536 322 C 640 322 700 420 680 600 C 668 500 628 436 540 392 C 470 408 396 462 372 580 Z',
    '#cbc7bd',
    5
  );
  for (const crease of ['M 470 474 C 500 466 548 466 578 474', 'M 482 446 C 506 440 542 440 566 446'])
    stroke(ctx, 'rgba(150,104,84,.45)', 5, crease);
  shape(
    ctx,
    '#f6f4ee',
    'M 392 596 C 396 720 452 806 524 812 C 596 806 652 720 656 596 C 640 672 596 700 524 700 C 452 700 408 672 392 596 Z',
    '#cbc7bd',
    5
  );
  stroke(ctx, '#8a4a44', 9, 'M 494 724 C 512 730 536 730 554 724');
  shape(
    ctx,
    '#ffffff',
    'M 524 676 C 500 660 464 668 440 702 C 474 712 506 706 524 692 C 542 706 574 712 608 702 C 584 668 548 660 524 676 Z',
    '#cbc7bd',
    4
  );
  mirrored(ctx, 523, () => {
    oval(ctx, '#ffffff', 60, 566, 30, 14);
    oval(ctx, '#8fb2c4', 58, 566, 14, 14);
    oval(ctx, '#14181c', 58, 566, 7, 8);
    stroke(ctx, '#6a4a40', 7, 'M 28 562 C 44 546 78 548 94 566');
    stroke(ctx, 'rgba(150,104,84,.5)', 5, 'M 34 592 C 54 602 78 600 92 590');
    stroke(ctx, '#b9b5ab', 21, 'M 20 534 C 48 512 84 512 108 530');
    stroke(ctx, '#ffffff', 14, 'M 20 532 C 48 510 84 510 108 528');
    stroke(ctx, 'rgba(150,104,84,.45)', 5, 'M 30 640 C 46 660 56 684 58 704');
  });
  stroke(ctx, '#b8866c', 7, 'M 518 590 C 512 620 508 640 512 652 C 520 662 532 662 540 652');
  stroke(ctx, '#4f8a52', 9, 'M 372 902 C 380 930 384 950 380 972');
  bloom(ctx, 372, 892, 50);
  ctx.fillStyle = 'rgba(10,8,8,.72)';
  ctx.fillRect(0, 996, 1038, 184);
  words(ctx, 'PRESIDENT SNOW', 519, 1046, 92, CREAM, 940);
  words(ctx, 'Last seen: in a hurry. Reward: a ham.', 519, 1130, 62, GOLD, 950, ITALIC);
  const rng = makeRng(12);
  for (let i = 0; i < 30; i++) {
    const [x, y] = [60 + rng() * 920, 230 + rng() * 700];
    if (Math.hypot((x - 523) / 230, (y - 640) / 400) > 1)
      oval(ctx, '#fff6e8', x, y, 4 + rng() * 6, 3 + rng() * 4, rng() * 3);
  }
}
