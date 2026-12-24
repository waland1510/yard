import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { garlands } from './oxford-garlands';
import { SIDE_STREET } from './street-plan';

const PAINTS = [0x191830, 0x831336, 0x25496f, 0x9a9ca3] as const;
const CROSSING = (SIDE_STREET.from + SIDE_STREET.to) / 2;

const box = (
  colour: THREE.Color,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number]
) => dyed(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour);

function dyed(geometry: THREE.BufferGeometry, { r, g, b }: THREE.Color): THREE.BufferGeometry {
  const { count } = geometry.attributes.position;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.deleteAttribute('uv');
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

function side(outline: readonly (readonly [number, number])[], width: number, round: number) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth: width - round * 2,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: 2,
  }).translate(0, 0, round - width / 2);
}

const white = new THREE.Color(1, 1, 1);

function saloon(): THREE.BufferGeometry {
  const [glass, dark, rim] = [new THREE.Color(0x05070c), new THREE.Color(0x060607), new THREE.Color(0x55585f)];
  const body = [
    [-2.12, 0.34],
    [2.08, 0.34],
    [2.14, 0.62],
    [1.95, 0.84],
    [0.95, 0.95],
    [-1.55, 0.98],
    [-2.12, 0.9],
  ] as const;
  const cabin = [
    [-1.6, 0.9],
    [1.0, 0.9],
    [0.42, 1.4],
    [-0.98, 1.42],
  ] as const;
  const wheels = [-1.33, 1.33].flatMap((x) =>
    [-0.86, 0.86].flatMap((z) => [
      dyed(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14).rotateX(Math.PI / 2).translate(x, 0.32, z), dark),
      dyed(new THREE.CylinderGeometry(0.19, 0.19, 0.22, 10).rotateX(Math.PI / 2).translate(x, 0.32, z), rim),
    ])
  );
  return mergeGeometries([
    dyed(side(body, 1.8, 0.09), white),
    dyed(side(cabin, 1.5, 0.05), glass),
    box(white, [-0.28, 1.42, 0], [1.3, 0.05, 1.36]),
    ...wheels,
  ]);
}

const RED = new THREE.Color(4, 0.02, 0.07);
const LAMP = new THREE.Color(4, 3.7, 2.6);

const saloonLamps = () =>
  mergeGeometries(
    [-0.66, 0.66].flatMap((z) => [
      box(LAMP, [2.06, 0.68, z], [0.1, 0.13, 0.32]),
      box(RED, [-2.1, 0.74, z], [0.08, 0.13, 0.34]),
    ])
  );

function blocks(): THREE.BufferGeometry {
  const [glass, dark] = [new THREE.Color(0x201637), new THREE.Color(0x0d0a1b)];
  return mergeGeometries([
    box(white, [0, 0.67, 0], [4.2, 0.86, 1.85]),
    box(glass, [-0.18, 1.28, 0], [2.64, 0.56, 1.72]),
    box(white, [-0.18, 1.59, 0], [2.48, 0.11, 1.74]),
    ...[-1, 1].map((end) => box(dark, [end * 1.36, 0.3, 0], [0.64, 0.58, 1.9])),
    ...[-1, 1].flatMap((lane) => [
      box(LAMP, [1.89, 0.81, lane * 0.91], [0.46, 0.21, 0.09]),
      box(RED, [-1.89, 0.81, lane * 0.91], [0.46, 0.21, 0.09]),
    ]),
  ]);
}

export function oxfordRoads(group: THREE.Group, fine: boolean) {
  const roads = new THREE.Group();
  roads.rotation.y = -group.rotation.y;
  group.add(roads);
  garlands(roads, fine);

  const cars = Array.from({ length: 16 }, (_, i) => ({
    yaw: (Math.floor(i / 4) * Math.PI) / 2,
    side: i % 2 === 0 ? 1 : -1,
    offset: Math.floor((i % 4) / 2) * 16 + (((i % 2) * 7 + Math.floor(i / 4) * 3) % 16),
    paint: PAINTS[i % 4],
  }));
  const fleet = new THREE.InstancedMesh(
    fine ? saloon() : blocks(),
    fine
      ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3 })
      : new THREE.MeshBasicMaterial({ vertexColors: true }),
    cars.length
  );
  fleet.name = 'cross-traffic';
  const paint = new THREE.Color();
  cars.forEach((car, i) => fleet.setColorAt(i, paint.set(car.paint)));
  const moving = [fleet];
  if (fine) {
    const lamps = new THREE.InstancedMesh(
      saloonLamps(),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
      cars.length
    );
    lamps.name = 'cross-traffic-lamps';
    moving.push(lamps);
  }
  for (const mesh of moving) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    roads.add(mesh);
  }
  const root = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  function tick(time: number) {
    cars.forEach(({ side: lane, yaw, offset }, i) => {
      const x = ((time * (lane === 1 ? 6.8 : 5.2) + offset) % 32) - 16;
      root.position.set(x * lane, 0, CROSSING - lane * 2.1).applyAxisAngle(up, yaw);
      root.rotation.y = yaw + (lane === 1 ? 0 : Math.PI);
      root.updateMatrix();
      for (const mesh of moving) mesh.setMatrixAt(i, root.matrix);
    });
    for (const mesh of moving) mesh.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}
