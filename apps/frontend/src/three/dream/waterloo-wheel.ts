import * as THREE from 'three';
import { STAR, SWEETS } from '../confections';
import { LID } from '../dream-lids';
import { DISC, DRUM, flatUv, made, type Quad } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { wheelHolder } from '../stagecraft/waterloo-wheel';
import { BULB, type Point } from '../street-kit';
import { vinyl } from './waterloo-rides';

const [ROSE, CREAM, GOLD] = [0xff4f9e, 0xfff4ea, 0xf0c060];

const BOWL = lathed(
  [
    [0.42, -0.95],
    [0.62, -0.7],
    [0.86, -0.1],
    [0.9, -0.02],
  ],
  12
);
const ICING = lathed(
  [
    [1.02, 0.86],
    [1.06, 1.02],
    [0.86, 1.22],
    [0.8, 1.24],
    [0.84, 1.36],
    [0.58, 1.6],
    [0.5, 1.62],
    [0.52, 1.72],
    [0.2, 1.98],
    [0, 2.02],
  ],
  12
);

const cupcake = (fine: boolean) =>
  modelled((kit) => {
    kit.shape(BOWL, 'solid', CREAM, [0, 0, 0], [1, 1, 1]);
    for (let i = 0; i < (fine ? 12 : 6); i++) {
      const angle = (i / (fine ? 12 : 6)) * Math.PI * 2;
      const [s, c] = [Math.sin(angle), Math.cos(angle)];
      kit.rod('solid', 0xf2b8cf, [s * 0.44, -0.93, c * 0.44], [s * 0.88, -0.06, c * 0.88], 0.045);
      if (i % 3 === 0) kit.rod('solid', GOLD, [s * 0.86, -0.05, c * 0.86], [s * 0.9, 0.95, c * 0.9], 0.035);
    }
    kit.shape(DRUM, 'solid', GOLD, [0, -0.06, 0], [0.93, 0.08, 0.93]);
    kit.shape(DISC, 'solid', 0xd98fae, [0, -0.02, 0], [0.88, 0.88, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(ICING, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    kit.shape(LID, 'solid', 0xe8c4d2, [0, 0.87, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    kit.ball('solid', 0xe0184f, [0, 2.14, 0], [0.2, 0.2, 0.2]);
  });

/** A round sweet, one unit across the middle, whose swirl winds outwards. */
function peppermint(turns: number) {
  const [swirls, rings] = [6, 9];
  const spot = (edge: number, ring: number): Point => {
    const reach = 0.08 + (ring / rings) * 0.92;
    const angle = (edge / (swirls * 2)) * Math.PI * 2 + reach * turns;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.24 * Math.sqrt(1 - (reach * 0.96) ** 2)];
  };
  return modelled((kit) => {
    for (let i = 0; i < swirls * 2; i++) {
      const strips = Array.from({ length: rings * 3 }, (_, k): Quad => {
        const [ring, part] = [Math.floor(k / 3), k % 3];
        const [from, to] = [i + part / 3, i + (part + 1) / 3];
        return [spot(from, ring), spot(from, ring + 1), spot(to, ring + 1), spot(to, ring)];
      });
      const swirl = made(strips, flatUv);
      kit.shape(swirl, 'solid', i % 2 ? CREAM : ROSE, [0, 0, 0], [1, 1, 1]);
      swirl.dispose();
    }
    kit.shape(new THREE.TorusGeometry(1, 0.08, 6, 40), 'solid', 0xffd9ea, [0, 0, 0], [1, 1, 1]);
    kit.ball('solid', CREAM, [0, 0, 0.2], [0.13, 0.13, 0.08]);
  });
}

/** Cupcakes to ride in, a peppermint at the hub and stars round the rim. */
export function sweetWheel(group: THREE.Group, fine: boolean) {
  const holder = wheelHolder(group);
  const count = 16;
  const cabins = new THREE.InstancedMesh(cupcake(fine), Object.assign(vinyl(), { side: THREE.DoubleSide }), count);
  cabins.name = 'cupcake-cabins';
  cabins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cabins.frustumCulled = false;
  for (let i = 0; i < count; i++)
    cabins.setColorAt(i, new THREE.Color(SWEETS[[1, 4, 3, 5][i % 4]]).lerp(new THREE.Color(1, 1, 1), 0.3));
  const hub = new THREE.Mesh(peppermint(1.5), vinyl());
  hub.name = 'peppermint-hub';
  hub.position.z = 1.75;
  hub.scale.setScalar(3.1);
  const stars = new THREE.Mesh(
    modelled((kit) => {
      for (let i = 0; i < 32; i++) {
        const angle = ((i + 0.5) / 32) * Math.PI * 2;
        const at: Point = [Math.cos(angle) * 13.2, Math.sin(angle) * 13.2, 0.86];
        if (i % 2) kit.shape(STAR, 'solid', 0xffd36e, at, [1.15, 1.15, 0.6], [0, 0, angle]);
        else kit.shape(BULB, 'solid', 0xffffff, at, [0.24, 0.24, 0.24]);
      }
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  stars.name = 'wheel-stars';
  holder.add(cabins, hub, stars);
  const cabin = new THREE.Object3D();
  return (t: number) => {
    const turn = t * 0.018;
    hub.rotation.z = turn * 3;
    stars.rotation.z = turn;
    for (let i = 0; i < count; i++) {
      const angle = turn + (i / count) * Math.PI * 2;
      cabin.position.set(Math.cos(angle) * 14.3, Math.sin(angle) * 14.3 - 0.35, 0);
      cabin.rotation.z = Math.sin(t * 0.9 + i) * 0.05;
      cabin.updateMatrix();
      cabins.setMatrixAt(i, cabin.matrix);
    }
    cabins.instanceMatrix.needsUpdate = true;
  };
}
