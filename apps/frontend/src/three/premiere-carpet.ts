import * as THREE from 'three';
import { underRoof } from './ground-cover';
import { markLamp } from './lamp-light';
import type { landmarkDetails } from './landmark-details';

const HALF = 1.93;
const NEAR = -6.85;
const LENGTH = 16.14;
const TOP = 0.223;

function carpetRun(fine: boolean) {
  const run = new THREE.PlaneGeometry(HALF * 2, LENGTH, 1, fine ? 24 : 1).rotateX(-Math.PI / 2);
  run.translate(0, 0, NEAR - LENGTH / 2);
  const { position } = run.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, fine ? stageHeight(position.getZ(i)) : TOP);
  }
  run.computeVertexNormals();
  return run;
}

function stageHeight(z: number) {
  return THREE.MathUtils.lerp(0.075, TOP, THREE.MathUtils.smoothstep(NEAR - z, 0, 2.4));
}

export function premiereCarpet(
  group: THREE.Group,
  { block }: ReturnType<typeof landmarkDetails>,
  { brass, wine, pile }: { brass: THREE.Material; wine: THREE.Material; pile: THREE.Texture },
  fine: boolean
) {
  const carpet = new THREE.Mesh(
    carpetRun(fine),
    fine
      ? underRoof(new THREE.MeshStandardMaterial({ map: pile, roughness: 0.95 }))
      : new THREE.MeshBasicMaterial({ map: pile })
  );
  carpet.material.userData.surface = 'none';
  carpet.name = 'red-carpet';
  carpet.receiveShadow = true;
  group.add(carpet);
  if (fine) {
    for (let i = 0; i < 24; i++) {
      const z = NEAR - ((i + 0.5) * LENGTH) / 24;
      const height = stageHeight(z);
      for (const side of [-1, 1]) block(wine, side * (HALF + 0.012), height / 2, z, 0.03, height, LENGTH / 24);
    }
  } else {
    block(wine, 0, 0.12, -14.93, 3.86, 0.2, 16.13);
    block(brass, 0, 0.135, NEAR, 3.87, 0.062, 0.032);
  }
  const cap = fine ? brass : new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.95, 0.31) });
  const ball = new THREE.SphereGeometry(1, 10, 7);
  const pillar = new THREE.CylinderGeometry(1, 1, 1, 12);
  const rope = new THREE.TubeGeometry(
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0.26, -0.96),
      new THREE.Vector3(0, 1, -1.92)
    ),
    16,
    fine ? 0.033 : 0.047,
    7,
    false
  );
  for (const side of [-1, 1]) {
    const x = side * 2.03;
    for (let i = 0; i < 7; i++) {
      const z = -9.93 - i * 1.92;
      const base = fine ? 0.16 : 0.225;
      block(brass, x, 0.137, z, base, fine ? 0.045 : 0.12, base, 0, pillar);
      block(brass, x, 0.56, z, fine ? 0.026 : 0.047, 0.86, fine ? 0.026 : 0.047, 0, pillar);
      block(brass, x, 0.96, z, fine ? 0.045 : 0.1, 0.11, fine ? 0.045 : 0.1, 0, pillar);
      const top = fine ? 0.055 : 0.112;
      block(cap, x, fine ? 1.05 : 1.105, z, top, top, top, 0, ball);
      if (i < 6) block(wine, x, 0, z, 1, 1, 1, 0, rope);
    }
  }
  markLamp(
    group,
    { colour: 0xffe8cc, intensity: fine ? 0.9 : 0.33, reach: fine ? 11 : 8.4 },
    { x: 0.7, y: 3.63, z: -10.36 }
  );
}
