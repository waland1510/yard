import * as THREE from 'three';
import { MeshBatch } from './mesh-batch';
import type { Point } from './street-kit';
import { chamfered } from './vehicle-coach';
import { mat, nightLit, reflective } from './vehicle-kit';

export type Finish = 'satin' | 'lacquer' | 'metal' | 'glow';
type Made = Partial<Record<Finish, THREE.BufferGeometry>>;

const FINISHES: readonly Finish[] = ['satin', 'lacquer', 'metal', 'glow'];
const UP = new THREE.Vector3(0, 1, 0);
const STILL: Point = [0, 0, 0];
const WHOLE: Point = [1, 1, 1];

export const vec = ([x, y, z]: Point) => new THREE.Vector3(x, y, z);

/** Rings run along a path in the plane x = constant; `arc` cuts them open, from the top round to the right. */
export interface Ring {
  at: Point;
  w: number;
  h: number;
}

export function loft(
  rings: readonly Ring[],
  sides: number,
  tone: (x: number, y: number, z: number) => number = () => 1,
  arc: readonly [from: number, to: number] = [0, Math.PI * 2]
): THREE.BufferGeometry {
  const closed = arc[1] - arc[0] > 6.28;
  const across = closed ? sides : sides + 1;
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  rings.forEach(({ at, w, h }, i) => {
    const before = rings[Math.max(0, i - 1)].at;
    const after = rings[Math.min(rings.length - 1, i + 1)].at;
    const [dy, dz] = [after[1] - before[1], after[2] - before[2]];
    const long = Math.hypot(dy, dz) || 1;
    const [uy, uz] = [dz / long, -dy / long];
    for (let k = 0; k < across; k++) {
      const turn = arc[0] + (k / sides) * (arc[1] - arc[0]);
      const [sin, cos] = [Math.sin(turn) * w, Math.cos(turn) * h];
      const spot = [at[0] + sin, at[1] + uy * cos, at[2] + uz * cos] as const;
      position.push(...spot);
      const shade = tone(...spot);
      colour.push(shade, shade, shade);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const [a, b] = [i * across + k, i * across + ((k + 1) % across)];
      index.push(a, a + across, b, b, a + across, b + across);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

/** Coloured solids in four finishes, one mesh for each. */
export class ShowKit {
  private readonly batches = new Map<Finish, MeshBatch>();
  private readonly matrix = new THREE.Matrix4();
  private readonly hue = new THREE.Color();

  constructor(readonly fine: boolean) {}

  put(finish: Finish, colour: number, geometry: THREE.BufferGeometry, at = STILL, turn = STILL, size = WHOLE): this {
    const batch = this.batches.get(finish) ?? new MeshBatch();
    this.batches.set(finish, batch);
    const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn));
    batch.add(geometry, this.matrix.compose(vec(at), spin, vec(size)), this.hue.set(colour));
    geometry.dispose();
    return this;
  }

  box(finish: Finish, colour: number, size: Point, at: Point, turn = STILL, round = 0.02): this {
    const solid = this.fine && round > 0 ? chamfered(...size, round) : new THREE.BoxGeometry(...size);
    return this.put(finish, colour, solid, at, turn);
  }

  rod(finish: Finish, colour: number, from: Point, to: Point, radius: number, end = radius): this {
    const run = vec(to).sub(vec(from));
    const rod = new THREE.CylinderGeometry(end, radius, run.length(), this.fine ? (radius < 0.03 ? 5 : 9) : 4, 1);
    rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, run.clone().normalize()));
    return this.put(finish, colour, rod, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]);
  }

  /** Three-sided: for things too thin to look round. */
  thread(colour: number, from: Point, to: Point, radius: number): this {
    const run = vec(to).sub(vec(from));
    const line = new THREE.CylinderGeometry(radius, radius, run.length(), 3, 1, true);
    line.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, run.clone().normalize()));
    return this.put('satin', colour, line, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]);
  }

  tube(finish: Finish, colour: number, points: readonly Point[], radius: number, closed = false): this {
    const path = new THREE.CatmullRomCurve3(points.map(vec), closed);
    const share = points.length > 12 ? 1 : 2.4;
    const steps = Math.max(2, Math.round(points.length * (this.fine ? share : 1)));
    return this.put(
      finish,
      colour,
      new THREE.TubeGeometry(path, steps, radius, this.fine ? (radius < 0.03 ? 5 : 7) : 3, closed)
    );
  }

  ball(finish: Finish, colour: number, at: Point, size: Point | number): this {
    const reach = typeof size === 'number' ? size : Math.max(...size);
    const around = this.fine ? (reach < 0.05 ? 6 : reach < 0.13 ? 9 : 14) : 5;
    const ball = new THREE.SphereGeometry(1, around, Math.ceil(around * 0.65));
    return this.put(finish, colour, ball, at, STILL, typeof size === 'number' ? [size, size, size] : size);
  }

  leaf(finish: Finish, colour: number, a: Point, b: Point, c: Point): this {
    const scrap = new THREE.BufferGeometry();
    scrap.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    scrap.setIndex([0, 1, 2]);
    scrap.computeVertexNormals();
    return this.put(finish, colour, scrap);
  }

  hoop(finish: Finish, colour: number, radius: number, tube: number, at: Point, turn = STILL): this {
    const around = this.fine ? (radius < 0.12 ? 12 : radius < 0.4 ? 18 : 36) : 10;
    const hoop = new THREE.TorusGeometry(radius, tube, this.fine ? (tube < 0.02 ? 4 : 7) : 3, around);
    return this.put(finish, colour, hoop, at, turn);
  }

  done(): Made {
    return Object.fromEntries([...this.batches].map(([finish, batch]) => [finish, batch.geometry()]));
  }
}

const drawn = new Map<string, Made>();

/** `draw` runs once per `key`, which must name all that varies. Callers free their copy. */
export function showpiece(key: string, fine: boolean, draw: (kit: ShowKit) => void): Made {
  const id = `${key}-${fine ? 'fine' : 'plain'}`;
  let master = drawn.get(id);
  if (!master) {
    const kit = new ShowKit(fine);
    draw(kit);
    master = kit.done();
    drawn.set(id, master);
  }
  return Object.fromEntries(Object.entries(master).map(([finish, geometry]) => [finish, geometry.clone()]));
}

export type ShowPaints = Record<Finish, THREE.MeshStandardMaterial>;

export function showPaints(glow: number, night = 1.5, day = 0.7): ShowPaints {
  const coloured = (roughness: number, metalness: number) => {
    const made = mat(0xffffff, roughness, metalness);
    made.vertexColors = true;
    made.side = THREE.DoubleSide;
    return made;
  };
  const lamp = new THREE.MeshStandardMaterial({ color: 0x3a2a18, emissive: glow, vertexColors: true });
  return {
    satin: coloured(0.72, 0),
    lacquer: reflective(coloured(0.24, 0.12), 0.8),
    metal: reflective(coloured(0.27, 0.9), 1.15),
    glow: nightLit(lamp, { night, day }),
  };
}

export function mount(group: THREE.Object3D, made: Made, paints: ShowPaints) {
  for (const finish of FINISHES) {
    const geometry = made[finish];
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, paints[finish]);
    mesh.name = finish;
    mesh.castShadow = finish !== 'glow';
    mesh.receiveShadow = finish !== 'glow';
    group.add(mesh);
  }
}

export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `move(seconds)` on every frame that draws `mesh`, unless the player asked for stillness. */
export function whileDrawn(mesh: THREE.Object3D, move: (seconds: number) => void) {
  if (prefersStillness()) return;
  mesh.onBeforeRender = () => move(performance.now() / 1000);
}
