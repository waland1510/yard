import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { makeRng } from '../rng';
import { limb } from '../stagecraft/bank-limb';
import { puppet } from '../stagecraft/camden-market-tools';
import { lit, type Point, type StreetKit } from '../street-kit';
import { stalk } from '../wizard-blooms';
import type { Stage } from '../world-set';

const RIBS = 11;
const ORANGE = [0xe2711c, 0xd65f14, 0xf08a2c, 0xc9541a, 0xe9a03c];
const STALL = { x: -5.205, z: -12.663, floor: 0.079, table: 0.92 } as const;

const rib = (angle: number) => 1 - 0.13 * (1 - Math.abs(Math.sin((angle * RIBS) / 2)) ** 0.7);
const grown = (i: number) => ({ flat: 0.78 * (0.9 + (i % 4) * 0.07), turn: i * 1.3 });

function gourd(columns: number, rows: number) {
  const shape = new THREE.SphereGeometry(1, columns, rows);
  const { position } = shape.attributes;
  const tones: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const out = Math.hypot(x, z);
    const swell = rib(Math.atan2(z, x));
    const dimple = 1 - 0.32 * Math.max(0, 1 - out * 2.2);
    position.setXYZ(i, x * swell, y * dimple, z * swell);
    const tone = 0.55 + 0.5 * ((swell - 0.87) / 0.13) * (0.75 + 0.25 * y);
    tones.push(tone, tone, tone);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.computeVertexNormals();
  return shape;
}

function pumpkin(kit: StreetKit, shape: THREE.BufferGeometry, [x, y, z]: Point, r: number, i: number) {
  const { flat, turn } = grown(i);
  kit.shape(shape, 'solid', ORANGE[i % ORANGE.length], [x, y + r * 0.76, z], [r, r * flat, r], [0, turn, 0]);
  const top = y + r * (1.36 + (i % 4) * 0.07);
  const lean = Math.sin(i * 2.7 + 0.9) * 0.24 * r;
  if (!kit.fine) {
    kit.rod('solid', 0x5c6b34, [x, top - r * 0.12, z], [x + lean, top + r * 0.24, z + lean * 0.4], r * 0.085);
    return;
  }
  stalk(
    kit,
    [
      [x, top - r * 0.2, z, r * 0.25],
      [x, top - r * 0.07, z, r * 0.12],
      [x + lean * 0.35, top + r * 0.12, z + lean * 0.2, r * 0.075],
      [x + lean, top + r * 0.25, z + lean * 0.6, r * 0.09],
    ],
    [0x4e5a2a, 0x434f24, 0x5c5630][i % 3],
    r > 0.6 ? 9 : 5
  );
  if (i % 3) return;
  const way = i * 1.9;
  const [dx, dz] = [Math.sin(way), Math.cos(way)];
  kit.shape(
    LEAF,
    'solid',
    0x4f6f34,
    [x + dx * r * 0.06, top - r * 0.03, z + dz * r * 0.06],
    [r * 0.7, r * 0.7, r * 0.7],
    [0, way, 0]
  );
  const curl = Array.from({ length: 9 }, (_, k) => {
    const [spin, out] = [k * 1.5 + way, r * (0.05 + k * 0.045)];
    const wide = r * 0.055 * (1 - k / 14);
    return [
      x - dx * out + Math.cos(spin) * wide,
      top + r * (0.02 - (k / 8) ** 2 * 0.16) + Math.sin(spin) * wide + wide,
      z - dz * out + Math.cos(spin) * wide * dx,
      r * 0.014,
    ] as const;
  });
  const tendril = limb(curl, { sides: 4, steps: r > 0.6 ? 30 : 16 });
  kit.shape(tendril, 'solid', 0x6f7f3c, [0, 0, 0], WHOLE);
  tendril.dispose();
}

const LEAF = (() => {
  const [spots, tones, faces]: number[][] = [[], [], []];
  const rim = 20;
  for (const side of [1, -1]) {
    const first = spots.length / 3;
    spots.push(0, side * 0.004, 0);
    tones.push(0.7, 0.8, 0.7);
    for (const share of [0.55, 1])
      for (let i = 0; i <= rim; i++) {
        const turn = (i / rim - 0.5) * 5.2;
        const lobe = 0.62 + 0.38 * Math.abs(Math.cos(turn * 1.5)) ** 0.8;
        const reach = share * lobe * (0.72 + 0.28 * Math.cos(turn * 0.5));
        const droop = 0.05 * share + 0.05 * Math.cos(turn * 3) * share - 0.3 * (share * lobe) ** 2;
        spots.push(Math.sin(turn) * reach * 0.8, droop + side * 0.004, 0.18 * share + Math.cos(turn) * reach * 0.8);
        const tone = (side > 0 ? 1 : 0.8) * (share < 1 ? 0.86 + 0.3 * (i % 2) : 0.92);
        tones.push(tone, tone, tone);
      }
    for (let i = 0; i < rim; i++) {
      const [a, b] = [first + 1 + i, first + 2 + i];
      const [c, d] = [a + rim + 1, b + rim + 1];
      if (side > 0) faces.push(first, a, b, a, c, b, b, c, d);
      else faces.push(first, b, a, a, b, c, b, d, c);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
})();

type Mood = 'grin' | 'gasp' | 'smirk';
type Spot = readonly [around: number, up: number];

const mirrored = (line: readonly Spot[]): Spot[] => line.map(([a, up]) => [-a, up] as const).reverse();
const oval = (a: number, up: number, w: number, h: number): Spot[] =>
  Array.from({ length: 14 }, (_, i) => {
    const turn = (i / 14) * Math.PI * 2;
    return [a + Math.cos(turn) * w * (1 + 0.06 * Math.sin(turn * 3)), up + Math.sin(turn) * h] as const;
  });
const EYE: readonly Spot[] = [
  [0.17, 0.12],
  [0.3, 0.09],
  [0.46, 0.1],
  [0.59, 0.17],
  [0.5, 0.29],
  [0.37, 0.41],
  [0.25, 0.27],
];
const SLY: readonly Spot[] = [
  [0.17, 0.15],
  [0.36, 0.1],
  [0.56, 0.16],
  [0.61, 0.29],
  [0.44, 0.25],
  [0.24, 0.19],
];
const NOSE: readonly Spot[] = [
  [-0.075, -0.05],
  [0, -0.075],
  [0.075, -0.05],
  [0.02, 0.08],
];
const GRIN: readonly Spot[] = [
  [-0.66, -0.12],
  [-0.55, -0.27],
  [-0.42, -0.36],
  [-0.36, -0.29],
  [-0.24, -0.31],
  [-0.22, -0.43],
  [0, -0.46],
  [0.17, -0.44],
  [0.19, -0.32],
  [0.32, -0.3],
  [0.38, -0.37],
  [0.54, -0.27],
  [0.66, -0.12],
  [0.47, -0.2],
  [0.44, -0.13],
  [0.3, -0.15],
  [0.29, -0.235],
  [0.08, -0.26],
  [0.07, -0.17],
  [-0.08, -0.17],
  [-0.09, -0.26],
  [-0.29, -0.235],
  [-0.3, -0.15],
  [-0.44, -0.13],
  [-0.47, -0.2],
];
const SMIRK: readonly Spot[] = [
  [-0.4, -0.3],
  [-0.2, -0.37],
  [0.06, -0.37],
  [0.1, -0.28],
  [0.22, -0.27],
  [0.25, -0.33],
  [0.44, -0.22],
  [0.6, -0.03],
  [0.38, -0.14],
  [0.16, -0.21],
  [-0.05, -0.24],
  [-0.09, -0.31],
  [-0.2, -0.3],
  [-0.23, -0.25],
];
const CUTS: Record<Mood, readonly (readonly Spot[])[]> = {
  grin: [EYE, mirrored(EYE), NOSE, GRIN],
  gasp: [oval(0.36, 0.23, 0.12, 0.14), oval(-0.36, 0.23, 0.1, 0.12), NOSE, oval(0, -0.29, 0.17, 0.13)],
  smirk: [SLY, mirrored(EYE), NOSE, SMIRK],
};

interface Corner {
  a: number;
  up: number;
  at: THREE.Vector3;
}

const between = (from: Corner, to: Corner, share: number): Corner => ({
  a: THREE.MathUtils.lerp(from.a, to.a, share),
  up: THREE.MathUtils.lerp(from.up, to.up, share),
  at: from.at.clone().lerp(to.at, share),
});

/** `triangle` must run anticlockwise. */
function inside(facet: readonly Corner[], triangle: readonly Spot[]): readonly Corner[] {
  let left = facet;
  triangle.forEach(([x, y], i) => {
    const [nextX, nextY] = triangle[(i + 1) % 3];
    const side = ({ a, up }: Corner) => (nextX - x) * (up - y) - (nextY - y) * (a - x);
    const all = left;
    left = all.flatMap((here, k) => {
      const last = all[(k + all.length - 1) % all.length];
      const [s, t] = [side(last), side(here)];
      const edge = s < 0 === t < 0 ? [] : [between(last, here, s / (s - t))];
      return t < 0 ? edge : [...edge, here];
    });
  });
  return left;
}

function facets(skin: THREE.BufferGeometry, { yaw, i }: Carved): Corner[][] {
  const { flat, turn } = grown(i);
  const { index } = skin;
  const { position } = skin.attributes;
  const own = new THREE.Matrix4().makeRotationY(turn - yaw).multiply(new THREE.Matrix4().makeScale(1, flat, 1));
  const corners = Array.from({ length: position.count }, (_, k): Corner => {
    const at = new THREE.Vector3().fromBufferAttribute(position, k).applyMatrix4(own);
    return { a: Math.atan2(at.x, at.z), up: at.y, at };
  });
  const found: Corner[][] = [];
  for (let k = 0; index && k < index.count; k += 3) {
    const facet = [0, 1, 2].map((n) => corners[index.getX(k + n)]);
    if (facet.every(({ a }) => Math.abs(a) < 1.2)) found.push(facet);
  }
  return found;
}

function letIn(outline: readonly Spot[], deep: number): Spot[] {
  const edges = outline.map(([x, y], i) => {
    const [nextX, nextY] = outline[(i + 1) % outline.length];
    const long = Math.hypot(nextX - x, nextY - y);
    const [inX, inY] = [(y - nextY) / long, (nextX - x) / long];
    return { inX, inY, by: deep * (0.3 + Math.max(0, inY)) };
  });
  return outline.map(([x, y], i) => {
    const [p, q] = [edges[(i + outline.length - 1) % outline.length], edges[i]];
    const bend = p.inX * q.inY - p.inY * q.inX;
    if (Math.abs(bend) < 0.2) return [x + (p.inX * p.by + q.inX * q.by) / 2, y + (p.inY * p.by + q.inY * q.by) / 2];
    return [x + (p.by * q.inY - q.by * p.inY) / bend, y + (q.by * p.inX - p.by * q.inX) / bend];
  });
}

function cut(outline: readonly Spot[], skin: readonly Corner[][], proud: number, tone: (share: number) => THREE.Color) {
  const heights = outline.map(([, up]) => up);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const [spots, tones]: number[][] = [[], []];
  const flat = outline.map(([a, up]) => new THREE.Vector2(a, up));
  for (const corners of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const triangle = corners.map((i) => outline[i]);
    for (const facet of skin) {
      const piece = inside(facet, triangle);
      for (let i = 2; i < piece.length; i++)
        for (const { at, up } of [piece[0], piece[i - 1], piece[i]]) {
          spots.push(at.x * proud, at.y * proud, at.z * proud);
          tones.push(...tone(THREE.MathUtils.clamp((up - low) / (high - low), 0, 1)).toArray());
        }
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(Array.from({ length: spots.length / 3 }, (_, i) => i));
  made.computeVertexNormals();
  return made;
}

interface Carved {
  at: Point;
  r: number;
  yaw: number;
  mood: Mood;
  i: number;
}

const [FLAME, EMBER] = [lit(0xffdc84, 2.3), lit(0xf0761a, 1.05)];
const [LIP, SHADE] = [lit(0xf7a53a, 0.95), lit(0xa8400e, 0.6)];

function face(kit: StreetKit, skin: THREE.BufferGeometry, carved: Carved) {
  const { at, r, yaw, mood } = carved;
  const [x, y, z] = at;
  const front = facets(skin, carved);
  kit.at(x, y + r * 0.76, z, yaw, () => {
    for (const outline of CUTS[mood])
      for (const shape of [
        cut(outline, front, 1.006, (share) => SHADE.clone().lerp(LIP, (1 - share) ** 1.4)),
        cut(letIn(outline, 0.042), front, 1.012, (share) => FLAME.clone().lerp(EMBER, share ** 0.8)),
      ]) {
        kit.shape(shape, 'solid', 0xffffff, [0, 0, 0], [r, r, r]);
        shape.dispose();
      }
  });
}

export const GIANT: Point = [-2.15, STALL.floor, -10.35];

export function pumpkinStall({ kit, group, fine, onTick }: Stage) {
  const [large, small] = [fine ? gourd(66, 18) : gourd(33, 10), fine ? gourd(33, 9) : gourd(22, 6)];
  const faces: Carved[] = [{ at: GIANT, r: 1.02, yaw: 0.2, mood: 'grin', i: 0 }];
  pumpkin(kit, large, GIANT, 1.02, 0);
  const rng = makeRng(31);
  const { x, z, floor, table } = STALL;
  kit.box('solid', 0x5a3f2a, [x, table, z - 0.4], [3.6, 0.24, 0.42]);
  const row = (count: number, y: number, dz: number, size: number, wide: number) => {
    for (let i = 0; i < count; i++) {
      const r = size * (0.82 + rng() * 0.36);
      const at: Point = [x + ((i + 0.5) / count - 0.5) * wide, y, z + dz + (rng() - 0.5) * 0.08];
      const which = i * 3 + count;
      pumpkin(kit, small, at, r, which);
      if ((i + count) % 3 === 1)
        faces.push({
          at,
          r,
          yaw: (rng() - 0.5) * 0.5,
          mood: (['gasp', 'grin', 'smirk'] as const)[faces.length % 3],
          i: which,
        });
    }
  };
  row(6, table + 0.24, -0.4, 0.27, 3.6);
  row(7, table, 0.18, 0.23, 3.55);
  row(5, floor, 1.08, 0.31, 3.4);
  for (const [i, spot] of (
    [
      [-3.35, floor, -10.75],
      [-1.05, floor, -10.05],
      [-3.05, floor, -10.05],
    ] as const
  ).entries()) {
    pumpkin(kit, small, spot, 0.34 - i * 0.05, i + 1);
    if (i < 2) faces.push({ at: spot, r: 0.34 - i * 0.05, yaw: 0.25 - i * 0.2, mood: i ? 'gasp' : 'smirk', i: i + 1 });
  }
  kit.light({ colour: 0xff9a3c, intensity: 0.75, reach: 8, size: 0.8, key: true }, [GIANT[0], 0.85, GIANT[2] + 0.1]);
  kit.light({ colour: 0xffa54a, intensity: 0.5, reach: 6, size: 1.6 }, [x, 1.75, z + 0.9]);

  const glow = puppet(
    group,
    'pumpkin-faces',
    (own) => {
      for (const carved of faces) face(own, carved.at === GIANT ? large : small, carved);
    },
    'glow'
  );
  large.dispose();
  small.dispose();
  onTick((t) => {
    const flicker = 0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.06 * Math.sin(t * 23);
    if (glow.material instanceof THREE.MeshBasicMaterial)
      glow.material.color.setRGB(flicker, flicker * 0.97, flicker * 0.9);
  });
}
