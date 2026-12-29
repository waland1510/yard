import * as THREE from 'three';
import { modelled } from '../modelled';
import { type Coat, STANDING, steedAhead, steedBody, steedTail, steedWing } from '../stagecraft/regents-park-steed';
import type { Point } from '../street-kit';
import { gather, Throng } from '../throng';
import type { Stage } from '../world-set';

interface Beast {
  at: Point;
  yaw: number;
  size: number;
  /** Wingbeats a second. */
  beat: number;
  /** The middle and the reach of the wings, in radians above level. */
  lift: readonly [middle: number, reach: number];
  hovers?: boolean;
}

const COAT: Coat = { hair: 0xc3bfd6, shade: 0x4d4a72, mane: 0xf0cf8e, hoof: 0x8a5f2c, eye: 0x120d18, dappled: true };
const cellsOf = (fine: boolean) => (fine ? { body: 0.046, tail: 0.04 } : { body: 0.082, tail: 0.08 });
const [QUILL, COVERT] = [0xd6d2e6, 0xa9acd2];

export const herdAhead = (fine: boolean) => steedAhead(STANDING, COAT, cellsOf(fine));

/** Horses with wings, in four drawing calls however many there are. */
export function wingedHerd(
  { group, fine, onTick }: Pick<Stage, 'group' | 'fine' | 'onTick'>,
  beasts: readonly Beast[]
) {
  const hide = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    emissive: 0x7f8fd0,
    emissiveIntensity: 0.1,
    side: THREE.DoubleSide,
  });
  hide.userData.surface = 'none';
  const cells = cellsOf(fine);
  const shapes = {
    body: modelled((kit) => steedBody(kit, STANDING, COAT, cells.body)),
    tail: modelled((kit) => steedTail(kit, COAT, cells.tail)),
    left: modelled((kit) => steedWing(kit, -1, QUILL, COVERT, fine)),
    right: modelled((kit) => steedWing(kit, 1, QUILL, COVERT, fine)),
  };
  const flock = (shape: THREE.BufferGeometry) => {
    const made = new THREE.InstancedMesh(shape, hide, beasts.length);
    made.name = 'winged-horse';
    made.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    made.frustumCulled = false;
    made.castShadow = fine;
    group.add(made);
    return made;
  };
  const [bodies, tails, lefts, rights] = [shapes.body, shapes.tail, shapes.left, shapes.right].map(flock);
  const herd = new Throng();
  gather(group, herd);
  const horse = new THREE.Object3D();
  const [tail, left, right] = [0, 1, 2].map(() => new THREE.Object3D());
  horse.add(tail, left, right);
  tail.position.set(0, 1.5, -0.95);
  left.position.set(-0.2, 1.5, 0.28);
  right.position.set(0.2, 1.5, 0.28);

  onTick((t) => {
    beasts.forEach(({ at: [x, y, z], yaw, size, beat, lift: [middle, reach], hovers }, i) => {
      const phase = t * beat * Math.PI * 2 + i * 1.7;
      const stroke = middle + Math.sin(phase) * reach;
      horse.position.set(x, y + (hovers ? 0.16 * Math.sin(phase - 1.4) + 0.3 * Math.sin(t * 0.7) : 0), z);
      horse.rotation.set(hovers ? -0.16 : 0.012 * Math.sin(t * 1.1), yaw + (hovers ? 0.25 * Math.sin(t * 0.4) : 0), 0);
      horse.scale.setScalar(size * (hovers ? 1 : 1 + 0.004 * Math.sin(t * 1.6)));
      tail.rotation.set(hovers ? -0.5 : 0, 0, 0.16 * Math.sin(t * 1.3 + i) + 0.1 * Math.sin(t * 3.1));
      left.rotation.set(0, 0.34, -stroke, 'YXZ');
      right.rotation.set(0, -0.34, stroke, 'YXZ');
      horse.updateMatrixWorld(true);
      bodies.setMatrixAt(i, horse.matrixWorld);
      tails.setMatrixAt(i, tail.matrixWorld);
      lefts.setMatrixAt(i, left.matrixWorld);
      rights.setMatrixAt(i, right.matrixWorld);
      for (const along of [0.75, 0, -0.7]) {
        const [ahead, aside] = [Math.cos(yaw) * along * size, Math.sin(yaw) * along * size];
        herd.stands(x + aside, y, z + ahead, 0.36 * size, 1.9 * size);
      }
    });
    herd.settle();
    for (const each of [bodies, tails, lefts, rights]) each.instanceMatrix.needsUpdate = true;
  });
}
