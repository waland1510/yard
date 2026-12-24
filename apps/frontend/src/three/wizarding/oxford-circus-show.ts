import * as THREE from 'three';
import { CONE, RING } from '../front-shapes';
import type { Point, StreetKit } from '../street-kit';
import { surprises } from './oxford-circus-surprises';
import { doffing, face, lump, made, NECK, SHOULDER } from './oxford-circus-trickster';

const { smoothstep } = THREE.MathUtils;
const ROUND = 7;

interface Seat {
  y: number;
  z: number;
  size: number;
}

const painted = () => {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  paint.userData.surface = 'none';
  return paint;
};

/** Up goes the hat, and there is something else under it every time. */
export function showOff(group: THREE.Group, fine: boolean, seat: Seat) {
  const paint = painted();
  const { shape, show } = surprises(fine);
  const [head, arm, find] = [face(fine), doffing(fine), shape].map((part) => new THREE.Mesh(part, paint));
  const body = new THREE.Group();
  body.name = 'hat-trick';
  body.position.set(0, seat.y, seat.z);
  body.scale.setScalar(seat.size);
  head.position.set(...NECK);
  arm.position.set(...SHOULDER);
  find.position.set(0, 1.95, 0);
  head.add(find);
  body.add(head, arm);
  group.add(body);
  return (time: number) => {
    const t = time + 3;
    const at = t % ROUND;
    const up = smoothstep(at, 1, 1.9) - smoothstep(at, 5.6, 6.3);
    show(Math.floor(t / ROUND));
    arm.position.y = SHOULDER[1] + up * 0.2;
    arm.rotation.z = up * 0.62;
    find.visible = up > 0.02;
    find.scale.setScalar(0.9 * smoothstep(up, 0, 0.9) + 0.02);
    find.rotation.y = 0.5 * Math.sin(t * 2.2);
    find.position.y = 1.95 + 0.12 * Math.abs(Math.sin(t * 5)) * up;
    head.rotation.set(0.06 - up * 0.12, 0.2 * Math.sin(t * 0.6), 0.07 * Math.sin(t * 1.3));
  };
}

/** Its box is on the ground at `at`; the clown inside has no patience. */
export function jackInTheBox(group: THREE.Group, kit: StreetKit, [x, y, z]: Point) {
  const side = 1.1;
  kit.box('trim', 0x7a3f9c, [x, y, z], [side, 1, side], 0x2a1440);
  for (const [dx, dy] of [
    [0, 0],
    [0, 0.9],
  ])
    kit.box('trim', 0xe8b84a, [x + dx, y + dy, z], [side + 0.06, 0.1, side + 0.06]);
  kit.shape(CONE, 'trim', 0xffd36a, [x, y + 0.24, z + side / 2 + 0.02], [0.3, 0.52, 0.03]);
  kit.slab('trim', 0xc93348, [x, y + 1.45, z - side / 2 - 0.1], [side, 0.95, 0.08], [-0.16, 0, 0]);
  const spring = new THREE.Mesh(
    made(kit.fine, (shape) => {
      const coils = kit.fine ? 9 : 5;
      for (let i = 0; i < coils; i++)
        shape.shape(RING, 'solid', 0xd8a83c, [0, i / coils, 0], [0.24, 0.24, 0.9], [Math.PI / 2, 0, 0]);
    }),
    painted()
  );
  const clown = new THREE.Mesh(
    made(kit.fine, (shape) => {
      lump(shape, 0xe8892a, [0, 0.12, 0], [0.42, 0.14, 0.42]);
      lump(shape, 0xffe6cf, [0, 0.5, 0], [0.38, 0.4, 0.36]);
      lump(shape, 0xd13a46, [0, 0.46, 0.38], [0.11, 0.11, 0.11]);
      lump(shape, 0x8a1f2c, [0, 0.3, 0.3], [0.2, 0.08, 0.08]);
      for (const end of [-1, 1]) {
        lump(shape, 0x1a1016, [end * 0.14, 0.58, 0.32], [0.05, 0.08, 0.04]);
        lump(shape, 0x2f8f7a, [end * 0.38, 0.6, 0], [0.18, 0.2, 0.2]);
      }
      shape.shape(CONE, 'solid', 0x7a3f9c, [0, 0.8, 0], [0.26, 0.62, 0.26], [0, 0, 0.14]);
      lump(shape, 0xffd36a, [-0.09, 1.44, 0], [0.09, 0.09, 0.09]);
    }),
    spring.material
  );
  for (const part of [spring, clown]) {
    part.name = 'jack-in-the-box';
    group.add(part);
  }
  return (time: number) => {
    const at = (time + 1.2) % 5.5;
    const sway = Math.exp(-at * 0.9) * Math.sin(at * 11);
    const long = (1.05 + 0.4 * sway) * smoothstep(at, 0, 0.12) * (1 - smoothstep(at, 4.6, 5.3)) + 0.04;
    spring.position.set(x, y + 0.92, z);
    spring.scale.set(1, long, 1);
    clown.position.set(x, y + 0.92 + long, z);
    clown.rotation.set(0, 0, 0.3 * sway);
    clown.visible = long > 0.2;
  };
}
