import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import { clay, sculpt } from '../sculpture';
import { lit } from '../street-kit';
import type { Stage } from '../world-set';

const FUR = new THREE.Color(0xf4f1fa);
const GREY = new THREE.Color(0x8f86a8);
const RED = 0x9c1f38;
const GOLD = 0xd9a441;
const HARES = 4;
const SPARKS = 22;

const HARE = clay(
  [
    { at: [0, 0, -0.06], size: [0.23, 0.25, 0.5] },
    { at: [0, 0.03, 0.34], size: [0.19, 0.22, 0.26] },
    { at: [0, 0.27, 0.62], size: [0.14, 0.15, 0.19] },
    { at: [0, 0.22, 0.77], size: [0.09, 0.085, 0.1] },
    { from: [0.06, 0.38, 0.56], to: [0.13, 0.86, 0.24], thick: [0.065, 0.045] },
    { from: [-0.06, 0.38, 0.56], to: [-0.13, 0.86, 0.24], thick: [0.065, 0.045] },
    { from: [0.16, -0.04, -0.36], to: [0.17, -0.2, -0.88], thick: [0.16, 0.065] },
    { from: [-0.16, -0.04, -0.36], to: [-0.17, -0.2, -0.88], thick: [0.16, 0.065] },
    { from: [0.1, -0.1, 0.38], to: [0.11, -0.2, 0.92], thick: [0.085, 0.05] },
    { from: [-0.1, -0.1, 0.38], to: [-0.11, -0.2, 0.92], thick: [0.085, 0.05] },
    { at: [0, 0.14, -0.6], size: [0.12, 0.13, 0.12] },
  ],
  0.09
);

const hare = (fine: boolean) =>
  modelled((kit) => {
    const cast = sculpt(HARE, {
      low: [-0.4, -0.4, -1.04],
      high: [0.4, 1.0, 1.04],
      cell: fine ? 0.05 : 0.1,
      colour: FUR,
      patina: GREY,
    });
    kit.shape(cast, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    for (const side of [-1, 1]) kit.ball('solid', 0x35203c, [side * 0.125, 0.31, 0.68], [0.024, 0.034, 0.034]);
    kit.shape(FINE_RING, 'solid', RED, [0, 0.08, 0.36], [0.23, 0.26, 0.9], [0.25, 0, 0]);
    kit.ball('solid', GOLD, [0, -0.16, 0.5], [0.06, 0.06, 0.06]);
  });

function wing() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.2);
  shape.quadraticCurveTo(0.75, 0.5, 1.6, 0.05);
  const tips = 7;
  for (let i = 0; i < tips; i++) {
    const s = (i + 1) / tips;
    const x = 1.6 * (1 - s) + 0.02;
    shape.quadraticCurveTo(x + 0.26, -0.36 - 0.34 * s, x, -0.18 - 0.42 * s * (1 - s * 0.4));
  }
  shape.lineTo(0, 0.2);
  return modelled((kit) => {
    const feathers = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false, curveSegments: 3 });
    kit.shape(feathers, 'solid', 0xe9e4f6, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  });
}

const sleigh = () =>
  modelled((kit) => {
    const side = new THREE.Shape();
    side.moveTo(-1.15, 0.35);
    side.quadraticCurveTo(-1.55, 1.05, -1.3, 1.75);
    side.quadraticCurveTo(-0.95, 1.6, -0.8, 1.1);
    side.quadraticCurveTo(0, 0.75, 0.7, 0.95);
    side.quadraticCurveTo(1.2, 1.1, 1.35, 1.55);
    side.quadraticCurveTo(1.7, 1.0, 1.15, 0.35);
    const hull = new THREE.ExtrudeGeometry(side, {
      depth: 1.2,
      bevelSize: 0.05,
      bevelThickness: 0.06,
      bevelSegments: 2,
      curveSegments: 7,
    });
    kit.shape(hull.translate(0, 0, -0.6).rotateY(-Math.PI / 2), 'solid', RED, [0, 0, 0], [1, 1, 1]);
    for (const x of [-0.62, 0.62]) {
      const runner = [
        [-1.5, 0.06],
        [1.2, 0.04],
        [1.75, 0.2],
        [2.0, 0.6],
        [1.85, 0.95],
        [1.6, 0.85],
      ];
      for (let i = 1; i < runner.length; i++)
        kit.rod('solid', GOLD, [x, runner[i - 1][1], runner[i - 1][0]], [x, runner[i][1], runner[i][0]], 0.05);
      for (const z of [-0.9, 0.8]) kit.rod('solid', GOLD, [x, 0.05, z], [x * 0.9, 0.42, z], 0.04);
      kit.rod('solid', GOLD, [x * 1.08, 1.08, -0.8], [x * 1.08, 0.9, 0.6], 0.035);
      kit.rod('solid', GOLD, [x * 0.6, 1.0, 1.35], [x * 0.55, 0.75, 4.3], 0.02);
      kit.ball('solid', lit(0xffb04a, 6), [x * 1.15, 1.25, 1.35], [0.12, 0.16, 0.12]);
    }
    kit.shape(new THREE.ConeGeometry(0.5, 1.25, 12), 'solid', 0x3b2a78, [0, 1.35, -0.35], [1, 1, 0.9]);
    kit.ball('solid', 0xd8a184, [0, 2.0, -0.3], [0.2, 0.22, 0.2]);
    kit.ball('solid', 0xc9572b, [0, 1.98, -0.42], [0.24, 0.3, 0.16]);
    kit.shape(
      new THREE.CylinderGeometry(0.5, 0.5, 0.04, 14),
      'solid',
      0x2c1f5e,
      [0, 2.16, -0.32],
      [1, 1, 1],
      [-0.12, 0, 0]
    );
    kit.shape(new THREE.ConeGeometry(0.24, 0.85, 10), 'solid', 0x2c1f5e, [0, 2.54, -0.44], [1, 1, 1], [-0.3, 0, 0]);
    kit.rod('solid', 0xe0b84c, [0, 1.76, -0.3], [0.28, 1.7, -1.35], 0.07);
    for (const [x, z, colour] of [
      [0.3, -0.95, 0x2f7a63],
      [-0.28, -1.0, 0xc98a2c],
      [0, -0.85, 0x7b3fa0],
    ]) {
      kit.box('solid', colour, [x, 1.0, z], [0.46, 0.7, 0.42]);
      kit.bud('solid', GOLD, [x, 1.76, z], 0.13, 0);
    }
  });

const PATH = { wide: 12.5, deep: 4.6, middle: -26, high: 15.1 };

/** A sleigh drawn round the dome by hares with wings, leaving a trail of frost. */
export function hareSleigh({ group, fine, onTick }: Stage) {
  const coat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    emissive: 0x8d86c8,
    emissiveIntensity: 0.05,
    fog: false,
    side: THREE.DoubleSide,
  });
  coat.userData.surface = 'none';
  const raise = (shape: THREE.BufferGeometry, name: string, count: number, material: THREE.Material = coat) => {
    const mesh = new THREE.InstancedMesh(shape, material, count);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const hares = raise(hare(fine), 'winged-hares', HARES);
  const wings = raise(wing(), 'hare-wings', HARES * 2);
  const cart = raise(sleigh(), 'hare-sleigh', 1);
  const frost = raise(
    new THREE.OctahedronGeometry(0.1),
    'sleigh-frost',
    SPARKS,
    new THREE.MeshBasicMaterial({ color: lit(0xbfe4ff, 2) })
  );

  const [at, ahead, body, joint] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Object3D(),
    new THREE.Object3D(),
  ];
  body.add(joint);
  body.rotation.order = 'YXZ';
  const spot = (turn: number, out: THREE.Vector3) =>
    out.set(
      PATH.wide * Math.sin(turn),
      PATH.high + 0.6 * Math.sin(turn * 2 + 0.6),
      PATH.middle + PATH.deep * Math.cos(turn)
    );
  const speed = (turn: number) => Math.hypot(PATH.wide * Math.cos(turn), PATH.deep * Math.sin(turn));
  const onward = (turn: number, metres: number) => {
    let at = turn;
    for (let i = 0; i < 8; i++) at += metres / 8 / speed(at);
    return at;
  };
  const ride = (turn: number, aside: number, lift: number, size: number) => {
    spot(turn, at);
    spot(turn + 0.02, ahead).sub(at);
    const flat = Math.hypot(ahead.x, ahead.z);
    body.rotation.set(-Math.atan2(ahead.y, flat), Math.atan2(ahead.x, ahead.z), 0);
    body.position.set(at.x + (ahead.z / flat) * aside, at.y + lift, at.z - (ahead.x / flat) * aside);
    body.scale.setScalar(size);
  };

  onTick((t) => {
    const turn = t * 0.24 + 5.6;
    ride(turn, 0, 0.06 * Math.sin(t * 2.6), 1.3);
    body.updateMatrixWorld(true);
    cart.setMatrixAt(0, body.matrixWorld);
    for (let i = 0; i < HARES; i++) {
      const [pair, side] = [Math.floor(i / 2), i % 2 ? 1 : -1];
      const beat = t * 5.2 - pair * 0.9 + (side > 0 ? 0.35 : 0);
      ride(onward(turn, 4 + pair * 2.6), side * 0.72, 0.75 + 0.16 * Math.sin(beat), 1.25);
      body.rotation.x += 0.13 * Math.cos(beat);
      for (const half of [0, 1]) {
        const way = half ? 1 : -1;
        joint.position.set(way * 0.14, 0.2, 0.12);
        joint.rotation.set(0, 0, way * (0.35 + 0.62 * Math.sin(beat + 0.7)));
        joint.scale.set(way, 1, 1);
        body.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + half, joint.matrixWorld);
      }
      hares.setMatrixAt(i, body.matrixWorld);
    }
    for (let i = 0; i < SPARKS; i++) {
      const age = (t * 0.55 + i / SPARKS) % 1;
      const loose = Math.floor(t * 0.55 + i / SPARKS) * 7.3 + i * 2.4;
      const born = onward(turn, -1.8 - age * 9);
      spot(born, at);
      joint.position.set(
        at.x + 0.5 * Math.sin(loose),
        at.y - age * 1.4 + 0.3 * Math.cos(loose * 1.7),
        at.z + 0.5 * Math.cos(loose * 2.3)
      );
      joint.rotation.set(t + i, t * 1.3 + i, 0);
      joint.scale.setScalar(1.5 * (1 - age));
      joint.updateMatrix();
      frost.setMatrixAt(i, joint.matrix);
    }
    for (const mesh of [hares, wings, cart, frost]) mesh.instanceMatrix.needsUpdate = true;
  });
}
