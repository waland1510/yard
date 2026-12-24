import * as THREE from 'three';
import type { Stage } from '../world-set';

/** In the middle of the study window, on the inside of the blind on the fine tier and in front of the glass otherwise. */
const SPOT = { x: 3.27, y: 4.74, near: -18.56, behind: -18.88 };

/** Somebody pacing behind the study blind. The shapes stand on y = 0 and must fit 1.9 m. */
export function studyShade({ group, fine, onTick }: Stage, shapes: readonly THREE.Shape[], colour: number) {
  const shade = new THREE.Mesh(
    new THREE.ShapeGeometry([...shapes], 6),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9, fog: false })
  );
  shade.name = 'study-shade';
  shade.position.set(SPOT.x, SPOT.y, fine ? SPOT.behind : SPOT.near);
  group.add(shade);
  onTick((t) => {
    const pace = Math.sin(t * 0.46 + 0.5);
    shade.position.x = SPOT.x + 0.2 * Math.tanh(3.6 * pace);
    shade.position.y = SPOT.y + 0.012 * Math.abs(Math.sin(t * 2.6)) * (1 - pace * pace);
  });
}

type Line = readonly (readonly [x: number, y: number])[];

export function cutOut(line: Line): THREE.Shape {
  const shape = new THREE.Shape();
  line.forEach(([x, y], i) => {
    shape[i ? 'lineTo' : 'moveTo'](x, y);
  });
  return shape;
}

export const oval = (x: number, y: number, w: number, h: number): THREE.Shape => {
  const shape = new THREE.Shape();
  shape.absellipse(x, y, w, h, 0, Math.PI * 2, false, 0);
  return shape;
};
