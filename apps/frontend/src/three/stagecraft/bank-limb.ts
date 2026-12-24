import * as THREE from 'three';
import type { Grain } from '../figure-sculpt';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';

export type Joint = readonly [x: number, y: number, z: number, radius: number];

interface Build {
  sides?: number;
  steps?: number;
}

const [centre, corner] = [new THREE.Vector3(), new THREE.Vector3()];

/** A smooth tube through the joints, as thick at each of them as it says. */
export function limb(joints: readonly Joint[], { sides = 8, steps = joints.length * 3 }: Build = {}) {
  const line = new THREE.CatmullRomCurve3(joints.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const tube = new THREE.TubeGeometry(line, steps, 1, sides);
  const { position } = tube.attributes;
  for (let i = 0; i <= steps; i++) {
    const at = line.getUtoTmapping(i / steps, 0) * (joints.length - 1);
    const from = Math.min(joints.length - 2, Math.floor(at));
    const radius = THREE.MathUtils.lerp(
      joints[from][3],
      joints[from + 1][3],
      THREE.MathUtils.smoothstep(at, from, from + 1)
    );
    line.getPointAt(i / steps, centre);
    for (let k = 0; k <= sides; k++) {
      const index = i * (sides + 1) + k;
      corner.fromBufferAttribute(position, index).sub(centre).multiplyScalar(radius).add(centre);
      position.setXYZ(index, corner.x, corner.y, corner.z);
    }
  }
  tube.computeVertexNormals();
  return tube;
}

interface Place {
  at: Point;
  yaw?: number;
  size?: number;
  grain?: Grain;
}

/** A person cast in one piece with everything else on the `solid` layer. */
export function posed(
  kit: StreetKit,
  look: StillLook,
  pose: StillPose,
  { at, yaw = 0, size = 1, grain = 'far' }: Place
) {
  const { body, head } = stillFigure(look, pose, grain);
  kit.at(...at, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [size, size, size]);
      part.dispose();
    }
  });
}
