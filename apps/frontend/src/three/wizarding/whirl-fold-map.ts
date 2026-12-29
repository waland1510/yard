import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { cachedTexture } from '../vehicle-kit';

const LAND = 4;
export const CELLS = [LAND, LAND + 1] as const;
const CELL = { fine: 512, plain: 256 };
const FINE = CELL.fine;
const GRID = 176;
const SEA = 0.44;
const STEP = 0.034;

const INK = '#27474f';
const PAPER = '#edf0e4';
const WHITE = '#fbfaf2';
const SEA_INK = '#1f6a68';
const CORAL = '#c4553f';

type Ctx = CanvasRenderingContext2D;
type Rng = () => number;
type Height = (x: number, y: number) => number;

export const landCell = (across: number, down: number): readonly [number, number] => [
  THREE.MathUtils.euclideanModulo(across, LAND),
  THREE.MathUtils.euclideanModulo(down, LAND),
];
export const ROSE = [0, LAND] as const;
export const COVER = [1, LAND] as const;

function heights(rng: Rng): Height {
  const layers = [
    [3, 0.5],
    [6, 0.27],
    [12, 0.13],
    [24, 0.07],
    [48, 0.03],
  ].map(([period, share]) => ({ period, share, spots: Array.from({ length: period * period }, rng) }));
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    let sum = 0;
    for (const { period, share, spots } of layers) {
      const [u, v] = [x * period, y * period];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [s, t] = [ease(u - i), ease(v - j)];
      const at = (a: number, b: number) =>
        spots[THREE.MathUtils.euclideanModulo(b, period) * period + THREE.MathUtils.euclideanModulo(a, period)];
      const low = at(i, j) * (1 - s) + at(i + 1, j) * s;
      const high = at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s;
      sum += share * (low * (1 - t) + high * t);
    }
    return sum;
  };
}

type Segment = readonly [x0: number, y0: number, x1: number, y1: number];

function contours(height: Height, levels: readonly number[], size: number): Segment[][] {
  const lines: Segment[][] = levels.map(() => []);
  const step = size / GRID;
  const spots = Array.from({ length: (GRID + 1) ** 2 }, (_, n) =>
    height((n % (GRID + 1)) / GRID, Math.floor(n / (GRID + 1)) / GRID)
  );
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const [a, b] = [spots[j * (GRID + 1) + i], spots[j * (GRID + 1) + i + 1]];
      const [d, c] = [spots[(j + 1) * (GRID + 1) + i], spots[(j + 1) * (GRID + 1) + i + 1]];
      const [least, most] = [Math.min(a, b, c, d), Math.max(a, b, c, d)];
      levels.forEach((level, n) => {
        if (level <= least || level >= most) return;
        const cuts: [number, number][] = [];
        if (a > level !== b > level) cuts.push([i + (level - a) / (b - a), j]);
        if (b > level !== c > level) cuts.push([i + 1, j + (level - b) / (c - b)]);
        if (d > level !== c > level) cuts.push([i + (level - d) / (c - d), j + 1]);
        if (a > level !== d > level) cuts.push([i, j + (level - a) / (d - a)]);
        for (let k = 0; k + 1 < cuts.length; k += 2)
          lines[n].push([cuts[k][0] * step, cuts[k][1] * step, cuts[k + 1][0] * step, cuts[k + 1][1] * step]);
      });
    }
  }
  return lines;
}

function draw(ctx: Ctx, segments: readonly Segment[], ink: string, width: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of segments) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  ctx.restore();
}

const mixed = (from: THREE.Color, to: THREE.Color, share: number) =>
  from.clone().lerp(to, THREE.MathUtils.clamp(share, 0, 1));

function wash(ctx: Ctx, height: Height, regions: Height, size: number) {
  const small = document.createElement('canvas');
  small.width = GRID;
  small.height = GRID;
  const brush = small.getContext('2d');
  if (!brush) return;
  const picture = brush.createImageData(GRID, GRID);
  const plain = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const [deep, shallow, foam] = [plain('#5fb0a0'), plain('#9cd3c2'), plain('#cdeadb')];
  const [sand, high] = [plain('#f6ead9'), plain('#e07f63')];
  const tints = [plain('#dfe8c4'), plain('#f6cdb8'), plain('#bfdcc0'), plain('#f3dfc9')];
  for (let n = 0; n < GRID * GRID; n++) {
    const [x, y] = [((n % GRID) + 0.5) / GRID, (Math.floor(n / GRID) + 0.5) / GRID];
    const h = height(x, y);
    const region = regions(x, y) * 7;
    const tint = mixed(tints[Math.floor(region) % 4], tints[(Math.floor(region) + 1) % 4], ((region % 1) - 0.38) * 4.2);
    const colour =
      h < SEA
        ? mixed(mixed(foam, shallow, (SEA - h) / 0.02), deep, (SEA - h - 0.02) / 0.16)
        : mixed(mixed(sand, tint, (h - SEA) / 0.05), high, (h - 0.6) / 0.24);
    picture.data[n * 4] = colour.r * 255;
    picture.data[n * 4 + 1] = colour.g * 255;
    picture.data[n * 4 + 2] = colour.b * 255;
    picture.data[n * 4 + 3] = 255;
  }
  brush.putImageData(picture, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, size, size);
}

function stains(ctx: Ctx, rng: Rng, [x, y, w, h]: readonly [number, number, number, number], many: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < many; i++) {
    const [cx, cy, r] = [x + rng() * w, y + rng() * h, pickFloat(rng, 40, 240)];
    const blot = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
    const ink = i % 4 === 0 ? '255,255,250' : '70,120,120';
    const strength = pickFloat(rng, 0.02, 0.07);
    blot.addColorStop(0, `rgba(${ink},${strength})`);
    blot.addColorStop(0.86, `rgba(${ink},${strength * (i % 5 ? 0.5 : 1.5)})`);
    blot.addColorStop(1, `rgba(${ink},0)`);
    ctx.fillStyle = blot;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  for (let i = 0; i < (w * h) / 420; i++) {
    ctx.fillStyle = i % 3 ? `rgba(40,80,90,${rng() * 0.16})` : `rgba(255,255,250,${rng() * 0.3})`;
    ctx.fillRect(x + rng() * w, y + rng() * h, pickFloat(rng, 0.8, 2.6), pickFloat(rng, 0.8, 2));
  }
  ctx.restore();
}

function shape(ctx: Ctx, points: readonly (readonly [number, number])[], fill: string | null, width = 1.9) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function house(ctx: Ctx, rng: Rng, x: number, y: number, size: number) {
  const [w, d, h, roof] = [size, size * pickFloat(rng, 0.8, 1.5), size * pickFloat(rng, 0.6, 0.85), size * 0.62];
  const tiles = pickFrom(rng, ['#b5583c', '#a8492f', '#5f7f86', '#c27a48', '#86604a']);
  shape(
    ctx,
    [
      [x + w, y],
      [x + w + d, y],
      [x + w + d, y - h],
      [x + w, y - h],
    ],
    '#dfe3d4'
  );
  shape(
    ctx,
    [
      [x, y],
      [x + w, y],
      [x + w, y - h],
      [x + w / 2, y - h - roof],
      [x, y - h],
    ],
    WHITE
  );
  shape(
    ctx,
    [
      [x + w / 2, y - h - roof],
      [x + w / 2 + d, y - h - roof],
      [x + w + d, y - h],
      [x + w, y - h],
    ],
    tiles
  );
  ctx.fillStyle = INK;
  ctx.fillRect(x + w * 0.38, y - h * 0.56, w * 0.24, h * 0.56);
  for (let i = 0; i < 2; i++) ctx.fillRect(x + w + d * (0.22 + i * 0.4), y - h * 0.7, d * 0.16, h * 0.3);
}

function church(ctx: Ctx, x: number, y: number, size: number) {
  shape(
    ctx,
    [
      [x + size, y],
      [x + size * 2.6, y],
      [x + size * 2.6, y - size],
      [x + size, y - size],
    ],
    '#dfe3d4'
  );
  shape(
    ctx,
    [
      [x + size, y - size],
      [x + size * 2.6, y - size],
      [x + size * 2.3, y - size * 1.6],
      [x + size, y - size * 1.6],
    ],
    '#6d8a8c'
  );
  shape(
    ctx,
    [
      [x, y],
      [x + size, y],
      [x + size, y - size * 1.9],
      [x, y - size * 1.9],
    ],
    WHITE
  );
  shape(
    ctx,
    [
      [x - 2, y - size * 1.9],
      [x + size + 2, y - size * 1.9],
      [x + size / 2, y - size * 4],
    ],
    '#a8492f'
  );
  ctx.fillStyle = INK;
  ctx.fillRect(x + size * 0.36, y - size * 1.5, size * 0.28, size * 0.5);
}

function tree(ctx: Ctx, rng: Rng, x: number, y: number, size: number) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - size * 0.7);
  ctx.stroke();
  if (rng() < 0.4) {
    shape(
      ctx,
      [
        [x - size * 0.42, y - size * 0.4],
        [x + size * 0.42, y - size * 0.4],
        [x, y - size * 1.7],
      ],
      '#7d9a70',
      1.6
    );
    return;
  }
  ctx.fillStyle = pickFrom(rng, ['#8fae78', '#7d9a70', '#a9b87a']);
  ctx.beginPath();
  ctx.arc(x, y - size * 1.05, size * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 1, y - size * 1.05, size * 0.3, -0.7, 1.4);
  ctx.stroke();
}

function peak(ctx: Ctx, rng: Rng, x: number, y: number, size: number) {
  const lean = pickFloat(rng, -0.12, 0.12) * size;
  shape(
    ctx,
    [
      [x - size, y],
      [x + lean, y - size * 1.15],
      [x + size, y],
    ],
    '#f6d6c6'
  );
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    ctx.moveTo(x + lean + (size - lean) * t, y - size * 1.15 * (1 - t));
    ctx.lineTo(x + lean + (size - lean) * t * 0.62, y - size * 1.15 * (1 - t) + size * 0.3 * t + 3);
  }
  ctx.stroke();
}

function ship(ctx: Ctx, x: number, y: number, size: number) {
  shape(
    ctx,
    [
      [x - size, y - size * 0.3],
      [x + size * 1.1, y - size * 0.42],
      [x + size * 0.7, y],
      [x - size * 0.7, y],
    ],
    '#b8503c'
  );
  for (const [mast, tall] of [
    [-0.4, 1.1],
    [0.25, 1.5],
  ]) {
    const at = x + mast * size;
    ctx.beginPath();
    ctx.moveTo(at, y - size * 0.34);
    ctx.lineTo(at, y - size * (tall + 0.5));
    ctx.stroke();
    for (const [low, high, wide] of [
      [0.5, tall * 0.55 + 0.42, 0.34],
      [tall * 0.55 + 0.5, tall + 0.34, 0.25],
    ])
      shape(
        ctx,
        [
          [at - wide * size, y - low * size],
          [at + wide * size * 1.25, y - low * size],
          [at + wide * size, y - high * size],
          [at - wide * size * 0.8, y - high * size],
        ],
        WHITE,
        1.5
      );
  }
}

function road(ctx: Ctx, points: readonly (readonly [number, number])[]) {
  const trace = () => {
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else {
        const [px, py] = points[i - 1];
        ctx.quadraticCurveTo(px + (x - px) * 0.3 + (y - py) * 0.18, py + (y - py) * 0.3 - (x - px) * 0.18, x, y);
      }
    });
  };
  ctx.lineCap = 'round';
  for (const [ink, width] of [
    [INK, 9],
    [WHITE, 5.5],
  ] as const) {
    trace();
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

const NAMES = [
  'Low Meadows',
  'Fogmouth',
  'Old Ferry',
  'Thistle Heath',
  'Lantern Green',
  'Nether Steps',
  'Kettleford',
  'The Shallows',
];

function paintLand(ctx: Ctx, size: number) {
  const rng = makeRng(0x3a9);
  const height = heights(rng);
  wash(ctx, height, heights(rng), size);
  stains(ctx, rng, [0, 0, size, size], 34);

  const lining = [0.008, 0.02, 0.036, 0.056, 0.08];
  const lines = contours(height, [SEA, ...lining.map((off) => SEA - off)], size);
  lining.forEach((_, i) => draw(ctx, lines[i + 1], SEA_INK, 2.2 - i * 0.2, 0.62 - i * 0.1));
  const steps = Array.from({ length: 12 }, (_, i) => SEA + (i + 1) * STEP);
  contours(height, steps, size).forEach((line, i) =>
    draw(ctx, line, CORAL, i % 4 === 3 ? 2.6 : 1.4, i % 4 === 3 ? 0.7 : 0.5)
  );

  ctx.save();
  ctx.lineWidth = 1.2;
  for (const [ink, first] of [
    ['rgba(150,60,40,0.3)', 0],
    ['rgba(50,96,86,0.34)', 1],
  ] as const) {
    ctx.strokeStyle = ink;
    ctx.beginPath();
    for (let i = first; i < 32; i += 2) {
      const turn = (i / 32) * Math.PI * 2 + 0.05;
      ctx.moveTo(size * 0.62, size * 0.41);
      ctx.lineTo(size * 0.62 + Math.cos(turn) * size * 1.5, size * 0.41 + Math.sin(turn) * size * 1.5);
    }
    ctx.stroke();
  }
  ctx.restore();
  draw(ctx, lines[0], INK, 4, 0.92);

  const free: (readonly [number, number, number])[] = [];
  const room = (x: number, y: number, reach: number) =>
    free.every(([a, b, r]) => Math.hypot(a - x, b - y) > r + reach) && free.push([x, y, reach]) > 0;
  const land = (x: number, y: number) => height(x / size, y / size) - SEA;

  const villages: [number, number][] = [];
  for (let i = 0; i < 900 && villages.length < 15; i++) {
    const [x, y] = [pickFloat(rng, 90, size - 130), pickFloat(rng, 110, size - 60)];
    if (land(x, y) > 0.025 && land(x, y) < 0.13 && land(x + 60, y) > 0.01 && room(x, y, 120)) villages.push([x, y]);
  }
  villages.forEach(([x, y], i) => {
    const near = villages
      .filter((_, k) => k > i)
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))
      .slice(0, 2);
    for (const [a, b] of near) {
      const over = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].some((t) => land(x + (a - x) * t, y + (b - y) * t) < -0.03);
      if (over || Math.hypot(a - x, b - y) > size * 0.36) continue;
      road(ctx, [
        [x, y],
        [(x + a) / 2 + pickFloat(rng, -50, 50), (y + b) / 2 + pickFloat(rng, -50, 50)],
        [a, b],
      ]);
    }
  });

  for (let i = 0; i < 700; i++) {
    const [x, y] = [rng() * size, pickFloat(rng, 40, size)];
    if (land(x, y) > 0.19 && room(x, y, 30)) peak(ctx, rng, x, y, pickFloat(rng, 24, 40));
  }
  const woods = Array.from({ length: 34 }, () => [rng() * size, rng() * size] as const);
  for (const [wx, wy] of woods) {
    if (land(wx, wy) < 0.03) continue;
    const spots = Array.from(
      { length: 9 },
      () => [wx + pickFloat(rng, -80, 80), wy + pickFloat(rng, -56, 56)] as const
    );
    for (const [x, y] of spots.sort((a, b) => a[1] - b[1]))
      if (land(x, y) > 0.012 && room(x, y, 12)) tree(ctx, rng, x, y, pickFloat(rng, 17, 25));
  }
  villages.forEach(([x, y], i) => {
    const spots = Array.from({ length: 6 }, (_, k) => [
      x + ((k % 3) - 1) * 54 + pickFloat(rng, -9, 9),
      y + (k > 2 ? 30 : -16),
    ]);
    if (i % 2 === 0) church(ctx, x - 12, y - 34, 17);
    for (const [a, b] of spots) if (land(a, b) > 0.004) house(ctx, rng, a - 20, b, pickFloat(rng, 19, 27));
  });
  let ships = 0;
  for (let i = 0; i < 500 && ships < 6; i++) {
    const [x, y] = [pickFloat(rng, 70, size - 70), pickFloat(rng, 90, size - 30)];
    if (land(x, y) > -0.09 || land(x + 60, y) > -0.05 || !room(x, y, 150)) continue;
    ship(ctx, x, y, 30);
    ships += 1;
  }
  ctx.strokeStyle = SEA_INK;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 260; i++) {
    const [x, y] = [rng() * size, rng() * size];
    if (land(x, y) > -0.06 || !room(x, y, 22)) continue;
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.quadraticCurveTo(x - 7, y - 7, x, y);
    ctx.quadraticCurveTo(x + 7, y - 7, x + 13, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#1f3c46';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  villages.slice(0, NAMES.length).forEach(([x, y], i) => {
    ctx.font = `italic 600 ${i % 3 ? 27 : 33}px Georgia, "Times New Roman", serif`;
    ctx.strokeStyle = 'rgba(240,245,235,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeText(NAMES[i], x + 20, y + 58);
    ctx.fillText(NAMES[i], x + 20, y + 58);
  });
}

function framed(ctx: Ctx, rng: Rng, [x, y]: readonly [number, number], paper: string, blots: number) {
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, FINE, FINE);
  stains(ctx, rng, [x, y, FINE, FINE], blots);
}

function paintRose(ctx: Ctx, [x, y]: readonly [number, number]) {
  const rng = makeRng(0x505e);
  framed(ctx, rng, [x, y], PAPER, 9);
  const middle = [x + FINE / 2, y + FINE / 2] as const;
  ctx.save();
  ctx.translate(...middle);
  const ring = (r: number, width: number, ink = INK) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.fillStyle = '#9cc4b2';
  ctx.beginPath();
  ctx.arc(0, 0, 206, 0, Math.PI * 2);
  ctx.arc(0, 0, 176, 0, Math.PI * 2, true);
  ctx.fill();
  ring(206, 5);
  ring(196, 1.6);
  ring(176, 3);
  for (let i = 0; i < 72; i++) {
    const turn = (i / 72) * Math.PI * 2;
    const from = i % 6 ? 186 : 179;
    ctx.lineWidth = i % 6 ? 1.6 : 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(turn) * from, Math.sin(turn) * from);
    ctx.lineTo(Math.cos(turn) * 196, Math.sin(turn) * 196);
    ctx.stroke();
  }
  const star = (points: number, first: number, long: number, waist: number, dark: string, light: string) => {
    for (let i = 0; i < points; i++) {
      const turn = ((i + first) / points) * Math.PI * 2 - Math.PI / 2;
      const beside = Math.PI / points;
      const tip = [Math.cos(turn) * long, Math.sin(turn) * long] as const;
      for (const [side, ink] of [
        [-1, light],
        [1, dark],
      ] as const)
        shape(
          ctx,
          [[0, 0], tip, [Math.cos(turn + side * beside) * waist, Math.sin(turn + side * beside) * waist]],
          ink,
          1.8
        );
    }
  };
  star(16, 0, 122, 42, '#e6a24e', WHITE);
  star(8, 0.5, 142, 46, '#3f9a8c', '#d8efe2');
  star(4, 0, 172, 40, '#d2503a', WHITE);
  ring(24, 4);
  ctx.fillStyle = '#e8c565';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 38px Georgia, "Times New Roman", serif';
  for (const [i, letter] of ['N', 'E', 'S', 'W'].entries()) {
    const turn = (i / 4) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(letter, Math.cos(turn) * 230, Math.sin(turn) * 230 + 2);
  }
  ctx.restore();
}

function paintCover(ctx: Ctx, [x, y]: readonly [number, number]) {
  const rng = makeRng(0xc0e);
  framed(ctx, rng, [x, y], '#2f6a66', 10);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, FINE, FINE);
  ctx.clip();
  ctx.translate(x, y);
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = pickFrom(rng, ['rgba(214,228,196,0.34)', 'rgba(16,46,58,0.5)', 'rgba(224,178,96,0.34)']);
    ctx.lineWidth = pickFloat(rng, 1.4, 6);
    ctx.beginPath();
    const base = i * 8.6 - 20;
    for (let s = -10; s <= FINE + 10; s += 14)
      ctx.lineTo(s, base + 17 * Math.sin(s * 0.03 + i * 0.35) + 9 * Math.sin(s * 0.082 - i * 0.22));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,28,34,0.45)';
  ctx.fillRect(92, 108, 336, 306);
  ctx.fillStyle = PAPER;
  ctx.fillRect(88, 100, 336, 306);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(100, 112, 312, 282);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(109, 121, 294, 264);
  ctx.fillStyle = '#1f3c46';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 600 34px Georgia, "Times New Roman", serif';
  ctx.fillText('a map of', FINE / 2, 158);
  ctx.font = '700 45px Georgia, "Times New Roman", serif';
  ctx.fillText('THE NEXT', FINE / 2, 208, 270);
  ctx.fillText('STREET', FINE / 2, 256, 270);
  const row = makeRng(0x77);
  for (let i = 0; i < 5; i++) house(ctx, row, 128 + i * 52, 366, 21);
  ctx.restore();
}

export function foldedMap(fine: boolean): THREE.Texture {
  const side = fine ? CELL.fine : CELL.plain;
  return cachedTexture(fine ? 'folded-map' : 'folded-map-small', () => {
    const texture = paintTexture(side * CELLS[0], side * CELLS[1], (ctx) => {
      ctx.scale(side / FINE, side / FINE);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, FINE * CELLS[0], FINE * CELLS[1]);
      paintLand(ctx, FINE * LAND);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, FINE * LAND, FINE * LAND, FINE);
      const corner = ([across, down]: readonly [number, number]) => [across * FINE, down * FINE] as const;
      paintRose(ctx, corner(ROSE));
      paintCover(ctx, corner(COVER));
    });
    texture.anisotropy = 8;
    return texture;
  });
}
