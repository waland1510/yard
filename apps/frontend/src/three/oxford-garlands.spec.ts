import * as THREE from 'three';
import { garlandBulbs, garlands } from './oxford-garlands';
import { FRONTAGE, SIDE_STREET } from './street-plan';

it('garlandBulbs_oneGarland_spansTheRoadFromWallToWall', () => {
  const across = garlandBulbs().map(([x]) => x);
  expect(Math.min(...across)).toBeCloseTo(-FRONTAGE, 1);
  expect(Math.max(...across)).toBeCloseTo(FRONTAGE, 1);
  expect(garlandBulbs()).toEqual(garlandBulbs());
});

it.each([true, false])('garlands_fine_%s_hangOnlyWhereThereAreHouses', (fine) => {
  const roads = new THREE.Group();
  garlands(roads, fine);
  let hung = 0;
  roads.traverse((part) => {
    if (!(part instanceof THREE.Mesh || part instanceof THREE.Points)) return;
    const { position } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const along = Math.max(Math.abs(position.getX(i)), Math.abs(position.getZ(i)));
      expect(along > SIDE_STREET.from && along < SIDE_STREET.to).toBe(false);
      hung += 1;
    }
  });
  expect(hung).toBeGreaterThan(500);
});
