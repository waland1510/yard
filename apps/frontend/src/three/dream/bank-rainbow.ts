import * as THREE from 'three';
import { modelled } from '../modelled';
import { PERCH, SIZE, SLOT, TURN } from './bank-pig';

const BANDS = [0xff7fae, 0xffb27a, 0xffe08a, 0xa6e8bf, 0x9fd4f7, 0xc9b0f5];
const slot = new THREE.Vector3(...SLOT)
  .multiplyScalar(SIZE)
  .applyAxisAngle(new THREE.Vector3(0, 1, 0), TURN)
  .add(new THREE.Vector3(...PERCH));

const ARC = new THREE.CatmullRomCurve3(
  [
    [-20, 6, -34],
    [-18.4, 13.5, -33],
    [-14.6, 19.2, -31.4],
    [-9.4, 22.4, -29.4],
    [-4.9, 22.9, -27.9],
    [-1.9, 22.2, -27.3],
  ]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z))
    .concat(slot)
);
const width = (share: number) => 2.3 * (1 - 0.86 * THREE.MathUtils.smoothstep(share, 0.62, 1));

/** Square to the arc and in the plane that faces the visitor. */
function outward(share: number) {
  const way = ARC.getTangentAt(share);
  return new THREE.Vector3(-way.y, way.x, 0).normalize();
}

/** It comes over the roof and ends in the slot. One drawing call. */
export function rainbow(group: THREE.Group, fine: boolean) {
  const rows = fine ? 56 : 24;
  const [positions, tones, index]: [number[], number[], number[]] = [[], [], []];
  const colour = new THREE.Color();
  for (let band = 0; band < BANDS.length; band++)
    for (let i = 0; i <= rows; i++) {
      const share = i / rows;
      const [at, out, wide] = [ARC.getPointAt(share), outward(share), width(share)];
      for (const edge of [band, band + 1]) {
        positions.push(
          ...at
            .clone()
            .addScaledVector(out, (0.5 - edge / BANDS.length) * wide)
            .toArray()
        );
        tones.push(...colour.set(BANDS[band]).toArray());
      }
      if (i === rows) continue;
      const base = positions.length / 3 - 2;
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.setIndex(index);
  const bow = new THREE.Mesh(
    shape,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  bow.name = 'savings-rainbow';
  group.add(bow);
}

const EMBLEM = new THREE.ShapeGeometry(
  new THREE.Shape()
    .moveTo(0, -0.62)
    .bezierCurveTo(-0.3, -0.3, -0.66, -0.1, -0.66, 0.22)
    .bezierCurveTo(-0.66, 0.62, -0.14, 0.66, 0, 0.32)
    .bezierCurveTo(0.14, 0.66, 0.66, 0.62, 0.66, 0.22)
    .bezierCurveTo(0.66, -0.1, 0.3, -0.3, 0, -0.62),
  7
);

const heartCoin = (fine: boolean) =>
  modelled((kit) => {
    const disc = new THREE.CylinderGeometry(1, 1, 0.26, fine ? 22 : 12);
    kit.shape(disc, 'solid', 0xf6c544, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    kit.shape(new THREE.TorusGeometry(0.9, 0.09, 4, fine ? 22 : 12), 'solid', 0xffe08a, [0, 0, 0.13], [1, 1, 1]);
    kit.shape(EMBLEM, 'solid', 0xff4f9e, [0, 0, 0.16], [1, 1, 1]);
  });

/** Seconds a coin takes to roll the length of the arc. */
const ROLL = 13;
export const coinEvery = (fine: boolean) => ROLL / (fine ? 13 : 9);

/** Heart coins roll along the rainbow and drop into the pig. One drawing call. */
export function savings(group: THREE.Group, fine: boolean) {
  const count = fine ? 13 : 9;
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0x4a2a10 });
  const coins = new THREE.InstancedMesh(heartCoin(fine), gold, count);
  coins.name = 'heart-coins';
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coins.frustumCulled = false;
  group.add(coins);
  const coin = new THREE.Object3D();
  const size = 0.58;
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const share = (t / ROLL + i / count) % 1;
      const ride = 1 - THREE.MathUtils.smoothstep(share, 0.88, 0.97);
      coin.position.copy(ARC.getPointAt(share)).addScaledVector(outward(share), (width(share) / 2 + size) * ride);
      coin.position.z += 0.25 * ride;
      coin.rotation.set(0, (1 - ride) * (TURN + Math.PI / 2), -share * 46 * ride);
      coin.scale.setScalar(size * (1 - THREE.MathUtils.smoothstep(share, 0.985, 1)));
      coin.updateMatrix();
      coins.setMatrixAt(i, coin.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
  };
}
