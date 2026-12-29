import * as THREE from 'three';
import { furnished, type Interior } from './interior';
import { isShared } from './mesh-flags';
import { tubeLight } from './tube-light';

let rooms = 0;

function parlour(): { interior: Interior; build: ReturnType<typeof vi.fn> } {
  const lamp = { at: [0, 2], gap: 3, first: 5, span: [-9, 9], colour: 0xffffff, power: 1, reach: 4 } as const;
  const build = vi.fn((kit) => {
    kit.box([2, 0.1, 2], 0x884422, [0, 0, 0]);
    kit.glow(new THREE.BoxGeometry(0.2, 0.2, 0.2), 0xffeecc, 1, [0, 2, 0]);
  });
  const light = () => tubeLight([{ ...lamp }, { ...lamp }], 0x202020, [2, 2, 4]);
  return { interior: { key: `parlour-${rooms++}`, reach: 10, parts: [{ light, outside: [1], build }] }, build };
}

const meshes = (root: THREE.Object3D) => root.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];

it('furnished_secondVehicleOfItsKind_sharesTheShapesButNotTheMaterials', () => {
  const { interior, build } = parlour();
  const [one, other] = [furnished(interior, true), furnished(interior, true)];
  one.inside.ready();
  other.inside.ready();
  expect(build).toHaveBeenCalledTimes(1);
  meshes(one.inside).forEach((mesh, i) => {
    expect(meshes(other.inside)[i].geometry).toBe(mesh.geometry);
    expect(isShared(mesh.geometry)).toBe(true);
    expect(meshes(other.inside)[i].material).not.toBe(mesh.material);
  });
});

it('furnished_twoOfAKindComingNearTogether_shareTheWork', () => {
  const { interior, build } = parlour();
  const parts = [interior.parts[0], interior.parts[0], interior.parts[0]];
  const [one, other] = [furnished({ ...interior, parts }, true), furnished({ ...interior, parts }, true)];
  const camera = new THREE.PerspectiveCamera();
  one.inside.update(camera);
  expect(build).toHaveBeenCalledTimes(1);
  expect(one.inside.children).toHaveLength(0);
  other.inside.update(camera);
  expect(build).toHaveBeenCalledTimes(2);
  for (let picture = 0; picture < 3; picture++) for (const { inside } of [one, other]) inside.update(camera);
  expect(build).toHaveBeenCalledTimes(3);
  expect(meshes(other.inside)[4].geometry).toBe(meshes(one.inside)[4].geometry);
});

it('furnished_atLowQuality_isBuiltApart', () => {
  const { interior, build } = parlour();
  furnished(interior, true).inside.ready();
  furnished(interior, false).inside.ready();
  expect(build.mock.calls.map(([, fine]) => fine)).toEqual([true, false]);
});

it('furnished_untilSomebodyComesNear_isNotBuilt', () => {
  const { interior, build } = parlour();
  furnished(interior, true);
  expect(build).not.toHaveBeenCalled();
});

it('interior_rolling_movesOnlyTheLampsOutside', () => {
  const lit = tubeLight([], 0, [2, 2, 4]);
  lit.rowAt.value[0].w = 1;
  lit.rowAt.value[1].w = 5;
  const { interior } = parlour();
  const { roll } = furnished({ ...interior, parts: [{ ...interior.parts[0], light: () => lit }] }, true);
  roll(3);
  roll(4);
  expect(lit.rowAt.value.map(({ w }) => w).slice(0, 2)).toEqual([1, 1]);
  roll(0);
  expect(lit.rowAt.value[1].w).toBe(5);
});
