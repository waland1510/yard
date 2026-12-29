import type { UvRect } from './mesh-batch';
import { cutLetters } from './raised-word';
import { makeRng, pickFrom } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';

const plate: Painter = (ctx, _glow, w, h) => {
  ctx.fillStyle = '#e9dfc6';
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = h * 0.05;
  ctx.strokeStyle = '#151920';
  ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#131525';
  ctx.font = `bold ${h * 0.68}px Georgia, serif`;
  ctx.fillText('BAKER STREET', w * 0.036, h * 0.54, w * 0.76);
  ctx.fillStyle = '#962d24';
  ctx.font = `bold ${h * 0.35}px Georgia, serif`;
  ctx.fillText('NW1', w * 0.82, h * 0.64, w * 0.145);
  ctx.fillStyle = 'rgba(90, 52, 30, 0.5)';
  for (const [x, y] of [
    [0.012, 0.08],
    [0.988, 0.08],
    [0.012, 0.92],
    [0.988, 0.92],
  ]) {
    ctx.beginPath();
    ctx.ellipse(w * x, h * y, h * 0.07, h * 0.1, 0, 0, 7);
    ctx.fill();
  }
};

const BINDINGS = ['#6e2519', '#7a5220', '#2c4239', '#5e2f20', '#74301e', '#20242e', '#4a3a24', '#3a2430', '#a08a62'];

const shelves: Painter = (ctx, glow, w, h) => {
  const random = makeRng(1895);
  const both = [ctx, glow];
  const paint = (colour: string, x: number, y: number, wide: number, tall: number) => {
    for (const layer of both) {
      layer.fillStyle = colour;
      layer.fillRect(x, y, wide, tall);
    }
  };
  paint('#1c0f0b', 0, 0, w, h);
  const rows = 6;
  const row = h / rows;
  for (let shelf = 0; shelf < rows; shelf++) {
    const foot = (shelf + 1) * row - row * 0.12;
    for (let x = 0; x < w; ) {
      const wide = 5 + random() * 11;
      if (random() < 0.05) {
        x += wide * 2.4;
        continue;
      }
      const tall = row * (0.5 + random() * 0.32);
      paint(pickFrom(random, BINDINGS), x, foot - tall, wide, tall);
      paint('#a67d3c', x + 1, foot - tall * 0.86, wide - 2, 1.4);
      if (random() < 0.6) paint('#a67d3c', x + 1, foot - tall * 0.2, wide - 2, 1.4);
      if (random() < 0.5) paint('#8d6a35', x + 2, foot - tall * 0.7, wide - 4, 3.5);
      x += wide + 1;
    }
    paint('#5a3219', 0, foot, w, row * 0.1);
    paint('#25130b', 0, foot + row * 0.1, w, row * 0.05);
  }
  for (let x = 0; x <= w; x += w / 4) paint('#3c2012', x - 5, 0, 10, h);
  const falling = glow.createLinearGradient(0, 0, 0, h);
  falling.addColorStop(0, 'rgba(0, 0, 0, 0)');
  falling.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
  glow.fillStyle = falling;
  glow.fillRect(0, 0, w, h);
};

const chart: Painter = (ctx, glow, w, h) => {
  const random = makeRng(1801);
  const islands = [
    [0.36, 0.5, 0.3],
    [0.74, 0.68, 0.15],
    [0.66, 0.22, 0.09],
  ].map(([x, y, size]) => {
    const waves = Array.from(
      { length: 5 },
      (_, i) => [2 + i, random() * 6.28, (0.26 * random()) / (1 + i * 0.4)] as const
    );
    return {
      x,
      y,
      reach: (angle: number) => size * waves.reduce((sum, [n, at, by]) => sum + by * Math.sin(n * angle + at), 1),
    };
  });
  const coast = (layer: Ctx, { x, y, reach }: (typeof islands)[number], grown: number) => {
    layer.beginPath();
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * Math.PI * 2;
      const r = reach(angle) * h + grown;
      layer.lineTo(w * x + Math.cos(angle) * r * 1.3, h * y + Math.sin(angle) * r);
    }
  };
  const draw = (layer: Ctx) => {
    layer.fillStyle = '#a99a72';
    layer.fillRect(0, 0, w, h);
    layer.strokeStyle = 'rgba(70, 48, 30, 0.22)';
    layer.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      layer.beginPath();
      layer.moveTo(w * 0.87, h * 0.2);
      layer.lineTo(w * 0.87 + Math.cos(angle) * w, h * 0.2 + Math.sin(angle) * w);
      layer.stroke();
    }
    for (const island of islands) {
      layer.strokeStyle = 'rgba(66, 84, 78, 0.5)';
      for (const grown of [3, 6]) {
        coast(layer, island, grown);
        layer.stroke();
      }
      coast(layer, island, 0);
      layer.fillStyle = '#8b7440';
      layer.fill();
      layer.strokeStyle = '#3c2415';
      layer.stroke();
    }
    layer.fillStyle = '#6e2519';
    for (let i = 0; i < 8; i++) {
      const [x, y, reach] = [w * 0.87, h * 0.2, h * (i % 2 ? 0.06 : 0.12)];
      const angle = (i / 8) * Math.PI * 2;
      layer.beginPath();
      layer.moveTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      layer.lineTo(x + Math.cos(angle + 0.5) * h * 0.03, y + Math.sin(angle + 0.5) * h * 0.03);
      layer.lineTo(x + Math.cos(angle - 0.5) * h * 0.03, y + Math.sin(angle - 0.5) * h * 0.03);
      layer.fill();
    }
    layer.lineWidth = 3;
    layer.strokeStyle = '#4c2c18';
    layer.strokeRect(5, 5, w - 10, h - 10);
  };
  draw(ctx);
  glow.globalAlpha = 0.5;
  draw(glow);
};

const TRAINS = [
  ['9.05', 'The seaside'],
  ['9.20', 'The seaside, slowly'],
  ['9.45', 'Somewhere else'],
  ['10.10', 'Back again'],
] as const;

const departures: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.globalAlpha = layer === glow ? 0.35 : 1;
    layer.fillStyle = '#d9cba4';
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = '#5a1a1c';
    layer.fillRect(0, 0, w, h * 0.2);
    layer.textBaseline = 'middle';
    layer.textAlign = 'center';
    layer.fillStyle = '#ecdfba';
    layer.font = `700 ${h * 0.13}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('DEPARTURES', w / 2, h * 0.108, w * 0.9);
    layer.textAlign = 'left';
    for (const [i, [at, where]] of TRAINS.entries()) {
      const y = h * (0.3 + i * 0.148);
      layer.fillStyle = i % 2 ? 'rgba(90, 26, 28, 0.1)' : 'rgba(0, 0, 0, 0)';
      layer.fillRect(w * 0.04, y - h * 0.074, w * 0.92, h * 0.148);
      layer.fillStyle = '#5a1a1c';
      layer.font = `700 ${h * 0.095}px "Gill Sans", "Trebuchet MS", sans-serif`;
      layer.fillText(at, w * 0.07, y, w * 0.18);
      layer.fillStyle = '#2a1a14';
      layer.font = `400 ${h * 0.095}px "Gill Sans", "Trebuchet MS", sans-serif`;
      layer.fillText(where, w * 0.29, y, w * 0.65);
    }
    layer.fillStyle = '#5a1a1c';
    layer.fillRect(w * 0.04, h * 0.845, w * 0.92, h * 0.008);
    layer.textAlign = 'center';
    layer.font = `italic 400 ${h * 0.072}px Georgia, serif`;
    layer.fillText('Late trains leave later.', w / 2, h * 0.922, w * 0.9);
  }
};

const faience: Painter = (ctx, _glow, w, h) => {
  const random = makeRng(1906);
  ctx.fillStyle = '#1e0b0c';
  ctx.fillRect(0, 0, w, h);
  const [tall, wide] = [h / 6, w / 3];
  for (let r = 0; r < 6; r++) {
    for (let c = -1; c < 3; c++) {
      const [x, y] = [(c + (r % 2) / 2) * wide + 1.5, r * tall + 1.5];
      ctx.fillStyle = pickFrom(random, ['#4d1318', '#571820', '#46100f', '#5c1b20']);
      ctx.fillRect(x, y, wide - 3, tall - 3);
      ctx.fillStyle = 'rgba(255, 190, 170, 0.2)';
      ctx.fillRect(x + 2, y + 2, wide - 7, 2.5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x + 2, y + tall - 8, wide - 7, 3);
    }
  }
};

export interface BakerArt {
  plate: UvRect;
  books: UvRect;
  chart: UvRect;
  faience: UvRect;
  shop: UvRect;
  number: UvRect;
  station: UvRect;
  trains: UvRect;
  tickets: UvRect;
  departures?: UvRect;
}

export function bakerArt(atlas: StreetAtlas, fine: boolean): BakerArt {
  const serif = '700 {} Georgia, "Times New Roman", serif';
  const gilt = { face: '#e0b46a', edge: '#4a2c12', font: serif };
  const cream = { face: '#e6d9b8', edge: '#2a1410', font: '700 {} "Gill Sans", "Trebuchet MS", sans-serif' };
  return {
    books: atlas.cell('books', 1000, 380, shelves),
    chart: atlas.cell('chart', 260, 190, chart),
    faience: atlas.cell('faience', 240, 240, faience),
    plate: atlas.cell('plate', 480, 91, plate),
    shop: atlas.cell('shop', 800, 100, cutLetters({ ...gilt, text: 'BOOKS & MAPS', glow: 0.35 })),
    number: atlas.cell('number', 230, 96, cutLetters({ ...gilt, text: '221B', glow: 0.22 })),
    station: atlas.cell('station', 380, 80, cutLetters({ ...cream, text: 'STATION', glow: 0.5 })),
    trains: atlas.cell('trains', 460, 80, cutLetters({ ...cream, text: 'TO TRAINS', glow: 0.5 })),
    tickets: atlas.cell('tickets', 116, 30, cutLetters({ ...cream, text: 'TICKETS', glow: 0.5 })),
    departures: fine ? atlas.cell('departures', 330, 240, departures) : undefined,
  };
}
