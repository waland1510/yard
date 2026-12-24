import * as THREE from 'three';
import { v3 } from '../growth';
import type { Point } from '../street-kit';
import { CRIMSON, folded, GOLD, head, JADE, leg, PALE, pearl, RED, tail } from './chinatown-dragon-parts';

const EACH = 0.36;
const LAP = 15.5;

/** Seen from above it is a long loop over the gate, near the player on the way back. */
function route() {
  const points = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2;
    const wave = Math.sin(angle * 2) * 0.9 + Math.sin(angle * 5) * 0.32;
    return v3(Math.sin(angle) * 10.2, 10.1 + 1.4 * Math.cos(angle) + wave, -12.6 - 2 * Math.cos(angle));
  });
  const curve = new THREE.CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = 420;
  return curve;
}

/** A paper ring one unit long, red above and pale below, with a frill on its back. */
function scale(fine: boolean) {
  const sides = fine ? 14 : 8;
  const rows = [
    [0.8, 0.72],
    [0.98, 0.1],
    [1.07, -0.62],
  ] as const;
  const shape = new THREE.BufferGeometry();
  const [position, color, index]: [number[], number[], number[]] = [[], [], []];
  const tone = new THREE.Color();
  rows.forEach(([r, z], row) => {
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides) * Math.PI * 2;
      const [x, y] = [Math.sin(angle), Math.cos(angle)];
      position.push(x * r, y * r, z);
      tone.copy(RED).lerp(CRIMSON, Math.max(0, y) * 0.9);
      if (y < -0.35) tone.lerp(PALE, Math.min(1, (-0.35 - y) * 2.6));
      if (row === 2) tone.lerp(GOLD, 0.75);
      if (row === 0) tone.multiplyScalar(0.55);
      color.push(tone.r, tone.g, tone.b);
    }
  });
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < sides; i++) {
      const a = row * (sides + 1) + i;
      const b = a + sides + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const add = (corners: readonly Point[], shade: THREE.Color, tip: THREE.Color) => {
    const base = position.length / 3;
    corners.forEach((corner, i) => {
      position.push(...corner);
      const { r, g, b } = i === 2 ? tip : shade;
      color.push(r, g, b);
    });
    index.push(base, base + 1, base + 2);
  };
  add(
    [
      [0, 0.95, 0.6],
      [0, 0.95, -0.7],
      [0, 1.85, -1.1],
    ],
    GOLD,
    JADE
  );
  for (const side of [-1, 1]) {
    add(
      [
        [side * 0.95, -0.2, 0.5],
        [side * 0.95, -0.2, -0.6],
        [side * 1.5, -0.42, -1],
      ],
      GOLD,
      JADE
    );
  }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  shape.setIndex(index);
  return shape;
}

const LEGS = [
  [8, -1, 0],
  [8, 1, 2.4],
  [25, -1, 1.2],
  [25, 1, 3.6],
] as const;

/** Paper and lamplight, and very much alive. It chases its pearl over the gate and never minds not catching it. */
export function paperDragon(group: THREE.Group, fine: boolean) {
  const curve = route();
  const long = curve.getLength();
  const rings = 46;
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const body = new THREE.InstancedMesh(scale(fine), paper, rings);
  const legs = new THREE.InstancedMesh(folded(leg()), paper, LEGS.length);
  for (const many of [body, legs]) {
    many.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    many.frustumCulled = false;
  }
  const [face, end, prize] = [folded(head()), folded(tail()), pearl()].map((shape) => new THREE.Mesh(shape, paper));
  const parts = fine ? [body, face, end, prize, legs] : [body, face, end, prize];
  for (const part of parts) part.name = 'paper-dragon';
  group.add(...parts);

  const [at, ahead, place] = [v3(0, 0, 0), v3(0, 0, 0), new THREE.Object3D()];
  const paddle = new THREE.Object3D();
  place.add(paddle);
  const swim = (metres: number, t: number, wave: number, out: THREE.Vector3) => {
    curve.getPointAt((((metres / long) % 1) + 1) % 1, out);
    out.y += Math.sin(metres * 1.15 - t * 1.2) * 0.34 * wave;
    return out;
  };
  const pose = (metres: number, t: number, wave = 1) => {
    swim(metres + 0.18, t, wave, ahead);
    swim(metres, t, wave, at);
    place.position.copy(at);
    place.up.set(Math.sin(metres * 0.5 - t) * 0.22, 1, 0);
    place.lookAt(ahead);
    place.scale.setScalar(1);
  };
  const girth = (i: number) =>
    0.36 + 0.29 * Math.sin(Math.min(1, i / 16) * Math.PI * 0.5) - 0.54 * Math.max(0, (i - 18) / 28) ** 1.4;

  return (t: number) => {
    const front = (t / LAP + 0.885) * long;
    for (let i = 0; i < rings; i++) {
      pose(front - 0.35 - i * EACH, t, Math.min(1, i / 5));
      const r = girth(i);
      place.scale.set(r, r, EACH * 0.86);
      place.updateMatrixWorld(true);
      body.setMatrixAt(i, place.matrixWorld);
    }
    LEGS.forEach(([ring, side, from], i) => {
      pose(front - 0.35 - ring * EACH, t);
      paddle.position.set(side * girth(ring) * 0.7, -0.2, 0);
      paddle.rotation.set(Math.sin(t * 2.6 + from) * 0.55, side < 0 ? Math.PI : 0, 0);
      place.updateMatrixWorld(true);
      legs.setMatrixAt(i, paddle.matrixWorld);
    });
    body.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
    pose(front, t, 0);
    face.position.copy(place.position);
    face.quaternion.copy(place.quaternion);
    face.scale.setScalar(1.55);
    pose(front - 0.35 - rings * EACH, t);
    end.position.copy(place.position);
    end.quaternion.copy(place.quaternion);
    pose(front + 3.1 + Math.sin(t * 1.7) * 0.45, t, 0);
    prize.position.copy(place.position);
    prize.quaternion.copy(place.quaternion);
    prize.rotateZ(t * 1.4);
  };
}
