import * as THREE from 'three';

export type Grain = 'near' | 'far';

export type Tone = number | readonly [number, number, number];
export type Spot = readonly [number, number, number];
export type Pulls = readonly (readonly [bone: number, weight: number])[];

export interface Hold {
  pulls?: Pulls;
  /** The middle of the limb at this height: a bent joint stays as thick round it. */
  core?: readonly [x: number, z: number];
}

interface Dab extends Hold {
  x: number;
  y: number;
  z: number;
  tone?: Tone;
  dye?: number;
}

export const smooth = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const hill = (x: number, middle: number, width: number) => Math.exp(-(((x - middle) / width) ** 2));

export const blend = (a: Tone, b: Tone, k: number): Tone => {
  const [p, q] = [a, b].map((tone) => (typeof tone === 'number' ? [tone, tone, tone] : tone));
  return [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)];
};

export type Station = readonly [y: number, half: number, front: number, back: number];

export function station(profile: readonly Station[], y: number): Station {
  const last = profile.length - 1;
  if (y <= profile[0][0]) return profile[0];
  if (y >= profile[last][0]) return profile[last];
  const i = profile.findIndex(([top]) => top > y) - 1;
  const [a, b] = [profile[i], profile[i + 1]];
  const [before, after] = [profile[Math.max(0, i - 1)], profile[Math.min(last, i + 2)]];
  const span = b[0] - a[0];
  const k = (y - a[0]) / span;
  const curve = (n: 1 | 2 | 3) => {
    const from = ((b[n] - before[n]) / (b[0] - before[0])) * span;
    const to = ((after[n] - a[n]) / (after[0] - a[0])) * span;
    const [k2, k3] = [k * k, k * k * k];
    return (2 * k3 - 3 * k2 + 1) * a[n] + (k3 - 2 * k2 + k) * from + (3 * k2 - 2 * k3) * b[n] + (k3 - k2) * to;
  };
  return [y, curve(1), curve(2), curve(3)];
}

/** The angle runs from the front (0) to the figure's left (a quarter turn). */
export function around([, half, front, back]: Station, angle: number, square = 0.86): [x: number, z: number] {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return [half * Math.sign(s) * Math.abs(s) ** square, (c > 0 ? front : -back) * Math.abs(c) ** square];
}

const byte = (share: number) => Math.round(share * 255);

export class Sculpt {
  private readonly places: number[] = [];
  private readonly tones: number[] = [];
  private readonly dyes: number[] = [];
  private readonly bones: number[] = [];
  private readonly weights: number[] = [];
  private readonly cores: number[] = [];
  private readonly faces: number[] = [];

  private dab({ x, y, z, tone = 1, dye = 0, pulls = [[0, 1]], core = [x, z] }: Dab) {
    this.places.push(x, y, z);
    this.cores.push(...core);
    if (typeof tone === 'number') this.tones.push(tone, tone, tone);
    else this.tones.push(...tone);
    this.dyes.push(dye);
    const strongest = [...pulls].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = strongest.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    for (let i = 0; i < 4; i++) {
      this.bones.push(strongest[i]?.[0] ?? 0);
      this.weights.push((strongest[i]?.[1] ?? 0) / total);
    }
    return this.dyes.length - 1;
  }

  /** An open sheet faces the viewer when its rows run up and its columns run to the figure's left. */
  sheet(rows: number, columns: number, at: (row: number, column: number) => Dab, closed = true) {
    const first = this.dyes.length;
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) this.dab(at(r, c));
    const faces: number[] = [];
    const { places } = this;
    const same = (i: number, j: number) =>
      Math.abs(places[i * 3] - places[j * 3]) +
        Math.abs(places[i * 3 + 1] - places[j * 3 + 1]) +
        Math.abs(places[i * 3 + 2] - places[j * 3 + 2]) <
      1e-6;
    const face = (a: number, b: number, c: number) => {
      if (!same(a, b) && !same(b, c) && !same(c, a)) faces.push(a, b, c);
    };
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < (closed ? columns : columns - 1); c++) {
        const next = (c + 1) % columns;
        const [a, b] = [first + r * columns + c, first + r * columns + next];
        face(a, b, b + columns);
        face(a, b + columns, a + columns);
      }
    }
    if (closed && this.inside(faces)) faces.reverse();
    for (const corner of faces) this.faces.push(corner);
    return this;
  }

  private inside(faces: readonly number[]) {
    let volume = 0;
    const p = this.places;
    const [ox, oy, oz] = [p[faces[0] * 3], p[faces[0] * 3 + 1], p[faces[0] * 3 + 2]];
    for (let i = 0; i < faces.length; i += 3) {
      const [a, b, c] = [faces[i] * 3, faces[i + 1] * 3, faces[i + 2] * 3];
      const [ax, ay, az] = [p[a] - ox, p[a + 1] - oy, p[a + 2] - oz];
      const [bx, by, bz] = [p[b] - ox, p[b + 1] - oy, p[b + 2] - oz];
      const [cx, cy, cz] = [p[c] - ox, p[c + 1] - oy, p[c + 2] - oz];
      volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    return volume < 0;
  }

  tube(
    rings: readonly { at: readonly [number, number, number]; rx: number; ry: number; tone?: Tone }[],
    columns: number,
    along: 'x' | 'y' | 'z' = 'y',
    rest: Pick<Dab, 'dye' | 'pulls'> = {}
  ) {
    return this.sheet(rings.length, columns, (r, c) => {
      const {
        at: [x, y, z],
        rx,
        ry,
        tone,
      } = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const [u, v] = [Math.sin(angle) * rx, Math.cos(angle) * ry];
      const spot =
        along === 'y'
          ? { x: x + u, y, z: z + v }
          : along === 'z'
            ? { x: x + u, y: y + v, z }
            : { x, y: y + v, z: z + u };
      return { ...spot, tone, ...rest };
    });
  }

  bar(a: Spot, b: Spot, from: number, to: number, columns: number, tone: Tone = 1) {
    const axis = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const side = new THREE.Vector3(1, 0, 0);
    if (Math.abs(axis.x) > 0.8) side.set(0, 0, 1);
    side.addScaledVector(axis, -side.dot(axis)).normalize();
    const other = new THREE.Vector3().crossVectors(axis, side);
    return this.sheet(2, columns, (r, c) => {
      const [end, wide] = r === 0 ? [a, from] : [b, to];
      const angle = (c / columns) * Math.PI * 2;
      const [u, v] = [Math.sin(angle) * wide, Math.cos(angle) * wide];
      return {
        x: end[0] + side.x * u + other.x * v,
        y: end[1] + side.y * u + other.y * v,
        z: end[2] + side.z * u + other.z * v,
        tone,
      };
    });
  }

  block(at: Spot, size: Spot, { top = 1, belly = 0.12, tone = 1 as Tone, foot = 0.55, sides = 12 } = {}) {
    const rows = [
      [0, 0.8, foot],
      [0.06, 1, 0.8],
      [0.5, 1 + belly, 1],
      [0.94, 1, 1.06],
      [1, 0.8, 1.1],
      [1, 0, 1],
    ] as const;
    const shade = (light: number): Tone =>
      typeof tone === 'number' ? tone * light : [tone[0] * light, tone[1] * light, tone[2] * light];
    return this.sheet(rows.length, sides, (r, c) => {
      const [up, wide, light] = rows[r];
      const angle = ((c + 0.5) / sides) * Math.PI * 2;
      const reach = wide * (1 + (top - 1) * up);
      const [x, z] = around([0, size[0] / 2, size[2] / 2, size[2] / 2], angle, 0.42);
      return { x: at[0] + x * reach, y: at[1] + up * size[1], z: at[2] + z * reach, tone: shade(light) };
    });
  }

  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, columns = 8, rows = 6, tone: Tone = 1) {
    return this.sheet(rows + 1, columns, (r, c) => {
      const [lat, lon] = [(r / rows - 0.5) * Math.PI, (c / columns) * Math.PI * 2];
      const wide = r === 0 || r === rows ? 0 : Math.cos(lat);
      return { x: x + Math.sin(lon) * wide * rx, y: y + Math.sin(lat) * ry, z: z + Math.cos(lon) * wide * rz, tone };
    });
  }

  plate(
    outline: readonly (readonly [x: number, y: number])[],
    from: number,
    to: number,
    bevel: number,
    tone: Tone = 1
  ) {
    const middle = outline.reduce(([mx, my], [x, y]) => [mx + x / outline.length, my + y / outline.length], [0, 0]);
    const rings = [
      [0, from],
      [1 - bevel * 3, from],
      [1, from + bevel],
      [1, to - bevel],
      [1 - bevel * 3, to],
      [0, to],
    ];
    return this.sheet(rings.length, outline.length, (r, c) => {
      const [size, z] = rings[r];
      const [x, y] = outline[c];
      return { x: mix(middle[0], x, size), y: mix(middle[1], y, size), z, tone };
    });
  }

  private remainder(i: number) {
    return this.weights.slice(i + 1, i + 4).reduce((left, weight) => left - byte(weight), 255);
  }

  finish(skinned = false) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    if (skinned) {
      geometry.setAttribute('dye', new THREE.Float32BufferAttribute(this.dyes, 1));
      geometry.setAttribute('bones', new THREE.Float32BufferAttribute(this.bones, 4));
      geometry.setAttribute('core', new THREE.Float32BufferAttribute(this.cores, 2));
      geometry.setAttribute(
        'pulls',
        new THREE.BufferAttribute(
          Uint8Array.from(this.weights, (weight, i) => (i % 4 === 0 ? this.remainder(i) : byte(weight))),
          4,
          true
        )
      );
    }
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    return geometry;
  }
}
