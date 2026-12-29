import * as THREE from 'three';
import { HALF_A_PIXEL } from './cord';
import type { Cut } from './figure-bodies';
import { hairMaterial, skinMaterial, type Weave } from './figure-cloth';
import { across, type Bearing, bearing, LEFT, type Vec } from './figure-maths';
import type { Grain } from './figure-sculpt';
import { underRoof } from './ground-cover';
import { atOnce, type Steps } from './in-turns';
import { markRestless } from './mesh-flags';
import { CloseUps, COPIES } from './street-close-ups';
import { type Body, Figures } from './street-figures';
import { Oddments } from './street-oddments';
import { contactMaterial, SHAPES, type Shape } from './street-puppet-shapes';
import { gather, Throng } from './throng';

export type Look = 'cloth' | 'skin' | 'hair' | 'thin' | 'gloss' | 'metal' | 'glow' | 'shade';

export interface Prop {
  name: string;
  model: (grain: Grain) => THREE.BufferGeometry;
}

interface Pool {
  shape: string;
  model: Prop['model'];
  look: Look;
  colours: THREE.Color[];
  matrices: Float32Array;
  mesh: THREE.InstancedMesh | null;
}

export interface Piece {
  pool: Pool;
  index: number;
}

const CASTS: ReadonlySet<string> = new Set<Shape>(['canopy', 'head', 'brim', 'bowler', 'suitcase']);
const BODY = { wide: 0.24, tall: 1.75 };
const COMMON: ReadonlySet<string> = new Set<Shape>(['head', 'shade', 'pigeon', 'wing', 'leaf']);
const SIMPLE: ReadonlySet<string> = new Set<Shape>(['shade', 'leaf', 'box', 'phone', 'limb', 'ball', 'pigeon', 'wing']);

interface Staging {
  /** In a mixed crowd, whatever has a name here keeps a batch of its own. */
  names?: Readonly<Record<string, string>>;
  mixed?: boolean;
  distant?: boolean;
  shadowless?: boolean;
}

export class Puppets {
  readonly figures = new Figures();
  readonly throng = new Throng();
  private readonly pools = new Map<string, Pool>();
  private readonly materials: THREE.Material[] = [];
  private oddments: Oddments | null = null;
  private closeUps: CloseUps | null = null;
  private plain = false;
  private ox = 0;
  private oy = 0;
  private oz = 0;
  private sin = 0;
  private cos = 1;
  private scale = 1;

  piece(thing: Shape | Prop, colour: THREE.ColorRepresentation, look: Look = 'cloth'): Piece {
    const { name: shape, model } = typeof thing === 'string' ? { name: thing, model: SHAPES[thing] } : thing;
    const key = `${shape}-${look}`;
    let pool = this.pools.get(key);
    if (!pool) {
      pool = { shape, model, look, colours: [], matrices: new Float32Array(0), mesh: null };
      this.pools.set(key, pool);
    }
    pool.colours.push(new THREE.Color(colour));
    return { pool, index: pool.colours.length - 1 };
  }

  body(cut: Cut, colours: readonly number[], weave?: Weave): Body {
    return this.figures.body(cut, colours, weave);
  }

  raise(group: THREE.Group, grain: Grain, staging?: Staging) {
    atOnce(this.raiseInTurns(group, grain, staging));
  }

  *raiseInTurns(
    group: THREE.Group,
    grain: Grain,
    { names = {}, mixed = false, distant = false, shadowless = false }: Staging = {}
  ): Steps<void> {
    this.plain = grain !== 'near';
    gather(group, this.throng);
    const closeUps = distant && !this.plain ? new CloseUps(group) : null;
    this.closeUps = closeUps;
    const shown = distant ? 'far' : grain;
    const name = (shape: string) => names[shape] ?? `life-${shape}`;
    const before = group.children.length;
    yield* this.figures.raise(group, shown, { fine: !this.plain, casts: !shadowless, name, closeUps });
    const people = group.children.slice(before);
    const looks = this.looks(grain);
    const loose = [...this.pools.values()].filter(({ shape }) => mixed && !COMMON.has(shape) && !(shape in names));
    if (loose.length > 0) this.gather(group, shown, loose, !shadowless);
    yield;
    const drawn = ({ shape, model, look }: Pool, how: Grain, room: number) => {
      const mesh = new THREE.InstancedMesh(model(how), looks[look], room);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = name(shape);
      mesh.castShadow = !shadowless && CASTS.has(shape) && (shape !== 'head' || !distant);
      mesh.receiveShadow = look !== 'glow' && look !== 'shade';
      mesh.frustumCulled = false;
      if (look === 'shade') mesh.renderOrder = 1;
      return mesh;
    };
    for (const pool of this.pools.values()) {
      if (!loose.includes(pool)) {
        const mesh = drawn(pool, shown, pool.colours.length);
        pool.colours.forEach((colour, i) => mesh.setColorAt(i, colour));
        pool.matrices = mesh.instanceMatrix.array as Float32Array;
        pool.matrices.fill(0);
        pool.mesh = mesh;
        group.add(mesh);
        yield;
      }
      if (!closeUps || SIMPLE.has(pool.shape)) continue;
      const coarse = pool.matrices;
      pool.matrices = new Float32Array(coarse.length);
      closeUps.watch({
        matrices: pool.matrices,
        shown: coarse,
        fine: () => drawn(pool, 'near', COPIES),
        dress: (copies, slot, index) => {
          copies.setColorAt(slot, pool.colours[index]);
          if (copies.instanceColor) copies.instanceColor.needsUpdate = true;
        },
      });
    }
    this.throng.bodies = people.length > 0 ? people : group.children.slice(before);
  }

  private looks(grain: Grain): Record<Look, THREE.Material> {
    const looks = {
      cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
      skin: skinMaterial(),
      hair: hairMaterial(grain === 'near'),
      thin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
      gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      shade: contactMaterial(),
    };
    for (const material of Object.values(looks)) underRoof(material).userData.surface = 'none';
    this.materials.push(...Object.values(looks));
    return looks;
  }

  private gather(group: THREE.Group, grain: Grain, pools: readonly Pool[], casts: boolean) {
    const looks = this.looks(grain);
    const oddments = new Oddments(
      pools.map(({ model, look, colours }) => ({ geometry: model(grain), material: looks[look], colours }))
    );
    pools.forEach((pool, i) => {
      pool.matrices = oddments.matrices[i];
    });
    const solid: readonly unknown[] = [looks.cloth, looks.thin, looks.gloss, looks.metal];
    for (const mesh of oddments.meshes) {
      mesh.castShadow = casts && solid.includes(mesh.material);
      mesh.receiveShadow = mesh.material !== looks.glow;
      markRestless(mesh);
      group.add(mesh);
    }
    this.oddments = oddments;
  }

  frame(x: number, y: number, z: number, yaw: number, scale = 1) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
    this.scale = scale;
  }

  hide({ pool, index }: Piece) {
    pool.matrices.fill(0, index * 16, index * 16 + 15);
  }

  /** Call `frame` first: the body and its bones are placed in that frame. */
  stand(body: Body, wide = BODY.wide, tall = BODY.tall) {
    this.figures.root(body, this.ox, this.oy, this.oz, this.sin, this.cos, this.scale);
    this.block(wide, tall);
  }

  block(wide: number, tall: number) {
    this.throng.stands(this.ox, this.oy, this.oz, wide * this.scale, tall * this.scale);
  }

  put(piece: Piece, x: number, y: number, z: number, size: number | Vec = 1, pitch = 0, turn = 0, roll = 0) {
    const [w, h, d] = typeof size === 'number' ? [size, size, size] : size;
    const [left, up, front] = bearing(pitch, turn, roll);
    this.set(piece, x, y, z, left, up, front, w, h, d);
  }

  fix(piece: Piece, [x, y, z]: Vec, [left, up, front]: Bearing, size: number | Vec = 1) {
    const [w, h, d] = typeof size === 'number' ? [size, size, size] : size;
    this.set(piece, x, y, z, left, up, front, w, h, d);
  }

  rod(piece: Piece, a: Vec, b: Vec, r: number, depth = r) {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const length = Math.hypot(dx, dy, dz) || 1e-4;
    const up: Vec = [dx / length, dy / length, dz / length];
    const [left, front] = across(up, LEFT);
    this.set(piece, a[0], a[1], a[2], left, up, front, r, length, depth);
  }

  /** For what is thinner than a pixel, which the plain tier would break into dashes: see `cord`. */
  line(piece: Piece, a: Vec, b: Vec, r: number) {
    this.rod(piece, a, b, this.plain ? Math.max(r, Math.hypot(this.ox, this.oz) * HALF_A_PIXEL) : r);
  }

  private set(
    { pool: { matrices }, index }: Piece,
    x: number,
    y: number,
    z: number,
    left: Vec,
    up: Vec,
    front: Vec,
    w: number,
    h: number,
    d: number
  ) {
    const at = index * 16;
    const s = this.scale;
    this.column(matrices, at, left, w * s);
    this.column(matrices, at + 4, up, h * s);
    this.column(matrices, at + 8, front, d * s);
    matrices[at + 12] = this.ox + (x * this.cos + z * this.sin) * s;
    matrices[at + 13] = this.oy + y * s;
    matrices[at + 14] = this.oz + (z * this.cos - x * this.sin) * s;
    matrices[at + 15] = 1;
  }

  private column(m: Float32Array, at: number, [x, y, z]: Vec, by: number) {
    m[at] = (x * this.cos + z * this.sin) * by;
    m[at + 1] = y * by;
    m[at + 2] = (z * this.cos - x * this.sin) * by;
  }

  commit() {
    this.closeUps?.show(this.throng.stranger);
    this.figures.commit();
    this.oddments?.commit();
    this.throng.settle();
    for (const { mesh } of this.pools.values()) if (mesh) mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.figures.dispose();
    this.closeUps?.dispose();
    this.oddments?.dispose();
    for (const { mesh } of this.pools.values()) {
      mesh?.geometry.dispose();
      mesh?.dispose();
    }
    for (const material of this.materials) material.dispose();
  }
}
