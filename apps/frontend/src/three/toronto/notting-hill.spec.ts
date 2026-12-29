// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { atOnce } from '../in-turns';
import { landmarkStaging, loadWorld } from '../worlds';

const [BARROW, POST] = [
  { x: 5.205, z: -12.663 },
  { across: 1.93, front: 0.82, back: -0.78 },
];

function pieces(group: THREE.Group) {
  const found: { world: boolean; x: number; y: number; z: number; low: number; high: number }[] = [];
  const [home, place, corner] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  group.updateMatrixWorld(true);
  home.copy(group.matrixWorld).invert();
  const visit = (part: THREE.Object3D, world: boolean) => {
    const extra = world || part.name === 'world-extras';
    if (part instanceof THREE.Mesh && !(part instanceof THREE.InstancedMesh) && part.geometry.index) {
      const { index, attributes } = part.geometry;
      place.multiplyMatrices(home, part.matrixWorld);
      for (let i = 0; i < index.count; i += 3) {
        const [middle, heights] = [new THREE.Vector3(), [] as number[]];
        for (let k = 0; k < 3; k++) {
          corner.fromBufferAttribute(attributes.position, index.getX(i + k)).applyMatrix4(place);
          middle.addScaledVector(corner, 1 / 3);
          heights.push(corner.y);
        }
        found.push({ world: extra, ...middle, low: Math.min(...heights), high: Math.max(...heights) });
      }
    }
    for (const child of part.children) visit(child, extra);
  };
  visit(group, false);
  return found;
}

it('kaleBarrows_inToronto_keepTheirPostsAndNothingOfLondonsGoods', async () => {
  await loadWorld('toronto');
  installFakeCanvas();
  installMatchMedia(false);
  const set = atOnce(landmarkStaging('notting-hill', 'toronto').raise('high'));
  const near = pieces(set.group).filter(({ x, z }) => Math.hypot(Math.abs(x) - BARROW.x, z - BARROW.z) < 2.6);
  for (const side of [-1, 1])
    for (const end of [-1, 1])
      for (const out of [POST.front, POST.back]) {
        const [px, pz] = [side * BARROW.x + end * POST.across, BARROW.z + out];
        const post = near.filter(({ x, z }) => Math.abs(x - px) < 0.045 && Math.abs(z - pz) < 0.045);
        expect(Math.min(...post.map(({ low }) => low))).toBeLessThan(0.12);
        expect(Math.max(...post.map(({ high }) => high))).toBeGreaterThan(1.9);
      }
  const goods = near.filter(
    ({ world, x, y, z }) =>
      !world && y > 1.13 && y < 1.7 && Math.abs(Math.abs(x) - BARROW.x) < 1.7 && Math.abs(z - BARROW.z) < 0.7
  );
  expect(goods).toEqual([]);
  set.dispose();
}, 60_000);
