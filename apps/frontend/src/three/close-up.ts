import * as THREE from 'three';
import type { Steps } from './in-turns';

const LEAVES = 1.25;
const eye = new THREE.Vector3();
const spot = new THREE.Vector3();

export class CloseUp extends THREE.LOD {
  private made = false;
  private near = false;
  private begun: Steps<void> | null = null;

  constructor(
    private readonly reach: number,
    private readonly make: () => THREE.Object3D[],
    private readonly instead?: THREE.Object3D,
    private readonly ahead?: () => Steps<void>
  ) {
    super();
    this.name = 'close-up';
    if (instead) this.add(instead);
  }

  ready() {
    if (this.made) return;
    this.made = true;
    const parts = this.make();
    for (const part of parts) part.visible = false;
    this.add(...parts);
    this.updateMatrixWorld(true);
  }

  private prepared(): boolean {
    if (!this.ahead) return true;
    this.begun ??= this.ahead();
    return this.begun.next().done === true;
  }

  /** three.js calls this by itself only on an LOD, so the class has to extend one. */
  override update(camera: THREE.Camera) {
    eye.setFromMatrixPosition(camera.matrixWorld);
    spot.setFromMatrixPosition(this.matrixWorld);
    const away = Math.hypot(eye.x - spot.x, eye.z - spot.z);
    if (!this.made && away < this.reach && this.prepared()) this.ready();
    const near = this.made && away < this.reach * (this.near ? LEAVES : 1);
    this.near = near;
    for (const part of this.children) part.visible = near !== (part === this.instead);
  }
}
