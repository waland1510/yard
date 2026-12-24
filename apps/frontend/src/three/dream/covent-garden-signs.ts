import type { Painter } from '../street-atlas';
import { icing, loveHeart, menu, shop } from './camden-market-signs';

const dial: Painter = (ctx, glow, w) => {
  const middle = w / 2;
  ctx.fillStyle = '#fff3f8';
  ctx.fillRect(0, 0, w, w);
  ctx.fillStyle = '#ffd0e4';
  loveHeart(ctx, middle, middle + w * 0.02, w * 0.52);
  ctx.fillStyle = '#ff3f94';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const at = [middle + Math.sin(angle) * w * 0.4, middle - Math.cos(angle) * w * 0.4] as const;
    if (i % 3) {
      ctx.beginPath();
      ctx.arc(...at, w * 0.016, 0, Math.PI * 2);
      ctx.fill();
    } else loveHeart(ctx, ...at, w * 0.11);
  }
  glow.fillStyle = 'rgba(150, 100, 120, 0.4)';
  glow.fillRect(0, 0, w, w);
};

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: icing('Covent Garden', '#ffffff', '#e31b7c', undefined, 0.6),
  dial,
  prices: menu('Posies', ['pink ones', 'pinker ones', 'with a bow', 'all of them']),
  apples: icing('Fashion Show', '#ffffff', '#e31b7c'),
  flowers: icing('Flowers', '#ffffff', '#e31b7c'),
  'Pippin & Rose': shop('Pink & Rose', '#ff7db8'),
  'The Tea Loft': shop('Tea & Tiaras', '#54c6c2'),
  'Marlow Prints': shop('Polka Dots', '#b48cff'),
  'Finch Toys': shop('Teddy Tailor', '#f2a65a'),
  'Quill & Co': shop('Ribbons & Co', '#ff7db8'),
  'Honey & Rye': shop('Honey & Bows', '#f2b84a'),
  Larkspur: shop('Lipstick Lane', '#e31b7c'),
  'Hallam Gloves': shop('Glamour Gloves', '#8fa8f0'),
};
