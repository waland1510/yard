import * as THREE from 'three';
import { area, line, oval, type Spot, tone } from '../painted-people';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';

const LEADING: readonly Spot[] = [
  [0, 0.06],
  [0.2, 0.34],
  [0.47, 0.6],
  [0.74, 0.76],
];
const MARGIN: readonly Spot[] = [
  [0.95, 0.8],
  [0.94, 0.63],
  [0.9, 0.47],
  [0.82, 0.33],
  [0.71, 0.22],
  [0.6, 0.12],
  [0.75, 0.0],
  [0.78, -0.16],
  [0.74, -0.32],
  [0.63, -0.45],
  [0.48, -0.53],
  [0.32, -0.55],
  [0.19, -0.46],
];
const TRAILING: readonly Spot[] = [
  [0.08, -0.24],
  [0, -0.06],
];
const COARSE: readonly Spot[] = [
  [0, 0.06],
  [0.47, 0.6],
  [0.95, 0.8],
  [0.9, 0.47],
  [0.6, 0.12],
  [0.78, -0.16],
  [0.63, -0.45],
  [0.32, -0.55],
  [0, -0.06],
];
export const WING = { low: -0.6, tall: 1.44 };

function wingOutline(scallops: number): Spot[] {
  if (scallops < 0) return [...COARSE];
  const edge = MARGIN.flatMap((from, i): Spot[] => {
    const to = MARGIN[i + 1];
    if (!to) return [from];
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const bows = Array.from({ length: scallops }, (_, k): Spot => {
      const t = (k + 1) / (scallops + 1);
      const out = 0.26 * Math.sin(Math.PI * t);
      return [from[0] + dx * t - dy * out, from[1] + dy * t + dx * out];
    });
    return [from, ...bows];
  });
  return [...LEADING, ...edge, ...TRAILING];
}

export function wingSheet(way: 1 | -1, scallops: number, behind = false): THREE.BufferGeometry {
  const outline = wingOutline(scallops);
  const faces = THREE.ShapeUtils.triangulateShape(
    outline.map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  const made = new THREE.BufferGeometry();
  made.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      outline.flatMap(([x, y]) => [x * way, y, 0]),
      3
    )
  );
  made.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      outline.flatMap(([x, y]) => [x, (y - WING.low) / WING.tall]),
      2
    )
  );
  const isTurned = way < 0 !== behind;
  const facing = (corners: readonly number[]) => {
    const [[ax, ay], [bx, by], [cx, cy]] = corners.map((i) => outline[i]);
    return (bx - ax) * (cy - ay) - (cx - ax) * (by - ay) > 0;
  };
  made.setIndex(faces.flatMap((corners) => (facing(corners) === isTurned ? [...corners].reverse() : corners)));
  made.computeVertexNormals();
  return made;
}

interface Dust {
  deep: string;
  mid: string;
  light: string;
  margin: string;
  accent: string;
  iris: string;
}
export const DUSTS = {
  dusk: {
    deep: '#4a3a66',
    mid: '#8f7ab3',
    light: '#d3c4e6',
    margin: '#35283f',
    accent: '#e0a53f',
    iris: '#2f6b62',
  },
  moss: {
    deep: '#2a4526',
    mid: '#5d8450',
    light: '#bcc888',
    margin: '#1c2917',
    accent: '#e2a850',
    iris: '#8a72b0',
  },
  ember: {
    deep: '#6a3219',
    mid: '#c06a34',
    light: '#f1d29a',
    margin: '#43241a',
    accent: '#f4e3b8',
    iris: '#3f7268',
  },
} as const satisfies Record<string, Dust>;
export type WingDust = keyof typeof DUSTS;

function eyeSpot(ctx: Ctx, at: Spot, size: number, { margin, accent, light, iris }: Dust, turn = 0) {
  for (const [share, ink] of [
    [1, margin],
    [0.86, accent],
    [0.68, margin],
    [0.61, light],
    [0.48, iris],
    [0.25, '#120d12'],
  ] as const)
    oval(ctx, ink, at, size * share, size * share * 0.82, turn);
  oval(ctx, 'rgba(255, 255, 255, .9)', [at[0] - size * 0.12, at[1] + size * 0.13], size * 0.09, size * 0.08);
}

const shrunk = (outline: readonly Spot[], share: number) => outline.map(([x, y]): Spot => [x * share, y * share]);

function dusted(ctx: Ctx, kind: WingDust, scallops = 4) {
  const dust: Dust = DUSTS[kind];
  const outline = wingOutline(scallops);
  const wash = (from: string, middle: string, to: string) => {
    const made = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.12);
    made.addColorStop(0, from);
    made.addColorStop(0.5, middle);
    made.addColorStop(1, to);
    return made;
  };
  area(ctx, dust.margin, outline);
  area(ctx, dust.accent, shrunk(outline, 0.95));
  area(ctx, dust.margin, shrunk(outline, 0.915));
  area(ctx, wash(dust.deep, dust.mid, dust.light), shrunk(outline, 0.9));
  area(ctx, tone(dust.light, 1, 0.5), shrunk(outline, 0.7));
  area(ctx, wash(dust.deep, dust.mid, dust.mid), shrunk(outline, 0.665));
  area(ctx, tone(dust.accent, 1, 0.5), shrunk(outline, 0.36));
  area(ctx, wash(dust.deep, dust.deep, dust.mid), shrunk(outline, 0.33));
  for (const [x, y] of MARGIN)
    line(ctx, tone(dust.margin, 1, 0.42), 0.011, [
      [0, 0],
      [x * 0.5, y * 0.5 + x * 0.02],
      [x * 0.9, y * 0.9],
    ]);
  MARGIN.slice(1).forEach(([x, y], i) => {
    const [px, py] = MARGIN[i];
    oval(ctx, tone(dust.light, 1.05), [(x + px) * 0.415, (y + py) * 0.415], 0.024, 0.024);
  });
  line(ctx, tone(dust.margin, 1, 0.75), 0.02, [
    [0, 0],
    [0.34, 0.03],
    [0.6, 0.12],
  ]);
  eyeSpot(ctx, [0.6, 0.47], 0.115, dust, 0.5);
  eyeSpot(ctx, [0.46, -0.22], 0.155, dust, -0.4);
}

export function paintWing(ctx: Ctx, wide: number, kind: WingDust) {
  ctx.fillStyle = DUSTS[kind].margin;
  ctx.fillRect(-wide / 2, 0, wide, wide * WING.tall);
  ctx.save();
  ctx.translate(-wide / 2, -WING.low * wide);
  ctx.scale(wide, wide);
  dusted(ctx, kind);
  const rng = makeRng(kind.length * 97);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 246, 220, .13)' : 'rgba(20, 8, 20, .12)';
    ctx.fillRect(rng(), WING.low + rng() * WING.tall, 0.012, 0.006);
  }
  ctx.restore();
}

export function paintMoth(ctx: Ctx, [x, y]: Spot, size: number, kind: WingDust, scallops = 3) {
  for (const way of [1, -1]) {
    ctx.save();
    ctx.translate(x + way * size * 0.03, y);
    ctx.scale(way * size, size);
    dusted(ctx, kind, scallops);
    ctx.restore();
  }
  const { margin, light } = DUSTS[kind];
  oval(ctx, margin, [x, y - size * 0.1], size * 0.07, size * 0.32);
  oval(ctx, tone(light, 0.9), [x, y + size * 0.06], size * 0.055, size * 0.12);
  for (const way of [1, -1])
    line(ctx, margin, size * 0.022, [
      [x, y + size * 0.18],
      [x + way * size * 0.12, y + size * 0.36],
      [x + way * size * 0.26, y + size * 0.44],
    ]);
}
