// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { LONDON_STREETS } from '../core/street-names';
import { getActiveDirections, getConnections } from '../game/connections';
import { installMatchMedia } from '../test/match-media';
import type { Direction } from './directions';
import { atmosphereFor, DISTRICTS, districtFor } from './districts';
import { buildIntersection } from './intersection';
import type { StopKind } from './london-stops';

const UNNAMED = allNodes()
  .map(({ id }) => id)
  .filter((id) => landmarkScene(id, 'classic') === null);

const SHOWN = DISTRICTS.map((district) => UNNAMED.find((id) => districtFor(id, 'classic') === district) ?? 0);

function stubCanvas(): void {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (typeof name === 'string' && name.startsWith('create')) return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
}

beforeEach(() => {
  installMatchMedia();
  stubCanvas();
});
afterEach(() => vi.restoreAllMocks());

function street(id: number) {
  const stops: Partial<Record<Direction, StopKind>> = {};
  for (const { direction, kind } of getConnections(id)) {
    if (kind === 'bus' || kind === 'taxi') stops[direction] = kind;
  }
  const scene = new THREE.Scene();
  const build = buildIntersection(scene, id, getActiveDirections(id), undefined, stops, undefined, undefined, null, {
    life: true,
  });
  const meshes: THREE.Mesh[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  return { scene, build, meshes };
}

const fingerprint = (meshes: readonly THREE.Mesh[]) =>
  meshes.map((mesh) => {
    const { array } = mesh.geometry.attributes.position;
    const placed = mesh instanceof THREE.InstancedMesh ? [...mesh.instanceMatrix.array] : [];
    return [
      mesh.name,
      array.length,
      ...[...array].filter((_, i) => i % 97 === 0),
      ...placed.filter((_, i) => i % 7 === 0),
    ];
  });

it('districtFor_everyUnnamedStop_hasADistrictAndEveryDistrictHasStops', () => {
  const found = UNNAMED.map((id) => districtFor(id, 'classic'));
  expect(found).not.toContain(null);
  for (const district of DISTRICTS) expect(found.filter((each) => each === district).length).toBeGreaterThan(12);
});

it('districtFor_namedPlacesAndOtherThemes_keepTheirOwnLook', () => {
  const named = allNodes().find(({ id }) => landmarkScene(id, 'classic') !== null)?.id ?? 0;
  expect(districtFor(named, 'classic')).toBeNull();
  expect(atmosphereFor(named, 'classic')).toBe(landmarkScene(named, 'classic'));
  for (const theme of ['harry-potter', 'barbie']) {
    expect(districtFor(UNNAMED[0], theme)).toBeNull();
    expect(atmosphereFor(UNNAMED[0], theme)).toBe(theme);
  }
});

it.each(SHOWN)('intersection_stop%i_buildsTheSameWayTwice', (id) => {
  const [first, second] = [street(id), street(id)];
  expect(fingerprint(first.meshes)).toEqual(fingerprint(second.meshes));
});

it('intersection_neighboursInOneDistrict_differ', () => {
  const [a, b] = UNNAMED.filter(
    (id) => districtFor(id, 'classic') === 'kensington' && getActiveDirections(id).size === 4
  );
  expect(fingerprint(street(a).meshes)).not.toEqual(fingerprint(street(b).meshes));
});

it.each(SHOWN)('intersection_stop%i_freesEverythingItMade', (id) => {
  const { scene, build, meshes } = street(id);
  const kept = new Set<string>();
  const watch = (name: string, thing: THREE.BufferGeometry | THREE.Material | THREE.Texture) => {
    const label = `${name} ${thing.type} ${thing.uuid}`;
    kept.add(label);
    const free = () => kept.delete(label);
    if (thing instanceof THREE.BufferGeometry) thing.addEventListener('dispose', free);
    else if (thing instanceof THREE.Material) thing.addEventListener('dispose', free);
    else thing.addEventListener('dispose', free);
  };
  for (const { name, geometry, material } of meshes) {
    watch(name, geometry);
    for (const each of [material].flat()) {
      watch(name, each);
      if (name === 'street-pane' && each instanceof THREE.MeshStandardMaterial) {
        for (const picture of [each.map, each.emissiveMap]) if (picture) watch(name, picture);
      }
    }
  }
  expect(kept.size).toBeGreaterThan(20);
  build.tick?.(4);
  build.dispose();
  expect([...kept]).toEqual([]);
  expect(scene.children).toEqual([]);
});

it.each(SHOWN)('intersection_stop%i_drawsInAHandfulOfBatches', (id) => {
  const { meshes } = street(id);
  const triangles = meshes.reduce((sum, mesh) => {
    const { index, attributes } = mesh.geometry;
    const each = (index?.count ?? attributes.position.count) / 3;
    return sum + each * (mesh instanceof THREE.InstancedMesh ? mesh.count : 1);
  }, 0);
  expect(meshes.length).toBeLessThan(75);
  expect(triangles).toBeLessThan(135_000);
});

describe('street names', () => {
  it('londonStreets_everyName_suitsItsDistrict', () => {
    for (const [district, streets] of Object.entries(LONDON_STREETS)) {
      for (const [id, name] of Object.entries(streets)) {
        const actual = districtFor(Number(id), 'classic');
        if (actual) expect(actual, `${name} #${id}`).toBe(district);
      }
    }
  });
});
