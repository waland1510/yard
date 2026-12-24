import * as THREE from 'three';
import { OUTFITS } from '../core/wardrobe';
import { installFakeCanvas } from '../test/fake-canvas';
import { buildFugitive } from './fugitive';

const IDS = [...new Set(OUTFITS.map(({ id }) => id))];
const TALLEST = 2.45;
const SHORTEST = 1.8;

const meshesOf = (group: THREE.Group) => {
  const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  return meshes;
};
const poseOf = (group: THREE.Group) => {
  group.updateMatrixWorld(true);
  const pose: number[] = [];
  group.traverse(({ matrixWorld }) => pose.push(...matrixWorld.elements.map((n) => Math.round(n * 1e6) / 1e6 + 0)));
  return pose;
};

describe.each(IDS)('fugitive dressed as %s', (id) => {
  beforeEach(installFakeCanvas);
  afterEach(() => vi.restoreAllMocks());

  it('buildFugitive_standing_keepsHisHeightAndStaysOnTheGround', () => {
    const { group, tipHat } = buildFugitive(id);
    tipHat(0);
    const { min, max } = new THREE.Box3().setFromObject(group, true);
    expect(max.y).toBeGreaterThan(SHORTEST);
    expect(max.y).toBeLessThan(TALLEST);
    expect(min.y).toBeGreaterThan(-0.05);
    expect(min.y).toBeLessThan(0.05);
    expect(max.x - min.x).toBeLessThan(1.3);
  });

  it('buildFugitive_coarse_keepsHisOutlineForFarFewerTriangles', () => {
    const [near, far] = (['near', 'far'] as const).map((grain) => {
      const { group, dispose } = buildFugitive(id, grain);
      const { min, max } = new THREE.Box3().setFromObject(group, true);
      const triangles = meshesOf(group).reduce((sum, { geometry }) => sum + (geometry.index?.count ?? 0) / 3, 0);
      dispose();
      return { outline: [...min.toArray(), ...max.toArray()], triangles };
    });
    far.outline.forEach((edge, i) => expect(Math.abs(edge - near.outline[i])).toBeLessThan(0.02));
    expect(far.triangles).toBeLessThan(near.triangles * 0.4);
  });

  it('tipHat_raisedAndLowered_movesHimAndPutsEverythingBack', () => {
    const { group, tipHat } = buildFugitive(id);
    tipHat(0);
    const rest = poseOf(group);
    tipHat(1);
    expect(poseOf(group)).not.toEqual(rest);
    expect(new THREE.Box3().setFromObject(group, true).min.y).toBeGreaterThan(-0.05);
    tipHat(0);
    expect(poseOf(group)).toEqual(rest);
  });

  it('walk_afterAGreeting_swingsBothLegsFromTheSameStance', () => {
    const { group, tipHat, walk } = buildFugitive(id);
    walk(0.2);
    const stride = poseOf(group);
    walk(0.6);
    expect(poseOf(group)).not.toEqual(stride);
    tipHat(1);
    walk(0.2);
    expect(poseOf(group)).toEqual(stride);
  });

  it('dispose_onceBuilt_freesEveryGeometryMaterialAndPicture', () => {
    const { group, dispose } = buildFugitive(id);
    const meshes = meshesOf(group);
    expect(meshes.length).toBeLessThan(45);
    const parts = new Set<{ dispose: () => void }>();
    for (const { geometry, material } of meshes) {
      parts.add(geometry).add(material);
      if (material.map) parts.add(material.map);
    }
    const freed = [...parts].map((part) => vi.spyOn(part, 'dispose'));
    dispose();
    for (const free of freed) expect(free).toHaveBeenCalled();
  });
});
