import * as THREE from 'three';
import { markShared } from '../mesh-flags';
import { clearOut } from './camden-market-tools';

function crate(x: number, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  mesh.geometry.clearGroups();
  mesh.name = name;
  mesh.position.x = x;
  return mesh;
}

const corners = ({ geometry }: THREE.Mesh) => geometry.index?.count;

describe('clearOut', () => {
  it('clearOut_batchesInAGroupBelow_areJudgedInTheSetsOwnFrame', () => {
    const [set, below] = [new THREE.Group(), new THREE.Group()];
    const [stays, goes, named] = [crate(1), crate(1), crate(2, 'set-cloth')];
    below.position.x = 10;
    below.add(goes, named);
    set.add(stays, below);

    clearOut(set, (x) => x > 5);

    expect([stays, goes, named].map(corners)).toEqual([36, 0, 0]);
  });

  it('clearOut_shapesOfOtherVisitsInAGroupBelow_staysWhole', () => {
    const [set, below] = [new THREE.Group(), new THREE.Group()];
    const [shared, prop] = [crate(1), crate(1, 'taxi-body')];
    markShared(shared.geometry);
    below.add(shared, prop);
    set.add(below);

    clearOut(set, () => true);

    expect([shared, prop].map(corners)).toEqual([36, 36]);
  });
});
