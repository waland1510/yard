import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import type { Joint } from '../stagecraft/bank-limb';
import { lit, type Point, type StreetKit } from '../street-kit';
import { leant, onBank } from './bank-crooked';
import { dragonBody, dragonHead, dragonNeck, dragonTail, NECK_END } from './bank-dragon';
import { dragonWing } from './bank-wing';

const { smoothstep } = THREE.MathUtils;

/** The top of the gable, where London had a statue. */
const PERCH: Point = [0, 15.86, -25.1];
const SIZE = 1.06;
const TURN = -0.4;
const IRON = 0x34313c;
const LINK = new THREE.TorusGeometry(1, 0.27, 6, 12);
const PLAIN_LINK = new THREE.TorusGeometry(1, 0.27, 3, 7);

const roost = () => {
  const spot = leant(...PERCH);
  return new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0, TURN, -0.1))
    .scale(new THREE.Vector3(SIZE, SIZE, SIZE))
    .setPosition(spot);
};

function chain(kit: StreetKit, line: readonly THREE.Vector3[]) {
  const curve = new THREE.CatmullRomCurve3([...line]);
  const size = 0.2;
  const count = Math.round(curve.getLength() / (size * (kit.fine ? 1.9 : 3)));
  const long = kit.fine ? 1.45 : 2.2;
  const way = new THREE.Quaternion();
  for (let i = 0; i <= count; i++) {
    const at = curve.getPointAt(i / count);
    way.setFromUnitVectors(new THREE.Vector3(1, 0, 0), curve.getTangentAt(i / count));
    way.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2) * (Math.PI / 2) + 0.4));
    kit.within(new THREE.Matrix4().compose(at, way, new THREE.Vector3(size * long, size, size)), () =>
      kit.shape(kit.fine ? LINK : PLAIN_LINK, 'trim', IRON, [0, 0, 0], [1, 1, 1])
    );
  }
}

const RING: Point = [-5.7, 13.05, -23.95];

/** Its collar, and a chain down the roof to a ring in the wall. */
export function fetters(kit: StreetKit) {
  const place = roost();
  const from = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(place);
  const round = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-0.6, 0.65, 0.4).normalize()
  );
  const collar = new THREE.Matrix4().compose(new THREE.Vector3(-0.42, 2.12, 0.33), round, new THREE.Vector3(1, 1, 1));
  kit.within(place.clone().multiply(collar), () => {
    kit.shape(FINE_RING, 'trim', IRON, [0, 0, 0], [0.6, 0.6, 3]);
    kit.shape(FINE_RING, 'trim', 0xc08a34, [0, 0, 0], [0.62, 0.62, 1]);
  });
  onBank(kit, RING, () => {
    kit.shape(FINE_RING, 'trim', IRON, [0, -0.42, 0.1], [0.4, 0.4, 0.9]);
    kit.ball('trim', IRON, [0, 0, 0], [0.24, 0.24, 0.2]);
  });
  const slack = [leant(-2.7, 15.2, -24), leant(-5, 14.45, -23.9)];
  chain(kit, [from(-0.75, 2, 0.6), from(-1.35, 0.8, 1), ...slack, leant(RING[0], RING[1] - 0.8, RING[2] + 0.12)]);
}

/** Over the ridge behind it, then down the front of the gable. */
const TAIL: readonly Joint[] = [
  [0.9, 17, -28, 0.72],
  [2.1, 16.6, -28.2, 0.6],
  [3.2, 15.9, -26.9, 0.5],
  [3.6, 15.35, -25.2, 0.42],
  [4.1, 15.1, -24.1, 0.36],
  [5.1, 14.55, -23.8, 0.31],
  [5.95, 13.85, -23.65, 0.26],
  [6.4, 13.1, -23.5, 0.22],
];
const TIP: readonly Joint[] = [
  [-0.06, 0.12, 0, 0.22],
  [0.08, -0.5, 0, 0.18],
  [-0.06, -1.1, 0.1, 0.145],
  [-0.55, -1.5, 0.2, 0.115],
  [-1.15, -1.4, 0.25, 0.085],
  [-1.4, -0.95, 0.25, 0.055],
];

const PUFFS = 56;
const LIFE = 0.85;
/** Seconds from one blaze to the next. The visit starts during one. */
const EVERY = 13;
const BLAZE = 3.4;
const STARTED = 1;
const HEAT = [lit(0xffb648, 0.38), lit(0xff8a1e, 0.34), lit(0xff5a10, 0.18), new THREE.Color(0, 0, 0)];

function breath(fine: boolean) {
  const fire = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, fine ? 1 : 0),
    new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    PUFFS
  );
  fire.name = 'dragon-fire';
  fire.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fire.frustumCulled = false;
  const colour = new THREE.Color();
  const puff = new THREE.Object3D();
  const tick = (t: number) => {
    const now = (t + STARTED) % EVERY;
    for (let i = 0; i < PUFFS; i++) {
      const age = (now / LIFE + i / PUFFS) % 1;
      const born = now - age * LIFE;
      const [far, spread] = [age ** 0.8 * 4.6, 0.04 + age * 0.42];
      puff.position.set(Math.sin(i * 2.4) * spread, Math.cos(i * 3.7) * spread - 0.25 + age ** 2 * 0.5, 1.1 + far);
      puff.scale.setScalar(born > 0 && born < BLAZE ? 0.1 + 0.5 * age ** 0.7 * (1.25 - age) : 0);
      puff.scale.z *= 1.7;
      puff.updateMatrix();
      fire.setMatrixAt(i, puff.matrix);
      const stage = Math.min(age, 0.999) * 3;
      fire.setColorAt(i, colour.lerpColors(HEAT[Math.floor(stage)], HEAT[Math.floor(stage) + 1], stage % 1));
    }
    fire.instanceMatrix.needsUpdate = true;
    if (fire.instanceColor) fire.instanceColor.needsUpdate = true;
  };
  const blaze = (t: number) => {
    const now = (t + STARTED) % EVERY;
    return smoothstep(now, EVERY - 1.5, EVERY) + 1 - smoothstep(now, BLAZE, BLAZE + 1);
  };
  return { fire, tick, blaze };
}

/** Awake, on its guard, and chained to the roof. Eight drawing calls. */
export function guardDragon(group: THREE.Group, fine: boolean) {
  const dragon = new THREE.Group();
  dragon.applyMatrix4(roost());
  dragon.name = 'guard-dragon';
  group.add(dragon);
  const hide = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    emissive: 0x1c1418,
    side: THREE.DoubleSide,
  });
  const part = (shape: THREE.BufferGeometry, holder: THREE.Object3D, [x, y, z]: Point) => {
    const mesh = new THREE.Mesh(shape, hide);
    mesh.position.set(x, y, z);
    holder.add(mesh);
    return mesh;
  };
  const body = part(dragonBody(fine), dragon, [0, 0, 0]);
  const neck = part(dragonNeck(fine), dragon, [0, 1.95, 0.2]);
  const head = part(dragonHead(fine), neck, NECK_END);
  head.scale.setScalar(1.5);
  const wings = ([-1, 1] as const).map((side) => part(dragonWing(side, fine), dragon, [side * 0.55, 1.95, -0.7]));
  const leaning = TAIL.map(([x, y, z, radius]): Joint => [...leant(x, y, z).toArray(), radius]);
  part(dragonTail(leaning, fine), group, [0, 0, 0]);
  const [x, y, z] = leaning[leaning.length - 1];
  const tip = part(dragonTail(TIP, fine, true), group, [x, y, z]);
  const { fire, tick, blaze } = breath(fine);
  head.rotation.order = 'YXZ';
  head.add(fire);
  return (t: number) => {
    const roar = blaze(t);
    const watch = Math.sin(t * 0.42 + 2.6) * 0.75 + Math.sin(t * 0.97) * 0.18;
    const breathing = Math.sin(t * 1.25);
    body.scale.set(1 + breathing * 0.012, 1 + breathing * 0.012, 1);
    tip.rotation.z = Math.sin(t * 0.9) * 0.16 + Math.sin(t * 2.3) * 0.05;
    neck.rotation.set(-0.12 * roar + breathing * 0.02, watch * 0.2 * (1 - roar) + 0.25 * roar, 0);
    head.rotation.set(
      0.62 * (1 - roar) + 0.1 * roar,
      0.85 + watch * 0.5 * (1 - roar) + 0.7 * roar,
      Math.sin(t * 0.6) * 0.09
    );
    const spread = Math.sin(t * 0.8) * 0.045 + roar * 0.12;
    wings[0].rotation.set(0, 0.2 - spread, -spread);
    wings[1].rotation.set(0, spread - 0.2, spread);
    tick(t);
  };
}
