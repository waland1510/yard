import * as THREE from 'three';
import { makeRng } from './rng';
import { createDresser, WARDROBES } from './street-cast';
import { Cyclist } from './street-cyclist';
import { Puppets } from './street-puppets';
import { newMoment } from './street-walks';

it('cyclist_ridingForwards_turnsTheCranksTheWayTheWheelsRoll', () => {
  const puppets = new Puppets();
  const cyclist = new Cyclist(puppets, createDresser(makeRng(1), WARDROBES.soho).dress(), 0x224466);
  const group = new THREE.Group();
  puppets.raise(group, 'far');
  const upOf = (name: string) => {
    const mesh = group.getObjectByName(name);
    if (!(mesh instanceof THREE.InstancedMesh)) throw new Error(`There is no ${name}`);
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(0, matrix);
    return new THREE.Vector3().setFromMatrixColumn(matrix, 1);
  };
  const turned = (gone: number) => {
    cyclist.pose({ ...newMoment(), size: 1, gone }, 0, 0);
    return { wheel: upOf('life-wheel'), crank: upOf('life-limb') };
  };
  const before = turned(0);
  const after = turned(0.05);
  const wheel = before.wheel.cross(after.wheel).x;
  const crank = before.crank.cross(after.crank).x;
  expect(wheel).not.toBeCloseTo(0, 4);
  expect(Math.sign(crank)).toBe(Math.sign(wheel));
});
