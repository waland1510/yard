import { crescent, gilded, shop, slate, star } from '../stagecraft/camden-market-signs';
import type { Painter } from '../street-atlas';

const HOURS = ['tea', 'soon', 'late', 'home', 'again', 'oops', 'nap', 'nearly'];

/** A clock that has given up on numbers. */
const dial: Painter = (ctx, glow, w) => {
  const middle = w / 2;
  ctx.fillStyle = '#f0e2bd';
  ctx.fillRect(0, 0, w, w);
  const light = glow.createRadialGradient(middle, middle, w * 0.1, middle, middle, middle);
  light.addColorStop(0, '#e6c894');
  light.addColorStop(1, '#8f6c3c');
  glow.fillStyle = light;
  glow.fillRect(0, 0, w, w);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#3a2a5e' : '#241a30';
    layer.beginPath();
    layer.arc(middle, middle, w * 0.2, 0, Math.PI * 2);
    layer.fill();
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `italic 700 ${w * 0.1}px Georgia, serif`;
    HOURS.forEach((hour, i) => {
      const angle = (i / HOURS.length) * Math.PI * 2;
      layer.save();
      layer.translate(middle + Math.sin(angle) * w * 0.37, middle - Math.cos(angle) * w * 0.37);
      layer.rotate(Math.abs(angle - Math.PI) < 1.7 ? angle + Math.PI : angle);
      layer.fillText(hour, 0, 0, w * 0.27);
      layer.restore();
    });
    layer.lineWidth = w * 0.008;
    layer.strokeStyle = layer.fillStyle;
    layer.beginPath();
    layer.arc(middle, middle, w * 0.29, 0, Math.PI * 2);
    layer.stroke();
  }
  ctx.fillStyle = '#f2d690';
  crescent(ctx, middle, middle, w * 0.1, 1);
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05 + 0.3;
    star(ctx, middle + Math.cos(angle) * w * 0.155, middle + Math.sin(angle) * w * 0.155, w * 0.018);
  }
};

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: gilded('COVENT GARDEN', '#ffdf96', '#4a2a12', 0.62),
  dial,
  prices: slate([
    ['FRESH TODAY', ''],
    ['shy roses', '6'],
    ['chatty peonies', '8'],
    ['biting ones', '2'],
    ['runaways', '1'],
  ]),
  apples: gilded('FLYING CARPETS', '#ffdf96', '#4a2a12', 0.5),
  flowers: gilded('LIVELY FLOWERS', '#ffdf96', '#4a2a12', 0.5),
  'Pippin & Rose': shop('Pip & Rosehip', '#1d3b35'),
  'The Tea Loft': shop('Tea Leaves Read', '#4a1f2c'),
  'Marlow Prints': shop('Moving Pictures', '#243246'),
  'Finch Toys': shop('Owls & Perches', '#5a3a1c'),
  'Quill & Co': shop('Quills & Ink', '#2c2a36'),
  'Honey & Rye': shop('Honey & Rue', '#4a2c1a'),
  Larkspur: shop('Bottled Weather', '#2d3f2a'),
  'Hallam Gloves': shop('Gloves for Ghosts', '#3a1c22'),
};

export const podiumRug: Painter = (ctx, glow, w, h) => {
  const [x, y] = [w / 2, h / 2];
  for (const [colour, r] of [
    ['#c8964a', 0.5],
    ['#3a1626', 0.47],
    ['#c8964a', 0.42],
    ['#5e1c2c', 0.405],
    ['#c8964a', 0.23],
    ['#2c1c4e', 0.215],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w * r, h * r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e6c06c';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const at = [x + Math.cos(angle) * w * 0.315, y + Math.sin(angle) * h * 0.315] as const;
    if (i % 2) star(ctx, ...at, h * 0.045);
    else crescent(ctx, ...at, h * 0.045, 1);
  }
  star(ctx, x, y, h * 0.13, 8);
  glow.fillStyle = 'rgba(60, 40, 30, 0.35)';
  glow.fillRect(0, 0, w, h);
};
