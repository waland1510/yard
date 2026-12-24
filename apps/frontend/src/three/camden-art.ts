import type { UvRect } from './mesh-batch';
import { cutLetters } from './raised-word';
import { makeRng } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';

const HEAVY = 'Impact, "Arial Black", sans-serif';

const word = (text: string, face: string, edge: string, glow = 0.42) =>
  cutLetters({ text, face, edge, glow, font: `900 {} ${HEAVY}` });

const ribbed =
  (halo: string, edge: string | null): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#17131d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i * 9 < w; i++) {
      ctx.fillStyle = i % 2 ? '#211b29' : '#100d15';
      ctx.fillRect(i * 9, 0, 4, h);
    }
    const spill = glow.createRadialGradient(w / 2, h * 0.5, h * 0.1, w / 2, h * 0.5, w * 0.46);
    spill.addColorStop(0, halo);
    spill.addColorStop(1, '#000');
    glow.fillStyle = spill;
    glow.fillRect(0, 0, w, h);
    if (!edge) return;
    for (const layer of [ctx, glow]) {
      layer.strokeStyle = edge;
      layer.lineWidth = 4;
      layer.strokeRect(8, 8, w - 16, h - 16);
    }
  };

const marketBoard =
  (halo: string): Painter =>
  (ctx, glow, w, h) => {
    ribbed(halo, null)(ctx, glow, w, h);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = '#17a39c';
      for (let i = 0; i < 3; i++) {
        layer.fillRect(w * (0.045 + i * 0.014), h * (0.72 + i * 0.045), w * (0.12 - i * 0.014), 5);
        layer.fillRect(w * 0.835, h * (0.72 + i * 0.045), w * (0.12 - i * 0.014), 5);
      }
    }
  };

const painted =
  (text: string, ground: string, ink: string, shade: string): Painter =>
  (ctx, glow, w, h) => {
    const rng = makeRng(text.length * 31 + 5);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${h * 0.72}px ${HEAVY}`;
    ctx.fillStyle = shade;
    for (let i = 5; i > 0; i--) ctx.fillText(text, w / 2 + i, h * 0.54 + i, w * 0.88);
    ctx.fillStyle = ink;
    ctx.fillText(text, w / 2, h * 0.54, w * 0.88);
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.035;
    ctx.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(20, 14, 18, ${0.06 + rng() * 0.12})`;
      ctx.fillRect(rng() * w, rng() * h * 0.6, 1 + rng() * 3, h * (0.2 + rng() * 0.6));
    }
    glow.fillStyle = 'rgba(90, 60, 40, .32)';
    glow.fillRect(0, 0, w, h);
  };

const GIGS = [
  ['NOISE', '#d8447c', '#1a1020'],
  ['LOUD', '#e08a2c', '#20140e'],
  ['THE LOCKS', '#5cc4ae', '#122022'],
  ['TIN DRUM', '#d9c266', '#2a1418'],
  ['NIGHT BUS', '#8a7ad6', '#f0e6c8'],
  ['BRASSNECK', '#c93a2c', '#f3e3c0'],
  ['RIOT CATS', '#e6dfd0', '#a01c2c'],
  ['LIVE NW1', '#20222c', '#e8d24a'],
] as const;

const gig =
  (index: number): Painter =>
  (ctx, _, w, h) => {
    const rng = makeRng(index * 53 + 9);
    const [name, paper, ink] = GIGS[index];
    const rag = () => rng() * 4;
    ctx.beginPath();
    ctx.moveTo(rag(), rag());
    for (let i = 1; i <= 8; i++) ctx.lineTo((w * i) / 8 - rag(), rag());
    const torn = index % 3 === 1 ? 0.62 : 0.97;
    ctx.lineTo(w - rag(), h * torn);
    if (torn < 0.9)
      for (let i = 0; i < 5; i++) ctx.lineTo(w * (0.95 - i * 0.12) + rag(), h * (torn + 0.06 * i) + rag() * 2);
    for (let i = 7; i >= 0; i--) ctx.lineTo(((w * i) / 8) * (torn < 0.9 ? 0.44 : 1) + rag(), h - rag());
    ctx.closePath();
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${h * 0.17}px ${HEAVY}`;
    ctx.fillText(name, w / 2, h * 0.14, w * 0.88);
    ctx.beginPath();
    if (index % 4 === 0) ctx.arc(w / 2, h * 0.47, w * 0.3, 0, 7);
    else if (index % 4 === 1) {
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        const r = w * (i % 2 ? 0.14 : 0.36);
        ctx.lineTo(w / 2 + Math.sin(angle) * r, h * 0.47 - Math.cos(angle) * r);
      }
    } else if (index % 4 === 2) {
      for (let i = 0; i < 6; i++)
        ctx.rect(w * (0.16 + i * 0.12), h * (0.7 - ((i * 7) % 5) * 0.09), w * 0.08, h * (((i * 7) % 5) * 0.09 + 0.02));
    } else {
      ctx.moveTo(w * 0.2, h * 0.68);
      ctx.quadraticCurveTo(w * 0.2, h * 0.24, w / 2, h * 0.28);
      ctx.quadraticCurveTo(w * 0.8, h * 0.24, w * 0.8, h * 0.68);
    }
    ctx.fill();
    for (let i = 0; i < 4; i++)
      ctx.fillRect(w * 0.14, h * (0.77 + i * 0.05), w * (0.72 - ((i * 3) % 4) * 0.1), h * 0.02);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 5; i++) ctx.fillRect(rng() * w, 0, 1.4, h);
    ctx.fillStyle = 'rgba(30,20,20,.2)';
    for (let i = 0; i < 9; i++) ctx.fillRect(rng() * w, rng() * h * 0.5, 2 + rng() * 5, h * 0.5);
    ctx.restore();
  };

const leather: Painter = (ctx, _, w, h) => {
  const hide = ctx.createLinearGradient(0, 0, w, 0);
  for (const [at, tone] of [
    [0, '#5e1a22'],
    [0.32, '#772830'],
    [0.6, '#4f141d'],
    [0.86, '#652028'],
    [1, '#360c14'],
  ] as const)
    hide.addColorStop(at, tone);
  ctx.fillStyle = hide;
  ctx.fillRect(0, 0, w, h);
  const rng = makeRng(19);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(30, 4, 10, .16)' : 'rgba(255, 200, 180, .12)';
    const [x, y] = [rng() * w, rng() * h];
    ctx.fillRect(x, y, 8 + rng() * 46, 1 + rng() * 2.6);
  }
  ctx.strokeStyle = 'rgba(28, 4, 8, .75)';
  ctx.lineWidth = 3;
  const seam = (points: readonly (readonly [number, number])[]) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x * w, y * h);
    ctx.stroke();
  };
  const seams = [
    [
      [0.66, 0],
      [0.64, 0.36],
      [0.52, 0.58],
      [0.4, 0.66],
    ],
    [
      [0.84, 0.94],
      [0.82, 0.62],
      [0.98, 0.5],
    ],
    [
      [0.26, 0.92],
      [0.24, 0.74],
      [0.3, 0.64],
    ],
  ] as const;
  for (const points of seams) seam(points);
  ctx.strokeStyle = '#e2c79a';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  for (const points of seams) seam(points.map(([x, y]) => [x + 0.013, y] as const));
  ctx.setLineDash([]);
};

const recordLabel: Painter = (ctx, glow, w) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#c81e44' : '#7a1026';
    layer.fillRect(0, 0, w, w);
    layer.fillStyle = layer === ctx ? '#f4e2b4' : '#8a7a52';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `900 ${w * 0.19}px ${HEAVY}`;
    layer.fillText('LOCKSIDE', w / 2, w * 0.27, w * 0.72);
    layer.font = `700 ${w * 0.075}px Georgia, serif`;
    layer.fillText('33⅓ · SIDE A', w / 2, w * 0.7);
    layer.fillText('N W 1', w / 2, w * 0.82);
    layer.fillRect(w * 0.12, w * 0.49, w * 0.2, 3);
    layer.fillRect(w * 0.68, w * 0.49, w * 0.2, 3);
  }
};

const FOLDS = (ctx: Ctx, w: number, h: number, seed: number) => {
  const rng = makeRng(seed);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.14)';
    const x = w * (0.2 + rng() * 0.6);
    ctx.fillRect(x, h * (0.15 + rng() * 0.3), 2 + rng() * 5, h * 0.8);
  }
};

const shirt =
  (print: number): Painter =>
  (ctx, _, w, h) => {
    ctx.beginPath();
    for (const [x, y] of [
      [0.36, 0.03],
      [0.5, 0.1],
      [0.64, 0.03],
      [0.98, 0.2],
      [0.87, 0.42],
      [0.76, 0.35],
      [0.78, 0.98],
      [0.22, 0.98],
      [0.24, 0.35],
      [0.13, 0.42],
      [0.02, 0.2],
    ])
      ctx.lineTo(x * w, y * h);
    ctx.closePath();
    ctx.fillStyle = '#f2efe8';
    ctx.fill();
    ctx.save();
    ctx.clip();
    FOLDS(ctx, w, h, print + 3);
    ctx.fillStyle = ['#c8283c', '#1b1a20', '#d9a72c', '#2a6f78'][print];
    ctx.beginPath();
    if (print === 0) ctx.arc(w / 2, h * 0.45, w * 0.17, 0, 7);
    else if (print === 1) {
      ctx.moveTo(w * 0.56, h * 0.24);
      ctx.lineTo(w * 0.36, h * 0.52);
      ctx.lineTo(w * 0.5, h * 0.5);
      ctx.lineTo(w * 0.43, h * 0.74);
      ctx.lineTo(w * 0.65, h * 0.42);
      ctx.lineTo(w * 0.51, h * 0.44);
    } else for (let i = 0; i < 4; i++) ctx.rect(w * 0.3, h * (0.3 + i * 0.1), w * 0.4, h * 0.05);
    ctx.fill();
    ctx.restore();
  };

const jacket: Painter = (ctx, _, w, h) => {
  ctx.beginPath();
  for (const [x, y] of [
    [0.36, 0.02],
    [0.64, 0.02],
    [0.86, 0.12],
    [0.99, 0.72],
    [0.84, 0.76],
    [0.76, 0.4],
    [0.77, 0.98],
    [0.23, 0.98],
    [0.24, 0.4],
    [0.16, 0.76],
    [0.01, 0.72],
    [0.14, 0.12],
  ])
    ctx.lineTo(x * w, y * h);
  ctx.closePath();
  ctx.fillStyle = '#e9e6e0';
  ctx.fill();
  ctx.save();
  ctx.clip();
  FOLDS(ctx, w, h, 31);
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath();
  ctx.moveTo(w * 0.38, 0);
  ctx.lineTo(w * 0.5, h * 0.32);
  ctx.lineTo(w * 0.62, 0);
  ctx.fill();
  ctx.fillRect(w * 0.49, h * 0.3, w * 0.02, h * 0.7);
  ctx.fillRect(w * 0.29, h * 0.68, w * 0.15, h * 0.02);
  ctx.fillRect(w * 0.56, h * 0.68, w * 0.15, h * 0.02);
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 6; i++) ctx.fillRect(w * 0.47, h * (0.36 + i * 0.1), 3, 3);
  ctx.restore();
};

const frock: Painter = (ctx, _, w, h) => {
  ctx.beginPath();
  for (const [x, y] of [
    [0.34, 0.02],
    [0.42, 0.12],
    [0.58, 0.12],
    [0.66, 0.02],
    [0.72, 0.2],
    [0.62, 0.42],
    [0.96, 0.97],
    [0.04, 0.97],
    [0.38, 0.42],
    [0.28, 0.2],
  ])
    ctx.lineTo(x * w, y * h);
  ctx.closePath();
  ctx.fillStyle = '#efece4';
  ctx.fill();
  ctx.save();
  ctx.clip();
  FOLDS(ctx, w, h, 47);
  const rng = makeRng(77);
  ctx.fillStyle = 'rgba(40,20,30,.4)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(rng() * w, h * (0.45 + rng() * 0.55), 3, 0, 7);
    ctx.fill();
  }
  ctx.restore();
};

const slate =
  (dishes: readonly string[]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#20262a';
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    dishes.forEach((dish, i) => {
      ctx.fillStyle = i ? '#e9e4d6' : '#f0b848';
      ctx.font = `${i ? 500 : 800} ${h * (i ? 0.1 : 0.14)}px "Comic Sans MS", "Marker Felt", cursive`;
      const y = h * (0.13 + i * 0.155);
      ctx.textAlign = i ? 'left' : 'center';
      ctx.fillText(dish, i ? w * 0.07 : w / 2, y, w * 0.68);
      if (!i) return;
      ctx.textAlign = 'right';
      ctx.fillText(`£${5 + ((i * 3) % 4)}`, w * 0.94, y);
    });
    glow.fillStyle = 'rgba(70, 56, 40, .4)';
    glow.fillRect(0, 0, w, h);
  };

export interface CamdenArt {
  boot: UvRect;
  market: UvRect;
  label: UvRect;
  camden: UvRect;
  marketWord: UvRect;
  kitchens: readonly [Sign, Sign];
  vinyl: Sign;
  punk: Sign;
  shops: readonly UvRect[];
  gigs: readonly UvRect[];
  shirts: readonly UvRect[];
  jacket: UvRect;
  frock: UvRect;
  slates: readonly UvRect[];
}

export interface Sign {
  board: UvRect;
  word: UvRect;
}

/** Without `bloom` the neon lights nothing by itself, so its shine is painted on the boards. */
export function camdenArt(atlas: StreetAtlas, bloom: boolean): CamdenArt {
  const cream = '#ffeccb';
  const [pink, noodles, teal] = bloom ? ['#4a0d22', '#430a1e', '#063b36'] : ['#a5183f', '#8e1638', '#0d7166'];
  return {
    boot: atlas.cell('boot', 360, 340, leather),
    market: atlas.cell('market', 700, 262, marketBoard(pink)),
    camden: atlas.cell('camden', 600, 150, word('CAMDEN', cream, '#e4224f')),
    label: atlas.cell('label', 170, 170, recordLabel),
    marketWord: atlas.cell('market word', 420, 70, word('MARKET', cream, '#12a39c')),
    kitchens: [
      {
        board: atlas.cell('noodles', 512, 112, ribbed(noodles, '#ec2a5e')),
        word: atlas.cell('noodles word', 420, 88, word('NOODLES', cream, '#e4224f')),
      },
      {
        board: atlas.cell('jerk', 512, 112, ribbed(teal, '#12b8a8')),
        word: atlas.cell('jerk word', 420, 88, word('JERK BBQ', cream, '#0f9f93')),
      },
    ],
    vinyl: {
      board: atlas.cell('vinyl', 440, 100, painted('', '#1d1a24', '#f0b83a', '#b0282e')),
      word: atlas.cell('vinyl word', 340, 80, word('VINYL', '#f0b83a', '#8e1f28', 0.34)),
    },
    punk: {
      board: atlas.cell('punk', 440, 100, painted('', '#7e1a2a', '#f4ead2', '#241218')),
      word: atlas.cell('punk word', 300, 80, word('PUNK', '#f4ead2', '#1d1016', 0.34)),
    },
    shops: (
      [
        ['RAG & RIOT', '#31477c', '#f2dfae', '#16203a'],
        ['SECOND SKIN', '#24221f', '#e2553c', '#5a1a14'],
        ['TIN DRUM TATTOO', '#c99a2c', '#1f1a1c', '#7a5614'],
        ['LOCK & BARREL', '#2c5a48', '#f0e2bc', '#12281f'],
        ['BOOTS & BELTS', '#7a2030', '#f3dcb0', '#30101a'],
        ['CURIOS', '#5a3a72', '#f2d06a', '#281636'],
      ] as const
    ).map(([name, ground, ink, shade]) => atlas.cell(name, 320, 62, painted(name, ground, ink, shade))),
    gigs: GIGS.map(([name], i) => atlas.cell(`gig ${name}`, 116, 160, gig(i))),
    shirts: [0, 1, 2, 3].map((print) => atlas.cell(`shirt ${print}`, 104, 116, shirt(print))),
    jacket: atlas.cell('jacket', 110, 130, jacket),
    frock: atlas.cell('frock', 92, 150, frock),
    slates: [
      atlas.cell('slate 0', 150, 178, slate(['NOODLE BAR', 'pad thai', 'ramen', 'gyoza', 'tofu bowl', 'broth'])),
      atlas.cell('slate 1', 150, 178, slate(['JERK PIT', 'chicken', 'plantain', 'rice & peas', 'patty', 'slaw'])),
    ],
  };
}
