import * as THREE from 'three';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { makeRng, pickFloat } from '../rng';
import { dollPaint } from './film-dusk';
import { offshore } from './film-map';
import { SEA_LEVEL } from './film-sea';
import { type Point, Toybox } from './film-toybox';
import { flamingo, lipstick } from './film-toys';

const [CREAM, PEARL, ROSE, GOLD] = [0xfff0dc, 0xfff8f0, 0xe0619c, 0xf6c45c];

/** Stretches of the lagoon with no bridge over them. */
const PONDS = [
  [5.3, 34.8],
  [-7.2, 34.5],
  [-12.9, 34.5],
  [17.5, 29.4],
  [17.5, 24.4],
  [22, -0.4],
  [32.2, -0.5],
  [43.2, -0.5],
] as const;
const HEART = 1.12;

function modelled(fine: boolean, draw: (box: Toybox) => void): THREE.BufferGeometry {
  const box = new Toybox(fine);
  draw(box);
  const { plaster, neon } = box.shapes();
  neon?.dispose();
  return plaster ?? new THREE.BufferGeometry();
}

const swanBoat = (fine: boolean) =>
  modelled(fine, (box) => {
    box.ball(PEARL, [0, 0.12, 0], [0.24, 0.17, 0.4]);
    for (const side of [-1, 1])
      box.put('ball', CREAM, [side * 0.2, 0.22, -0.08], [0.08, 0.16, 0.32], [0, 0, side * -0.3]);
    const neck: Point[] = [
      [0, 0.16, 0.3],
      [0, 0.42, 0.46],
      [0, 0.66, 0.36],
      [0, 0.74, 0.46],
    ];
    neck.slice(1).forEach((to, i) => box.rod(PEARL, neck[i], to, 0.065 - i * 0.008));
    box.ball(PEARL, [0, 0.72, 0.5], [0.075, 0.075, 0.11]);
    box.put('cone', 0xff8a5c, [0, 0.7, 0.58], [0.04, 0.14, 0.04], [Math.PI / 2, 0, 0]);
    box.put('box', ROSE, [0, 0.22, -0.02], [0.24, 0.1, 0.3]);
    box.ring(GOLD, [0, 0.74, 0.46], 0.07, 0.8);
  });

const yacht = (fine: boolean) =>
  modelled(fine, (box) => {
    box.box(PEARL, [0, 0, -0.1], [0.62, 0.3, 1.5]);
    box.put('pyramid', PEARL, [0, 0.15, 0.62], [0.62, 0.95, 0.3], [Math.PI / 2, 0, 0]);
    box.box(ROSE, [0, 0.2, -0.1], [0.65, 0.06, 1.52]);
    box.box(CREAM, [0, 0.3, -0.25], [0.44, 0.22, 0.8]);
    box.box(0x57c9c4, [0, 0.38, -0.25], [0.46, 0.08, 0.72]);
    box.rod(GOLD, [0, 0.3, 0.2], [0, 2.1, 0.2], 0.03);
    for (const [colour, turn, wide] of [
      [0xffb2d2, 0, 0.95],
      [PEARL, Math.PI, 0.6],
    ])
      box.at([0, 0.46, 0.2], turn, 1, () => box.put('pyramid', colour, [0, 0, -wide / 2 - 0.03], [0.03, 1.55, wide]));
  });

function afloat(name: string, geometry: THREE.BufferGeometry, count: number, clear: number) {
  const fleet = new THREE.InstancedMesh(geometry, dollPaint({ clear }), count);
  fleet.name = name;
  fleet.frustumCulled = false;
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return fleet;
}

/** Two swans to a heart, each drawing its own half. */
function swans(group: THREE.Group, fine: boolean) {
  const fleet = afloat('swans', swanBoat(fine), PONDS.length * 2, 1);
  group.add(fleet);
  const pose = new THREE.Object3D();
  pose.scale.setScalar(0.92);
  const across = (a: number) => Math.sin(a) ** 3 * HEART;
  const along = (a: number) =>
    ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16) * HEART;
  return (t: number) => {
    PONDS.forEach(([x, z], i) => {
      const lap = ((t * 0.05 + i * 0.37) % 1) * Math.PI;
      for (const side of [0, 1]) {
        const way = side ? -1 : 1;
        pose.position.set(x + way * across(lap), 0.03, z - along(lap));
        const ahead = lap + 0.02;
        pose.rotation.y = Math.atan2(way * (across(ahead) - across(lap)), along(lap) - along(ahead));
        pose.updateMatrix();
        fleet.setMatrixAt(i * 2 + side, pose.matrix);
      }
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}

function yachts(group: THREE.Group, fine: boolean) {
  const rng = makeRng(0x5ea);
  const berths = Array.from({ length: 12 }, (_, i) => ({
    at: offshore(0.16 + (i / 11) * 0.62, pickFloat(rng, 5, 22)),
    size: pickFloat(rng, 1.3, 2),
    phase: rng() * Math.PI * 2,
  }));
  const fleet = afloat('yachts', yacht(fine), berths.length, 1.7);
  group.add(fleet);
  const pose = new THREE.Object3D();
  return (t: number) => {
    berths.forEach(({ at, size, phase }, i) => {
      const lap = t * 0.07 + phase;
      pose.position.set(at.x + Math.cos(lap) * 3.4, SEA_LEVEL - 0.05, at.z + Math.sin(lap) * 3.4);
      pose.rotation.set(0.03 * Math.sin(t + phase), -lap, 0.05 * Math.sin(t * 0.8 + phase));
      pose.scale.setScalar(size);
      pose.updateMatrix();
      fleet.setMatrixAt(i, pose.matrix);
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}

/** Blown up for one bather, evidently a big one. */
function lostFloat(group: THREE.Group, fine: boolean) {
  const [x, z] = [-81, -21];
  const float = afloat(
    'flamingo',
    modelled(fine, (box) => flamingo(box, [0, 0, 0], 0, 1)),
    1,
    2.1
  );
  group.add(float);
  const pose = new THREE.Object3D();
  pose.scale.setScalar(10);
  return (t: number) => {
    pose.position.set(x, SEA_LEVEL + 0.12 * Math.sin(t * 0.9), z);
    pose.rotation.set(0.04 * Math.sin(t * 0.9), 0.9 + 0.35 * Math.sin(t * 0.08), 0.05 * Math.sin(t * 0.7));
    pose.updateMatrix();
    float.setMatrixAt(0, pose.matrix);
    float.instanceMatrix.needsUpdate = true;
  };
}

/** Two arms of stone where the lagoon meets the sea, and a lipstick to steer by. */
export function harbour(box: Toybox) {
  const length = RIVER.getLength();
  const inside: THREE.Vector3[] = [];
  for (let d = 0; d < length; d += 1.6) {
    const at = RIVER.getPointAt(d / length);
    if (at.x > -80.5 && at.x < -64) inside.push(at);
  }
  for (const side of [-1, 1]) {
    const edge = inside.map((at, i) => {
      const from = inside[Math.max(0, i - 1)];
      const to = inside[Math.min(inside.length - 1, i + 1)];
      const out = new THREE.Vector3(to.z - from.z, 0, from.x - to.x).normalize();
      return at.clone().addScaledVector(out, side * (RIVER_HALF_WIDTH + 0.35));
    });
    edge.slice(1).forEach((to, i) => {
      const from = edge[i];
      const middle = from.clone().lerp(to, 0.5);
      const turn = Math.atan2(to.x - from.x, to.z - from.z);
      box.put('box', CREAM, [middle.x, 0, middle.z], [0.95, 0.4, from.distanceTo(to) + 0.1], [0, turn, 0]);
      box.bead(0xffd27d, [to.x, 0.52, to.z], 0.1, 2);
    });
    const { x, z } = edge[0];
    box.drum(CREAM, [x, 0, z], 1.5, 0.45);
    if (side > 0) box.drum(PEARL, [x, 0.45, z], 0.6, 0.8);
    else lipstick(box, [x, 0.45, z], 3.1, 0xff5f8c, -1.2, 1.1);
  }
}

export function buildFleet(group: THREE.Group, fine: boolean) {
  const sailors = [swans(group, fine), yachts(group, fine), lostFloat(group, fine)];
  return (t: number) => {
    for (const sail of sailors) sail(t);
  };
}
