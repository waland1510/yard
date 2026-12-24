import { cutLetters } from '../raised-word';
import { star } from '../stagecraft/camden-market-signs';
import type { Ctx, Painter } from '../street-atlas';

export const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';
const ROUND = '800 {} "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

export function loveHeart(ctx: Ctx, x: number, y: number, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x - s * 1.5, y, x - s * 0.9, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.5, y, x, y + s);
  ctx.fill();
}

/** A sweetshop board: a soft wash, a scalloped white edge, and hearts or stars in the corners. */
export const sweetBoard =
  (top: string, foot: string, edge = '#ffffff', charms: 'heart' | 'star' = 'heart'): Painter =>
  (ctx, glow, w, h) => {
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, top);
    wash.addColorStop(1, foot);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = wash;
    const [step, rim] = [h * 0.13, h * 0.075];
    ctx.fillRect(rim, rim, w - rim * 2, h - rim * 2);
    ctx.fillStyle = edge;
    for (let x = rim; x < w; x += step)
      for (const y of [rim, h - rim]) {
        ctx.beginPath();
        ctx.arc(x, y, step * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    for (const side of [0.055, 0.945]) {
      if (charms === 'heart') loveHeart(ctx, w * side, h * 0.52, h * 0.24);
      else star(ctx, w * side, h * 0.52, h * 0.15);
    }
    glow.fillStyle = 'rgba(120, 60, 90, 0.45)';
    glow.fillRect(0, 0, w, h);
  };

export const icing = (text: string, face: string, edge: string, font = SCRIPT, glow = 0.55) =>
  cutLetters({ text, face, edge, glow, font });

export const menu =
  (title: string, treats: readonly string[]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#fff3f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff7db8';
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0247f';
    ctx.font = SCRIPT.replace('{}', `${h * 0.16}px`);
    ctx.fillText(title, w / 2, h * 0.14, w * 0.86);
    ctx.font = ROUND.replace('{}', `${h * 0.09}px`);
    treats.forEach((treat, i) => {
      ctx.fillStyle = i % 2 ? '#7a55b8' : '#c03a86';
      ctx.fillText(treat, w / 2, h * (0.31 + i * 0.145), w * 0.82);
    });
    glow.fillStyle = 'rgba(110, 80, 96, 0.4)';
    glow.fillRect(0, 0, w, h);
  };

export const shop =
  (text: string, field: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = SCRIPT.replace('{}', `${h * 0.66}px`);
    ctx.fillText(text, w / 2, h * 0.52, w * 0.88);
    glow.fillStyle = 'rgba(110, 60, 90, 0.4)';
    glow.fillRect(0, 0, w, h);
  };

const poster =
  (lines: readonly [string, string], field: string, ink: string, charm: 'heart' | 'star'): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = ink;
    if (charm === 'heart') loveHeart(ctx, w / 2, h * 0.5, w * 0.6);
    else star(ctx, w / 2, h * 0.5, w * 0.34);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = ROUND.replace('{}', `${h * 0.12}px`);
    ctx.fillText(lines[0], w / 2, h * 0.13, w * 0.86);
    ctx.fillText(lines[1], w / 2, h * 0.88, w * 0.86);
  };

export const SIGNS: Readonly<Record<string, Painter>> = {
  market: sweetBoard('#ff8cc0', '#ffd0e4', '#ffffff', 'star'),
  camden: icing('Camden', '#ffffff', '#e31b7c'),
  'market word': icing('♥ Market ♥', '#ffffff', '#e31b7c'),
  noodles: sweetBoard('#ff5fa8', '#ff9ac8'),
  'noodles word': icing('Doughnuts', '#ffffff', '#c4146a'),
  jerk: sweetBoard('#6fd3cf', '#b6efe6'),
  'jerk word': icing('Candy Floss', '#ffffff', '#138a8c'),
  vinyl: sweetBoard('#b48cff', '#dcc6ff', '#ffffff', 'star'),
  'vinyl word': icing('Disco!', '#ffffff', '#6a3fc0'),
  punk: sweetBoard('#ff7db8', '#ffc1dc'),
  'punk word': icing('Skate Hire', '#ffffff', '#c4146a'),
  'RAG & RIOT': shop('Frills & Frocks', '#ff7db8'),
  'SECOND SKIN': shop('Sequins', '#b48cff'),
  'TIN DRUM TATTOO': shop('Sticker Tattoos', '#54c6c2'),
  'LOCK & BARREL': shop('Friendship Lockets', '#ff9a8a'),
  'BOOTS & BELTS': shop('Boots & Bows', '#f25aa0'),
  CURIOS: shop('Charm Bracelets', '#8fa8f0'),
  'gig NOISE': poster(['DISCO', 'TONIGHT'], '#ff5fa8', '#ffffff', 'star'),
  'gig LOUD': poster(['SKATE', 'JAM'], '#ffe27a', '#e31b7c', 'star'),
  'gig THE LOCKS': poster(['HAIR BY', 'THE LOCKS'], '#c9f0ea', '#e31b7c', 'heart'),
  'gig TIN DRUM': poster(['DOUGHNUT', 'WEEK'], '#ffd0e4', '#a0509c', 'heart'),
  'gig NIGHT BUS': poster(['PYJAMA', 'PARTY'], '#c6b2f2', '#ffffff', 'star'),
  'gig BRASSNECK': poster(['BEST', 'FRIENDS'], '#ffffff', '#ff3f94', 'heart'),
  'gig RIOT CATS': poster(['KITTEN', 'PARADE'], '#a8e6dc', '#e0247f', 'heart'),
  'gig LIVE NW1': poster(['LIVE', 'AT THE RINK'], '#e31b7c', '#ffe27a', 'star'),
  'slate 0': menu('Doughnuts', ['strawberry', 'more pink', 'glitter', 'just the hole', 'one more']),
  'slate 1': menu('Candy Floss', ['small cloud', 'big cloud', 'sunset', 'on a stick', 'to share']),
};

export const rinkFloor: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const [x, y] = [w / 2, h / 2];
  const rings = [
    ['#ff5fa8', 0.485],
    ['#ffe9f3', 0.455],
    ['#ff9ac8', 0.36],
    ['#ffe9f3', 0.3],
    ['#c6b2f2', 0.22],
    ['#fff6fa', 0.16],
  ] as const;
  for (const [colour, r] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w * r, h * r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#ff3f94' : '#7a2a52';
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const at = [x + Math.cos(angle) * w * 0.408, y + Math.sin(angle) * h * 0.408] as const;
      if (i % 2) star(layer, ...at, h * 0.045);
      else loveHeart(layer, ...at, h * 0.085);
    }
    star(layer, x, y, h * 0.13);
  }
};
