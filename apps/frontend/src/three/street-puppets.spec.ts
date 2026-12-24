import * as THREE from 'three';
import { Puppets } from './street-puppets';

const COLOURS = [0xc08060, 0x203040, 0x202020, 0x101010, 0xffffff, 0xc08060, 0x803030];

function crowd(options?: Parameters<Puppets['raise']>[2]) {
  const puppets = new Puppets();
  const group = new THREE.Group();
  puppets.body('coat', COLOURS);
  for (const shape of ['head', 'head', 'crop', 'bob', 'bag'] as const) puppets.piece(shape, 0x805030);
  puppets.raise(group, 'near', options);
  return { puppets, meshes: group.children as THREE.Mesh[] };
}

it('puppets_mixed_joinWhatFewPeopleCarry', () => {
  expect(crowd().meshes).toHaveLength(5);
  const { meshes } = crowd({ mixed: true });
  expect(meshes).toHaveLength(3);
  expect(meshes.filter((mesh) => !(mesh instanceof THREE.InstancedMesh))).toHaveLength(1);
});

it('puppets_mixed_keepTheirMaterialsApartFromTheBatches', () => {
  const { meshes } = crowd({ mixed: true });
  const [loose, batched] = [false, true].map(
    (batch) => new Set(meshes.filter((mesh) => mesh instanceof THREE.InstancedMesh === batch).map((m) => m.material))
  );
  expect([...loose].some((material) => batched.has(material))).toBe(false);
});

it('puppets_dispose_freesEveryGeometryAndMaterial', () => {
  const { puppets, meshes } = crowd({ mixed: true });
  const freed = new Set<unknown>();
  const parts = meshes.flatMap((mesh) => [mesh.geometry, mesh.material as THREE.Material, mesh.customDepthMaterial]);
  const owned = new Set(parts.filter((part) => part !== undefined));
  for (const part of owned) part.addEventListener('dispose', () => freed.add(part));
  puppets.dispose();
  expect(freed).toEqual(owned);
});
