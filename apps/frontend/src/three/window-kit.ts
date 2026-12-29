import * as THREE from 'three';

export type Spot = readonly [x: number, y: number, z: number];
type Hue = readonly [r: number, g: number, b: number];
export type Shade = number | Hue;
type UvRect = readonly [u0: number, v0: number, u1: number, v1: number];

export const GROUND = {
  paint: 0,
  plaster: 1,
  paper: 2,
  boards: 3,
  wool: 4,
  wood: 5,
  cloth: 6,
  leather: 7,
  metal: 8,
  glow: 9,
  print: 10,
  skin: 11,
  leaf: 12,
  glass: 13,
  tiles: 14,
  screen: 15,
  squares: 16,
  mirror: 17,
  rug: 18,
  ceiling: 19,
  drape: 20,
  street: 21,
} as const;
export type Ground = keyof typeof GROUND;
/** Added to the ground of what has `shell`, so every ground has to stay below it. */
export const SHELL = 32;

export interface Look {
  ground?: Ground;
  gloss?: number;
  life?: number;
  shell?: boolean;
  turn?: Spot;
  marks?: (x: number, y: number, z: number) => Shade | undefined;
}

interface BoxLook extends Look {
  edge?: number;
  open?: boolean;
}

export interface Block {
  at: Spot;
  half: Spot;
  dense: number;
  hue: Hue;
}

export interface Lamp {
  at: Spot;
  hue: Hue;
  fall: number;
  flicker?: 'fire' | 'telly';
}

const UP: Spot = [0, 0, 0];
const FAR = 3.2;
/** The shader works out shadows only at corners, so walls and floors must be cut this small. */
const SHADED_EVERY = 0.24;
const known = new Map<number, Hue>();
const mixer = new THREE.Color();

function hueOf(shade: Shade): Hue {
  if (typeof shade !== 'number') return shade;
  let hue = known.get(shade);
  if (!hue) {
    const { r, g, b } = mixer.setHex(shade);
    hue = [r, g, b];
    known.set(shade, hue);
  }
  return hue;
}

export const dim = (shade: Shade, by: number): Hue => {
  const [r, g, b] = hueOf(shade);
  return [r * by, g * by, b * by];
};

const AXES = [0, 1, 2] as const;
const FACES = AXES.flatMap(
  (axis) =>
    [
      [axis, 1],
      [axis, -1],
    ] as const
);

/** Has to match the order in which `box` lists the corners of a face. */
const CORNER_OF = (face: number, a: number, b: number) => face * 4 + (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0);
const others = (axis: number) => [(axis + 1) % 3, (axis + 2) % 3] as const;

function vertexOf(face: number, signs: readonly number[]) {
  const [a, b] = others(FACES[face][0]);
  return CORNER_OF(face, signs[a], signs[b]);
}

const faceOf = (axis: number, sign: number) => axis * 2 + (sign > 0 ? 0 : 1);

function windings(): { flat: number[]; bevelled: number[] } {
  const flat: number[] = [];
  const quad = (into: number[], [p, q, r, s]: readonly number[], turned: boolean) =>
    turned ? into.push(p, r, q, p, s, r) : into.push(p, q, r, p, r, s);
  FACES.forEach(([, sign], face) => {
    const ring = [CORNER_OF(face, -1, -1), CORNER_OF(face, 1, -1), CORNER_OF(face, 1, 1), CORNER_OF(face, -1, 1)];
    quad(flat, ring, sign < 0);
  });
  const bevelled = [...flat];
  for (const along of AXES) {
    const [a, b] = others(along);
    for (const sa of [1, -1])
      for (const sb of [1, -1]) {
        const signs = (end: number) => {
          const made = [0, 0, 0];
          [made[along], made[a], made[b]] = [end, sa, sb];
          return made;
        };
        const [fa, fb] = [faceOf(a, sa), faceOf(b, sb)];
        const ring = [vertexOf(fa, signs(-1)), vertexOf(fa, signs(1)), vertexOf(fb, signs(1)), vertexOf(fb, signs(-1))];
        quad(bevelled, ring, sa * sb > 0);
      }
  }
  for (const x of [1, -1])
    for (const y of [1, -1])
      for (const z of [1, -1]) {
        const signs = [x, y, z];
        const [p, q, r] = [vertexOf(faceOf(0, x), signs), vertexOf(faceOf(1, y), signs), vertexOf(faceOf(2, z), signs)];
        if (x * y * z > 0) bevelled.push(p, q, r);
        else bevelled.push(p, r, q);
      }
  return { flat, bevelled };
}

const { flat: BOX, bevelled: BEVELLED } = windings();
const [UNDER, BEHIND] = [faceOf(1, -1), faceOf(2, -1)].map((face) => face * 6);
const OPEN = BOX.filter((_, i) => (i < UNDER || i >= UNDER + 6) && (i < BEHIND || i >= BEHIND + 6));
const RING = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

export class RoomKit {
  readonly blocks: Block[] = [];
  readonly lamps: Lamp[] = [];
  private readonly at: number[] = [];
  private readonly facing: number[] = [];
  private readonly hues: number[] = [];
  private readonly uvs: number[] = [];
  private readonly stuffs: number[] = [];
  private readonly index: number[] = [];
  /** Walls, floors and rugs go last in the index, so that what furniture hides is not shaded. */
  private readonly behind: number[] = [];
  private frame = new THREE.Matrix4();
  private readonly place = new THREE.Matrix4();
  private readonly point = new THREE.Vector3();
  private stuff: readonly [number, number, number] = [0, 0, 0];
  private hue: Hue = [1, 1, 1];
  private marks: Look['marks'];
  private flipped = false;
  private made = 0;
  private far = false;

  get triangles() {
    return (this.index.length + this.behind.length) / 3;
  }

  within(at: Spot, yaw: number, build: () => void, way: 1 | -1 = 1) {
    this.placed(this.spot(at, yaw, way), build);
  }

  placed(place: THREE.Matrix4, build: () => void) {
    const [outer, wasFar] = [this.frame, this.far];
    this.frame = place;
    this.far = place.elements[14] < -FAR;
    build();
    this.frame = outer;
    this.far = wasFar;
  }

  whereIs(at: Spot): Spot {
    const { x, y, z } = this.point.set(...at).applyMatrix4(this.frame);
    return [x, y, z];
  }

  spot(at: Spot, yaw: number, way: 1 | -1 = 1): THREE.Matrix4 {
    const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
    return place.premultiply(this.frame).multiply(new THREE.Matrix4().makeScale(way, 1, 1));
  }

  box(shade: Shade, at: Spot, [w, h, d]: Spot, { edge = 0.008, open = false, ...look }: BoxLook = {}) {
    this.start(shade, at, look);
    const half = [w / 2, h / 2, d / 2];
    const sharp = open || (this.far && edge < 0.014);
    const bevel = sharp ? 0 : Math.min(edge, Math.min(...half) * 0.8);
    const grain = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
    const base = this.count;
    FACES.forEach(([axis, sign]) => {
      const [a, b] = others(axis);
      const [u, v] = grain === b ? [b, a] : [a, b];
      const across = axis === grain ? 0.12 : 1;
      for (const [sa, sb] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const spot = [0, 0, 0];
        spot[axis] = sign * half[axis];
        spot[a] = sa * (half[a] - bevel);
        spot[b] = sb * (half[b] - bevel);
        const way = [0, 0, 0];
        way[axis] = sign;
        this.vertex(
          spot[0],
          spot[1] + half[1],
          spot[2],
          way[0],
          way[1],
          way[2],
          spot[u] * across + this.made * 1.37,
          spot[v] + this.made * 0.61
        );
      }
    });
    this.triangle(open ? OPEN : bevel > 0 ? BEVELLED : BOX, base);
    return this;
  }

  /** `across` × `up` has to point at the viewer, or the sheet faces away. */
  sheet(shade: Shade, origin: Spot, across: Spot, up: Spot, look: Look = {}, rect?: UvRect, top: Shade = shade) {
    this.start(shade, UP, look);
    const [ax, ay, az] = across;
    const [bx, by, bz] = up;
    const way = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const size = Math.hypot(...way) || 1;
    const [long, tall] = [Math.hypot(...across), Math.hypot(...up)];
    const [u0, v0, u1, v1] = this.readable(rect ?? [0, 0, long, tall]);
    const base = this.count;
    const [lower, upper] = [this.hue, hueOf(top)];
    const [columns, rows] = [long, tall].map((far) => (look.shell ? Math.ceil(far / SHADED_EVERY) : 1));
    const corners: number[] = [];
    for (let row = 0; row <= rows; row++) {
      const t = row / rows;
      this.hue = [0, 1, 2].map((i) => lower[i] + (upper[i] - lower[i]) * t) as unknown as Hue;
      for (let column = 0; column <= columns; column++) {
        const s = column / columns;
        this.vertex(
          origin[0] + ax * s + bx * t,
          origin[1] + ay * s + by * t,
          origin[2] + az * s + bz * t,
          way[0] / size,
          way[1] / size,
          way[2] / size,
          u0 + (u1 - u0) * s,
          v0 + (v1 - v0) * t
        );
        if (row === rows || column === columns) continue;
        const [a, b] = [row * (columns + 1) + column, (row + 1) * (columns + 1) + column];
        corners.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
    this.triangle(corners, base, look.shell ? this.behind : this.index);
    return this;
  }

  lathe(shade: Shade, at: Spot, profile: readonly (readonly [r: number, y: number])[], look: Look = {}, sides = 10) {
    return this.loft(
      shade,
      at,
      profile.map(([r, y]) => [r * 2, r * 2, y]),
      look,
      sides
    );
  }

  loft(
    shade: Shade,
    at: Spot,
    rings: readonly (readonly [w: number, d: number, y: number, z?: number])[],
    look: Look = {},
    asked = 10
  ) {
    this.start(shade, at, look);
    const base = this.count;
    const sides = this.sides(asked);
    const ring = sides + 1;
    rings.forEach(([w, d, y, z = 0], i) => {
      const [w0, d0, y0] = rings[Math.max(0, i - 1)];
      const [w1, d1, y1] = rings[Math.min(rings.length - 1, i + 1)];
      const [grown, risen] = [(w1 + d1 - w0 - d0) / 4, y1 - y0];
      const long = Math.hypot(grown, risen) || 1;
      const [out, up] = [risen / long, -grown / long];
      const [wide, deep] = [Math.max(w, 1e-4), Math.max(d, 1e-4)];
      const even = Math.min(wide, deep);
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        const [nx, nz] = [(s * even) / wide, (c * even) / deep];
        const size = Math.hypot(nx, nz) || 1;
        this.vertex(
          (s * w) / 2,
          y,
          z + (c * d) / 2,
          (nx / size) * out,
          up,
          (nz / size) * out,
          y + this.made * 0.7,
          (angle * (w + d)) / 4 + this.made * 0.3
        );
      }
    });
    const corners: number[] = [];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < sides; k++) {
        const [a, b] = [i * ring + k, i * ring + k + 1];
        if (rings[i][0] > 0) corners.push(a, b, b + ring);
        if (rings[i + 1][0] > 0) corners.push(a, b + ring, a + ring);
      }
    }
    this.triangle(corners, base);
    return this;
  }

  post(shade: Shade, at: Spot, radius: number, tall: number, look: Look = {}, sides = 8, top = radius) {
    const [bevel, cap] = [Math.min(0.006, radius * 0.3), Math.min(0.006, top * 0.3)];
    return this.lathe(
      shade,
      at,
      [
        [radius - bevel, 0],
        [radius, bevel],
        [top, tall - cap],
        [top - cap, tall],
        [0, tall],
      ],
      look,
      sides
    );
  }

  rod(shade: Shade, from: Spot, to: Spot, radius: number, look: Look = {}, asked = 6) {
    const sides = this.sides(asked);
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const long = Math.hypot(dx, dy, dz) || 1e-4;
    const turn: Spot = [Math.acos(dy / long), Math.atan2(dx, dz), 0];
    this.start(shade, from, { ...look, turn }, 'YXZ');
    const base = this.count;
    for (const y of [0, long])
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        this.vertex(s * radius, y, c * radius, s, 0, c, y + this.made * 0.7, angle * radius + this.made * 0.3);
      }
    const corners: number[] = [];
    for (let k = 0; k < sides; k++) corners.push(k, k + 1, k + 2 + sides, k, k + 2 + sides, k + 1 + sides);
    this.triangle(corners, base);
    return this;
  }

  soft(shade: Shade, at: Spot, [w, h, d]: Spot, round = 0.35, look: Look = {}, around = 12, high = 6) {
    this.start(shade, at, look);
    const [sides, rings] = [this.sides(around), this.far ? Math.max(3, Math.round(high * 0.65)) : high];
    const base = this.count;
    const power = (value: number) => Math.sign(value) * Math.abs(value) ** round;
    const steep = 2 - round;
    const lean = (value: number) => Math.sign(value) * Math.abs(value) ** steep;
    for (let i = 0; i <= rings; i++) {
      const up = -Math.PI / 2 + (i / rings) * Math.PI;
      const [sin, cos] = [Math.sin(up), Math.cos(up)];
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        const x = (w / 2) * power(cos) * power(s);
        const y = (h / 2) * power(sin);
        const z = (d / 2) * power(cos) * power(c);
        const [nx, ny, nz] = [(lean(cos) * lean(s)) / w, lean(sin) / h, (lean(cos) * lean(c)) / d];
        const size = Math.hypot(nx, ny, nz) || 1;
        this.vertex(x, y + h / 2, z, nx / size, ny / size, nz / size, x + z + this.made, y + z * 0.4 + this.made * 0.6);
      }
    }
    const ring = sides + 1;
    const corners: number[] = [];
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < sides; k++) {
        const [a, b] = [i * ring + k, i * ring + k + 1];
        if (i > 0) corners.push(a, b, b + ring);
        if (i < rings - 1) corners.push(a, b + ring, a + ring);
      }
    this.triangle(corners, base);
    return this;
  }

  drape(
    shade: Shade,
    [x0, x1]: readonly [number, number],
    [bottom, top]: readonly [number, number],
    z: number,
    deep = 0.035
  ) {
    this.start(shade, UP, { ground: 'drape', gloss: 0 });
    const folds = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.085));
    const columns = folds * 4;
    const rows = [0, 0.5, 0.94, 1];
    for (const side of [1, -1]) {
      const base = this.count;
      for (const t of rows) {
        const gathered = t > 0.9 ? 0.55 : 1;
        for (let k = 0; k <= columns; k++) {
          const s = k / columns;
          const wave = s * folds * Math.PI * 2 + Math.sin(s * 9 + t * 2) * 0.5;
          const x = x0 + (x1 - x0) * s;
          const slope = (Math.cos(wave) * folds * Math.PI * 2 * deep * gathered) / Math.max(0.01, Math.abs(x1 - x0));
          const size = Math.hypot(slope, 1);
          const shadow = 0.82 + 0.18 * Math.sin(wave);
          const [r, g, b] = this.hue;
          this.hue = [r * shadow, g * shadow, b * shadow];
          const y = bottom + (top - bottom) * t;
          this.vertex(x, y, z + Math.sin(wave) * deep * gathered, (-slope / size) * side, 0, side / size, y, x);
          this.hue = [r, g, b];
        }
      }
      const corners: number[] = [];
      const ring = columns + 1;
      for (let i = 0; i < rows.length - 1; i++)
        for (let k = 0; k < columns; k++) {
          const [a, b] = [i * ring + k, i * ring + k + 1];
          if (side > 0) corners.push(a, b, b + ring, a, b + ring, a + ring);
          else corners.push(a, b + ring, b, a, a + ring, b + ring);
        }
      this.triangle(corners, base);
    }
    return this;
  }

  leaf(shade: Shade, from: Spot, to: Spot, wide: number, sag = 0.12, life = 0) {
    this.start(shade, UP, { ground: 'leaf', gloss: 0.3, life });
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const long = Math.hypot(dx, dy, dz) || 1e-4;
    const flat = Math.hypot(dx, dz);
    const [ox, oz] = flat > 1e-3 ? [-dz / flat, dx / flat] : [1, 0];
    const [nx, ny, nz] = [(-dy * oz) / long, (dx * oz - dz * ox) / long, (dy * ox) / long];
    const turned = ny < 0 ? -1 : 1;
    const hue = this.hue;
    for (const side of [1, -1]) {
      const base = this.count;
      for (const [t, share] of [
        [0, 0.12],
        [0.45, 1],
        [1, 0.06],
      ]) {
        const lift = Math.sin(t * Math.PI) * sag * long;
        for (const edge of [-1, 1]) {
          const reach = (wide / 2) * share * edge;
          this.hue = edge > 0 ? hue : [hue[0] * 0.82, hue[1] * 0.86, hue[2] * 0.82];
          this.vertex(
            from[0] + dx * t + ox * reach,
            from[1] + dy * t + lift,
            from[2] + dz * t + oz * reach,
            nx * turned * side,
            ny * turned * side,
            nz * turned * side,
            t * long,
            reach
          );
        }
      }
      const ring = [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4];
      const inward = side * turned > 0 ? ring : ring.map((_, i) => ring[i - (i % 3) + 2 - (i % 3)]);
      this.triangle(inward, base);
    }
    return this;
  }

  panel(shade: Shade, [x, y, z]: Spot, [w, h]: readonly [number, number], out = 0.012, slope = 0.012, look: Look = {}) {
    this.start(shade, [x, y, z], look);
    const base = this.count;
    const [hw, hh] = [w / 2, h / 2];
    const [iw, ih] = [hw - slope, hh - slope];
    const upright = h > w;
    const spot = (px: number, py: number, pz: number, nx: number, ny: number, nz: number) =>
      this.vertex(
        px,
        py,
        pz,
        nx,
        ny,
        nz,
        (upright ? py : px) + this.made * 1.37,
        (upright ? px : py) + this.made * 0.61
      );
    const corners: number[] = [0, 1, 2, 0, 2, 3];
    for (const [sx, sy] of RING) spot(sx * iw, sy * ih, out, 0, 0, 1);
    const long = Math.hypot(out, slope);
    RING.forEach(([sx, sy], i) => {
      const [tx, ty] = RING[(i + 1) % 4];
      const [ox, oy] = [(sx + tx) / 2, (sy + ty) / 2];
      const from = 4 + i * 4;
      const lean = [(ox * out) / long, (oy * out) / long, slope / long] as const;
      spot(sx * hw, sy * hh, 0, ...lean);
      spot(tx * hw, ty * hh, 0, ...lean);
      spot(tx * iw, ty * ih, out, ...lean);
      spot(sx * iw, sy * ih, out, ...lean);
      corners.push(from, from + 1, from + 2, from, from + 2, from + 3);
    });
    this.triangle(corners, base);
    return this;
  }

  border(shade: Shade, at: Spot, [w, h]: readonly [number, number], wide: number, out: number, look: Look = {}) {
    this.start(shade, at, look);
    const base = this.count;
    const corners: number[] = [];
    const steps = [
      [0, 0],
      [0, out],
      [wide * 0.55, out * 0.82],
      [wide, out * 0.35],
    ] as const;
    RING.forEach(([sx, sy], i) => {
      const [tx, ty] = RING[(i + 1) % 4];
      const [ox, oy] = [(sx + tx) / 2, (sy + ty) / 2];
      const along = i % 2 ? h : w;
      steps.slice(1).forEach(([inset, high], k) => {
        const [low, was] = steps[k];
        const from = this.count - base;
        const [run, rise] = [inset - low, high - was];
        const long = Math.hypot(run, rise);
        const way = [(ox * rise) / long, (oy * rise) / long, run / long] as const;
        const lean = k === 0 ? ([ox, oy, 0] as const) : way;
        const spot = (cx: number, cy: number, off: number, z: number, u: number) =>
          this.vertex(cx * (w / 2 - off), cy * (h / 2 - off), z, ...lean, u + this.made, off + this.made * 0.3 + i);
        spot(sx, sy, low, was, 0);
        spot(tx, ty, low, was, along);
        spot(tx, ty, inset, high, along);
        spot(sx, sy, inset, high, 0);
        corners.push(from, from + 1, from + 2, from, from + 2, from + 3);
      });
    });
    this.triangle(corners, base);
    return this;
  }

  /** `profile` must go from the top down, or the moulding faces the wall. */
  run(shade: Shade, at: Spot, long: number, profile: readonly (readonly [out: number, y: number])[], look: Look = {}) {
    this.start(shade, at, look);
    const base = this.count;
    const corners: number[] = [];
    for (let i = 1; i < profile.length; i++) {
      const [[z0, y0], [z1, y1]] = [profile[i - 1], profile[i]];
      const size = Math.hypot(z1 - z0, y1 - y0) || 1;
      const [ny, nz] = [(z1 - z0) / size, (y0 - y1) / size];
      const from = this.count - base;
      this.vertex(0, y1, z1, 0, ny, nz, 0, y1 + z1);
      this.vertex(long, y1, z1, 0, ny, nz, long, y1 + z1);
      this.vertex(long, y0, z0, 0, ny, nz, long, y0 + z0);
      this.vertex(0, y0, z0, 0, ny, nz, 0, y0 + z0);
      corners.push(from, from + 1, from + 2, from, from + 2, from + 3);
    }
    this.triangle(corners, base);
    return this;
  }

  disc(shade: Shade, at: Spot, radius: number, look: Look = {}, rect?: UvRect, asked = 16) {
    this.start(shade, at, look);
    const sides = this.sides(asked);
    const base = this.count;
    const [u0, v0, u1, v1] = this.readable(rect ?? [0, 0, radius * 2, radius * 2]);
    const spot = (x: number, y: number) =>
      this.vertex(x * radius, y * radius, 0, 0, 0, 1, u0 + (u1 - u0) * (0.5 + x / 2), v0 + (v1 - v0) * (0.5 + y / 2));
    spot(0, 0);
    const corners: number[] = [];
    for (let i = 0; i < sides; i++) {
      spot(Math.cos((i / sides) * Math.PI * 2), Math.sin((i / sides) * Math.PI * 2));
      corners.push(0, i + 1, ((i + 1) % sides) + 1);
    }
    this.triangle(corners, base);
    return this;
  }

  mesh(source: THREE.BufferGeometry, look: Look = {}, rooted = 0) {
    this.start(0xffffff, UP, look);
    const { position, normal, color, uv } = source.attributes;
    const base = this.count;
    const { life = 0 } = look;
    const [who, sway] = [Math.floor(life), life % 1];
    for (let i = 0; i < position.count; i++) {
      this.hue = color ? [color.getX(i), color.getY(i), color.getZ(i)] : [1, 1, 1];
      if (life > 0) {
        const share = THREE.MathUtils.clamp(position.getY(i) - rooted, 0, 1);
        this.stuff = [this.stuff[0], this.stuff[1], who + sway * share];
      }
      this.vertex(
        position.getX(i),
        position.getY(i),
        position.getZ(i),
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        uv?.getX(i) ?? position.getX(i) + position.getZ(i),
        uv?.getY(i) ?? position.getY(i)
      );
    }
    const { index } = source;
    const corners = index ? Array.from(index.array) : Array.from({ length: position.count }, (_, i) => i);
    this.triangle(corners, base);
    return this;
  }

  block([x, y, z]: Spot, [w, h, d]: Spot, dense = 6, shade: Shade = 0x6a4a34) {
    const reach = [0, 0, 0];
    const { elements } = this.frame;
    for (let row = 0; row < 3; row++)
      reach[row] =
        (Math.abs(elements[row]) * w + Math.abs(elements[row + 4]) * h + Math.abs(elements[row + 8]) * d) / 2;
    const { x: ax, y: ay, z: az } = this.point.set(x, y + h / 2, z).applyMatrix4(this.frame);
    this.blocks.push({ at: [ax, ay, az], half: [reach[0], reach[1], reach[2]], dense, hue: hueOf(shade) });
    return this;
  }

  lamp([x, y, z]: Spot, shade: Shade, power: number, fall: number, flicker?: Lamp['flicker']) {
    const { x: ax, y: ay, z: az } = this.point.set(x, y, z).applyMatrix4(this.frame);
    this.lamps.push({ at: [ax, ay, az], hue: dim(shade, power), fall, flicker });
    return this;
  }

  geometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const give = (name: string, values: number[], each: number) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, each));
    give('position', this.at, 3);
    give('normal', this.facing, 3);
    give('color', this.hues, 3);
    give('uv', this.uvs, 2);
    give('stuff', this.stuffs, 3);
    geometry.setIndex([...this.index, ...this.behind]);
    return geometry;
  }

  private sides(asked: number) {
    return this.far ? Math.min(asked, Math.max(6, 2 * Math.round(asked * 0.32))) : asked;
  }

  private get count() {
    return this.at.length / 3;
  }

  private readable([u0, v0, u1, v1]: UvRect): UvRect {
    return this.flipped ? [u1, v0, u0, v1] : [u0, v0, u1, v1];
  }

  private start(shade: Shade, at: Spot, look: Look, order: THREE.EulerOrder = 'XYZ') {
    const { ground = 'paint', gloss = 0.15, life = 0, shell = false, turn, marks } = look;
    this.made = (this.made + 1) % 97;
    this.marks = marks;
    this.hue = hueOf(shade);
    this.stuff = [GROUND[ground] + (shell ? SHELL : 0), gloss, life];
    if (turn) this.place.makeRotationFromEuler(new THREE.Euler(turn[0], turn[1], turn[2], order));
    else this.place.identity();
    this.place.setPosition(at[0], at[1], at[2]).premultiply(this.frame);
    this.flipped = this.place.determinant() < 0;
  }

  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    const e = this.place.elements;
    this.at.push(
      e[0] * x + e[4] * y + e[8] * z + e[12],
      e[1] * x + e[5] * y + e[9] * z + e[13],
      e[2] * x + e[6] * y + e[10] * z + e[14]
    );
    this.facing.push(
      e[0] * nx + e[4] * ny + e[8] * nz,
      e[1] * nx + e[5] * ny + e[9] * nz,
      e[2] * nx + e[6] * ny + e[10] * nz
    );
    const marked = this.marks?.(x, y, z);
    this.hues.push(...(marked === undefined ? this.hue : hueOf(marked)));
    this.uvs.push(u, v);
    this.stuffs.push(this.stuff[0], this.stuff[1], this.stuff[2]);
  }

  private triangle(corners: readonly number[], base: number, into = this.index) {
    const [second, third] = this.flipped ? [2, 1] : [1, 2];
    for (let i = 0; i < corners.length; i += 3)
      into.push(base + corners[i], base + corners[i + second], base + corners[i + third]);
  }
}
