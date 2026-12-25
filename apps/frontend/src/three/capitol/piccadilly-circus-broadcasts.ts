import { seal } from '../panem-regalia';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { fade, mirrored, oval, SERIF, shape, stroke, words } from './piccadilly-circus-brush';

const GOLD = '#ffd27a';
const CREAM = '#fff3dc';

/** The archer stands in front of the middle of this wall, so everything keeps to the top and to both sides. */
export function mandatory(ctx: Ctx) {
  words(ctx, 'MANDATORY VIEWING', 828, 190, 214, CREAM, 1540);
  for (const x of [270, 1386]) seal(ctx, x, 570, 190, GOLD);
  words(ctx, 'SMILE.', 270, 930, 150, GOLD, 480);
  words(ctx, 'IT HELPS.', 1386, 930, 150, GOLD, 480);
}

/** Where the host's jaw drops: a dark seam between his rows of teeth, as a share of the picture's height from its top. */
export const JAW = (872 * 0.86 + 150) / 1180;

const INK = '#27406f';

function teeth(ctx: Ctx) {
  shape(
    ctx,
    '#3a0b16',
    'M 246 792 C 360 830 580 830 694 792 C 690 930 610 1000 470 1000 C 330 1000 250 930 246 792 Z',
    '#9c3b3f',
    16
  );
  ctx.save();
  ctx.clip();
  oval(ctx, '#d8606a', 470, 1000, 130, 60);
  for (const [top, tall] of [
    [780, 90],
    [876, 74],
  ])
    for (let i = -6; i <= 6; i++) {
      const wide = 42 - Math.abs(i) * 1.9;
      const x = 470 + i * 39 * (1 - Math.abs(i) * 0.012);
      ctx.fillStyle = i % 2 ? '#ffffff' : '#eef3f6';
      ctx.fillRect(x - wide / 2, top, wide - 3, tall);
    }
  ctx.restore();
}

function pompadour(ctx: Ctx) {
  const wave =
    'M 214 600 C 120 540 40 420 60 270 C 82 110 240 12 440 14 C 640 14 830 40 900 170 C 956 290 880 390 780 372 C 830 330 832 262 772 244 C 700 226 690 300 730 420 C 752 490 742 560 728 604 C 716 520 690 470 640 440 C 560 474 380 474 300 440 C 250 474 226 530 214 600 Z';
  shape(ctx, fade(ctx, 10, 600, '#d6eeff', '#8fc4f4', '#4c86cf'), wave, INK, 10);
  ctx.save();
  ctx.clip();
  const rng = makeRng(74);
  for (let i = 0; i < 46; i++) {
    const k = i / 45;
    const x = 226 + k * 500;
    const lift = 90 + 90 * Math.sin(k * Math.PI) + rng() * 40;
    stroke(
      ctx,
      i % 3 ? 'rgba(255,255,255,.42)' : 'rgba(30,70,140,.4)',
      3 + rng() * 5,
      `M ${x} ${450 - 24 * Math.sin(k * Math.PI)} C ${x - 160 + k * 60} ${330 - lift} ${x - 120 + k * 260} ${60 + rng() * 60} ${430 + k * 480} ${60 + k * 120 + rng() * 60}`
    );
  }
  ctx.restore();
}

export function host(ctx: Ctx) {
  ctx.save();
  ctx.translate(-24, 150);
  ctx.scale(0.86, 0.86);
  shape(
    ctx,
    '#0f1a4a',
    'M 60 1180 C 100 1060 250 1020 330 1000 L 620 1000 C 700 1020 850 1060 890 1180 Z',
    '#060b26',
    8
  );
  const rng = makeRng(75);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [90 + rng() * 770, 1060 + rng() * 110];
    if (Math.abs(x - 470) > 100) oval(ctx, i % 4 ? '#fff6cf' : '#9fe8ff', x, y, 4 + rng() * 5, 4 + rng() * 5);
  }
  shape(ctx, '#f4f0ff', 'M 380 1010 L 470 1120 L 560 1010 L 560 1180 L 380 1180 Z');
  mirrored(ctx, 470, () => shape(ctx, '#ffd27a', 'M 8 1100 L 96 1060 L 96 1156 Z', '#8a5a1c', 5));
  oval(ctx, '#e8b58e', 214, 700, 36, 62);
  oval(ctx, '#e8b58e', 726, 700, 36, 62);
  shape(
    ctx,
    fade(ctx, 420, 1090, '#f9d3ae', '#f3c199', '#e3a27c'),
    'M 212 560 C 212 440 330 400 470 400 C 610 400 728 440 728 560 C 740 720 740 860 664 980 C 610 1062 540 1086 470 1086 C 400 1086 330 1062 276 980 C 200 860 200 720 212 560 Z',
    '#a5674a',
    7
  );
  mirrored(ctx, 470, () => {
    oval(ctx, 'rgba(240,96,120,.42)', 186, 770, 62, 34);
    shape(ctx, '#7fc4ff', 'M 40 640 C 70 566 178 560 214 632 C 170 660 90 664 40 640 Z');
    oval(ctx, '#ffffff', 124, 652, 72, 36);
    oval(ctx, '#2f6fc0', 116, 654, 30, 32);
    oval(ctx, '#0c1428', 116, 654, 16, 17);
    oval(ctx, '#ffffff', 126, 642, 8, 8);
    stroke(ctx, INK, 12, 'M 44 650 C 74 606 176 604 210 640');
    stroke(ctx, '#5b93da', 30, 'M 46 552 C 84 498 172 494 220 536');
  });
  stroke(ctx, '#b87552', 9, 'M 442 744 C 456 768 484 768 500 744');
  teeth(ctx);
  pompadour(ctx);
  stroke(ctx, '#3a0b16', 7, 'M 252 872 L 688 872');
  ctx.restore();
  words(ctx, 'LIVE TONIGHT', 1400, 260, 62, '#8df3e8', 450);
  words(ctx, 'THE HUNT', 1390, 370, 130, CREAM, 480);
  words(ctx, 'FOR SNOW', 1390, 500, 130, GOLD, 480);
  words(ctx, 'Now with', 1400, 740, 84, CREAM, 440, `italic 600 {} ${SERIF}`);
  words(ctx, 'more teeth', 1400, 840, 96, CREAM, 440, `italic 600 {} ${SERIF}`);
}

export function bloom(ctx: Ctx, x: number, y: number, r: number) {
  for (let ring = 0; ring < 4; ring++) {
    const petals = 7 - ring;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + ring * 0.7;
      const out = r * (0.62 - ring * 0.16);
      const [px, py, size] = [x + Math.cos(a) * out, y + Math.sin(a) * out * 0.92, r * (0.46 - ring * 0.07)];
      oval(ctx, 'rgba(120,130,110,.5)', px + r * 0.02, py + r * 0.05, size, size * 0.86, a);
      oval(ctx, ['#e6e4d4', '#f2f0e4', '#fbfaf2', '#ffffff'][ring], px, py, size, size * 0.84, a);
    }
  }
  stroke(
    ctx,
    '#c9c8b4',
    r * 0.05,
    `M ${x - r * 0.16} ${y} C ${x - r * 0.1} ${y - r * 0.24} ${x + r * 0.2} ${y - r * 0.16} ${x + r * 0.12} ${y + r * 0.06} C ${x + r * 0.04} ${y + r * 0.18} ${x - r * 0.08} ${y + r * 0.1} ${x - r * 0.02} ${y - r * 0.02}`
  );
}

function rose(ctx: Ctx, x: number, y: number, r: number) {
  stroke(
    ctx,
    '#4f8a52',
    r * 0.09,
    `M ${x} ${y} C ${x + r * 0.2} ${y + r} ${x - r * 0.3} ${y + r * 1.8} ${x + r * 0.1} ${y + r * 2.6}`
  );
  for (const [dx, dy, turn] of [
    [-0.42, 1.45, 0.5],
    [0.38, 1.85, -0.55],
  ])
    oval(ctx, '#3f7a48', x + dx * r, y + dy * r, r * 0.46, r * 0.2, turn);
  bloom(ctx, x, y, r);
}

export function standBy(ctx: Ctx) {
  ctx.fillStyle = fade(ctx, 0, 1180, '#1c5a50', '#0d332f');
  ctx.fillRect(0, 0, 1656, 1180);
  ctx.strokeStyle = GOLD;
  for (const [inset, thick] of [
    [34, 14],
    [66, 4],
  ]) {
    ctx.lineWidth = thick;
    ctx.strokeRect(inset, inset, 1656 - inset * 2, 1180 - inset * 2);
  }
  words(ctx, 'Please stand by', 828, 260, 236, CREAM, 1420, `italic 700 {} ${SERIF}`);
  words(ctx, 'Nobody has fled.', 828, 480, 118, GOLD, 1200, `italic 600 {} ${SERIF}`);
  rose(ctx, 300, 720, 150);
  words(ctx, 'With love,', 1350, 760, 80, CREAM, 420, `italic 600 {} ${SERIF}`);
  words(ctx, 'President Snow', 1350, 864, 84, CREAM, 440, `italic 600 {} ${SERIF}`);
}

function glove(ctx: Ctx) {
  shape(ctx, '#b3261f', 'M 560 1180 L 520 1010 L 700 960 L 780 1180 Z', '#5c0f12', 8);
  shape(ctx, GOLD, 'M 500 1000 L 706 940 L 724 1000 L 516 1062 Z', '#8a5a1c', 6);
  shape(
    ctx,
    fade(ctx, 620, 1010, '#ffffff', '#d9dce6'),
    'M 520 1000 C 470 930 430 860 420 780 C 408 740 452 722 470 758 L 500 812 C 440 720 420 660 402 610 C 392 572 440 556 458 592 L 520 720 C 500 640 486 592 476 540 C 470 502 520 494 532 532 L 574 694 C 566 624 562 576 562 540 C 564 504 610 504 614 542 L 628 696 C 632 650 636 612 646 588 C 660 560 694 572 690 606 C 684 700 704 800 700 944 Z',
    '#6a6f86',
    7
  );
  for (const seam of ['M 540 860 L 524 790', 'M 584 850 L 576 770', 'M 632 846 L 632 768'])
    stroke(ctx, 'rgba(90,96,126,.55)', 6, seam);
}

export function calm(ctx: Ctx) {
  words(ctx, 'REMAIN CALM.', 828, 190, 250, CREAM, 1500);
  words(ctx, 'APPLAUD.', 828, 440, 250, GOLD, 1300);
  mirrored(ctx, 828, () => {
    ctx.translate(60, 60);
    ctx.scale(0.94, 0.94);
    glove(ctx);
  });
}
