import * as THREE from 'three';
import { BOX, DRUM, SPIRE } from '../aerial-sights';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { makeRng, pickFloat } from '../rng';
import { Course } from './film-course';
import { RAIL_HEIGHT, RING_LINE, RING_WIDTH, RINGS, SITES, TUNNEL } from './film-map';
import { GOLD, HOLOGRAM, JET, MARBLE, Mason, marblePaint, STONE } from './film-marble';

const CARS = 9;
const CAR = 1.72;
const PACE = 3.4;
/** So that it comes out of the mountain while the title is still up. */
const START = 0.02;

/** Pearl and black glass with a gold line down the side. */
function car() {
  const m = new Mason(true);
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BOX, JET, [0, 0.02, 0], [0.24, 0.06, 1.56]);
  m.put(BOX, MARBLE, [0, 0.07, 0], [0.36, 0.13, 1.62]);
  m.put(BOX, MARBLE, [0, 0.33, 0], [0.3, 0.07, 1.6]);
  m.put(BOX, GOLD, [0, 0.195, 0], [0.37, 0.018, 1.63]);
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) m.lamp([side * 0.165, 0.215, (i - 3) * 0.215], [0.02, 0.11, 0.16], 0xffedba);
  return m.finish(1);
}

function train(group: THREE.Group) {
  const course = new Course(RING_LINE);
  const cars = new THREE.InstancedMesh(car(), marblePaint(), CARS);
  cars.name = 'train';
  cars.frustumCulled = false;
  cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(cars);
  const [here, ahead, pose] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Object3D()];
  const lap = (distance: number) => ((distance % course.length) + course.length) % course.length;
  return (t: number) => {
    const head = (START + TUNNEL[1]) * course.length + t * PACE;
    for (let i = 0; i < CARS; i++) {
      const at = lap(head - i * CAR);
      course.at(at, here);
      course.at(lap(at + 0.7), ahead);
      const share = at / course.length;
      pose.position.copy(here).setY(RAIL_HEIGHT);
      pose.lookAt(ahead.setY(RAIL_HEIGHT));
      pose.scale.setScalar(share > TUNNEL[0] && share < TUNNEL[1] ? 0 : 1);
      pose.updateMatrix();
      cars.setMatrixAt(i, pose.matrix);
    }
    cars.instanceMatrix.needsUpdate = true;
  };
}

/** A round paper lantern with a boat under it. */
function boat() {
  const m = new Mason(true);
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BOX, 0x2f5a60, [0, 0, 0], [0.2, 0.08, 0.52]);
  for (const end of [-1, 1]) m.put(SPIRE, 0x2f5a60, [0, 0.03, end * 0.25], [0.09, 0.2, 0.09], [end * 1.15, 0, 0]);
  m.put(BOX, STONE, [0, 0.08, -0.08], [0.13, 0.05, 0.2]);
  m.post(GOLD, [0, 0.08, 0.1], 0.01, 0.36);
  const paper = new THREE.SphereGeometry(1, 8, 6);
  m.put(paper, 0xffe4a0, [0, 0.36, 0.1], [0.1, 0.12, 0.1], undefined, m.bright);
  paper.dispose();
  return m.finish(1);
}

function boats(group: THREE.Group, fine: boolean) {
  const rng = makeRng(0xb0a7);
  const course = new Course(RIVER);
  const mouth = 70;
  const reach = course.length - mouth - 70;
  const count = fine ? 34 : 16;
  const fleet = Array.from({ length: count }, (_, i) => ({
    from: ((i + rng() * 0.6) / count) * reach,
    side: pickFloat(rng, 0.5, 0.8) * (rng() < 0.5 ? -1 : 1),
    pace: pickFloat(rng, 0.1, 0.24),
    size: pickFloat(rng, 1.1, 1.6),
  }));
  const mesh = new THREE.InstancedMesh(boat(), marblePaint(), count);
  mesh.name = 'boats';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  const [here, ahead, pose] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Object3D()];
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const { from, side, pace, size } = fleet[i];
      const at = mouth + ((from + t * pace) % reach);
      course.at(at, here);
      course.at(at + 0.6, ahead);
      const dx = ahead.x - here.x;
      const dz = ahead.z - here.z;
      const out = (side * RIVER_HALF_WIDTH) / Math.max(Math.hypot(dx, dz), 1e-4);
      pose.position.set(here.x - dz * out, 0.04 + 0.015 * Math.sin(t * 1.4 + i), here.z + dx * out);
      pose.rotation.set(0, Math.atan2(dx, dz), 0.05 * Math.sin(t * 1.1 + i * 2));
      pose.scale.setScalar(size);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** Three pale promenades round the residence, with a bridge wherever they meet the river. */
export function layRings(m: Mason) {
  const course = RIVER.getSpacedPoints(500);
  const { x: cx, z: cz } = SITES.residence;
  for (const radius of RINGS) {
    const count = Math.round(radius * (m.fine ? 7 : 3.4));
    const long = ((Math.PI * 2 * radius) / count) * 1.04;
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * Math.PI * 2;
      const [x, z] = [cx + Math.sin(turn) * radius, cz + Math.cos(turn) * radius];
      const wet = Math.min(...course.map((drop) => Math.hypot(drop.x - x, drop.z - z))) < RIVER_HALF_WIDTH + 0.4;
      m.stand({ x, z, turn });
      m.put(BOX, 0x93a09a, [0, wet ? 0.1 : 0.005, 0], [long, wet ? 0.07 : 0.035, RING_WIDTH]);
      if (wet) for (const side of [-1, 1]) m.box(MARBLE, [0, 0.17, side * RING_WIDTH * 0.48], [long, 0.06, 0.04]);
      if (wet && i % 3 === 0) m.put(DRUM, STONE, [0, 0, 0], [0.16, 0.1, 0.16]);
      if (i % (m.fine ? 4 : 3)) continue;
      for (const side of [-1, 1])
        m.lamp([0, 0.04, side * RING_WIDTH * 0.44], [0.05, 0.12, 0.05], i % 8 ? 0xffe9b0 : HOLOGRAM);
    }
  }
}

export function buildTraffic(group: THREE.Group, fine: boolean) {
  const lines = [train(group), boats(group, fine)];
  return (t: number) => {
    for (const line of lines) line(t);
  };
}
