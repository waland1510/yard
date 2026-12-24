import { makeRng, pickFloat } from '../rng';
import { blot, type Living, limb, path, WIDE } from '../stagecraft/mile-end-paint';
import { backdrop, brushwork, INK } from './mile-end-canvas';

export const CAT: Living = {
  mood: 'hunting',
  iris: [0xd8ff6a, 0x3f9a2c],
  lid: 0xdf7a24,
  eyes: [
    { x: 247, y: 226, w: 31, h: 31 },
    { x: 351, y: 226, w: 31, h: 31 },
  ],
  paint: (ctx) => {
    backdrop(ctx, ['#3a1d5c', '#54276e', '#241040']);
    brushwork(ctx, 9, ['rgba(150,90,190,.14)', 'rgba(20,8,48,.22)', 'rgba(220,140,200,.07)']);
    const rng = makeRng(31);
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [rng() * WIDE, rng() * 330, pickFloat(rng, 3, 9)];
      path(
        ctx,
        `M${x} ${y - r} L${x + r * 0.25} ${y - r * 0.25} L${x + r} ${y} L${x + r * 0.25} ${y + r * 0.25} L${x} ${y + r} L${x - r * 0.25} ${y + r * 0.25} L${x - r} ${y} L${x - r * 0.25} ${y - r * 0.25} Z`,
        '#ffe6a0'
      );
    }
    for (const [tip, tone] of [
      [0, '#c9b3f0'],
      [1, '#f4ecff'],
    ] as const)
      for (let i = 0; i < 6; i++) {
        const [x, y] = [560 + tip * 40, 330];
        const a = -2.05 + i * 0.27 + tip * 0.1;
        const long = 230 - i * 20;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        path(
          ctx,
          `M0 -20 C${long * 0.5} -44 ${long} -30 ${long} 0 C${long * 0.9} 26 ${long * 0.4} 26 0 20 Z`,
          tone,
          INK,
          5
        );
        ctx.restore();
      }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 216px Georgia, serif';
    ctx.lineJoin = 'round';
    for (const [dx, tone, line] of [
      [9, '#5a2a10', 30],
      [0, INK, 18],
    ] as const) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = line;
      ctx.strokeText('MILE END', 470 + dx, 584 + dx, 790);
    }
    const gold = ctx.createLinearGradient(0, 420, 0, 590);
    for (const [at, tone] of [
      [0, '#fff2b8'],
      [0.45, '#f7c548'],
      [0.52, '#c77f1f'],
      [1, '#ffd976'],
    ] as const)
      gold.addColorStop(at, tone);
    ctx.fillStyle = gold;
    ctx.fillText('MILE END', 470, 584, 790);

    const fur = ['#a8480f', '#ea8a30', '#ffc06a'] as const;
    limb(
      ctx,
      [
        [716, 368, 40],
        [810, 352, 32],
        [896, 372, 28],
        [944, 440, 25],
        [932, 516, 24],
        [918, 574, 23],
        [962, 606, 21],
      ],
      fur
    );
    for (const [x, y, r] of [
      [962, 604, 30],
      [992, 588, 26],
    ])
      blot(ctx, x, y, r * 1.5, r * 1.5, '#7a2c0a');
    const back = limb(
      ctx,
      [
        [330, 350, 64],
        [450, 330, 78],
        [580, 326, 82],
        [700, 352, 66],
      ],
      fur
    );
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(122,44,10,.85)';
    ctx.lineWidth = 15;
    back.forEach(([x, y, r], i) => {
      if (i % 9 !== 4 || x < 420) return;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.92);
      ctx.quadraticCurveTo(x + 18, y - r * 0.4, x + 4, y + r * 0.1);
      ctx.stroke();
    });
    for (const [x, y] of [
      [222, 424],
      [384, 430],
      [664, 428],
    ]) {
      limb(
        ctx,
        [
          [x, y - 60, 30],
          [x - 4, y, 29],
          [x - 6, y + 34, 32],
        ],
        ['#c9792e', '#ffd9a0', '#fff1d4']
      );
      ctx.strokeStyle = 'rgba(90,40,20,.8)';
      ctx.lineWidth = 5;
      for (const dx of [-11, 5]) {
        ctx.beginPath();
        ctx.moveTo(x - 4 + dx, y + 46);
        ctx.lineTo(x - 4 + dx, y + 62);
        ctx.stroke();
      }
    }
    for (const side of [-1, 1]) {
      const e = (x: number) => 299 + side * x;
      path(
        ctx,
        `M${e(28)} 146 C${e(60)} 90 ${e(96)} 60 ${e(136)} 36 C${e(150)} 96 ${e(146)} 156 ${e(116)} 210 Z`,
        '#e07c26',
        INK,
        8
      );
      path(
        ctx,
        `M${e(62)} 140 C${e(84)} 106 ${e(104)} 84 ${e(124)} 70 C${e(130)} 110 ${e(126)} 150 ${e(108)} 186 Z`,
        '#f3b7a4'
      );
    }
    path(
      ctx,
      'M299 128 C400 124 446 190 436 262 C428 330 372 366 299 366 C226 366 170 330 162 262 C152 190 198 124 299 128 Z',
      '#ea8a30',
      INK,
      8
    );
    blot(ctx, 299, 168, 120, 50, 'rgba(255,206,130,.8)');
    path(
      ctx,
      'M299 262 C350 256 382 290 372 322 C360 350 330 356 299 354 C268 356 238 350 226 322 C216 290 248 256 299 262 Z',
      '#fff0d6'
    );
    ctx.strokeStyle = '#8a3510';
    ctx.lineWidth = 13;
    for (const [x0, y0, x1, y1] of [
      [299, 134, 299, 178],
      [268, 138, 276, 176],
      [330, 138, 322, 176],
      [172, 246, 208, 256],
      [426, 246, 390, 256],
      [176, 284, 210, 284],
      [422, 284, 388, 284],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    path(ctx, 'M280 272 L318 272 L299 294 Z', '#d3566a', INK, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(262, 316);
    ctx.quadraticCurveTo(286, 334, 299, 296);
    ctx.quadraticCurveTo(312, 334, 336, 316);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,236,.9)';
    ctx.lineWidth = 4;
    for (const side of [-1, 1])
      for (const k of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(299 + side * 62, 302 + k * 10);
        ctx.quadraticCurveTo(299 + side * 130, 292 + k * 22, 299 + side * 192, 300 + k * 36);
        ctx.stroke();
      }
  },
  stir: (ctx) => {
    for (const [x, y, r] of [
      [930, 440, 95],
      [930, 540, 100],
      [970, 600, 90],
    ])
      blot(ctx, x, y, r, r, '#ff0000');
    blot(ctx, 560, 320, 200, 110, '#00ff00');
    blot(ctx, 600, 170, 170, 110, '#500000');
    blot(ctx, 299, 230, 210, 200, '#0000ff');
  },
};
