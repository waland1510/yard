import * as THREE from 'three';
import { outfitsIn } from '../core/wardrobe';
import { installFakeCanvas } from '../test/fake-canvas';
import type { Grain } from './figure-sculpt';
import { buildFugitive } from './fugitive';

const IDS = outfitsIn('toronto').map(({ id }) => id);
const LONGER_THAN_ANY_COAT = -0.4;

type Fur = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

const meshesOf = (group: THREE.Group) => {
  group.updateMatrixWorld(true);
  const meshes: Fur[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  return meshes;
};
const isFurry = ({ material }: Fur) => material.vertexColors;
const isFace = ({ material }: Fur) => material.map instanceof THREE.DataTexture;

const eyesOf = (face: Fur) => [-1, 1].map((side) => face.localToWorld(new THREE.Vector3(side * 0.056, 0.004, 0.11)));

describe.each(IDS.flatMap((id) => (['near', 'far'] as const).map((grain): [typeof id, Grain] => [id, grain])))(
  'Rocco as %s, seen from %s',
  (id, grain) => {
    beforeEach(installFakeCanvas);
    afterEach(() => vi.restoreAllMocks());

    it('raccoonHead_underTheDisguise_looksOutWithBothEyes', () => {
      const { group, tipHat, dispose } = buildFugitive(id, grain);
      const ray = new THREE.Raycaster();
      for (const amount of [0, 1]) {
        tipHat(amount);
        const meshes = meshesOf(group);
        const faces = meshes.filter(isFace);
        expect(faces).toHaveLength(id === 'stacked' ? 3 : 1);
        for (const { x, y } of faces.flatMap(eyesOf)) {
          ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));
          expect(isFurry(ray.intersectObjects(meshes)[0].object as Fur)).toBe(true);
        }
      }
      dispose();
    });

    it('addTail_behindTheDisguise_sticksOutAndWags', () => {
      const { group, tipHat, dispose } = buildFugitive(id, grain);
      const tails = () =>
        meshesOf(group)
          .filter(isFurry)
          .map((mesh) => new THREE.Box3().setFromObject(mesh, true))
          .filter(({ min }) => min.z < LONGER_THAN_ANY_COAT);
      tipHat(0);
      const still = tails();
      expect(still).toHaveLength(id === 'stacked' ? 3 : 1);
      tipHat(0.4);
      expect(tails()).not.toEqual(still);
      tipHat(0);
      expect(tails()).toEqual(still);
      dispose();
    });
  }
);
