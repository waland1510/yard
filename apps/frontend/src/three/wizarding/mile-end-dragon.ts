import { makeRng, pickFloat } from '../rng';
import { blot, type Living, limb, path, WIDE } from '../stagecraft/mile-end-paint';
import { backdrop, brushwork, type Ctx, INK } from './mile-end-canvas';

function hoard(ctx: Ctx) {
  const rng = makeRng(77);
  path(
    ctx,
    'M0 640 L0 560 C120 500 220 540 330 520 C480 488 640 540 760 516 C880 492 960 520 1024 500 L1024 640 Z',
    '#8a5312'
  );
  for (let i = 0; i < 520; i++) {
    const [x, deep] = [rng() * WIDE, rng()];
    const y = 528 + 26 * Math.sin(x * 0.012 + 1) + deep * 118;
    const r = pickFloat(rng, 9, 17);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, r + 1.5, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ['#f6c343', '#d8932a', '#ffe08a', '#b86f1c'][i % 4];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y, tone] of [
    [610, 588, '#3fd0c0'],
    [905, 566, '#e8486a'],
    [190, 600, '#8a6cf0'],
  ] as const) {
    path(
      ctx,
      `M${x - 20} ${y} L${x - 8} ${y - 16} L${x + 12} ${y - 16} L${x + 24} ${y} L${x + 2} ${y + 24} Z`,
      tone,
      INK,
      4
    );
    path(ctx, `M${x - 8} ${y - 16} L${x + 2} ${y + 22} L${x + 12} ${y - 16} Z`, 'rgba(255,255,255,.35)');
  }
}

const TAIL = [
  [560, 556, 60],
  [400, 574, 44],
  [250, 560, 34],
  [130, 500, 26],
  [82, 400, 19],
  [120, 300, 12],
  [190, 268, 6],
] as const;

export const DRAGON: Living = {
  mood: 'dozing',
  iris: [0xffe14a, 0xe06a10],
  lid: 0xa3262c,
  eyes: [{ x: 452, y: 372, w: 45, h: 33 }],
  nostril: [246, 398],
  paint: (ctx) => {
    backdrop(ctx, ['#123a56', '#1c5a63', '#0e2434']);
    brushwork(ctx, 5, ['rgba(70,150,150,.16)', 'rgba(12,28,56,.22)', 'rgba(120,190,180,.1)']);
    blot(ctx, 190, 130, 250, 210, 'rgba(220,236,214,.34)');
    ctx.fillStyle = '#f7efcf';
    ctx.beginPath();
    ctx.arc(190, 130, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,150,150,.28)';
    for (const [x, y, r] of [
      [168, 112, 17],
      [212, 150, 13],
      [206, 98, 9],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    path(
      ctx,
      'M650 380 C560 260 470 170 430 60 C520 96 560 90 610 40 C650 92 720 90 770 34 C800 96 880 110 960 92 C940 200 960 290 900 400 Z',
      '#6d1a3a',
      INK,
      9
    );
    ctx.lineCap = 'round';
    for (const [x, y] of [
      [430, 60],
      [610, 40],
      [770, 34],
      [960, 92],
    ]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 19;
      ctx.beginPath();
      ctx.moveTo(740, 380);
      ctx.quadraticCurveTo((x + 740) / 2 + 26, y + 130, x, y);
      ctx.stroke();
      ctx.strokeStyle = '#c23a3a';
      ctx.lineWidth = 11;
      ctx.stroke();
    }
    const spine = limb(
      ctx,
      [
        [560, 440, 68],
        [640, 350, 84],
        [760, 310, 104],
        [880, 370, 112],
        [900, 480, 100],
        [790, 556, 84],
        [650, 566, 70],
        [520, 560, 56],
      ],
      ['#7d1626', '#bd2c30', '#f0683c']
    );
    ctx.lineWidth = 4;
    spine.forEach(([x, y, r], i) => {
      if (i % 5) return;
      ctx.strokeStyle = 'rgba(60,8,24,.5)';
      for (const [dx, dy] of [
        [-0.45, -0.2],
        [0.05, 0.1],
        [0.5, -0.2],
      ]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, y + dy * r, r * 0.24, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    });
    for (let i = 0; i < 11; i++) {
      const a = -2.5 + i * 0.27;
      const [x, y] = [790 + Math.cos(a) * 208, 430 + Math.sin(a) * 214];
      path(
        ctx,
        `M${x - 22 * Math.sin(a) * -1} ${y + 22 * Math.cos(a) * -1} L${x + Math.cos(a) * 46} ${y + Math.sin(a) * 46} L${x - 22 * Math.sin(a)} ${y + 22 * Math.cos(a)} Z`,
        '#f2b13c',
        INK,
        5
      );
    }
    hoard(ctx);
    limb(ctx, TAIL, ['#7d1626', '#c33231', '#f47a42']);
    path(ctx, 'M182 236 L262 262 L186 306 L198 270 Z', '#f2b13c', INK, 6);

    for (const lift of [0, 34])
      path(
        ctx,
        `M${520 + lift} ${340 - lift * 0.4} C${600 + lift} ${316 - lift} ${650 + lift} ${260 - lift} ${676 + lift} ${196 - lift * 0.6} C${620 + lift} ${236 - lift * 0.6} ${560 + lift} ${262 - lift} ${486 + lift} ${302 - lift * 0.3} Z`,
        lift ? '#c98a2c' : '#f7d27a',
        INK,
        7
      );
    path(
      ctx,
      'M640 440 C610 330 540 292 462 306 C400 318 360 352 300 360 C250 366 208 380 204 412 C200 440 214 458 240 464 C300 482 350 500 430 506 C520 512 610 520 640 440 Z',
      '#c33231',
      INK,
      9
    );
    path(
      ctx,
      'M610 380 C560 326 500 306 452 316 C400 328 360 362 304 370 C270 374 240 380 226 396 C300 392 380 390 430 356 C480 330 560 350 610 380 Z',
      '#f0683c'
    );
    path(ctx, 'M212 440 C300 456 360 440 470 458 C420 482 330 486 240 464 Z', '#6d1024');
    for (let i = 0; i < 8; i++) {
      const [x, y] = [236 + i * 27, 445 + Math.sin(i * 0.8) * 4];
      path(ctx, `M${x} ${y} L${x + 8} ${y + 19} L${x + 17} ${y + 1} Z`, '#fff3da', INK, 2.5);
    }
    path(ctx, 'M392 330 C420 300 470 296 520 322 C474 322 430 330 396 348 Z', '#8a1a26', INK, 5);
    blot(ctx, 246, 398, 15, 10, '#2a0610');
    for (const [x, y, r] of [
      [548, 420, 27],
      [508, 452, 22],
      [560, 466, 24],
      [596, 440, 20],
    ]) {
      ctx.strokeStyle = 'rgba(80,8,24,.6)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  },
  stir: (ctx) => {
    for (const [x, y, r] of [
      [130, 470, 90],
      [90, 380, 120],
      [180, 280, 130],
    ])
      blot(ctx, x, y, r * 1.25, r * 1.25, '#ff0000');
    blot(ctx, 820, 420, 260, 240, '#00ff00');
    blot(ctx, 790, 130, 200, 130, '#700000');
    blot(ctx, 420, 390, 300, 190, '#0000ff');
  },
};
