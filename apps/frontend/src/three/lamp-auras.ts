import * as THREE from 'three';
import type { Point } from './street-kit';

/** The fourth number widens the glow of one lamp. */
export type GlowingLamp = readonly [...spot: Point, breadth?: number];

/** What a PointsMaterial of size 1 spans through the 66 degree lens of the game. */
const SPAN = 0.65;

export function lampAuras(
  group: THREE.Group,
  halo: THREE.Texture,
  lamps: readonly GlowingLamp[],
  size: number,
  colour: THREE.ColorRepresentation = 0xffffff
) {
  const glow = new THREE.MeshBasicMaterial({
    color: colour,
    map: halo,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auras = new THREE.InstancedMesh(new THREE.PlaneGeometry(size * SPAN, size * SPAN), glow, lamps.length);
  auras.name = 'lamp-auras';
  const aura = new THREE.Object3D();
  for (const [i, [x, y, z, breadth = 1]] of lamps.entries()) {
    aura.position.set(x, y, z);
    aura.rotation.y = Math.atan2(-x, -z);
    aura.scale.setScalar(breadth);
    aura.updateMatrix();
    auras.setMatrixAt(i, aura.matrix);
  }
  group.add(auras);
}

/** Where tripleLamp of embankment.ts lights its globes. */
export const tripleGlobes = ({ at: [x, y, z], height }: { at: Point; height: number }): Point[] =>
  [-0.78, 0, 0.78].map((dx) => [x + dx, y + height - (dx ? 1.05 : 0), z + 0.3]);
