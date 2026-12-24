import * as THREE from 'three';
import { farBank } from './far-bank';
import { Grove } from './foliage';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

const EYE = new THREE.Vector3(0, 1.7, 0);
const HALL_IN_DEGREES = { from: 18.5, to: 37 };

function towards(left: number, up: number) {
  const [turn, rise] = [THREE.MathUtils.degToRad(left), THREE.MathUtils.degToRad(up)];
  return new THREE.Vector3(-Math.sin(turn), Math.tan(rise), -Math.cos(turn)).normalize();
}

it('farBank_hallSeenFromTheCrossing_hasNoHolesInItsRoof', () => {
  const kit = new StreetKit(true);
  farBank(kit, new Grove(makeRng(1)), makeRng(165));
  const parts = [...kit.layers.values()].map((batch) => batch.geometry());
  parts.push(...kit.glazing.meshes(1).map(({ geometry }) => geometry));
  const bank = parts.map((geometry) => new THREE.Mesh(geometry));
  const holes: string[] = [];
  for (let left = HALL_IN_DEGREES.from; left < HALL_IN_DEGREES.to; left += 0.5) {
    let sky = 0;
    for (let up = 9; up < 15; up += 0.12) {
      const open = new THREE.Raycaster(EYE, towards(left, up)).intersectObjects(bank).length === 0;
      if (!open && sky) holes.push(`${left.toFixed(1)} degrees left, ${sky.toFixed(1)} up`);
      sky = open ? sky || up : 0;
    }
  }
  expect(holes).toEqual([]);
});
