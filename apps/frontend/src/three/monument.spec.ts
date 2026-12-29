import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { lampsUnder } from './lamp-light';
import { type MonumentLook, raiseMonument } from './monument';
import type { QualityTier } from './post-processing';
import { signMark } from './street-decals';
import { lit, StreetKit } from './street-kit';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const look = (quality: QualityTier): MonumentLook => ({
  quality,
  dusk: { sky: 0x7080b0, ground: 0x504040, strength: 1 },
  flood: { from: [0, -1, 1], colour: 0xffc890, strength: 7, lampLevel: 0, halvesAfter: 6 },
  shine: 2,
});

function lodge(quality: QualityTier) {
  const kit = new StreetKit(quality === 'high');
  kit.box('trim', 0xc0b4a0, [0, 0, 0], [6, 5, 2]);
  kit.box('solid', 0x404850, [0, 5, 0], [6, 1, 2]);
  kit.sheet('glow', lit(0xffc070, 1), [-1, 1, 1.1], [2, 0, 0], [0, 2, 0]);
  if (kit.fine) kit.room({ kind: 'home', room: [3, 3, 4, 1], panes: [2, 2], light: 1, drapes: 0 }, [2, 1, 1.1], [1, 2]);
  kit.light({ colour: 0xffc070, intensity: 0.5, reach: 7 }, [0, 2, 3]);
  const group = new THREE.Group();
  const free = raiseMonument(kit, group, look(quality));
  return { meshes: group.children.filter((part): part is THREE.Mesh => part instanceof THREE.Mesh), group, free };
}

it('raiseMonument_onLow_drawsPlainMeshesWithoutAnyLighting', () => {
  const { meshes } = lodge('low');
  expect(meshes).toHaveLength(3);
  for (const { material } of meshes) expect(material).toBeInstanceOf(THREE.MeshBasicMaterial);
});

it('raiseMonument_onHigh_lightsTheStoneAndGivesItsWindowsARoom', () => {
  const { meshes, free } = lodge('high');
  const kinds = meshes.map(({ material }) => (material as THREE.Material).type);
  expect(kinds.filter((kind) => kind === 'MeshStandardMaterial')).toHaveLength(3);
  expect(kinds.filter((kind) => kind === 'MeshBasicMaterial')).toHaveLength(1);
  expect(free).not.toThrow();
});

it.each(['high', 'low'] as const)('raiseMonument_on_%s_marksTheLampsOfTheKit', (quality) => {
  expect(lampsUnder(lodge(quality).group)).toHaveLength(1);
});

it.each(['high', 'low'] as const)('raiseMonument_withAPlateOn_%s_keepsWhatIsPaintedOnIt', (quality) => {
  const kit = new StreetKit(quality === 'high');
  signMark(kit, 'plate', [0, 1, 0], [0.3, 0.1]);
  const group = new THREE.Group();
  raiseMonument(kit, group, look(quality));
  const [plate] = group.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[];
  expect(plate.material.map).toBeInstanceOf(THREE.Texture);
});
