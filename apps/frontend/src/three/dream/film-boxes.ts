import * as THREE from 'three';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { dollPaint } from './film-dusk';
import type { Hoarding } from './film-neon';

const WALLS = [0xff9dbd, 0xff9dbd, 0xffab8c, 0xffc5ae, 0xffc5ae, 0xffe6cc, 0xffe6cc, 0xa8e6d2, 0xcdb6f2].map(
  (colour) => new THREE.Color(colour)
);
const ROOFS = [0xff86ae, 0xffa488, 0x7fd6c2, 0xb79cf0, 0xfff0dc].map((colour) => new THREE.Color(colour));
const IN_TOWN = { x: 70, z: 52 };

function hats(name: string, shape: THREE.BufferGeometry, places: readonly THREE.Matrix4[], group: THREE.Group) {
  const count = shape.attributes.position.count;
  shape.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  const rng = makeRng(places.length);
  const mesh = new THREE.InstancedMesh(shape, dollPaint(), places.length);
  mesh.name = name;
  mesh.frustumCulled = false;
  places.forEach((place, i) => {
    mesh.setMatrixAt(i, place);
    mesh.setColorAt(i, pickFrom(rng, ROOFS));
  });
  group.add(mesh);
}

/** The low tier's houses are plain boxes: they get candy-coloured walls and roofs of their own. */
export function dressBoxes(group: THREE.Group): Hoarding[] {
  const rng = makeRng(0xb0c5);
  const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  const [box, pose] = [new THREE.Matrix4(), new THREE.Object3D()];
  const [tents, domes, signs]: [THREE.Matrix4[], THREE.Matrix4[], Hoarding[]] = [[], [], []];
  group.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || !Array.isArray(part.material)) return;
    for (let i = 0; i < part.count; i++) {
      part.setColorAt(i, pickFrom(rng, WALLS));
      part.getMatrixAt(i, box);
      box.decompose(at, turn, size);
      const luck = rng();
      if (Math.abs(at.x) > IN_TOWN.x || Math.abs(at.z) > IN_TOWN.z) continue;
      const roof = at.y + size.y / 2;
      pose.position.set(at.x, roof, at.z);
      if (luck < 0.5) {
        pose.scale.set(size.x * 1.08, pickFloat(rng, 0.3, 0.52), size.z * 1.08);
        pose.updateMatrix();
        tents.push(pose.matrix.clone());
      } else if (luck < 0.66 || size.y > 2) {
        pose.scale.set(size.x * 0.4, pickFloat(rng, 0.3, 0.42), size.z * 0.4);
        pose.updateMatrix();
        domes.push(pose.matrix.clone());
      } else if (luck < 0.71 && size.y > 0.8) {
        signs.push({ x: at.x, y: roof, z: at.z, turn: rng() * Math.PI, size: 1.15 });
      }
    }
  });
  hats(
    'tents',
    new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0),
    tents,
    group
  );
  hats('domes', new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), domes, group);
  return signs;
}
