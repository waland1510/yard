import * as THREE from 'three';
import { CoachKit } from '../vehicle-coach';
import { roadsterBody } from './room-roadster-body';
import { ROADSTER, ROADSTER_ARCHES } from './room-roadster-plan';

const ROUND = Array.from({ length: 17 }, (_, i) => (Math.PI * (i + 1)) / 18);

describe.each([
  ['fine', true],
  ['plain', false],
] as const)('roadsterBody %s', (_, fine) => {
  const kit = new CoachKit(fine);
  roadsterBody(kit);
  const meshes = Object.entries(kit.finish()).map(([layer, geometry]) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    mesh.name = layer;
    return mesh;
  });
  const ray = new THREE.Raycaster();

  function fromTheRoad(side: 1 | -1, z: number, y: number) {
    ray.set(new THREE.Vector3(side * 3, y, z), new THREE.Vector3(-side, 0, 0));
    const [first] = ray.intersectObjects(meshes);
    return { layer: first?.object.name, out: Math.abs(first?.point.x ?? 0) };
  }

  const round = (share: number) =>
    ([1, -1] as const).flatMap((side) =>
      ROADSTER_ARCHES.flatMap(({ z, y, radius }) =>
        ROUND.map((turn) => {
          const [at, up] = [z + Math.cos(turn) * radius * share, y + Math.sin(turn) * radius * share];
          return { at, up, ...fromTheRoad(side, at, up) };
        })
      )
    );

  it('roadsterBody_insideAWheelOpening_hasNothingAsFarOutAsTheBody', () => {
    for (const { at, up, out } of round(0.88)) expect(out).toBeLessThan(ROADSTER.at('left', at, up).x - 0.02);
  });

  it('roadsterBody_roundAWheelOpening_showsPaintAndNoHousing', () => {
    for (const { up, layer } of round(1.09)) if (Math.abs(up - 0.6) > 0.03) expect(layer).toBe('paint');
  });
});
