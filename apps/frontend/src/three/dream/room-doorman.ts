import * as THREE from 'three';

const NEAR = 2.3;
const GONE = 3.1;
const SWING = 0.55;

const eye = new THREE.Vector3();

export class Doorman extends THREE.LOD {
  private open = 0;
  private held = false;
  private last = 0;

  constructor(
    private readonly door: THREE.Vector3,
    private readonly swing: (open: number) => void
  ) {
    super();
    this.name = 'doorman';
    swing(0);
  }

  hold(open: number) {
    this.held = true;
    this.move(open);
  }

  get opened() {
    return this.open;
  }

  private move(open: number) {
    if (open === this.open) return;
    this.open = open;
    this.swing(THREE.MathUtils.smoothstep(open, 0, 1));
  }

  /** `WebGLRenderer` calls this for every picture, but only on a `THREE.LOD`. */
  override update(camera: THREE.Camera) {
    const now = performance.now();
    const step = Math.min(0.1, (now - this.last) / 1000) / SWING;
    this.last = now;
    this.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    const away = Math.hypot(eye.x - this.door.x, eye.z - this.door.z);
    if (this.held && this.open > 0 && away > GONE) this.held = false;
    if (this.held) return;
    const wanted = away < (this.open > 0 ? GONE : NEAR);
    this.move(THREE.MathUtils.clamp(this.open + (wanted ? step : -step), 0, 1));
  }
}
