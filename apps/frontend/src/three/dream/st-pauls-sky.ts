import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { shyOfTheEye } from '../shy-scraps';
import type { Stage } from '../world-set';
import { bow } from './ribbon-bow';
import { ROSE, ROSES } from './st-pauls-roses';
import { GUESTS } from './st-pauls-wedding';

const GOLD = 0xe9b85a;
const PINK = 0xff4f9e;

export function flyingBouquet({ group, onTick }: Stage) {
  const shape = modelled((kit) => {
    for (let i = 0; i < 9; i++) {
      const [a, r] = [i * 2.4, i ? 0.14 + (i % 2) * 0.05 : 0];
      kit.shape(
        ROSE,
        'solid',
        ROSES[i % 5],
        [Math.cos(a) * r, 0.24 - r * 0.4, Math.sin(a) * r],
        [0.34, 0.34, 0.34],
        [Math.sin(a) * r * 3 - Math.PI / 2, 0, -Math.cos(a) * r * 3]
      );
    }
    kit.shape(CONE, 'solid', 0xf7fff2, [0, 0.16, 0], [0.24, -0.5, 0.24]);
    kit.slab('solid', PINK, [0, -0.08, 0], [0.17, 0.07, 0.17]);
  });
  const bouquet = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })
  );
  bouquet.name = 'flying-bouquet';
  bouquet.scale.setScalar(1.35);
  group.add(bouquet);
  const hands = [[-0.3, -21.4] as const, ...GUESTS.slice(0, 4).map(([x, z]) => [x * 0.9, z] as const)];
  const hop = 1.9;
  onTick((t) => {
    const flight = t + 0.8;
    const [n, along] = [Math.floor(flight / hop), (flight / hop) % 1];
    const [from, to] = [hands[n % hands.length], hands[(n + 1) % hands.length]];
    const lift = 4 * along * (1 - along);
    bouquet.position.set(
      THREE.MathUtils.lerp(from[0], to[0], along),
      2.05 + lift * 2.3,
      THREE.MathUtils.lerp(from[1], to[1], along)
    );
    bouquet.rotation.set(along * Math.PI * 2, along * 3, 0);
  });
}

export function weddingBells({ kit, group, onTick }: Stage) {
  const bell = lathed(
    [
      [0, 0],
      [0.2, -0.02],
      [0.36, -0.2],
      [0.42, -0.62],
      [0.56, -0.96],
      [0.8, -1.2],
      [0.74, -1.24],
      [0.5, -1.02],
    ],
    20
  );
  const shape = modelled((kit) => {
    kit.shape(bell, 'solid', GOLD, [0, 0, 0], [1, 1, 1]);
    kit.ball('solid', 0xc98f34, [0, -1.26, 0], [0.18, 0.18, 0.18]);
  });
  bell.dispose();
  const gold = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.3,
    roughness: 0.3,
    emissive: 0x4a2c08,
    side: THREE.DoubleSide,
  });
  const bells = new THREE.InstancedMesh(shape, gold, 4);
  bells.name = 'wedding-bells';
  bells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bells.frustumCulled = false;
  group.add(bells);
  const [x, y, z] = [12.49, 19.5, -30];
  for (const side of [-1, 1]) bow(kit, [side * x, y + 0.2, z + 0.35], 2.4, PINK);
  const swing = new THREE.Object3D();
  onTick((t) => {
    for (let i = 0; i < 4; i++) {
      const [tower, half] = [i < 2 ? -1 : 1, i % 2 ? 1 : -1];
      swing.position.set(tower * x + half * 0.5, y, z);
      swing.rotation.z = half * 0.42 + Math.sin(t * 2.6 + tower) * 0.26;
      swing.scale.setScalar(1.45);
      swing.updateMatrix();
      bells.setMatrixAt(i, swing.matrix);
    }
    bells.instanceMatrix.needsUpdate = true;
  });
}

export function driftingPetals({ group, fine, onTick }: Stage) {
  const petal = new THREE.PlaneGeometry(0.2, 0.15, 2, 1);
  const { position } = petal.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, Math.abs(position.getX(i)) * 0.5);
  const silk = shyOfTheEye(
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, emissive: 0x7a3350 })
  );
  const rng = makeRng(604);
  const flight = Array.from({ length: fine ? 190 : 70 }, () => {
    const z = -13.5 - rng() * 16;
    return { x: (rng() * 2 - 1) * (Math.abs(z) - 8), z, from: rng(), fall: pickFloat(rng, 0.45, 0.9), turn: rng() * 6 };
  });
  const petals = new THREE.InstancedMesh(petal, silk, flight.length);
  petals.name = 'petals';
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petals.frustumCulled = false;
  const tint = new THREE.Color();
  flight.forEach((_, i) => petals.setColorAt(i, tint.set(ROSES[i % 4])));
  group.add(petals);
  const one = new THREE.Object3D();
  const height = 19;
  onTick((t) => {
    flight.forEach(({ x, z, from, fall, turn }, i) => {
      const y = height * (1 - ((from + (t * fall) / height) % 1)) + 0.1;
      one.position.set(x + Math.sin(t * 0.7 + turn) * 0.7, y, z + Math.cos(t * 0.5 + turn) * 0.4);
      one.rotation.set(t * 1.3 + turn, t * 0.9, Math.sin(t + turn) * 1.2);
      one.updateMatrix();
      petals.setMatrixAt(i, one.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  });
}
