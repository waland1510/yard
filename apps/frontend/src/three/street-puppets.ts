import * as THREE from 'three';
import { skipContactShadows } from './mesh-flags';
import { contactMaterial, SHAPES, type Shape } from './street-puppet-shapes';

export type Look = 'cloth' | 'thin' | 'glow' | 'shade';

interface Pool {
  shape: Shape;
  look: Look;
  shadow: boolean;
  colours: THREE.Color[];
  matrices: Float32Array;
  meshes: THREE.InstancedMesh[];
}

export interface Piece {
  pool: Pool;
  index: number;
}

export type Vec = readonly [number, number, number];

const CASTS: ReadonlySet<Shape> = new Set(['coat', 'jacket', 'dress', 'canopy', 'head', 'limb', 'brim', 'bowler']);
const DRY_CASTS: ReadonlySet<Shape> = new Set(['head', 'limb', 'brim', 'bowler']);
const MIRRORED: ReadonlySet<Shape> = new Set(['coat', 'jacket', 'dress', 'limb', 'canopy']);

export class Puppets {
  private readonly pools = new Map<string, Pool>();
  private readonly materials: THREE.Material[] = [];
  private ox = 0;
  private oy = 0;
  private oz = 0;
  private sin = 0;
  private cos = 1;
  private yaw = 0;
  private scale = 1;

  piece(shape: Shape, colour: THREE.ColorRepresentation, look: Look = 'cloth'): Piece {
    const key = `${shape}-${look}`;
    let pool = this.pools.get(key);
    if (!pool) {
      const shadow = look !== 'glow' && look !== 'shade' && CASTS.has(shape);
      pool = { shape, look, shadow, colours: [], matrices: new Float32Array(0), meshes: [] };
      this.pools.set(key, pool);
    }
    pool.colours.push(new THREE.Color(colour));
    return { pool, index: pool.colours.length - 1 };
  }

  raise(group: THREE.Group, mirrored: boolean) {
    const looks: Record<Look, THREE.Material> = {
      cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
      thin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      shade: contactMaterial(),
    };
    this.materials.push(...Object.values(looks));
    const below = new THREE.Group();
    below.scale.y = -1;
    for (const pool of this.pools.values()) {
      const geometry = SHAPES[pool.shape]();
      const count = pool.colours.length;
      const mesh = new THREE.InstancedMesh(geometry, looks[pool.look], count);
      pool.colours.forEach((colour, i) => mesh.setColorAt(i, colour));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = `life-${pool.shape}`;
      mesh.castShadow = pool.shadow && !(mirrored && DRY_CASTS.has(pool.shape));
      mesh.receiveShadow = pool.look === 'cloth' || pool.look === 'thin';
      mesh.frustumCulled = false;
      if (pool.look === 'shade') mesh.renderOrder = 1;
      skipContactShadows(mesh);
      pool.matrices = mesh.instanceMatrix.array as Float32Array;
      pool.matrices.fill(0);
      pool.meshes.push(mesh);
      group.add(mesh);
      if (!mirrored || !MIRRORED.has(pool.shape) || pool.look === 'shade') continue;
      const image = new THREE.InstancedMesh(geometry, looks[pool.look], count);
      image.instanceMatrix = mesh.instanceMatrix;
      image.instanceColor = mesh.instanceColor;
      image.name = `life-reflected-${pool.shape}`;
      image.frustumCulled = false;
      skipContactShadows(image);
      pool.meshes.push(image);
      below.add(image);
    }
    if (below.children.length > 0) group.add(below);
  }

  frame(x: number, y: number, z: number, yaw: number, scale = 1) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.yaw = yaw;
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
    this.scale = scale;
  }

  hide({ pool, index }: Piece) {
    pool.matrices.fill(0, index * 16, index * 16 + 15);
  }

  put(piece: Piece, x: number, y: number, z: number, size: number | Vec = 1, pitch = 0, turn = 0, roll = 0) {
    const { matrices } = piece.pool;
    const at = piece.index * 16;
    const s = this.scale;
    const [w, h, d] = typeof size === 'number' ? [size, size, size] : size;
    const yaw = this.yaw + turn;
    const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
    const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
    const [sr, cr] = [Math.sin(roll), Math.cos(roll)];
    matrices[at] = (cy * cr + sy * sp * sr) * w * s;
    matrices[at + 1] = cp * sr * w * s;
    matrices[at + 2] = (-sy * cr + cy * sp * sr) * w * s;
    matrices[at + 4] = (-cy * sr + sy * sp * cr) * h * s;
    matrices[at + 5] = cp * cr * h * s;
    matrices[at + 6] = (sy * sr + cy * sp * cr) * h * s;
    matrices[at + 8] = sy * cp * d * s;
    matrices[at + 9] = -sp * d * s;
    matrices[at + 10] = cy * cp * d * s;
    this.moveTo(matrices, at, x, y, z);
  }

  rod(piece: Piece, a: Vec, b: Vec, r: number, depth = r) {
    const { matrices } = piece.pool;
    const at = piece.index * 16;
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const length = Math.hypot(dx, dy, dz) || 1e-4;
    const [ux, uy, uz] = [dx / length, dy / length, dz / length];
    let [sx, sy, sz] = [1 - ux * ux, -ux * uy, -ux * uz];
    let long = Math.hypot(sx, sy, sz);
    if (long < 0.05) {
      [sx, sy, sz] = [-uz * ux, -uz * uy, 1 - uz * uz];
      long = Math.hypot(sx, sy, sz);
    }
    sx /= long;
    sy /= long;
    sz /= long;
    const [fx, fy, fz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
    const s = this.scale;
    this.column(matrices, at, sx, sy, sz, r * s);
    this.column(matrices, at + 4, ux, uy, uz, length * s);
    this.column(matrices, at + 8, fx, fy, fz, depth * s);
    this.moveTo(matrices, at, a[0], a[1], a[2]);
  }

  private column(m: Float32Array, at: number, x: number, y: number, z: number, by: number) {
    m[at] = (x * this.cos + z * this.sin) * by;
    m[at + 1] = y * by;
    m[at + 2] = (z * this.cos - x * this.sin) * by;
  }

  private moveTo(m: Float32Array, at: number, x: number, y: number, z: number) {
    const s = this.scale;
    m[at + 12] = this.ox + (x * this.cos + z * this.sin) * s;
    m[at + 13] = this.oy + y * s;
    m[at + 14] = this.oz + (z * this.cos - x * this.sin) * s;
    m[at + 15] = 1;
  }

  commit() {
    for (const { meshes } of this.pools.values()) meshes[0].instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const { meshes } of this.pools.values()) {
      meshes[0].geometry.dispose();
      for (const mesh of meshes) mesh.dispose();
    }
    for (const material of this.materials) material.dispose();
  }
}

export function bend(a: Vec, b: Vec, upper: number, lower: number, pole: Vec): [number, number, number] {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const reach = Math.max(1e-4, Math.hypot(dx, dy, dz));
  const span = Math.min(reach, upper + lower - 1e-3);
  const along = (upper * upper - lower * lower + span * span) / (2 * span);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const [ux, uy, uz] = [dx / reach, dy / reach, dz / reach];
  const lean = pole[0] * ux + pole[1] * uy + pole[2] * uz;
  const [px, py, pz] = [pole[0] - ux * lean, pole[1] - uy * lean, pole[2] - uz * lean];
  const size = Math.hypot(px, py, pz) || 1;
  return [
    a[0] + ux * along + (px / size) * out,
    a[1] + uy * along + (py / size) * out,
    a[2] + uz * along + (pz / size) * out,
  ];
}
