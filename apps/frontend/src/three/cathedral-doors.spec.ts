import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { cathedralDoors } from './cathedral-doors';

beforeEach(() => installFakeCanvas());
afterEach(() => vi.restoreAllMocks());

it('cathedralDoors_inAnArch_fillItAndStayBehindTheWallsFace', () => {
  const [archWidth, transom, reveal] = [2.05, 2.98, 0.33];
  const group = new THREE.Group();
  cathedralDoors(group, [[0, 0, 0]]);
  const { min, max } = new THREE.Box3().setFromObject(group);
  expect(max.x - min.x).toBeGreaterThan(archWidth);
  expect(max.x - min.x).toBeLessThan(archWidth + 0.06);
  expect(min.y).toBeCloseTo(0);
  expect(max.y).toBeCloseTo(transom);
  expect(max.z).toBeLessThan(reveal);
});
