import * as THREE from 'three';
import { type CathedralFinish, cathedralColumn, type Details, gildedCross } from './cathedral-finish';
import { lathed } from './lathe';

const DOME_CENTRE = -43;
const [SPRING, RADIUS, RISE] = [22.95, 7.35, 7.95];
const BAYS = 32;

function drum(details: Details, finish: CathedralFinish, fine: boolean) {
  const { block, round } = details;
  const { stone, marble, shade, recess, baluster } = finish;
  const ring = (y: number, r: number, h: number, material: THREE.Material) =>
    block(material, 0, y, DOME_CENTRE, r, h, r, 0, round);
  const around = (count: number, r: number, set: (x: number, z: number, a: number, i: number) => void, from = 0) => {
    for (let i = 0; i < count; i++) {
      const a = from + (i * Math.PI * 2) / count;
      set(Math.sin(a) * r, DOME_CENTRE + Math.cos(a) * r, a, i);
    }
  };
  ring(8, 8.7, 16, stone);
  ring(17.6, 6.95, 5.65, fine ? shade : recess);
  for (const y of [14.65, 15.14, 19.33]) ring(y, 9.03, 0.31, marble);
  ring(19.62, 8.75, 0.3, stone);
  ring(19.86, 9.1, 0.2, marble);
  around(BAYS, 8.28, (x, z) => cathedralColumn(details, finish, [x, 15.22, z], 0.29, 4.02, false));
  const half = Math.PI / BAYS;
  around(
    BAYS,
    7.86,
    (x, z, a, i) => {
      if (i % 4 === 1) {
        block(stone, x, 17.2, z, 1.1, 4.1, 0.7, a);
        block(recess, x * 1.036, 17.1, DOME_CENTRE + (z - DOME_CENTRE) * 1.036, 0.62, 2.3, 0.2, a);
      } else if (fine) block(recess, x * 0.892, 17, DOME_CENTRE + (z - DOME_CENTRE) * 0.892, 0.86, 2.5, 0.12, a);
    },
    half
  );
  if (fine) {
    around(160, 8.74, (x, z) => block(marble, x, 19.96, z, 0.2, 0.62, 0.2, 0, baluster));
    const rail = lathed(
      [
        [8.58, 0.58],
        [8.92, 0.58],
        [8.92, 0.74],
        [8.58, 0.74],
      ],
      64
    );
    block(marble, 0, 19.96, DOME_CENTRE, 1, 1, 1, 0, rail);
    around(BAYS, 8.76, (x, z, a) => block(marble, x, 20.34, z, 0.3, 0.8, 0.38, a));
    around(64, 8.86, (x, z, a) => block(stone, x, 19.13, z, 0.2, 0.16, 0.34, a));
  } else ring(20.3, 8.8, 0.74, marble);
  ring(21.3, 7.42, 2.9, stone);
  around(BAYS, 7.45, (x, z, a) => block(marble, x, 21.25, z, 0.42, 2.6, 0.2, a));
  around(BAYS, 7.4, (x, z, a) => block(recess, x, 21.35, z, 0.62, 1.1, 0.16, a), half);
  ring(22.62, 7.86, 0.26, marble);
  ring(22.88, 7.62, 0.3, stone);
}

function lantern(details: Details, finish: CathedralFinish) {
  const { block, round } = details;
  const { stone, marble, recess, lead, gold, sphere } = finish;
  const ring = (y: number, r: number, h: number, material: THREE.Material) =>
    block(material, 0, y, DOME_CENTRE, r, h, r, 0, round);
  ring(30.93, 2.02, 0.43, marble);
  ring(32.38, 1.12, 2.68, recess);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    block(stone, 1.5 * Math.sin(a), 32.37, DOME_CENTRE + 1.5 * Math.cos(a), 0.17, 2.4, 0.17, 0, round);
  }
  ring(33.6, 1.86, 0.36, marble);
  block(lead, 0, 33.74, DOME_CENTRE, 1.48, 1.2, 1.48, 0, sphere);
  block(gold, 0, 35, DOME_CENTRE, 0.42, 0.42, 0.42, 0, sphere);
  gildedCross(details, finish, 0, 35.28, DOME_CENTRE, 1.91);
}

export function cathedralDome(group: THREE.Group, details: Details, finish: CathedralFinish, fine: boolean) {
  drum(details, finish, fine);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), finish.lead);
  dome.name = 'great-dome';
  dome.position.set(0, SPRING, DOME_CENTRE);
  dome.scale.y = RISE / RADIUS;
  group.add(dome);
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * 1.31) / 15;
      return new THREE.Vector3(0, (RISE + 0.02) * Math.sin(a), (RADIUS + 0.02) * Math.cos(a));
    })
  );
  const rib = new THREE.TubeGeometry(curve, 24, 0.105, 6, false);
  for (let i = 0; i < BAYS; i++) {
    details.block(finish.ribs, 0, SPRING, DOME_CENTRE, 1, 1, 1, ((i + 0.5) * Math.PI * 2) / BAYS, rib);
  }
  lantern(details, finish);
}
