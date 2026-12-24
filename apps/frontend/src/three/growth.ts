import * as THREE from 'three';

type Rng = () => number;

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Added to `v` as a flag: plain bark has to stay below half of it. */
export const FLAKING = 32;
const BARK = { around: 0.7, along: 1.4 } as const;
const ROOTS = 5;

interface Limb {
  sides: number;
  tone: THREE.Color;
  flare?: number;
  flaking?: boolean;
}

export class Growth {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];

  private vertex(at: THREE.Vector3, normal: THREE.Vector3, u: number, v: number, tone: THREE.Color, shade: number) {
    this.position.push(at.x, at.y, at.z);
    this.normal.push(normal.x, normal.y, normal.z);
    this.uv.push(u, v);
    this.color.push(tone.r * shade, tone.g * shade, tone.b * shade);
  }

  limb(
    path: readonly THREE.Vector3[],
    radii: readonly number[],
    { sides, tone, flare = 0, flaking = false }: Limb
  ): void {
    const base = this.position.length / 3;
    const across = v3(0, 0, 0);
    const over = v3(0, 0, 0);
    const spoke = v3(0, 0, 0);
    const at = v3(0, 0, 0);
    const around = Math.max(1, Math.round((radii[0] * Math.PI * 2) / BARK.around));
    const from = flaking ? FLAKING : 0;
    let run = 0;
    path.forEach((point, ring) => {
      const ahead = path[Math.min(path.length - 1, ring + 1)]
        .clone()
        .sub(path[Math.max(0, ring - 1)])
        .normalize();
      if (ring === 0) across.set(1, 0, 0.13);
      over.crossVectors(ahead, across).normalize();
      across.crossVectors(over, ahead).normalize();
      if (ring > 0) run += point.distanceTo(path[ring - 1]);
      const rooted = flare * Math.exp(-run / (radii[0] * 1.5));
      const shade = flare > 0 ? 0.4 + 0.6 * Math.min(1, run / 0.8) : 0.7 + 0.3 * Math.min(1, run * 0.7);
      for (let side = 0; side <= sides; side++) {
        const angle = (side / sides) * Math.PI * 2;
        spoke.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(over, Math.sin(angle));
        const root = Math.max(0, Math.cos(angle * ROOTS + 1)) ** 1.5;
        at.copy(point).addScaledVector(spoke, radii[ring] * (1 + rooted * (0.45 + 1.1 * root)));
        this.vertex(
          at,
          spoke,
          (side / sides) * around,
          from + run / BARK.along,
          tone,
          shade * (1 - rooted * 0.3 * (1 - root))
        );
      }
    });
    for (let ring = 0; ring < path.length - 1; ring++) {
      for (let side = 0; side < sides; side++) {
        const a = base + ring * (sides + 1) + side;
        const b = a + sides + 1;
        this.index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  /** `bend` must set the corner's normal in its second argument, and returns how light it is there. */
  card(
    centre: THREE.Vector3,
    across: THREE.Vector3,
    up: THREE.Vector3,
    rect: readonly number[],
    tone: THREE.Color,
    bend: (at: THREE.Vector3, out: THREE.Vector3) => number,
    curl = 0
  ): void {
    const base = this.position.length / 3;
    const at = v3(0, 0, 0);
    const out = v3(0, 0, 0);
    const cup = v3(0, 0, 0);
    if (curl) cup.crossVectors(across, up).setLength(across.length() * curl);
    const columns = curl ? 2 : 1;
    for (let i = 0; i <= columns; i++) {
      const s = i / columns;
      for (const t of [0, 1]) {
        at.copy(centre)
          .addScaledVector(across, s - 0.5)
          .addScaledVector(up, t - 0.5)
          .addScaledVector(cup, 2 * s * (1 - s) - 0.25);
        const shade = bend(at, out);
        const [u, v] = [rect[0] + (rect[2] - rect[0]) * s, t ? rect[3] : rect[1]];
        this.vertex(at, out.normalize(), u, v, tone, shade);
      }
      if (i === columns) continue;
      const from = base + i * 2;
      this.index.push(from, from + 2, from + 3, from, from + 3, from + 1);
    }
  }

  geometry(): THREE.BufferGeometry {
    const made = new THREE.BufferGeometry();
    for (const [name, size] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ] as const)
      made.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    made.setIndex(this.index);
    return made;
  }
}

export function bowed(rng: Rng, from: THREE.Vector3, to: THREE.Vector3, bow: number, steps: number): THREE.Vector3[] {
  const wander = from.distanceTo(to) * 0.05;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const loose = i === 0 || i === steps ? 0 : wander;
    return from
      .clone()
      .lerp(to, t)
      .add(v3((rng() - 0.5) * loose, 4 * t * (1 - t) * bow + (rng() - 0.5) * loose, (rng() - 0.5) * loose));
  });
}

export const taper = (from: number, to: number, steps: number): number[] =>
  Array.from({ length: steps + 1 }, (_, i) => from + (to - from) * (i / steps));
