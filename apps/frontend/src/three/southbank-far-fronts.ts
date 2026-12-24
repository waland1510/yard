import type { UvRect } from './mesh-batch';
import { makeRng } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';

type Opening = 'arch' | 'tall' | 'sash' | 'square';

interface Storey {
  high: number;
  opening: Opening;
  rail?: boolean;
  awning?: string;
}

interface Frontage {
  wall: string;
  dressing: string;
  bays: number;
  storeys: readonly Storey[];
  coursed?: boolean;
  pilasters?: boolean;
  seed: number;
}

const SHARE: Record<Opening, readonly [number, number]> = {
  arch: [0.5, 0.74],
  tall: [0.4, 0.7],
  sash: [0.38, 0.6],
  square: [0.36, 0.44],
};
const GLASS = ['#7f97a5', '#5f7887', '#93a9b4', '#4b616f'];
const SHADOW = 'rgba(38, 34, 32, 0.42)';

function hole(ctx: Ctx, x: number, foot: number, wide: number, tall: number, arched: boolean) {
  ctx.beginPath();
  if (!arched) ctx.rect(x - wide / 2, foot - tall, wide, tall);
  else {
    ctx.moveTo(x - wide / 2, foot);
    ctx.lineTo(x - wide / 2, foot - tall + wide / 2);
    ctx.arc(x, foot - tall + wide / 2, wide / 2, Math.PI, 0);
    ctx.lineTo(x + wide / 2, foot);
  }
  ctx.fill();
}

function windowAt(
  ctx: Ctx,
  { opening, rail, awning }: Storey,
  dressing: string,
  [x, foot, wide, tall]: readonly [number, number, number, number],
  luck: number
) {
  const arched = opening === 'arch';
  const edge = Math.max(2, wide * 0.17);
  ctx.fillStyle = dressing;
  hole(ctx, x, foot, wide + edge * 2, tall + edge, arched);
  ctx.fillStyle = SHADOW;
  hole(ctx, x, foot, wide + 2, tall + 2, arched);
  ctx.fillStyle = GLASS[Math.floor(luck * GLASS.length)];
  hole(ctx, x + 1, foot, wide - 2, tall - 3, arched);
  ctx.fillStyle = 'rgba(16, 24, 32, 0.34)';
  ctx.fillRect(x - wide / 2 + 1, foot - tall * 0.52, wide - 2, tall * 0.52);
  ctx.fillStyle = 'rgba(244, 240, 230, 0.85)';
  ctx.fillRect(x - 0.8, foot - tall + (arched ? wide * 0.1 : 2), 1.6, tall - 3);
  for (const share of opening === 'square' ? [0.5] : [0.34, 0.67])
    ctx.fillRect(x - wide / 2 + 1, foot - tall * share, wide - 2, 1.4);
  ctx.fillStyle = dressing;
  ctx.fillRect(x - wide / 2 - edge, foot, wide + edge * 2, 3);
  ctx.fillStyle = SHADOW;
  ctx.fillRect(x - wide / 2 - edge, foot + 3, wide + edge * 2, 2);
  if (rail) {
    ctx.fillStyle = 'rgba(28, 34, 36, 0.8)';
    ctx.fillRect(x - wide * 0.72, foot - tall * 0.3, wide * 1.44, 1.6);
    for (let i = 0; i <= 8; i++)
      ctx.fillRect(x - wide * 0.72 + i * wide * 0.18 - 0.5, foot - tall * 0.3, 1, tall * 0.3);
  }
  if (awning) {
    ctx.fillStyle = awning;
    ctx.fillRect(x - wide * 0.68, foot - tall - 1, wide * 1.36, tall * 0.26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let i = 0; i < 3; i++)
      ctx.fillRect(x - wide * 0.5 + i * wide * 0.4, foot - tall - 1, wide * 0.18, tall * 0.26);
  }
}

const frontage =
  ({ wall, dressing, bays, storeys, coursed, pilasters, seed }: Frontage): Painter =>
  (ctx, _, w, h) => {
    const rng = makeRng(seed);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = i % 3 ? `rgba(70, 58, 44, ${0.02 + rng() * 0.05})` : 'rgba(255, 250, 238, 0.07)';
      ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 26, 6 + rng() * 60);
    }
    const bay = w / bays;
    let foot = h;
    storeys.forEach((storey, row) => {
      const tall = storey.high * h;
      const top = foot - tall;
      if (coursed && row === 0) {
        ctx.fillStyle = 'rgba(58, 50, 40, 0.24)';
        for (let y = foot - 7; y > top; y -= 7) ctx.fillRect(0, y, w, 1.2);
      }
      const [across, up] = SHARE[storey.opening];
      for (let i = 0; i < bays; i++) {
        const at = [(i + 0.5) * bay, foot - tall * 0.13, bay * across, tall * up] as const;
        windowAt(ctx, storey, dressing, at, rng());
        if (!pilasters || row === 0) continue;
        ctx.fillStyle = dressing;
        ctx.fillRect(i * bay - 2.4, top, 4.8, tall);
        ctx.fillStyle = 'rgba(50, 44, 38, 0.2)';
        ctx.fillRect(i * bay + 2.4, top, 1.6, tall);
      }
      ctx.fillStyle = dressing;
      ctx.fillRect(0, top - 1, w, 3.4);
      ctx.fillStyle = SHADOW;
      ctx.fillRect(0, top + 2.4, w, 2);
      foot = top;
    });
    ctx.fillStyle = dressing;
    ctx.fillRect(0, 0, w, foot);
    ctx.fillStyle = SHADOW;
    ctx.fillRect(0, foot - 1, w, 4);
  };

const curtainWall =
  (floors: number, bays: number, tones: readonly string[], slab: string, seed: number): Painter =>
  (ctx, _, w, h) => {
    const rng = makeRng(seed);
    const [up, bay] = [h / floors, w / bays];
    for (let row = 0; row < floors; row++) {
      for (let i = 0; i < bays; i++) {
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect(i * bay, row * up, bay + 1, up + 1);
        if (rng() < 0.3) continue;
        ctx.fillStyle = 'rgba(24, 40, 52, 0.16)';
        ctx.fillRect(i * bay, (row + 0.55) * up, bay + 1, up * 0.45);
      }
      ctx.fillStyle = slab;
      ctx.fillRect(0, row * up, w, Math.max(1.6, up * 0.16));
      ctx.fillStyle = 'rgba(20, 30, 38, 0.3)';
      ctx.fillRect(0, row * up + Math.max(1.6, up * 0.16), w, 1.4);
    }
    ctx.fillStyle = 'rgba(236, 242, 244, 0.5)';
    for (let i = 0; i <= bays; i++) ctx.fillRect(i * bay - 0.7, 0, 1.4, h);
  };

const PAINTERS = {
  hotel: {
    size: [300, 300],
    paint: frontage({
      wall: '#e2d6bd',
      dressing: '#f2ead8',
      bays: 9,
      storeys: [
        { high: 0.19, opening: 'arch' },
        { high: 0.18, opening: 'tall', rail: true, awning: '#3f7a5c' },
        { high: 0.17, opening: 'tall', rail: true, awning: '#3f7a5c' },
        { high: 0.16, opening: 'sash', rail: true },
        { high: 0.14, opening: 'sash' },
        { high: 0.12, opening: 'square' },
      ],
      coursed: true,
      seed: 811,
    }),
  },
  offices: {
    size: [300, 300],
    paint: frontage({
      wall: '#d8d0bf',
      dressing: '#e9e2d3',
      bays: 10,
      storeys: [
        { high: 0.2, opening: 'arch' },
        { high: 0.2, opening: 'tall' },
        { high: 0.17, opening: 'tall' },
        { high: 0.15, opening: 'sash' },
        { high: 0.13, opening: 'sash' },
        { high: 0.1, opening: 'square' },
      ],
      coursed: true,
      pilasters: true,
      seed: 823,
    }),
  },
  palace: {
    size: [380, 240],
    paint: frontage({
      wall: '#d6ccb7',
      dressing: '#ebe3d1',
      bays: 15,
      storeys: [
        { high: 0.34, opening: 'arch' },
        { high: 0.34, opening: 'tall' },
        { high: 0.2, opening: 'square' },
      ],
      coursed: true,
      pilasters: true,
      seed: 839,
    }),
  },
  chambers: {
    size: [230, 200],
    paint: frontage({
      wall: '#96543f',
      dressing: '#e4d9c4',
      bays: 7,
      storeys: [
        { high: 0.28, opening: 'arch' },
        { high: 0.25, opening: 'sash' },
        { high: 0.22, opening: 'sash' },
        { high: 0.18, opening: 'square' },
      ],
      seed: 857,
    }),
  },
  glasshouse: {
    size: [280, 240],
    paint: curtainWall(7, 14, ['#86a5b3', '#6d8e9f', '#9fbac4', '#5d7c8d'], '#e8ebe8', 863),
  },
  tower: {
    size: [160, 300],
    paint: curtainWall(30, 11, ['#87a9ba', '#7598ab', '#9bbac7', '#688a9d'], '#b9cdd4', 877),
  },
} as const satisfies Record<string, { size: readonly [number, number]; paint: Painter }>;

export type FarFront = keyof typeof PAINTERS;
export type FarFronts = Record<FarFront, UvRect>;

export function farFronts(atlas: StreetAtlas): FarFronts {
  const cell = (name: FarFront) => {
    const { size, paint } = PAINTERS[name];
    return atlas.cell(`far-${name}`, size[0], size[1], paint);
  };
  return {
    hotel: cell('hotel'),
    offices: cell('offices'),
    palace: cell('palace'),
    chambers: cell('chambers'),
    glasshouse: cell('glasshouse'),
    tower: cell('tower'),
  };
}
