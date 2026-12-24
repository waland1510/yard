// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { brickwork } from './brickwork';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import { patchesOn } from './material-patch';
import { StreetAtlas } from './street-atlas';
import { streetMaterials } from './street-materials';
import { carvedWall, carveWall, WALL_TEXELS, type WallKind, wallOf } from './wall-relief';

const KINDS: WallKind[] = ['brick', 'stucco', 'stone', 'render', 'panel'];

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

it.each(KINDS)('carveWall_%s_repeatsWithTheSeedAndChangesWithoutIt', (kind) => {
  const [a, b, c] = [3, 3, 4].map((seed) => carveWall({ kind, seed }));
  expect(a.colour).toHaveLength(WALL_TEXELS ** 2 * 4);
  expect(Buffer.compare(a.colour, b.colour)).toBe(0);
  expect(Buffer.compare(a.relief, b.relief)).toBe(0);
  expect(Buffer.compare(a.relief, c.relief)).not.toBe(0);
});

it.each(KINDS)('carveWall_%s_staysPaleEnoughToTakeTheColourOfTheHouse', (kind) => {
  const { colour } = carveWall({ kind, seed: 9 });
  const mean = colour.reduce((sum, value, i) => sum + (i % 4 === 3 ? 0 : value), 0) / (WALL_TEXELS ** 2 * 3);
  expect(mean).toBeGreaterThan(180);
});

it('carvedWall_sameRecipe_reusesItsMaps', () => {
  const recipe = { kind: 'brick', seed: 12, mortar: '#cccccc' } as const;
  expect(carvedWall(recipe).map).toBe(carvedWall({ ...recipe }).map);
  expect(carvedWall(recipe).map).not.toBe(carvedWall({ ...recipe, mortar: '#444444' }).map);
});

it('looks_everyDistrict_namesTheRecipeOfItsWall', () => {
  for (const [district, { wall }] of Object.entries(LOOKS)) expect(wall.recipe, district).toBeDefined();
});

const lookWith = (wall: DistrictLook['wall']): DistrictLook => ({ ...LOOKS.kensington, wall });

it('streetMaterials_onLow_paintsTheWallAndPatchesNothing', () => {
  const paint = vi.fn();
  const { materials, textures } = streetMaterials(
    lookWith(wallOf({ kind: 'stucco', seed: 1 }, paint)),
    new StreetAtlas(),
    'low'
  );
  expect(paint).toHaveBeenCalledOnce();
  expect(textures).toContain((materials.wall as THREE.MeshStandardMaterial).map);
  for (const name of ['road', 'paving', 'grass', 'wall', 'solid', 'trim'] as const) {
    expect(patchesOn(materials[name]), name).toEqual([]);
  }
});

it('streetMaterials_onHigh_carvesTheWallWithoutPaintingIt', () => {
  const paint = vi.fn();
  const { materials } = streetMaterials(
    lookWith(wallOf({ kind: 'stucco', seed: 1 }, paint)),
    new StreetAtlas(),
    'high'
  );
  expect(paint).not.toHaveBeenCalled();
  expect(patchesOn(materials.wall)).toEqual(['surface:wall']);
  expect(patchesOn(materials.trim)).toEqual(['surface:parts']);
});

it('streetMaterials_wallWithoutARecipe_isStillPaintedOnHigh', () => {
  const paint = vi.fn();
  const { materials } = streetMaterials(lookWith(paint), new StreetAtlas(), 'high');
  expect(paint).toHaveBeenCalledOnce();
  expect(materials.wall).toBeInstanceOf(THREE.MeshStandardMaterial);
});

it('brickwork_painter_carriesItsSeedAndMortar', () => {
  expect(brickwork(19, '#d9c8ae').recipe).toEqual({ kind: 'brick', seed: 19, mortar: '#d9c8ae' });
});
