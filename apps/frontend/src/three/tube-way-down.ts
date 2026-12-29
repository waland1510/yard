import * as THREE from 'three';
import type { Steps } from './in-turns';
import { HALL } from './station-hall';
import { raiseTubeRig, type TubeRig, type TubeView, tubeSamples } from './tube-rig';
import { SHAFT } from './tube-shaft';
import { TUBE_TUNNEL, type TunnelStyle } from './tunnel';

const REACH = 11;
/** Half the front of the house: a line to the shaft that passes beside it shows nothing. */
const FRONT = 3;
const BUILDING_MS = 4;
const CEILING = 4.4;

const spot = new THREE.Vector3();

function viewFrom({ x, y, z }: THREE.Vector3): TubeView | null {
  if (y < 0 || y > CEILING || z < HALL.back + 0.02 || z > REACH) return null;
  if (z < HALL.front + 0.1) return Math.abs(x) < HALL.half ? 'hall' : null;
  const edge = Math.sign(x) * SHAFT.half;
  const past = x + ((edge - x) * z) / (z - SHAFT.foot);
  return Math.abs(past) < FRONT ? 'street' : null;
}

/** With null for `painted` nothing shows, but the rig is still built for the trip. */
export class WayDown extends THREE.LOD {
  private rig: TubeRig | null = null;
  private work: Steps<TubeRig> | null = null;
  private wanted = false;
  private given = false;
  private seen: TubeView | null = null;
  private readonly samples = tubeSamples();

  constructor(
    private readonly fine: boolean,
    private readonly painted: readonly THREE.Object3D[] | null,
    private readonly style: TunnelStyle = TUBE_TUNNEL
  ) {
    super();
    this.name = 'way-down';
    this.add(...(painted ?? []), ...this.samples);
  }

  get hall(): boolean {
    return this.painted !== null;
  }

  /** `eye` is in the frame of the station house. */
  viewFrom(eye: THREE.Vector3): TubeView | null {
    if (this.painted) return viewFrom(eye);
    return eye.length() < REACH ? 'ahead' : null;
  }

  /** The renderer calls this for each picture, but only on an LOD. */
  override update(camera: THREE.Camera) {
    for (const sample of this.samples.splice(0)) sample.visible = false;
    const view = this.viewFrom(this.worldToLocal(spot.setFromMatrixPosition(camera.matrixWorld)));
    if (view && !this.rig && !this.wanted) this.build();
    const real = view !== null && this.rig !== null;
    for (const part of this.painted ?? []) part.visible = !real && !this.given;
    if (!this.rig) return;
    this.rig.root.visible = real;
    if (!view) return;
    if (view !== this.seen) this.rig.show(view);
    this.seen = view;
    this.rig.tick();
  }

  private raise(): Steps<TubeRig> {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.work ??= raiseTubeRig(this.style, this.fine, calm);
    return this.work;
  }

  private build() {
    const work = this.raise();
    const until = performance.now() + BUILDING_MS;
    do {
      const step = work.next();
      if (step.done) return this.hold(step.value);
    } while (performance.now() < until);
  }

  private hold(rig: TubeRig) {
    this.work = null;
    this.rig = rig;
    this.seen = null;
    rig.shaft.meet(false);
    rig.settle(this);
    rig.run(0, 0, 0);
    rig.root.updateMatrixWorld(true);
  }

  /** The rig is still seen through the arch afterwards, so the painted one must not come back. */
  *give(): Steps<TubeRig> {
    this.wanted = true;
    const rig = this.rig ?? (yield* this.raise());
    this.work = null;
    this.rig = null;
    this.given = true;
    return rig;
  }

  take(rig: TubeRig) {
    this.rig?.dispose();
    this.wanted = false;
    this.given = false;
    this.hold(rig);
  }
}

export function wayDownOf(house: THREE.Object3D): WayDown | null {
  let found: WayDown | null = null;
  house.traverse((part) => {
    if (part instanceof WayDown) found = part;
  });
  return found;
}
