import * as THREE from 'three';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { marblePaint } from './film-marble';

const IN_TOWN = { x: 68, z: 52 };
const WALLS = [0xffffff, 0xf4e4c4, 0xd3e2e0, 0xffffff, 0xe8d9b8].map((colour) => new THREE.Color(colour));

/** Lighter towards the last of the sun, which is all the shading a roof gets here. */
function shaded(shape: THREE.BufferGeometry, colour: number) {
  const { position, normal } = shape.attributes;
  const tone = new THREE.Color(colour);
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const light = 0.3 + 0.12 * normal.getY(i) - 0.16 * normal.getX(i) + 0.12 * normal.getZ(i);
    colours.set([tone.r * light, tone.g * light, tone.b * light], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return shape;
}

/** The low tier's houses are plain boxes: they get stone of several kinds, domes and hipped roofs. */
export function crownBoxes(group: THREE.Group) {
  const rng = makeRng(0xc40);
  const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  const [box, pose] = [new THREE.Matrix4(), new THREE.Object3D()];
  const [domes, hips, caps]: THREE.Matrix4[][] = [[], [], []];
  const crown = (list: THREE.Matrix4[], wide: number, tall: number, deep: number) => {
    pose.position.set(at.x, at.y + size.y / 2, at.z);
    pose.scale.set(wide, tall, deep);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  };
  group.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || !Array.isArray(part.material)) return;
    for (let i = 0; i < part.count; i++) {
      part.setColorAt(i, pickFrom(rng, WALLS));
      part.getMatrixAt(i, box);
      box.decompose(at, turn, size);
      const luck = rng();
      if (Math.abs(at.x) > IN_TOWN.x || Math.abs(at.z) > IN_TOWN.z) continue;
      if (size.y > 2) crown(caps, size.x * 0.9, pickFloat(rng, 0.4, 0.7), size.z * 0.9);
      else if (luck < 0.24) crown(domes, size.x * 0.42, pickFloat(rng, 0.28, 0.4), size.z * 0.42);
      else if (luck < 0.7) crown(hips, size.x * 1.06, pickFloat(rng, 0.22, 0.36), size.z * 1.06);
    }
  });
  const pyramid = () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
  const dome = new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const [name, shape, places] of [
    ['domes', shaded(dome, 0x6fc4ba), domes],
    ['hips', shaded(pyramid(), 0x5a8f90), hips],
    ['caps', shaded(pyramid(), 0xe0b858), caps],
  ] as const) {
    const roofs = new THREE.InstancedMesh(shape, marblePaint(), places.length);
    roofs.name = name;
    roofs.frustumCulled = false;
    places.forEach((place, i) => {
      roofs.setMatrixAt(i, place);
    });
    group.add(roofs);
  }
}
