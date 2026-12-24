import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import type { Point, Shade, StreetKit } from '../street-kit';

export const IVORY = 0xf0e2bc;
export const AGED = 0xc2a36c;
export const CLAW = 0x4a3a30;

const UP = new THREE.Vector3(0, 1, 0);

const KNUCKLED = [
  [0, 0],
  [0.95, 0],
  [1.3, 0.05],
  [1.12, 0.12],
  [0.64, 0.26],
  [0.55, 0.5],
  [0.64, 0.74],
  [1.08, 0.88],
  [1.22, 0.95],
  [0.8, 1],
  [0, 1],
] as const;
const LONG_BONE = lathed(KNUCKLED, 9);
const PLAIN_BONE = lathed([KNUCKLED[1], KNUCKLED[2], KNUCKLED[5], KNUCKLED[8], KNUCKLED[9]], 5);
const DRUM_BONE = lathed(
  [
    [0, -0.5],
    [1, -0.5],
    [0.8, -0.25],
    [0.8, 0.25],
    [1, 0.5],
    [0, 0.5],
  ],
  8
);

export type Path = readonly Point[];

const vector = (p: Point) => new THREE.Vector3(...p);

/** A curved bone. `girth` gives its thickness from 0 to 1 along the way; a tip needs 0. */
export function swept(path: Path, girth: (t: number) => number, sides: number, steps: number) {
  const curve = new THREE.CatmullRomCurve3(path.map(vector));
  const { normals, binormals } = curve.computeFrenetFrames(steps, false);
  const spots: number[] = [];
  const facing: number[] = [];
  const index: number[] = [];
  const out = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const at = curve.getPointAt(i / steps);
    const r = girth(i / steps);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      out.copy(normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(binormals[i], Math.sin(a));
      facing.push(out.x, out.y, out.z);
      out.multiplyScalar(r).add(at);
      spots.push(out.x, out.y, out.z);
      if (i === steps || k === sides) continue;
      const base = i * (sides + 1) + k;
      index.push(base, base + 1, base + sides + 1, base + 1, base + sides + 2, base + sides + 1);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3));
  shape.setIndex(index);
  return shape;
}

const WHOLE: Point = [1, 1, 1];
const HERE: Point = [0, 0, 0];

export class Skeleton {
  constructor(
    private readonly kit: StreetKit,
    private readonly fine: boolean,
    readonly bone: Shade,
    readonly shadow: Shade
  ) {}

  curved(path: Path, girth: (t: number) => number, colour: Shade = this.bone) {
    const shape = swept(path, girth, this.fine ? 7 : 4, path.length * (this.fine ? 5 : 3));
    this.kit.shape(shape, 'solid', colour, HERE, WHOLE);
    shape.dispose();
  }

  long(from: Point, to: Point, r: number, colour: Shade = this.bone) {
    const run = vector(to).sub(vector(from));
    const place = new THREE.Matrix4().compose(
      vector(from),
      new THREE.Quaternion().setFromUnitVectors(UP, run.clone().normalize()),
      new THREE.Vector3(r, run.length(), r)
    );
    this.kit.within(place, () => this.kit.shape(this.fine ? LONG_BONE : PLAIN_BONE, 'solid', colour, HERE, WHOLE));
  }

  digit(path: Path, r: number, claw: Shade) {
    for (let i = 2; i < path.length; i++) this.long(path[i - 2], path[i - 1], r * (1 - i * 0.09));
    const [from, to] = [path[path.length - 2], path[path.length - 1]];
    this.spike(from, to, r * 1.15, claw);
  }

  spike(from: Point, to: Point, r: number, colour: Shade) {
    const run = vector(to).sub(vector(from));
    const place = new THREE.Matrix4().compose(
      vector(from),
      new THREE.Quaternion().setFromUnitVectors(UP, run.clone().normalize()),
      new THREE.Vector3(r, run.length(), r)
    );
    this.kit.within(place, () => this.kit.shape(CONE, 'solid', colour, HERE, WHOLE));
  }

  /** Vertebrae along a curve. `size` is their radius and `crest` the height of their spines, both from 0 to 1 along. */
  spine(path: Path, count: number, size: (t: number) => number, crest: (t: number) => number) {
    const curve = new THREE.CatmullRomCurve3(path.map(vector));
    const { kit } = this;
    const long = curve.getLength() / count;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const ahead = curve.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(UP, ahead).normalize();
      const above = new THREE.Vector3().crossVectors(ahead, side);
      const frame = new THREE.Matrix4().makeBasis(side, above, ahead).setPosition(curve.getPointAt(t));
      const [r, tall] = [size(t), crest(t)];
      kit.within(frame, () => {
        kit.shape(DRUM_BONE, 'solid', this.bone, HERE, [r, long * 0.86, r], [Math.PI / 2, 0, 0]);
        kit.shape(CONE, 'solid', this.shadow, [0, r * 0.6, 0], [r * 0.24, tall, long * 0.42], [-0.35, 0, 0]);
        if (!this.fine) return;
        for (const way of [-1, 1])
          kit.shape(
            CONE,
            'solid',
            this.bone,
            [way * r * 0.6, 0, 0],
            [r * 0.2, r * 1.5, long * 0.3],
            [0, 0, way * -1.75]
          );
      });
    }
    return curve;
  }
}
