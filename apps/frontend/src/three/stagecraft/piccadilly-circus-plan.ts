import type * as THREE from 'three';
import type { LampMark } from '../lamp-light';

const ANGLE = 0.49;
const PLANE = 0.5;
/** The three walls London hangs its screens on. */
export const FACETS = [-1, 0, 1].map((side) => ({
  side,
  x: side * (8.4 + (Math.cos(ANGLE) * 11.65) / 2),
  z: -24 - (side ? (Math.sin(ANGLE) * 11.65) / 2 : 0),
  yaw: side * ANGLE,
  middle: (-side * 1.15) / 2,
}));

/** Hangs one picture on each wall, from left to right. The outer two show a margin all round. */
export function hung(group: THREE.Group, pictures: readonly { picture: THREE.Mesh }[]) {
  for (const [i, { picture }] of pictures.entries()) {
    const { x, z, yaw, middle } = FACETS[i];
    picture.position.set(
      x + middle * Math.cos(yaw) + PLANE * Math.sin(yaw),
      i === 1 ? 5.25 : 4.84,
      z - middle * Math.sin(yaw) + PLANE * Math.cos(yaw)
    );
    picture.rotation.y = yaw;
    if (i !== 1) picture.scale.setScalar(0.94);
    group.add(picture);
  }
}

/** Neon colours give way to the world's own light. */
export function relit(london: THREE.Group, colours: readonly number[], strength = 1) {
  const marks = (london.userData.lamps ?? []) as LampMark[];
  marks.forEach((mark, i) => {
    mark.colour = colours[i % colours.length];
    mark.intensity *= strength;
  });
}
