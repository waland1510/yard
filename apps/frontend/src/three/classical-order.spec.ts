import * as THREE from 'three';
import { entablature } from './classical-order';
import { StreetKit } from './street-kit';

it.each([true, false])('entablature_fine%sSeenFromTheStreet_letsNoSkyThrough', (fine) => {
  const kit = new StreetKit(fine);
  entablature(kit, { stone: 0xffffff, trim: 0xffffff }, [-3, 3], 10, 1);
  const cornice = new THREE.Mesh(kit.layer('trim').geometry(), new THREE.MeshBasicMaterial());
  const eye = new THREE.Raycaster();
  const gaps: string[] = [];
  for (const away of [7, 10, 14]) {
    for (let y = 10.02; y < 11; y += 0.01) {
      eye.set(new THREE.Vector3(0, 0, away), new THREE.Vector3(0, y, -away).normalize());
      if (eye.intersectObject(cornice).length === 0) gaps.push(`${y.toFixed(2)} from ${away} m`);
    }
  }
  expect(gaps).toEqual([]);
});
