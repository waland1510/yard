// @vitest-environment jsdom
import * as THREE from 'three';
import { drape, raiseSet } from './raise-set';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

const FINISH = { recipe: { kind: 'stucco', seed: 1 }, shine: 0.5 } as const;

function raised(fine: boolean, draw: (kit: StreetKit) => void, signs?: THREE.Texture) {
  const kit = new StreetKit(fine, makeRng(1));
  kit.rod('iron', 0x202020, [0, 0, 0], [0, 1, 0], 0.02);
  draw(kit);
  const group = new THREE.Group();
  raiseSet(kit, { ...FINISH, signs }, group);
  return group;
}

const finishOf = (group: THREE.Group, name: string) =>
  (group.getObjectByName(name) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material;

it('raiseSet_clothLeavesAndSigns_getTheirOwnFinish', () => {
  const signs = new THREE.Texture();
  const group = raised(
    true,
    (kit) => {
      drape(kit, 0xffffff, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
      kit.pane([0, 0, 1, 1], 0, 0, 0, 1, 1);
      kit.box('solid', 0x808080, [0, 0, 0], [1, 1, 1]);
    },
    signs
  );
  expect(group.children).toHaveLength(4);
  expect(finishOf(group, 'set-cloth').side).toBe(THREE.DoubleSide);
  expect(group.getObjectByName('set-cloth')?.castShadow).toBe(true);
  expect(finishOf(group, 'set-pane').map).toBe(signs);
});

it('raiseSet_lowTier_paintsWoodWithoutAnyTexture', () => {
  const wood = (fine: boolean) => raised(fine, (kit) => kit.box('trim', 0x808080, [0, 0, 0], [1, 1, 1]));
  const plain = finishOf(wood(false), 'set-trim');
  expect([plain.map, plain.normalMap, plain.roughnessMap]).toEqual([null, null, null]);
  expect(wood(true).getObjectByName('set-trim')).toBeUndefined();
});

it('raiseSet_kitOfPlantsOnly_raisesNoFronts', () => {
  const kit = new StreetKit(false, makeRng(1));
  kit.sheet('leaf', 0x808080, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const complain = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const group = new THREE.Group();
  raiseSet(kit, FINISH, group);
  expect(group.children.map(({ name }) => name)).toEqual(['set-leaf']);
  expect(complain).not.toHaveBeenCalled();
  complain.mockRestore();
});

it('drape_looseCloth_swingsAtItsFreeEdgeOnly', () => {
  const group = raised(true, (kit) => drape(kit, 0xffffff, [0, 2, 0], [1, 0, 0], [0, 1, 0], 0.7));
  const { position, uv } = (group.getObjectByName('set-cloth') as THREE.Mesh).geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    expect(uv.getX(i)).toBeCloseTo(0.7);
    expect(uv.getY(i)).toBe(position.getY(i) - 2);
  }
});
