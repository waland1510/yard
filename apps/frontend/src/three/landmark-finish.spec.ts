import * as THREE from 'three';
import { groundTexture } from './ground-surfaces';
import { finishLandmark } from './landmark-finish';
import { patchesOn } from './material-patch';
import { surfaceOf } from './surface-detail';

const CUBE = new THREE.BoxGeometry();
const paint = (color: number, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, ...more });

function setOf(material: THREE.Material, size = 12) {
  const set = new THREE.Group();
  const mesh = new THREE.Mesh(CUBE, material);
  mesh.scale.setScalar(size);
  set.add(mesh);
  return set;
}

it.each([
  ['cream walls', paint(0xf4d6aa), 20, 'stone'],
  ['red walls', paint(0xa4472e), 16, 'brick'],
  ['a brown door', paint(0x83412a), 3, 'timber'],
  ['ironwork', paint(0x141e35, { metalness: 0.6, roughness: 0.34 }), 30, 'metal'],
  ['a grey roof', paint(0x34364b), 26, 'slate'],
  ['a pastel house', paint(0x8bcce2), 10, 'stucco'],
  ['glass', paint(0x223347, { roughness: 0.14 }), 5, null],
  ['a lit window', paint(0xffe0a0, { emissive: 0xffe0a0, emissiveIntensity: 2 }), 5, null],
  ['mist', paint(0xffffff, { transparent: true, opacity: 0.4 }), 30, null],
  ['a sign', paint(0xffffff, { map: new THREE.Texture(), roughness: 0.6 }), 6, null],
  ['a flower', paint(0xf4d6aa), 0.2, null],
  ['leaves', paint(0x3f6a3a, { roughness: 0.9 }), 4, null],
] as const)('surfaceOf_%s_isWhatItLooksLike', (_, material, size, kind) => {
  expect(surfaceOf(material, size)).toBe(kind);
});

it('surfaceOf_aSetThatSaysWhatItIs_isBelieved', () => {
  const [bronze, clean] = [paint(0xf4d6aa), paint(0xf4d6aa)];
  bronze.userData.surface = 'metal';
  clean.userData.surface = 'none';
  expect(surfaceOf(bronze, 0.1)).toBe('metal');
  expect(surfaceOf(clean, 20)).toBeNull();
});

it('finishLandmark_onLow_leavesEveryMaterialAlone', () => {
  const [stone, court] = [paint(0xf4d6aa), paint(0xffffff, { map: groundTexture('paving', 'low') })];
  const map = court.map;
  finishLandmark(setOf(stone).add(setOf(court)), 'low');
  expect([...patchesOn(stone), ...patchesOn(court)]).toEqual([]);
  expect(court.map).toBe(map);
});

it('finishLandmark_onHigh_carvesStoneAndPaving', () => {
  const [stone, court] = [paint(0xf4d6aa), paint(0xffffff, { map: groundTexture('paving', 'low') })];
  finishLandmark(setOf(stone).add(setOf(court)), 'high');
  expect(patchesOn(stone)).toEqual(['surface:detail']);
  expect(patchesOn(court)).toEqual(['surface:ground']);
  expect(court.map).toBe(groundTexture('paving', 'high'));
});

it('finishLandmark_groundWithoutColours_getsWhiteOnesToShareTheRoadsShader', () => {
  const court = paint(0xb9b2ac, { map: groundTexture('paving', 'low') });
  const [front, back] = [CUBE.clone(), CUBE.clone()];
  finishLandmark(new THREE.Group().add(new THREE.Mesh(front, court), new THREE.Mesh(back, court)), 'high');
  expect(court.vertexColors).toBe(true);
  for (const geometry of [front, back]) {
    const colours = geometry.getAttribute('color');
    expect(colours.count).toBe(geometry.getAttribute('position').count);
    expect(new Set(colours.array)).toEqual(new Set([1]));
  }
});

it('finishLandmark_partsThatMoveOnTheirOwn_keepTheirMaterial', () => {
  const coat = paint(0xf4d6aa);
  const crowd = new THREE.InstancedMesh(CUBE, coat, 1);
  crowd.setMatrixAt(0, new THREE.Matrix4().makeScale(3, 3, 3));
  crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  finishLandmark(new THREE.Group().add(crowd), 'high');
  expect(patchesOn(coat)).toEqual([]);
});

it('finishLandmark_solidParts_castShadowsOnHighOnly', () => {
  const casts = (quality: 'high' | 'low', material: THREE.Material, size = 12) => {
    const set = setOf(material, size);
    finishLandmark(set, quality);
    return (set.children[0] as THREE.Mesh).castShadow;
  };
  expect(casts('high', paint(0xf4d6aa))).toBe(true);
  expect(casts('low', paint(0xf4d6aa))).toBe(false);
  expect(casts('high', paint(0xf4d6aa), 0.2)).toBe(false);
  expect(casts('high', paint(0xffffff, { transparent: true }))).toBe(false);
  expect(casts('high', paint(0xffffff, { map: groundTexture('paving', 'low') }))).toBe(false);
});
