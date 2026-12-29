import * as THREE from 'three';
import { modelled } from '../modelled';
import { clay, sculpt } from '../sculpture';
import type { Point } from '../street-kit';
import { gather, Throng } from '../throng';
import { bead } from './blooms';

const PINK = new THREE.Color(0xff86b4);
const DEEP = new THREE.Color(0xf0508f);
const LEG = 0xff7fa0;
const INK = 0x2c1a26;
const HIP: Point = [0, 0.92, 0.23];

const BODY = clay(
  [
    { at: [0, 0.86, 0.02], size: [0.15, 0.17, 0.27] },
    { at: [0, 0.92, 0.18], size: [0.1, 0.12, 0.13] },
    { from: [0, 0.9, -0.16], to: [0, 0.78, -0.42], thick: [0.11, 0.03] },
  ],
  0.09
);

const body = (fine: boolean) =>
  modelled((kit) => {
    const cast = sculpt(BODY, {
      low: [-0.24, 0.6, -0.5],
      high: [0.24, 1.12, 0.4],
      cell: fine ? 0.036 : 0.095,
      colour: PINK,
      patina: DEEP,
    });
    kit.shape(cast, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    for (const side of [-1, 1]) {
      kit.ball('solid', DEEP, [side * 0.115, 0.89, -0.05], [0.055, 0.12, 0.23]);
      if (fine) kit.ball('solid', 0xffa9cb, [side * 0.135, 0.93, 0.0], [0.045, 0.08, 0.15]);
      kit.rod('solid', LEG, [side * 0.05, 0.74, 0], [side * 0.05, 0.4, -0.03], 0.017);
      bead(kit, 'solid', DEEP, [side * 0.05, 0.4, -0.03], 0.034);
      kit.rod('solid', LEG, [side * 0.05, 0.4, -0.03], [side * 0.05, 0.01, 0.0], 0.014);
      kit.box('solid', LEG, [side * 0.05, 0.002, 0.04], [0.07, 0.014, 0.12]);
    }
  });

const CURVE = new THREE.CatmullRomCurve3(
  [
    [0, -0.04, -0.06],
    [0, 0.04, 0.11],
    [0, 0.2, 0.2],
    [0, 0.38, 0.14],
    [0, 0.53, 0.03],
    [0, 0.68, 0.02],
    [0, 0.77, 0.09],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
);

const neck = (fine: boolean) =>
  modelled((kit) => {
    const [steps, sides] = fine ? [22, 10] : [9, 5];
    const tube = new THREE.TubeGeometry(CURVE, steps, 0.042, sides);
    kit.shape(tube, 'solid', PINK, [0, 0, 0], [1, 1, 1]);
    kit.ball('solid', PINK, [0, 0.79, 0.13], [0.055, 0.058, 0.082]);
    kit.rod('solid', 0xffe3ec, [0, 0.79, 0.19], [0, 0.755, 0.275], 0.034);
    kit.rod('solid', INK, [0, 0.76, 0.265], [0, 0.69, 0.31], 0.029);
    for (const side of [-1, 1]) {
      bead(kit, 'solid', INK, [side * 0.05, 0.805, 0.15], 0.018);
      if (fine) kit.ball('solid', 0xfff6ee, [side * 0.07, 0.2, 0.21], [0.07, 0.05, 0.03]);
    }
    if (fine) kit.ball('solid', 0xffb83c, [0, 0.2, 0.25], [0.03, 0.03, 0.03]);
  });

export interface Flamingo {
  at: [x: number, y: number, z: number];
  yaw: number;
  size: number;
  /** 0 holds the head up, 1 has the bill in the water. */
  dip: number;
  lean: number;
}

export function flock(group: THREE.Group, fine: boolean, birds: readonly Flamingo[]) {
  const plumage = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    emissive: 0x5a1430,
    emissiveIntensity: 0.35,
  });
  plumage.userData.surface = 'none';
  const [bodies, necks] = [body(fine), neck(fine)].map((shape, i) => {
    const mesh = new THREE.InstancedMesh(shape, plumage, birds.length);
    mesh.name = i ? 'flamingo-necks' : 'flamingos';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = fine;
    group.add(mesh);
    return mesh;
  });
  const birdsAbout = new Throng();
  gather(group, birdsAbout);
  const [bird, throat] = [new THREE.Object3D(), new THREE.Object3D()];
  bird.add(throat);
  bird.rotation.order = 'YXZ';
  throat.position.set(...HIP);
  return () => {
    birds.forEach(({ at, yaw, size, dip, lean }, i) => {
      bird.position.set(...at);
      bird.rotation.set(dip * 0.22 + lean, yaw, 0);
      bird.scale.setScalar(size);
      throat.rotation.x = dip * 2.25;
      bird.updateMatrixWorld(true);
      bodies.setMatrixAt(i, bird.matrixWorld);
      necks.setMatrixAt(i, throat.matrixWorld);
      birdsAbout.stands(...at, size * 0.24, size * 1.7);
    });
    birdsAbout.settle();
    bodies.instanceMatrix.needsUpdate = true;
    necks.instanceMatrix.needsUpdate = true;
  };
}
