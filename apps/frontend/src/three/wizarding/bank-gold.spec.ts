import * as THREE from 'three';
import { minted } from './bank-gold';

it.each([10, 6])('minted_withARimOf%i_leavesNoHoleInTheCoin', (sides) => {
  const coin = new THREE.Mesh(minted(sides), new THREE.MeshBasicMaterial());
  const from = new THREE.Vector3();
  const looks = [0, 0.3, 0.7, 0.77, 0.82].flatMap((r) =>
    Array.from({ length: 12 }, (_, i) => {
      const turn = ((i + 0.4) / 12) * Math.PI * 2;
      return from.set(Math.sin(turn) * r, 2, Math.cos(turn) * r).clone();
    })
  );
  const down = new THREE.Vector3(0, -1, 0);
  const missed = looks.filter((eye) => new THREE.Raycaster(eye, down).intersectObject(coin).length === 0);
  expect(missed).toEqual([]);
});
