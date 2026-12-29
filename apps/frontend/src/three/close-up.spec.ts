import * as THREE from 'three';
import { CloseUp } from './close-up';

function shown(reach = 10) {
  const make = vi.fn(() => [new THREE.Mesh(), new THREE.Mesh()]);
  const detail = new CloseUp(reach, make);
  detail.position.set(100, 0, 0);
  detail.updateMatrixWorld(true);
  const from = (away: number, height = 0) => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(100 + away, height, 0);
    camera.updateMatrixWorld(true);
    detail.update(camera);
    return detail.children.filter(({ visible }) => visible).length;
  };
  return { make, from, detail };
}

it('closeUp_fromAfar_isNeverMade', () => {
  const { make, from } = shown();
  expect(from(10.1)).toBe(0);
  expect(make).not.toHaveBeenCalled();
});

it('closeUp_nearby_isMadeOnceAndStandsInItsPlace', () => {
  const { make, from, detail } = shown();
  expect(from(9)).toBe(2);
  expect(from(3)).toBe(2);
  expect(make).toHaveBeenCalledTimes(1);
  expect(detail.children[0].getWorldPosition(new THREE.Vector3()).x).toBe(100);
});

it('closeUp_atItsEdge_doesNotFlicker', () => {
  const { from } = shown();
  from(9);
  expect(from(11)).toBe(2);
  expect(from(13)).toBe(0);
  expect(from(11)).toBe(0);
  expect(from(9)).toBe(2);
});

it('closeUp_fromAbove_measuresAlongTheGround', () => {
  expect(shown().from(5, 30)).toBe(2);
});
