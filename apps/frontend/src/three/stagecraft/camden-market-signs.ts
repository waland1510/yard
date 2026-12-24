import { cutLetters } from '../raised-word';
import { makeRng } from '../rng';
import type { Ctx, Painter } from '../street-atlas';

const SERIF = 'Georgia, "Times New Roman", serif';
const GILT = '#f1cf82';

function planks(ctx: Ctx, w: number, h: number, ground: string, seed: number) {
  const rng = makeRng(seed);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  const board = 34;
  for (let y = 0; y < h; y += board) {
    ctx.fillStyle = `rgba(${rng() < 0.5 ? '0, 0, 0' : '255, 220, 170'}, ${rng() * 0.12})`;
    ctx.fillRect(0, y, w, board);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, y, w, 2);
  }
  for (let i = 0; i < w / 5; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 210, 160, 0.06)';
    ctx.fillRect(rng() * w, rng() * h, 20 + rng() * 120, 1 + rng() * 2);
  }
}

export function star(ctx: Ctx, x: number, y: number, r: number, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const [reach, angle] = [i % 2 ? r * 0.42 : r, (i * Math.PI) / points - Math.PI / 2];
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  ctx.fill();
}

export function crescent(ctx: Ctx, x: number, y: number, r: number, way: 1 | -1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + way * r * 0.42, y - r * 0.12, r * 0.82, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
}

/** Lamps in front of the board throw a pool of light on it from above. */
function lamplight(glow: Ctx, w: number, h: number, colour: string, lamps: number) {
  for (let i = 0; i < lamps; i++) {
    const x = ((i + 0.5) / lamps) * w;
    const pool = glow.createRadialGradient(x, 0, 0, x, 0, Math.max(h * 1.2, (w / lamps) * 0.7));
    pool.addColorStop(0, colour);
    pool.addColorStop(1, '#000');
    glow.globalCompositeOperation = 'lighter';
    glow.fillStyle = pool;
    glow.fillRect(0, 0, w, h);
  }
  glow.globalCompositeOperation = 'source-over';
}

const boarded =
  (ground: string, seed: number, lamps: number, dressing?: (ctx: Ctx, w: number, h: number) => void): Painter =>
  (ctx, glow, w, h) => {
    planks(ctx, w, h, ground, seed);
    lamplight(glow, w, h, '#4a3118', lamps);
    ctx.strokeStyle = '#b98d42';
    ctx.lineWidth = h * 0.03;
    ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    ctx.lineWidth = h * 0.01;
    ctx.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8);
    ctx.fillStyle = GILT;
    dressing?.(ctx, w, h);
  };

export const gilded = (text: string, face = GILT, edge = '#3b2210', glow = 0.5) =>
  cutLetters({ text, face, edge, glow, font: `700 {} ${SERIF}` });

export const slate =
  (dishes: readonly (readonly [string, string])[]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#1e2226';
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    dishes.forEach(([dish, price], i) => {
      ctx.fillStyle = i ? '#eee6d2' : '#f2c25a';
      ctx.font = `${i ? 500 : 800} ${h * (i ? 0.1 : 0.13)}px "Marker Felt", "Comic Sans MS", cursive`;
      const y = h * (0.13 + i * 0.155);
      ctx.textAlign = i ? 'left' : 'center';
      ctx.fillText(dish, i ? w * 0.06 : w / 2, y, i ? w * 0.74 : w * 0.88);
      ctx.textAlign = 'right';
      if (i) ctx.fillText(price, w * 0.95, y);
    });
    glow.fillStyle = 'rgba(90, 68, 40, 0.45)';
    glow.fillRect(0, 0, w, h);
  };

export const shop =
  (text: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    planks(ctx, w, h, ground, text.length * 17);
    ctx.strokeStyle = '#b98d42';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = GILT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${h * 0.52}px ${SERIF}`;
    ctx.fillText(text, w / 2, h * 0.54, w * 0.9);
    glow.fillStyle = 'rgba(90, 60, 30, 0.4)';
    glow.fillRect(0, 0, w, h);
  };

type Picture = 'star' | 'moon' | 'eyes' | 'bang';

const notice =
  (lines: readonly [string, string, string], paper: string, ink: string, picture: Picture): Painter =>
  (ctx, _, w, h) => {
    const rng = makeRng(lines[0].length * 7 + lines[2].length);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) ctx.lineTo((w * i) / 8, rng() * 5);
    for (let i = 8; i >= 0; i--) ctx.lineTo((w * i) / 8, h - rng() * 6);
    ctx.closePath();
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${h * 0.14}px ${SERIF}`;
    ctx.fillText(lines[0], w / 2, h * 0.13, w * 0.86);
    ctx.font = `600 ${h * 0.09}px ${SERIF}`;
    ctx.fillText(lines[1], w / 2, h * 0.77, w * 0.88);
    ctx.fillText(lines[2], w / 2, h * 0.89, w * 0.88);
    const [x, y, r] = [w / 2, h * 0.45, w * 0.28];
    if (picture === 'star') star(ctx, x, y, r);
    else if (picture === 'bang') star(ctx, x, y, r, 9);
    else if (picture === 'moon') crescent(ctx, x, y, r, 1);
    else
      for (const side of [-1, 1]) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(x + side * r * 0.55, y, r * 0.4, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.arc(x + side * r * 0.55 + r * 0.12, y - r * 0.15, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
  };

const heavens = (ctx: Ctx, w: number, h: number) => {
  for (const side of [-1, 1] as const) {
    crescent(ctx, w / 2 + side * w * 0.42, h * 0.76, h * 0.1, side);
    star(ctx, w / 2 + side * w * 0.355, h * 0.72, h * 0.035);
    star(ctx, w / 2 + side * w * 0.33, h * 0.84, h * 0.022);
  }
};

export const SIGNS: Readonly<Record<string, Painter>> = {
  market: boarded('#2c1a3a', 3, 4, heavens),
  camden: gilded('CAMDEN', GILT, '#5a2f12'),
  'market word': gilded('· MARKET ·', '#f7e6bd', '#5a2f12', 0.4),
  noodles: boarded('#5a1c1e', 5, 3),
  'noodles word': gilded('DRAGON GRILL'),
  jerk: boarded('#15403a', 8, 3),
  'jerk word': gilded('POTIONS', '#c9f2a4', '#143a26'),
  vinyl: boarded('#2b2350', 11, 2),
  'vinyl word': gilded('WANDS'),
  punk: boarded('#3a2616', 12, 2),
  'punk word': gilded('CAULDRONS'),
  'RAG & RIOT': shop('ROBES & RAGS', '#3a2352'),
  'SECOND SKIN': shop('INVISIBLE INKS', '#1d3550'),
  'TIN DRUM TATTOO': shop('TATTOOS THAT MOVE', '#5a2430'),
  'LOCK & BARREL': shop('FLYING KEYS', '#2a4a3a'),
  'BOOTS & BELTS': shop('SEVEN-LEAGUE BOOTS', '#5a3a1c'),
  CURIOS: shop('CURSES LIFTED', '#2a2230'),
  'gig NOISE': notice(['TOAD CHOIR', 'every full moon', 'umbrellas advised'], '#d8c79c', '#2f4a2a', 'moon'),
  'gig LOUD': notice(['BANG!', 'cauldron lessons', 'some eyebrows'], '#cf8a3e', '#2a1410', 'bang'),
  'gig THE LOCKS': notice(['LOST', 'one black cat', 'found: two owls'], '#e6dabc', '#1c1a26', 'eyes'),
  'gig TIN DRUM': notice(['DUEL', 'tonight at nine', 'bring a wand'], '#5a2a6a', '#f0d48a', 'star'),
  'gig NIGHT BUS': notice(['NIGHT BUS', 'hold on', 'to your hat'], '#4b3f8c', '#f0e0b0', 'moon'),
  'gig BRASSNECK': notice(['WANTED', 'dragon walker', 'fast runner'], '#dcc48e', '#7a1f1a', 'eyes'),
  'gig RIOT CATS': notice(['GHOST TOUR', 'by ghosts', 'for ghosts'], '#c9d2d8', '#2a3550', 'eyes'),
  'gig LIVE NW1': notice(['THE BANSHEE', 'live and unwell', 'ear plugs free'], '#2a2436', '#c9e08a', 'bang'),
  'slate 0': slate([
    ['DRAGON GRILL', ''],
    ['singed', '4'],
    ['charred', '5'],
    ['on fire', '7'],
    ['still flying', '9'],
    ['ash', '1'],
  ]),
  'slate 1': slate([
    ['POTIONS', ''],
    ['instant nap', '3'],
    ['mild bravery', '5'],
    ['hiccup cure', '2'],
    ['lost socks', '6'],
    ['invisible', '?'],
  ]),
};

export const crest: Painter = (ctx, glow, w, h) => {
  const middle = w / 2;
  const wash = ctx.createRadialGradient(middle, middle, 0, middle, middle, middle);
  wash.addColorStop(0, '#463276');
  wash.addColorStop(0.75, '#2a1c4c');
  wash.addColorStop(1, '#160e2a');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d3a550';
  for (const [r, thick] of [
    [0.45, 5],
    [0.36, 2],
  ]) {
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.arc(middle, middle, w * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? GILT : '#6a5226';
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const [x, y] = [middle + Math.cos(angle) * w * 0.405, middle + Math.sin(angle) * w * 0.405];
      star(layer, x, y, i % 3 ? w * 0.012 : w * 0.026);
    }
  }
  const rng = makeRng(77);
  ctx.fillStyle = 'rgba(240, 214, 150, 0.75)';
  for (let i = 0; i < 46; i++) {
    const [angle, reach] = [rng() * 6.28, Math.sqrt(rng()) * w * 0.33];
    star(ctx, middle + Math.cos(angle) * reach, middle + Math.sin(angle) * reach, 1.5 + rng() * 3, 4);
  }
  glow.fillStyle = 'rgba(40, 26, 70, 0.55)';
  glow.fillRect(0, 0, w, h);
};
