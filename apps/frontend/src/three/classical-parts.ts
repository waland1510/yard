import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hole } from './front-shapes';
import { lathed, type Profile } from './lathe';

const placed = (
  geometry: THREE.BufferGeometry,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
  [tilt, turn, roll]: readonly [number, number, number] = [0, 0, 0]
) =>
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, roll, 'YXZ')),
      new THREE.Vector3(w, h, d)
    )
  );

function merged(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const whole = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return whole;
}

export function cutWall(width: number, height: number, depth: number, holes: readonly Hole[]): THREE.ExtrudeGeometry {
  const half = width / 2;
  const face = new THREE.Shape();
  face.moveTo(-half, 0).lineTo(half, 0).lineTo(half, height).lineTo(-half, height).closePath();
  for (const { x, y, w, h, arched } of holes) {
    const [l, r] = [x - w / 2, x + w / 2];
    const gap = new THREE.Path();
    gap.moveTo(l, y);
    if (arched) {
      const spring = y + h - w / 2;
      gap
        .lineTo(l, spring)
        .absarc(x, spring, w / 2, Math.PI, 0, true)
        .lineTo(r, y);
    } else
      gap
        .lineTo(l, y + h)
        .lineTo(r, y + h)
        .lineTo(r, y);
    gap.closePath();
    face.holes.push(gap);
  }
  return new THREE.ExtrudeGeometry(face, { depth, bevelEnabled: false, curveSegments: 9 });
}

export function archFrame(w: number, h: number, band: number, depth: number): THREE.ExtrudeGeometry {
  const spring = h - w / 2;
  const outer = w / 2 + band;
  const face = new THREE.Shape();
  face.moveTo(-outer, 0).lineTo(-outer, spring).absarc(0, spring, outer, Math.PI, 0, true).lineTo(outer, 0);
  face
    .lineTo(w / 2, 0)
    .lineTo(w / 2, spring)
    .absarc(0, spring, w / 2, 0, Math.PI, false)
    .lineTo(-w / 2, 0);
  face.closePath();
  return new THREE.ExtrudeGeometry(face, { depth, bevelEnabled: false, curveSegments: 9 });
}

export function columnShaft(flutes: number): THREE.BufferGeometry {
  const sides = flutes ? flutes * 4 : 20;
  const shaft = new THREE.CylinderGeometry(1, 1, 1, sides, 4, true).translate(0, 0.5, 0);
  const { position } = shaft.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const groove =
      flutes && y > 0.01 && y < 0.99 ? 0.9 + 0.1 * Math.abs(Math.cos(((i % (sides + 1)) * Math.PI) / 4)) : 1;
    const r = (1 - 0.15 * Math.max(0, (y - 0.28) / 0.72) ** 1.4) * groove;
    position.setX(i, position.getX(i) * r);
    position.setZ(i, position.getZ(i) * r);
  }
  shaft.computeVertexNormals();
  return shaft;
}

export const ATTIC_BASE: Profile = [
  [1.36, 0],
  [1.42, 0.16],
  [1.36, 0.34],
  [1.2, 0.42],
  [1.14, 0.58],
  [1.2, 0.72],
  [1.25, 0.82],
  [1.18, 0.95],
  [1, 1],
];

export function leafCapital(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [
    lathed(
      [
        [0.98, 0],
        [0.98, 0.06],
        [0.88, 0.08],
        [0.9, 0.5],
        [1.12, 0.84],
      ],
      14
    ),
  ];
  for (const [row, tall, out] of [
    [0, 0.24, 1.02],
    [0.5, 0.4, 1.08],
  ] as const) {
    for (let i = 0; i < 8; i++) {
      const a = ((i + row) * Math.PI) / 4;
      const leaf = new THREE.SphereGeometry(1, 5, 4);
      pieces.push(
        placed(leaf, [Math.sin(a) * out, 0.1 + tall * 0.86, Math.cos(a) * out], [0.3, tall, 0.12], [0.2, a, 0])
      );
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const scroll = new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2);
    pieces.push(
      placed(scroll, [Math.sin(a) * 1.44, 0.76, Math.cos(a) * 1.44], [0.24, 0.13, 0.3], [0, a + Math.PI / 2, 0])
    );
  }
  pieces.push(placed(new THREE.BoxGeometry(), [0, 0.94, 0], [2.7, 0.12, 2.7]));
  return merged(pieces);
}

export const BALUSTER: Profile = [
  [0.5, 0],
  [0.5, 0.1],
  [0.3, 0.14],
  [0.46, 0.32],
  [0.4, 0.46],
  [0.22, 0.72],
  [0.32, 0.84],
  [0.5, 0.9],
  [0.5, 1],
];

export const URN: Profile = [
  [0.3, 0],
  [0.3, 0.07],
  [0.12, 0.14],
  [0.16, 0.22],
  [0.42, 0.42],
  [0.46, 0.6],
  [0.36, 0.68],
  [0.4, 0.73],
  [0.2, 0.82],
  [0.07, 0.94],
  [0, 1],
];

/** One metre tall, looking along z. */
export function stoneFigure(reach: -1 | 0 | 1): THREE.BufferGeometry {
  const robe = lathed(
    [
      [0.17, 0],
      [0.18, 0.04],
      [0.15, 0.2],
      [0.13, 0.42],
      [0.115, 0.56],
      [0.14, 0.68],
      [0.15, 0.77],
      [0.09, 0.83],
      [0.04, 0.86],
    ],
    15
  );
  const { position } = robe.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const fold = 1 + 0.13 * Math.max(0, 0.75 - y) * Math.sin(Math.atan2(x, z) * 7 + y * 5 + reach);
    position.setXYZ(i, x * fold + 0.02 * Math.sin(y * 4) * reach, y, z * fold * 0.78);
  }
  robe.computeVertexNormals();
  const limb = () => new THREE.CylinderGeometry(0.8, 1, 1, 6);
  const pieces = [
    robe,
    placed(new THREE.SphereGeometry(1, 9, 7), [0, 0.925, 0.012], [0.053, 0.072, 0.06]),
    placed(limb(), [-0.145, 0.64, 0.03], [0.036, 0.26, 0.036], [0.35, 0, -0.16]),
    placed(limb(), [-0.12, 0.52, 0.11], [0.03, 0.2, 0.03], [1.25, 0, 0.5]),
    placed(new THREE.BoxGeometry(), [-0.06, 0.55, 0.16], [0.11, 0.15, 0.04], [0.3, 0.2, 0]),
  ];
  if (reach) {
    pieces.push(placed(limb(), [0.18 * reach, 0.84, 0.03], [0.034, 0.25, 0.034], [0.2, 0, -0.95 * reach]));
    pieces.push(placed(new THREE.CylinderGeometry(1, 1, 1, 5), [0.29 * reach, 0.62, 0.04], [0.012, 1.24, 0.012]));
  } else {
    pieces.push(placed(limb(), [0.145, 0.64, 0.03], [0.036, 0.26, 0.036], [0.3, 0, 0.16]));
    pieces.push(placed(limb(), [0.1, 0.5, 0.1], [0.03, 0.2, 0.03], [1.2, 0, -0.6]));
  }
  return merged(pieces);
}

/** One metre long, facing +x. */
export function stoneHorse(): THREE.BufferGeometry {
  const ball = () => new THREE.SphereGeometry(1, 8, 6);
  const leg = () => new THREE.CylinderGeometry(1, 0.6, 1, 5);
  return merged([
    placed(ball(), [0, 0.62, 0], [0.34, 0.17, 0.14], [0, 0, 0.12]),
    placed(ball(), [0.33, 0.8, 0], [0.12, 0.22, 0.09], [0, 0, -0.6]),
    placed(ball(), [0.47, 0.95, 0], [0.13, 0.07, 0.06], [0, 0, -0.35]),
    placed(ball(), [-0.38, 0.6, 0], [0.05, 0.22, 0.05], [0, 0, -0.5]),
    placed(leg(), [0.32, 0.52, 0.06], [0.04, 0.3, 0.04], [0, 0, 1.1]),
    placed(leg(), [0.44, 0.38, 0.06], [0.03, 0.24, 0.03], [0, 0, -0.2]),
    placed(leg(), [0.24, 0.32, -0.04], [0.04, 0.6, 0.04], [0, 0, 0.12]),
    placed(leg(), [-0.24, 0.3, 0.06], [0.05, 0.6, 0.05], [0, 0, -0.14]),
    placed(leg(), [-0.32, 0.3, -0.04], [0.05, 0.6, 0.05], [0, 0, 0.1]),
  ]);
}
