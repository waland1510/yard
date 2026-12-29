import * as THREE from 'three';
import type { Layer, Stall } from './street-kit';

const COMES_NEAR = 12;
const GOES_AWAY = 15;
const BETWEEN_BUILDS_MS = 60;

export class StallKeeper extends THREE.LOD {
  private readonly shown = new Map<Stall, THREE.Group>();
  private readonly eye = new THREE.Vector3();
  private readonly sketches: ReadonlyMap<Stall, ReadonlyMap<Layer, ArrayLike<number>>>;
  private builtAt = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly stalls: readonly Stall[],
    private readonly meshes: ReadonlyMap<Layer, THREE.Mesh>,
    private readonly materials: Readonly<Record<Layer, THREE.Material>>
  ) {
    super();
    this.name = 'street-stalls';
    this.sketches = new Map(
      stalls.map((stall) => [
        stall,
        new Map(
          [...stall.sketch].map(([layer, [from, to]]) => [
            layer,
            meshes.get(layer)?.geometry.index?.array.slice(from, to) ?? [],
          ])
        ),
      ])
    );
  }

  override update(camera: THREE.Camera) {
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    for (const [stall, full] of this.shown) {
      const away = this.distance(stall);
      if (full.visible ? away > GOES_AWAY : away < COMES_NEAR) this.swap(stall, full, !full.visible);
    }
    const now = performance.now();
    if (now - this.builtAt < BETWEEN_BUILDS_MS) return;
    const next = this.nearestUnbuilt();
    if (!next) return;
    this.builtAt = now;
    this.swap(next, this.build(next), true);
  }

  dispose() {
    for (const full of this.shown.values())
      for (const part of full.children) if (part instanceof THREE.Mesh) part.geometry.dispose();
    this.shown.clear();
    this.clear();
  }

  private distance({ middle }: Stall) {
    return Math.hypot(middle.x - this.eye.x, middle.z - this.eye.z);
  }

  private nearestUnbuilt(): Stall | null {
    let [found, reach]: [Stall | null, number] = [null, COMES_NEAR];
    for (const stall of this.stalls) {
      const away = this.distance(stall);
      if (away < reach && !this.shown.has(stall)) [found, reach] = [stall, away];
    }
    return found;
  }

  private swap(stall: Stall, full: THREE.Object3D, near: boolean) {
    full.visible = near;
    for (const [layer, [from, to]] of stall.sketch) {
      const index = this.meshes.get(layer)?.geometry.index;
      if (!index) continue;
      if (near) index.array.fill(0, from, to);
      else index.array.set(this.sketches.get(stall)?.get(layer) ?? [], from);
      index.addUpdateRange(from, to - from);
      index.needsUpdate = true;
    }
  }

  private build(stall: Stall): THREE.Group {
    const full = new THREE.Group();
    full.name = 'street-stall';
    for (const [layer, batch] of stall.build()) {
      if (batch.empty) continue;
      const mesh = new THREE.Mesh(batch.geometry(), this.materials[layer]);
      const { castShadow = false, receiveShadow = true } = this.meshes.get(layer) ?? {};
      Object.assign(mesh, { castShadow, receiveShadow });
      full.add(mesh);
    }
    this.shown.set(stall, full);
    this.add(full);
    full.updateWorldMatrix(true, true);
    return full;
  }
}
