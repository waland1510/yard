import * as THREE from 'three';
import { allNodes, nodeDisplayName } from '../core/map-data';
import { THEME_NAMES } from '../core/theme-registry';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { CloseUp } from './close-up';
import { lampsUnder } from './lamp-light';
import { LANDMARKS } from './landmarks';
import { mergeStatic } from './merge-static';
import { glazeRelief } from './station-house';
import { createVehicle } from './vehicle-factory';
import {
  lightVehicles,
  nightLit,
  setVehicleDaylight,
  textureCache,
  type VehicleHandle,
  type VehicleKind,
} from './vehicle-kit';
import { addEveningDetails } from './vehicles';

const KINDS: readonly VehicleKind[] = ['taxi', 'bus', 'underground', 'river'];
const LOW_TIER: Record<VehicleKind, number> = { taxi: 8_000, bus: 8_000, underground: 5_500, river: 3_000 };
const CASES = THEME_NAMES.flatMap((theme) => KINDS.map((kind) => [theme, kind] as const));

const meshesOf = ({ group, hitMesh }: VehicleHandle) => {
  const meshes: THREE.Mesh[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.Mesh && object !== hitMesh) meshes.push(object);
  });
  return meshes;
};
const trianglesOf = (vehicle: VehicleHandle) =>
  meshesOf(vehicle).reduce((sum, { geometry }) => {
    return sum + (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  }, 0);
const shapesOf = (vehicle: VehicleHandle) =>
  meshesOf(vehicle).map(({ geometry }) => Array.from(geometry.attributes.position.array));

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => {
  setVehicleDaylight(0, new THREE.Scene());
  vi.restoreAllMocks();
});

it.each(['taxi', 'river'] as const)(
  'createVehicle_%s_showsItsGlassToTheGraphicsCardBeforeSomebodyComesNear',
  (kind) => {
    const { group } = createVehicle(kind, 7, 'classic');
    const glass = () => {
      const texts = new Set<string>();
      group.traverse((part) => {
        if (part instanceof THREE.Mesh && part.material instanceof THREE.ShaderMaterial)
          texts.add(part.material.fragmentShader);
      });
      return texts;
    };
    const fromAfar = glass();
    group.traverse((part) => {
      if (part instanceof CloseUp) part.ready();
    });
    expect(fromAfar.size).toBeGreaterThan(0);
    expect(glass()).toEqual(fromAfar);
  }
);

describe.each(CASES)('%s %s', (theme, kind) => {
  it('createVehicle_onEitherTier_staysWithinItsBudgetAndBringsNoLights', () => {
    const [low, high] = (['low', 'high'] as const).map((tier) => createVehicle(kind, 7, theme, 'standard', tier));
    expect(trianglesOf(low)).toBeLessThan(LOW_TIER[kind]);
    expect(trianglesOf(low)).toBeLessThan(trianglesOf(high));
    expect(trianglesOf(high)).toBeLessThan(kind === 'bus' ? 21_000 : 16_000);
    for (const vehicle of [low, high]) {
      let lights = 0;
      vehicle.group.traverse((object) => {
        if (object instanceof THREE.Light) lights++;
      });
      expect(lights).toBe(0);
      expect(mergeStatic(vehicle.group, (mesh) => mesh === vehicle.hitMesh).length).toBeLessThanOrEqual(12);
    }
  });

  it('createVehicle_twice_buildsTheSameShapesWithoutSharingThem', () => {
    const [first, second] = [createVehicle(kind, 7, theme), createVehicle(kind, 7, theme)];
    expect(shapesOf(second)).toEqual(shapesOf(first));
    const owned = new Set(meshesOf(first).map(({ geometry }) => geometry));
    expect(meshesOf(second).some(({ geometry }) => owned.has(geometry))).toBe(false);
  });

  it('createVehicle_onEitherTier_fillsTheSameClickArea', () => {
    const [low, high] = (['low', 'high'] as const).map((tier) => {
      const { hitMesh } = createVehicle(kind, 7, theme, 'standard', tier);
      return new THREE.Box3().setFromObject(hitMesh, true);
    });
    expect(low).toEqual(high);
  });
});

it.each(CASES)('createVehicle_%s_%s_keepsWhatOnlyShowsNearbyWithinItsOwnBudget', (theme, kind) => {
  const vehicle = createVehicle(kind, 7, theme);
  const before = trianglesOf(vehicle);
  vehicle.group.updateMatrixWorld(true);
  const beside = new THREE.PerspectiveCamera();
  vehicle.group.traverse((part) => {
    if (part instanceof CloseUp) part.ready();
    if (part instanceof THREE.LOD) part.update(beside);
  });
  expect(trianglesOf(vehicle) - before).toBeLessThan(vehicle.room ? 28_000 : 10_000);
});

it('addEveningDetails_onRoadVehicles_leavesAShadowAPlateAndARedGlow', () => {
  for (const theme of ['classic', 'barbie']) {
    for (const kind of ['taxi', 'bus'] as const) {
      const vehicle = createVehicle(kind, 7, theme);
      const bare = meshesOf(vehicle).length;
      addEveningDetails(vehicle, 'EC • 153');
      expect(vehicle.group.getObjectByName('ground-shadow')).toBeInstanceOf(THREE.Mesh);
      expect(meshesOf(vehicle)).toHaveLength(bare + 2);
      expect(lampsUnder(vehicle.group).some(({ colour }) => new THREE.Color(colour).r > 0.9)).toBe(true);
    }
  }
});

it('addEveningDetails_withAnyLandmarksPlate_keepsItInsideTheFrame', () => {
  for (const { plate } of Object.values(LANDMARKS)) {
    for (const kind of ['taxi', 'bus'] as const) {
      const vehicle = createVehicle(kind, 7, 'classic', 'standard', 'low');
      addEveningDetails(vehicle, plate);
      const { min, max } = new THREE.Box3().setFromObject(meshesOf(vehicle).at(-1) ?? new THREE.Mesh(), true);
      expect(max.x - min.x, plate).toBeLessThan(0.6);
      expect(max.y - min.y, plate).toBeCloseTo(0.12, 1);
    }
  }
});

it('createBus_toAnyStop_spellsOutItsNameOnBothBlinds', () => {
  const stops = allNodes().filter(({ bus }) => bus?.length);
  const inked = (text: string) => text.replaceAll(' ', '').length;
  const printed = stops.map(({ id }) => {
    const letters = inked(String(id)) + inked(nodeDisplayName(id, 'classic'));
    return trianglesOf(createVehicle('bus', id, 'classic')) - letters * 4;
  });
  expect(stops.length).toBeGreaterThan(50);
  expect(new Set(printed).size).toBe(1);
});

it('addEveningDetails_onAStation_addsNothing', () => {
  const station = createVehicle('underground', 7, 'classic');
  const bare = meshesOf(station).length;
  addEveningDetails(station);
  expect(meshesOf(station)).toHaveLength(bare);
});

it('setVehicleDaylight_fromNightToNoon_dimsLamps', () => {
  const scene = new THREE.Scene();
  const lamp = nightLit(new THREE.MeshStandardMaterial(), { night: 2, day: 0.5 });
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(), lamp));
  setVehicleDaylight(0, scene);
  expect(lamp.emissiveIntensity).toBeCloseTo(2);
  setVehicleDaylight(1, scene);
  expect(lamp.emissiveIntensity).toBeCloseTo(0.5);
});

it('setVehicleDaylight_onASunnyMorning_leavesNoGlowOnTheRoad', () => {
  const taxi = createVehicle('taxi', 7, 'classic');
  addEveningDetails(taxi);
  const glow = () => Math.max(...lampsUnder(taxi.group).map(({ intensity }) => intensity));
  const evening = glow();
  expect(evening).toBeGreaterThan(0);
  setVehicleDaylight(0.72, taxi.group);
  expect(glow()).toBe(0);
  setVehicleDaylight(0, taxi.group);
  expect(glow()).toBe(evening);
});

it('lightVehicles_onOneBuiltByDay_lightsItAsAfterDark', () => {
  const build = () => {
    const vehicle = createVehicle('bus', 7, 'classic', 'standard', 'low');
    addEveningDetails(vehicle);
    return vehicle;
  };
  const lit = (vehicle: VehicleHandle) => [
    ...meshesOf(vehicle).map(({ material }) => (material as THREE.MeshStandardMaterial).emissiveIntensity),
    ...lampsUnder(vehicle.group).map(({ intensity }) => intensity),
  ];
  const evening = lit(build());
  setVehicleDaylight(1, new THREE.Scene());
  const bus = build();
  expect(lit(bus)).not.toEqual(evening);
  lightVehicles(bus.group, 1);
  expect(lit(bus)).toEqual(evening);
});

it('createVehicle_manyTimes_paintsItsTexturesOnce', () => {
  for (const [theme, kind] of CASES) createVehicle(kind, 7, theme);
  const painted = textureCache.size;
  for (const [theme, kind] of CASES) createVehicle(kind, 12, theme);
  expect(textureCache.size).toBe(painted);
});

it('glazeRelief_twice_givesTheSameUnitNormals', () => {
  const [first, second] = [glazeRelief(32), glazeRelief(32)].map(({ image }) => image.data as Uint8Array);
  expect(first).toEqual(second);
  for (let i = 0; i < first.length; i += 4) {
    const length = Math.hypot(...[0, 1, 2].map((k) => first[i + k] / 127.5 - 1));
    expect(length).toBeGreaterThan(0.97);
    expect(length).toBeLessThan(1.03);
  }
});
