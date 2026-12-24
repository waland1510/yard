import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import { flock } from '../stagecraft/camden-market-tools';
import type { Point, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

/** The right wing, hinged on the y axis and lying in the xy plane: a dark rim, the colour, a pale heart of it, dots. */
function wing() {
  const outline = (grow: number) => {
    const shape = new THREE.Shape();
    const at = (x: number, y: number) => [x * grow + 0.03 * (1 - grow), y * grow] as const;
    shape.moveTo(...at(0, 0.06));
    shape.bezierCurveTo(...at(0.16, 0.5), ...at(0.56, 0.62), ...at(0.6, 0.4));
    shape.bezierCurveTo(...at(0.62, 0.2), ...at(0.4, 0.03), ...at(0.28, 0));
    shape.bezierCurveTo(...at(0.46, -0.06), ...at(0.5, -0.28), ...at(0.34, -0.4));
    shape.bezierCurveTo(...at(0.2, -0.48), ...at(0.06, -0.26), ...at(0, -0.05));
    return new THREE.ShapeGeometry(shape, 8);
  };
  const [spots, tones, order]: number[][] = [[], [], []];
  const lay = (shape: THREE.BufferGeometry, tone: Point, z: number, [dx, dy]: readonly [number, number] = [0, 0]) => {
    for (const face of [1, -1]) {
      const first = spots.length / 3;
      const { position } = shape.attributes;
      for (let i = 0; i < position.count; i++) {
        spots.push(position.getX(i) + dx, position.getY(i) + dy, z * face);
        tones.push(...tone);
      }
      for (let i = 0; i < (shape.index?.count ?? 0); i++) order.push(first + (shape.index?.getX(i) ?? 0));
    }
    shape.dispose();
  };
  lay(outline(1), [0.62, 0.12, 0.36], 0);
  lay(outline(0.84), [1, 1, 1], 0.004);
  lay(outline(0.5), [1.25, 1.2, 1.2], 0.008);
  lay(new THREE.PlaneGeometry(0.04, 0.5), [0.42, 0.1, 0.28], 0.01, [0.02, -0.04]);
  for (const [x, y, r] of [
    [0.5, 0.44, 0.032],
    [0.42, 0.5, 0.024],
    [0.54, 0.34, 0.024],
    [0.34, -0.31, 0.03],
    [0.24, -0.35, 0.022],
  ])
    lay(new THREE.CircleGeometry(r, 8), [1.5, 1.4, 1.2], 0.012, [x, y]);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.setIndex(order);
  shape.computeVertexNormals();
  return shape;
}

function body(kit: StreetKit) {
  kit.ball('solid', 0x7a2f58, [0, 0, 0], [0.032, 0.15, 0.032]);
  kit.ball('solid', 0x7a2f58, [0, -0.2, 0], [0.025, 0.13, 0.025]);
  kit.ball('solid', 0x8f3d6a, [0, 0.18, 0], [0.042, 0.042, 0.042]);
  for (const side of [-1, 1]) {
    kit.rod('solid', 0x7a2f58, [0, 0.2, 0], [side * 0.1, 0.36, 0.03], 0.007);
    kit.ball('solid', 0xff5fa8, [side * 0.1, 0.36, 0.03], [0.018, 0.018, 0.018]);
  }
}

interface Path {
  at: Point;
  reach: Point;
  pace: number;
  size: number;
  colour: number;
  /** Sits still and opens and closes its wings. */
  resting?: boolean;
}

const PATHS: readonly Path[] = [
  { at: [-1.7, 2.7, -8.8], reach: [1.5, 0.5, 0.9], pace: 0.42, size: 1.15, colour: 0xff9ccb },
  { at: [2.1, 3.6, -9.6], reach: [1.3, 0.55, 0.8], pace: 0.36, size: 1.05, colour: 0x8fdcf5 },
  { at: [-3.6, 4.6, -8.2], reach: [1.2, 0.5, 0.6], pace: 0.31, size: 1.2, colour: 0xffd873 },
  { at: [-6.35, 2.86, -11.35], reach: [0, 0, 0], pace: 1, size: 0.95, colour: 0xc6a8ff, resting: true },
  { at: [4.9, 5.5, -7.7], reach: [1.1, 0.6, 0.6], pace: 0.38, size: 1.1, colour: 0xff86b8 },
  { at: [0.2, 6.75, -10.5], reach: [2.6, 0.5, 1], pace: 0.27, size: 1.0, colour: 0xa6ecd2 },
];

export function butterflies({ group, fine, onTick }: Stage) {
  const paths = fine ? PATHS : PATHS.slice(0, 5);
  const silk = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  silk.userData.surface = 'none';
  const wings = new THREE.InstancedMesh(wing(), silk, paths.length * 2);
  wings.name = 'butterfly-wings';
  wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wings.frustumCulled = false;
  markRestless(wings);
  paths.forEach(({ colour }, i) => {
    for (const side of [0, 1]) wings.setColorAt(i * 2 + side, new THREE.Color(colour));
  });
  group.add(wings);
  const bodies = fine ? flock(group, 'butterfly-bodies', paths.length, body) : undefined;
  const fly = (each: THREE.Object3D, i: number, t: number) => {
    const { at, reach, pace, size, resting } = paths[i];
    const a = t * pace + i * 1.9;
    each.position.set(
      at[0] + Math.sin(a) * reach[0],
      at[1] + Math.sin(a * 1.7 + i) * reach[1] + (resting ? 0 : 0.06 * Math.sin(t * 7 + i)),
      at[2] + Math.cos(a * 0.8) * reach[2]
    );
    each.rotation.set(resting ? -0.95 : -0.45, 0.35 * Math.sin(a * 1.3 + i), resting ? 0.4 : -0.5 * Math.cos(a));
    each.scale.setScalar(size);
  };
  const [frame, hinge] = [new THREE.Object3D(), new THREE.Object3D()];
  frame.add(hinge);
  onTick((t) => {
    bodies?.pose((each, i) => fly(each, i, t));
    paths.forEach(({ resting }, i) => {
      fly(frame, i, t);
      const flap = resting ? 0.75 + 0.6 * Math.sin(t * 1.4) : 0.35 + 0.85 * Math.sin(t * 7 + i * 2);
      for (const side of [0, 1]) {
        hinge.scale.set(side ? -1 : 1, 1, 1);
        hinge.rotation.y = side ? flap : -flap;
        frame.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + side, hinge.matrixWorld);
      }
    });
    wings.instanceMatrix.needsUpdate = true;
  });
}

const RUBBER = [0xff5fa8, 0xffd873, 0x8fdcf5, 0xffffff, 0xc6a8ff, 0xa6ecd2, 0xff9ccb];

/** Tied to a railing at the foot of its string, about which it sways. */
function balloon(kit: StreetKit) {
  kit.rod('solid', 0xffffff, [0, 0, 0], [0, 1, 0], 0.006);
  kit.ball('solid', 0xffffff, [0, 1.36, 0], [0.31, 0.37, 0.31]);
  kit.ball('solid', 0xffffff, [0, 1.0, 0], [0.05, 0.04, 0.05]);
  kit.ball('solid', new THREE.Color(1.6, 1.6, 1.6), [-0.12, 1.5, 0.24], [0.05, 0.09, 0.03]);
}

const TIES: readonly Point[] = [
  [-3.27, 2.3, -11.82],
  [-2.72, 1.15, -18.62],
  [2.72, 1.15, -18.62],
  [7.1, 2.35, -12.1],
  [-8.4, 1.15, -18.6],
];

export function balloons({ group, fine, onTick }: Stage) {
  const each = fine ? 6 : 4;
  const ties = TIES.slice(0, fine ? 5 : 3);
  const bunches = flock(group, 'railing-balloons', ties.length * each, balloon, 'gloss');
  for (let i = 0; i < ties.length * each; i++)
    bunches.mesh.setColorAt(i, new THREE.Color(RUBBER[(i * 3 + 1) % RUBBER.length]));
  onTick((t) => {
    bunches.pose((one, i) => {
      const [tie, k] = [Math.floor(i / each), i % each];
      const [x, y, z] = ties[tie];
      const [turn, out] = [k * 1.05 + tie, k ? 0.27 + (k % 2) * 0.12 : 0.02];
      const far = z < -15 ? 1.45 : 1;
      one.position.set(x, y, z);
      one.rotation.set(
        Math.sin(turn) * out + 0.03 * Math.sin(t * 1.1 + i),
        0,
        -Math.cos(turn) * out + 0.07 * Math.sin(t * 0.8 + tie) + 0.02 * Math.sin(t * 1.9 + i)
      );
      one.scale.setScalar(far * (0.92 + (k % 3) * 0.16));
    });
  });
}
