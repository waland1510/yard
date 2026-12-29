import * as THREE from 'three';
import type { Footing } from './footing';

/** Must reach past the corners of the near plane in world.ts, or the camera cuts into things. */
const GIRTH = 0.11;
const STEP = 0.04;
const BACK = 12;
const FARTHEST = 0.5;

export class Head {
  readonly lean = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private placed = false;

  follow(eye: THREE.Vector3, footing: Footing, dt: number) {
    const { lean, at, way } = this;
    if (!footing.clear) {
      this.forget();
      return;
    }
    lean.multiplyScalar(lean.lengthSq() < 1e-6 ? 0 : Math.exp(-BACK * dt));
    if (!this.placed) at.copy(eye).add(lean);
    way.copy(eye).add(lean).sub(at);
    if (way.length() > FARTHEST || lean.length() > FARTHEST) {
      at.copy(eye);
      way.set(0, 0, 0);
    }
    const steps = Math.max(1, Math.ceil(way.length() / STEP));
    way.divideScalar(steps);
    for (let i = 0; i < steps; i++) footing.clear(at.add(way), GIRTH);
    lean.copy(at).sub(eye);
    this.placed = true;
  }

  turn(by: THREE.Quaternion) {
    this.placed = false;
    this.lean.applyQuaternion(by);
  }

  forget() {
    this.placed = false;
    this.lean.set(0, 0, 0);
  }
}
