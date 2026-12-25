import type * as THREE from 'three';

const STEP = 0.25;

/** A curve measured once, so that things can follow it every frame without making garbage. */
export class Course {
  readonly length: number;
  private readonly points: Float32Array;

  constructor(curve: THREE.Curve<THREE.Vector3>) {
    this.length = curve.getLength();
    const steps = Math.ceil(this.length / STEP);
    this.points = new Float32Array((steps + 1) * 3);
    curve.getSpacedPoints(steps).forEach(({ x, y, z }, i) => {
      this.points.set([x, y, z], i * 3);
    });
  }

  at(distance: number, into: THREE.Vector3) {
    const last = this.points.length / 3 - 1;
    const along = Math.min(Math.max(distance / this.length, 0), 1) * last;
    const from = Math.min(Math.floor(along), last - 1);
    const t = along - from;
    const i = from * 3;
    const { points } = this;
    return into.set(
      points[i] + (points[i + 3] - points[i]) * t,
      points[i + 1] + (points[i + 4] - points[i + 1]) * t,
      points[i + 2] + (points[i + 5] - points[i + 2]) * t
    );
  }
}
