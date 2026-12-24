import * as THREE from 'three';

export type ShellFace = 'left' | 'right' | 'front' | 'rear' | 'top';

export type SheetPlace = (face: ShellFace, a: number, b: number) => readonly [number, number];

interface ShellSpec {
  width: number;
  bottom: number;
  top: number;
  rear: number;
  front: number;
  /** Reach of the rounding along x, y and z; never 0. */
  round: readonly [number, number, number];
  shape?: (point: THREE.Vector3) => void;
}

interface SkinCuts {
  x: readonly number[];
  y: readonly number[];
  z: readonly number[];
  curve: number;
  /** Needs a `hemTop` above its arches. */
  hem?: (z: number) => number;
  hemTop?: number;
  hole?: (face: ShellFace, a: number, b: number) => boolean;
  sheet?: SheetPlace;
}

export type Outline = readonly (readonly [number, number])[];

const FACES: readonly ShellFace[] = ['left', 'right', 'front', 'rear', 'top'];
const STEP = 0.004;

function edgeCuts(from: number, to: number, round: number, curve: number, bothEnds: boolean): number[] {
  const cuts: number[] = [];
  for (let i = 0; i <= curve; i++) {
    const inset = round * (1 - Math.tan((Math.PI / 4) * (1 - i / curve)));
    cuts.push(to - inset);
    if (bothEnds) cuts.push(from + inset);
  }
  return cuts;
}

const tidy = (cuts: readonly number[]) =>
  [...cuts].sort((a, b) => a - b).filter((cut, i, all) => i === 0 || cut - all[i - 1] > 1e-5);

/** Face coordinates before bending: z and y on a flank, x and y on an end, x and z on the roof. */
export class Shell {
  constructor(readonly spec: ShellSpec) {}

  private bend(x: number, y: number, z: number): THREE.Vector3 {
    const { width, top, rear, front, round, shape } = this.spec;
    const half = width / 2;
    const [rx, ry, rz] = round;
    const inner = new THREE.Vector3(
      THREE.MathUtils.clamp(x, rx - half, half - rx),
      Math.min(y, top - ry),
      THREE.MathUtils.clamp(z, rear + rz, front - rz)
    );
    const out = new THREE.Vector3((x - inner.x) / rx, (y - inner.y) / ry, (z - inner.z) / rz);
    if (out.lengthSq() > 1e-12) out.normalize();
    inner.x += out.x * rx;
    inner.y += out.y * ry;
    inner.z += out.z * rz;
    shape?.(inner);
    return inner;
  }

  private point(face: ShellFace, a: number, b: number): THREE.Vector3 {
    const { width, top, rear, front } = this.spec;
    if (face === 'left') return this.bend(width / 2, b, a);
    if (face === 'right') return this.bend(-width / 2, b, a);
    if (face === 'front') return this.bend(a, b, front);
    if (face === 'rear') return this.bend(a, b, rear);
    return this.bend(a, top, b);
  }

  normal(face: ShellFace, a: number, b: number): THREE.Vector3 {
    const across = this.point(face, a + STEP, b).sub(this.point(face, a - STEP, b));
    const along = this.point(face, a, b + STEP).sub(this.point(face, a, b - STEP));
    const normal = across.cross(along).normalize();
    return face === 'left' || face === 'rear' || face === 'top' ? normal.negate() : normal;
  }

  at(face: ShellFace, a: number, b: number, lift = 0): THREE.Vector3 {
    const point = this.point(face, a, b);
    return lift === 0 ? point : point.addScaledVector(this.normal(face, a, b), lift);
  }

  /** Stands an object made to face +Z on the bodywork. */
  seat(face: ShellFace, a: number, b: number, lift = 0): THREE.Matrix4 {
    const out = this.normal(face, a, b);
    const up = face === 'top' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = up.cross(out).normalize();
    const matrix = new THREE.Matrix4().makeBasis(right, out.clone().cross(right), out);
    return matrix.setPosition(this.at(face, a, b, lift));
  }

  skin({ x, y, z, curve, hem, hemTop = 0, hole, sheet }: SkinCuts): THREE.BufferGeometry {
    const { width, bottom, top, rear, front, round } = this.spec;
    const half = width / 2;
    const within = (cuts: readonly number[], from: number, to: number) => cuts.filter((c) => c > from && c < to);
    const xs = tidy([...edgeCuts(-half, half, round[0], curve, true), ...within(x, round[0] - half, half - round[0])]);
    const ys = tidy([bottom, ...edgeCuts(bottom, top, round[1], curve, false), ...within(y, bottom, top - round[1])]);
    const zs = tidy([...edgeCuts(rear, front, round[2], curve, true), ...within(z, rear + round[2], front - round[2])]);
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (const face of FACES) {
      const flank = face === 'left' || face === 'right';
      const as = flank ? zs : xs;
      const bs = face === 'top' ? zs : ys;
      const first = position.length / 3;
      const height = (a: number, b: number) => {
        if (!flank || !hem || b >= hemTop) return b;
        const low = hem(a);
        return low + ((b - bottom) / (hemTop - bottom)) * (hemTop - low);
      };
      for (const b of bs) {
        for (const a of as) {
          const level = height(a, b);
          position.push(...this.point(face, a, level));
          uv.push(...(sheet?.(face, a, level) ?? [0, 0]));
        }
      }
      const turned = face === 'left' || face === 'rear' || face === 'top';
      for (let j = 0; j < bs.length - 1; j++) {
        for (let i = 0; i < as.length - 1; i++) {
          if (hole?.(face, (as[i] + as[i + 1]) / 2, (bs[j] + bs[j + 1]) / 2)) continue;
          const p = first + j * as.length + i;
          const [q, r, s] = [p + 1, p + as.length, p + as.length + 1];
          if (turned) index.push(p, r, q, q, r, s);
          else index.push(p, q, r, q, s, r);
        }
      }
    }
    return smoothed(surface(position, uv, index));
  }

  patch(face: ShellFace, outline: Outline, lift: number, rings = 2): THREE.BufferGeometry {
    const as = outline.map(([a]) => a);
    const bs = outline.map(([, b]) => b);
    const [a0, a1, b0, b1] = [Math.min(...as), Math.max(...as), Math.min(...bs), Math.max(...bs)];
    const centre = [(a0 + a1) / 2, (b0 + b1) / 2] as const;
    const mirrored = face === 'left' || face === 'rear';
    const position: number[] = [];
    const normal: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const put = (a: number, b: number) => {
      position.push(...this.at(face, a, b, lift));
      normal.push(...this.normal(face, a, b));
      const u = (a - a0) / (a1 - a0);
      uv.push(mirrored ? 1 - u : u, (b - b0) / (b1 - b0));
    };
    put(...centre);
    const n = outline.length;
    for (let ring = 1; ring <= rings; ring++) {
      for (const [a, b] of outline) {
        const t = ring / rings;
        put(centre[0] + (a - centre[0]) * t, centre[1] + (b - centre[1]) * t);
      }
    }
    const turned = (face === 'left' || face === 'rear' || face === 'top') === clockwise(outline);
    const tri = (p: number, q: number, r: number) => index.push(...(turned ? [p, q, r] : [p, r, q]));
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      tri(0, 1 + i, 1 + next);
      for (let ring = 1; ring < rings; ring++) {
        const [inner, outer] = [1 + (ring - 1) * n, 1 + ring * n];
        tri(inner + i, outer + i, inner + next);
        tri(inner + next, outer + i, outer + next);
      }
    }
    return surface(position, uv, index, normal);
  }

  bead(
    face: ShellFace,
    line: Outline,
    radius: number,
    { sides = 6, closed = false, lift = 0 }: { sides?: number; closed?: boolean; lift?: number } = {}
  ): THREE.BufferGeometry {
    const spots = line.map(([a, b]) => ({ at: this.at(face, a, b, lift), out: this.normal(face, a, b) }));
    return sweep(spots, radius, sides, closed);
  }

  belt(y: number, radius: number, { sides = 6, curve = 3, lift = 0 } = {}): THREE.BufferGeometry {
    const { width, rear, front, round } = this.spec;
    const half = width / 2;
    const ends = tidy([...edgeCuts(-half, half, round[0], curve, true), 0]);
    const lengths = tidy([...edgeCuts(rear, front, round[2], curve, true), rear / 2, 0, front / 2]);
    const run = (face: ShellFace, cuts: readonly number[]) =>
      cuts.slice(1).map((a) => ({ at: this.at(face, a, y, lift), out: this.normal(face, a, y) }));
    const spots = [
      ...run('left', lengths),
      ...run('front', [...ends].reverse()),
      ...run('right', [...lengths].reverse()),
      ...run('rear', ends),
    ];
    return sweep(spots, radius, sides, true);
  }
}

export function sweep(
  spots: readonly { at: THREE.Vector3; out: THREE.Vector3 }[],
  radius: number,
  sides: number,
  closed = false
): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const n = spots.length;
  spots.forEach(({ at, out }, i) => {
    const before = spots[closed ? (i + n - 1) % n : Math.max(0, i - 1)].at;
    const after = spots[closed ? (i + 1) % n : Math.min(n - 1, i + 1)].at;
    const side = after.clone().sub(before).cross(out).normalize();
    const lift = side.clone().cross(after.clone().sub(before)).normalize();
    for (let k = 0; k < sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const away = side.clone().multiplyScalar(Math.cos(turn)).addScaledVector(lift, Math.sin(turn));
      normal.push(...away);
      position.push(...at.clone().addScaledVector(away, radius));
    }
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    for (let k = 0; k < sides; k++) {
      const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)];
      const [c, d] = [((i + 1) % n) * sides + k, ((i + 1) % n) * sides + ((k + 1) % sides)];
      index.push(a, c, b, b, c, d);
    }
  }
  return surface(position, new Array((position.length / 3) * 2).fill(0), index, normal);
}

export function surface(
  position: readonly number[],
  uv: readonly number[],
  index: number[],
  normal?: readonly number[]
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (normal) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

function smoothed(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.computeVertexNormals();
  const { position, normal } = geometry.attributes;
  const sums = new Map<string, THREE.Vector3>();
  const keys: string[] = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 2e4)).join();
    const own = new THREE.Vector3().fromBufferAttribute(normal, i);
    const sum = sums.get(key);
    if (sum) sum.add(own);
    else sums.set(key, own);
    keys.push(key);
  }
  for (const sum of sums.values()) sum.normalize();
  keys.forEach((key, i) => {
    const sum = sums.get(key);
    if (sum) normal.setXYZ(i, sum.x, sum.y, sum.z);
  });
  return geometry;
}

function clockwise(outline: Outline): boolean {
  let area = 0;
  outline.forEach(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length];
    area += a * d - c * b;
  });
  return area < 0;
}

export function rounded(corners: Outline, radius: number, curve = 3, step = 0.3): [number, number][] {
  const outline: [number, number][] = [];
  corners.forEach(([x, y], i) => {
    const toward = (j: number) => {
      const [a, b] = corners[(j + corners.length) % corners.length];
      const away = Math.hypot(a - x, b - y);
      const reach = Math.min(radius, away / 2) / away;
      return [x + (a - x) * reach, y + (b - y) * reach];
    };
    const [from, to] = [toward(i - 1), toward(i + 1)];
    for (let k = 0; k <= curve; k++) {
      const t = k / curve;
      const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      outline.push([p * from[0] + q * x + r * to[0], p * from[1] + q * y + r * to[1]]);
    }
  });
  return outline.flatMap(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length];
    const pieces = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / step));
    return Array.from({ length: pieces }, (_, k): [number, number] => [
      a + ((c - a) * k) / pieces,
      b + ((d - b) * k) / pieces,
    ]);
  });
}

export function rectangle(a0: number, b0: number, a1: number, b1: number): Outline {
  return [
    [a0, b0],
    [a1, b0],
    [a1, b1],
    [a0, b1],
  ];
}

export function every(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
}

interface WheelArch {
  z: number;
  y: number;
  radius: number;
}

export function wheelHem(arches: readonly WheelArch[], sill: number): (z: number) => number {
  return (z) => {
    for (const arch of arches) {
      const away = Math.abs(z - arch.z);
      if (away <= arch.radius) return arch.y + Math.sqrt(arch.radius ** 2 - away ** 2);
    }
    return sill;
  };
}

export function wheelCuts(arches: readonly WheelArch[], steps: number): number[] {
  return arches.flatMap(({ z, radius }) => [
    z - radius - 0.004,
    z + radius + 0.004,
    ...every(0, steps, 1).map((i) => z + radius * Math.cos((i / steps) * Math.PI) * 0.9999),
  ]);
}
