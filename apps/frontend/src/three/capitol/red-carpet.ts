import * as THREE from 'three';
import type { Profile } from '../lathe';
import { GOLD } from '../panem-fire';
import { makeRng } from '../rng';
import { turned } from '../street-furniture';
import { type Layer, type Point, type StreetKit, tinted } from '../street-kit';
import type { Stage } from '../world-set';

/** As [z, y], and must run towards -z, or the carpet's faces look down. */
export type Course = readonly (readonly [z: number, y: number])[];

export interface Flight {
  foot: number;
  floor: number;
  first: number;
  rise: number;
  tread: number;
  count: number;
}

export const flight = ({ foot, floor, first, rise, tread, count }: Flight): Course =>
  Array.from({ length: count }, (_, i) => {
    const [z, top] = [foot - i * tread, first + i * rise];
    return [[z, i ? top - rise : floor] as const, [z, top] as const];
  }).flat();

const [THICK, ROUND] = [0.014, 0.03];

type Corner = readonly [z: number, y: number];

/** `upper` and `under` must stay index-aligned: `carpetShape` pairs their corners. */
function laid(course: Course): { upper: Corner[]; under: Corner[] } {
  const climbs = course.slice(1).map(([z, y], i) => y - course[i][1] > Math.abs(z - course[i][0]));
  const [upper, under]: [Corner[], Corner[]] = [[], []];
  course.forEach(([z, y], i) => {
    const [before, after] = [climbs[i - 1] ?? climbs[i], climbs[i] ?? climbs[i - 1]];
    if (before && !after) {
      upper.push([z + THICK, y + THICK - ROUND], [z + THICK - ROUND * 0.3, y + THICK - ROUND * 0.3]);
      upper.push([z + THICK - ROUND, y + THICK]);
      under.push([z, y - ROUND], [z, y], [z - ROUND, y]);
      return;
    }
    upper.push([before || after ? z + THICK : z, before && after ? y : y + THICK]);
    under.push([z, y]);
  });
  return { upper, under };
}

function carpetShape(course: Course, half: number) {
  const { upper, under } = laid(course);
  const [position, uv]: [number[], number[]] = [[], []];
  const quad = (corners: readonly Point[], spots: readonly (readonly [number, number])[]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[i]);
      uv.push(...spots[i]);
    }
  };
  let far = 0;
  for (let i = 1; i < upper.length; i++) {
    const [[z0, y0], [z1, y1]] = [upper[i - 1], upper[i]];
    const [from, to] = [far, far + Math.hypot(z1 - z0, y1 - y0) / (half * 2)];
    far = to;
    quad(
      [
        [-half, y0, z0],
        [half, y0, z0],
        [half, y1, z1],
        [-half, y1, z1],
      ],
      [
        [0, from],
        [1, from],
        [1, to],
        [0, to],
      ]
    );
    for (const side of [-1, 1]) {
      const edge: readonly Point[] = [
        [side * half, under[i - 1][1], under[i - 1][0]],
        [side * half, under[i][1], under[i][0]],
        [side * half, y1, z1],
        [side * half, y0, z0],
      ];
      const spot = [0.006, from] as const;
      quad(side > 0 ? edge : [...edge].reverse(), [spot, spot, spot, spot]);
    }
  }
  const [[z, y], [, foot]] = [upper[0], under[0]];
  const hem = [0.006, 0] as const;
  quad(
    [
      [-half, foot, z],
      [half, foot, z],
      [half, y, z],
      [-half, y, z],
    ],
    [hem, hem, hem, hem]
  );
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.computeVertexNormals();
  return shape;
}

const KEY = [
  [0, 1],
  [0, 0],
  [1, 0],
  [1, 0.7],
  [0.4, 0.7],
  [0.4, 0.36],
] as const;

function pile(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#96201c';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(66,8,10,.5)';
  const marks = 4;
  for (let row = 0; row < marks; row++)
    for (let i = 0; i < marks; i++) {
      const [x, y] = [0.24 + ((i + (row % 2) / 2) / marks) * 0.6, (row + 0.5) / marks];
      if (x > 0.8) continue;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse((x + side * 0.014) * size, y * size, 0.009 * size, 0.032 * size, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  const repeats = 16;
  for (const side of [0, 1]) {
    ctx.save();
    if (side) ctx.transform(-1, 0, 0, 1, size, 0);
    ctx.fillStyle = '#5c1113';
    ctx.fillRect(0, 0, 0.012 * size, size);
    ctx.fillStyle = '#c99a3c';
    ctx.fillRect(0.022 * size, 0, 0.012 * size, size);
    ctx.fillRect(0.118 * size, 0, 0.007 * size, size);
    ctx.strokeStyle = '#c99a3c';
    ctx.lineWidth = 0.0085 * size;
    ctx.beginPath();
    for (let i = 0; i < repeats; i++)
      KEY.forEach(([across, along], k) => {
        const [x, y] = [0.05 + across * 0.05, (i + along * 0.86) / repeats];
        if (k) ctx.lineTo(x * size, y * size);
        else ctx.moveTo(x * size, y * size);
      });
    ctx.stroke();
    ctx.restore();
  }
  const rng = makeRng(0xca97e7);
  for (let i = 0; i < size * 34; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(20,0,0,.13)' : 'rgba(255,214,190,.075)';
    ctx.fillRect(Math.floor(rng() * size), Math.floor(rng() * size), 1, 1 + Math.floor(rng() * 2));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function redCarpet({ group, kit, fine, keep }: Stage, course: Course, half: number, metal: Layer = 'solid') {
  const cloth = new THREE.MeshStandardMaterial({ map: keep(pile(fine ? 512 : 256)), roughness: 1 });
  cloth.userData.surface = 'none';
  const carpet = new THREE.Mesh(carpetShape(course, half), cloth);
  carpet.name = 'red-carpet';
  carpet.receiveShadow = fine;
  group.add(carpet);
  if (!fine) return;
  course.slice(1).forEach(([z, y], i) => {
    if (y - course[i][1] < 0.05) return;
    const at = [course[i][1] + THICK + 0.011, z + THICK + 0.011] as const;
    kit.rod(metal, GOLD, [-half - 0.05, ...at], [half + 0.05, ...at], 0.011);
    for (const side of [-1, 1]) kit.bud(metal, GOLD, [side * (half + 0.06), ...at], 0.022, 1);
  });
}

const POST: Profile = [
  [0.15, 0],
  [0.15, 0.018],
  [0.1, 0.045],
  [0.036, 0.07],
  [0.022, 0.1],
  [0.022, 0.87],
  [0.036, 0.885],
  [0.036, 0.935],
  [0.022, 0.95],
  [0.022, 0.965],
  [0.046, 0.985],
  [0.054, 1.02],
  [0.044, 1.055],
  [0.001, 1.075],
];
const VELVET = 0x8c1f2b;

export function velvetRope(kit: StreetKit, layer: Layer, spots: readonly Point[]) {
  const post = turned('rope post', POST, kit.fine ? 14 : 6);
  const links = kit.fine ? 8 : 3;
  spots.forEach(([x, y, z], i) => {
    kit.shape(post, layer, GOLD, [x, y, z], [1, 1, 1]);
    const next = spots[i + 1];
    if (!next) return;
    const run = [next[0] - x, next[1] - y, next[2] - z];
    const drop = Math.min(0.36, Math.hypot(...run) * 0.15);
    const along = (t: number): Point => [
      x + run[0] * t,
      y + 0.91 + run[1] * t - drop * 4 * t * (1 - t),
      z + run[2] * t,
    ];
    for (let k = 0; k < links; k++)
      kit.rod(layer, VELVET, along(k / links), along((k + 1) / links), kit.fine ? 0.021 : 0.028);
    if (!kit.fine) return;
    for (const [a, b] of [
      [0.015, 0.05],
      [0.95, 0.985],
    ])
      kit.rod(layer, tinted(GOLD, 0.95), along(a), along(b), 0.03);
  });
}
