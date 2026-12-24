import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { type Hull, hull } from '../river-craft';
import { coat, coats, lampCoat } from '../stagecraft/tower-bridge-craft';
import { lit, type StreetKit } from '../street-kit';
import { RIVER_LEVEL } from '../tower-bridge-ships';

const PUNT: Hull = { beam: 0.72, stern: -1.7, bow: 1.9, keel: -0.2, deck: 0.42, sheer: 0.55 };
const ROBES = [0x1d1a2b, 0x241f36, 0x191824];
const SCARVES = [0xb23a34, 0xd2a13c, 0x3c6fae, 0x3f8a5b];

function punt(kit: StreetKit) {
  hull(
    kit,
    PUNT,
    [
      { to: 0.86, paint: 0x5a3c2a },
      { to: 1, paint: 0xa07a3c },
    ],
    0x39281f
  );
  ROBES.forEach((robe, i) => {
    const [x, z] = [i === 1 ? 0.12 : -0.1, -0.95 + i * 0.75];
    kit.shape(CONE, 'solid', robe, [x, 0.36, z], [0.33, 1.05, 0.33]);
    kit.ball('solid', SCARVES[i], [x, 1.12, z], [0.17, 0.08, 0.17]);
    kit.ball('solid', 0xdcb092, [x, 1.3, z], [0.14, 0.16, 0.14]);
    kit.shape(CONE, 'solid', robe, [x, 1.38, z], [0.27, 0.05, 0.27]);
    kit.shape(CONE, 'solid', robe, [x, 1.4, z], [0.15, 0.46, 0.15], [-0.25, 0, i * 0.12 - 0.1]);
  });
  kit.rod('solid', 0x3a2a1c, [0, 0.7, 1.75], [0, 1.95, 2.05], 0.035);
  kit.rod('solid', 0x3a2a1c, [0, 1.95, 2.05], [0, 1.9, 2.35], 0.03);
  kit.ball('glow', lit(0xffbe62, 3), [0, 1.62, 2.35], [0.13, 0.2, 0.13]);
  kit.shape(CONE, 'solid', 0x241d22, [0, 1.78, 2.35], [0.2, 0.18, 0.2]);
}

export interface Lane {
  z: number;
  /** Metres a second, to the left when negative. */
  speed: number;
  from: number;
}

const REACH = 42;

/** New pupils cross the river by lantern light. */
export function flotilla(group: THREE.Group, fine: boolean, lanes: readonly Lane[]) {
  const { body, lamps } = coats(fine, punt);
  const meshes = [
    new THREE.InstancedMesh(body, coat(0.16, { side: THREE.DoubleSide }), lanes.length),
    new THREE.InstancedMesh(lamps, lampCoat(), lanes.length),
  ];
  for (const mesh of meshes) {
    mesh.name = 'lantern-boats';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const boat = new THREE.Object3D();
  return (t: number) => {
    lanes.forEach(({ z, speed, from }, i) => {
      const x = THREE.MathUtils.euclideanModulo(from + REACH + speed * t, REACH * 2) - REACH;
      boat.position.set(x, RIVER_LEVEL + 0.05 * Math.sin(t * 1.3 + i * 2), -z + 0.5 * Math.sin(t * 0.2 + i));
      boat.rotation.set(0.03 * Math.sin(t * 1.1 + i), (Math.sign(speed) * Math.PI) / 2, 0.05 * Math.sin(t * 0.9 + i));
      boat.scale.setScalar(1.15 * (1 - THREE.MathUtils.smoothstep(Math.abs(x), REACH - 4, REACH)));
      boat.updateMatrix();
      for (const mesh of meshes) mesh.setMatrixAt(i, boat.matrix);
    });
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
}
