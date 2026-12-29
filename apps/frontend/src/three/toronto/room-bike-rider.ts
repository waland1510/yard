import * as THREE from 'three';
import { CloseUp } from '../close-up';
import { BONES, RESTS } from '../figure-bones';
import { type Bearing, bearing, stretched, type Vec } from '../figure-maths';
import { Rig } from '../figure-rig';
import { underRoof } from '../ground-cover';
import { markRestless } from '../mesh-flags';
import { type Body, Figures } from '../street-figures';
import { mat } from '../vehicle-kit';
import { GRASP, ridersClothes, TRUNK } from './room-bike-clothes';
import { EYES_AT } from './room-bike-plan';
import { BARS, CRANK, GRIP, PEDAL, SADDLE, STEERER } from './vehicle-bike-frame';

/** Any smaller, the arms do not reach the bars. */
const SIZE = 1.07;
const HIPS: Vec = [0, (SADDLE + 0.055) / SIZE, -0.03];
const LEAN = 0.02;
const ANKLE = { up: 0.095, back: 0.045 } as const;
/** Any farther from the saddle, one would see oneself sit there. */
const WITHIN = 0.17;
const SEATED = [1.36, 1.6] as const;

class Limbs extends Figures {
  readonly bones = Array.from({ length: BONES }, () => {
    const bone = new THREE.Bone();
    bone.matrixAutoUpdate = false;
    return bone;
  });

  override bone(_: Body, which: number, [x, y, z]: Vec, [left, up, front]: Bearing, rest: Vec = RESTS[which]) {
    const row = (i: 0 | 1 | 2, to: number) =>
      [left[i], up[i], front[i], to - left[i] * rest[0] - up[i] * rest[1] - front[i] * rest[2]] as const;
    const bone = this.bones[which];
    bone.matrix.set(...row(0, x), ...row(1, y), ...row(2, z), 0, 0, 0, 1);
    bone.matrixWorldNeedsUpdate = true;
  }
}

const ownPlace = (at: THREE.Vector3): Vec => [at.x / SIZE, at.y / SIZE, (at.z - EYES_AT) / SIZE];

class Lap extends CloseUp {
  private readonly place = new THREE.Vector3();

  override update(camera: THREE.Camera) {
    super.update(camera);
    this.worldToLocal(this.place.setFromMatrixPosition(camera.matrixWorld));
    const high = this.place.y * SIZE;
    if (high < SEATED[0] || high > SEATED[1]) for (const part of this.children) part.visible = false;
  }
}

function shadowOfHead() {
  const nobody = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 7).scale(0.86, 1.15, 1), nobody);
  head.position.set(0, 1.47, 0);
  head.castShadow = true;
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 5), nobody);
  pompom.position.y = 0.155;
  pompom.castShadow = true;
  head.add(pompom);
  return head;
}

export interface Rider {
  body: CloseUp;
  pedal: (turn: number, steer: number) => void;
}

export function bikeRider(fine: boolean): Rider {
  const limbs = new Limbs();
  const rig = new Rig(limbs, limbs.body('parka', []), { girth: 1, shoulders: 1, hips: 1, legs: 1, head: 1 });
  const [stem, hold, foot] = [new THREE.Vector3(...BARS), new THREE.Vector3(), new THREE.Vector3()];

  function pedal(turn: number, steer: number) {
    rig.trunk(HIPS, stretched(bearing(0, 0), 1, TRUNK, 1), stretched(bearing(LEAN, 0), 1, TRUNK, 1));
    for (const [i, side] of [1, -1].entries()) {
      const [sin, cos] = [Math.sin(turn) * side, Math.cos(turn) * side];
      foot.set(
        side * (PEDAL.out - 0.004),
        CRANK[1] + PEDAL.up * cos - PEDAL.ahead * sin + ANKLE.up,
        CRANK[2] + PEDAL.up * sin + PEDAL.ahead * cos - ANKLE.back
      );
      rig.leg(i, ownPlace(foot), 0.06 - 0.14 * cos, 0.05, [side * 0.1, 0.2, 1]);
      const [[x0, y0, z0], [x1, y1, z1]] = GRIP;
      hold.set((side * (x0 + x1)) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      hold.sub(stem).applyAxisAngle(STEERER, steer).add(stem);
      hold.y += GRASP.inward * SIZE;
      hold.z -= GRASP.on * SIZE;
      rig.arm(i, ownPlace(hold), 0, [side * 0.75, -0.7, -0.1], -1.45);
    }
  }
  pedal(0, 0);

  const body = new Lap(WITHIN, () => {
    const cloth = underRoof(mat(0xffffff, 0.82, 0));
    cloth.vertexColors = true;
    cloth.side = THREE.DoubleSide;
    const mesh = new THREE.SkinnedMesh(ridersClothes(fine), cloth);
    mesh.name = 'rider';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0.2), 1.4);
    mesh.add(...limbs.bones);
    const skeleton = new THREE.Skeleton(
      limbs.bones,
      limbs.bones.map(() => new THREE.Matrix4())
    );
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.geometry.addEventListener('dispose', () => skeleton.dispose());
    const parts = [mesh, shadowOfHead()];
    parts.forEach(markRestless);
    return parts;
  });
  body.position.z = EYES_AT;
  body.scale.setScalar(SIZE);
  return { body, pedal };
}
