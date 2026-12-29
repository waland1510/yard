import * as THREE from 'three';
import { surprises } from './oxford-circus-surprises';
import { doffing, face, NECK, SHOULDER } from './oxford-circus-trickster';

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
