import * as THREE from 'three';
import { THEME_NAMES } from '../core/theme-registry';
import { VEHICLE_STYLES } from '../core/wardrobe';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { mergeStatic } from './merge-static';
import { createVehicle } from './vehicle-factory';
import type { VehicleHandle } from './vehicle-kit';

const STYLES = VEHICLE_STYLES.filter(({ id }) => id !== 'standard');
const EXTRA_DRAWS = 8;

const bodyOf = ({ group, hitMesh }: VehicleHandle) => {
  const box = new THREE.Box3();
  group.updateMatrixWorld(true);
  for (const child of group.children) if (child !== hitMesh) box.expandByObject(child, true);
  return box;
};
const hitOf = ({ hitMesh }: VehicleHandle) => new THREE.Box3().setFromObject(hitMesh, true);
const lightsIn = ({ group }: VehicleHandle) => {
  const lights: string[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.Light) lights.push(`${object.type} ${object.intensity} ${object.position.toArray()}`);
  });
  return lights;
};

beforeAll(everyVehicle);
describe.each(STYLES.map((style) => [style.name, style] as const))('vehicle style %s', (_, { kind, id }) => {
  beforeEach(() => {
    installFakeCanvas();
    installMatchMedia(false);
  });
  afterEach(() => vi.restoreAllMocks());

  it('createVehicle_inThisStyle_keepsItsSizeClickAreaLightsAndRide', () => {
    const plain = createVehicle(kind, 7, 'classic');
    const styled = createVehicle(kind, 7, 'classic', id);
    const [before, after] = [bodyOf(plain), bodyOf(styled)];
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(Math.abs(after.min[axis] - before.min[axis])).toBeLessThan(0.2);
      expect(Math.abs(after.max[axis] - before.max[axis])).toBeLessThan(0.2);
    }
    expect(hitOf(styled)).toEqual(hitOf(plain));
    expect(styled.hitMesh.userData.vehicleRoot).toBe(styled.group);
    expect(lightsIn(styled)).toEqual(lightsIn(plain));
    expect([styled.kind, styled.targetNodeId, styled.rideOffsetY]).toEqual([kind, 7, plain.rideOffsetY]);
    expect(styled.rideForwardLocal).toEqual(plain.rideForwardLocal);
  });

  it('mergeStatic_onThisStyle_addsFewDraws', () => {
    const draws = (vehicle: VehicleHandle) => mergeStatic(vehicle.group, (mesh) => mesh === vehicle.hitMesh).length;
    const extra = draws(createVehicle(kind, 7, 'classic', id)) - draws(createVehicle(kind, 7, 'classic'));
    expect(extra).toBeLessThanOrEqual(EXTRA_DRAWS);
  });

  it('setHover_onceMerged_outlinesTheWholeVehicleAndLetsGo', () => {
    const vehicle = createVehicle(kind, 7, 'classic', id);
    const bare = bodyOf(vehicle);
    mergeStatic(vehicle.group, (mesh) => mesh === vehicle.hitMesh);
    vehicle.setHover(true);
    const outline = vehicle.group.children.filter(({ name }) => name === 'vehicle-focus');
    expect(outline).toHaveLength(2);
    const { min, max } = new THREE.Box3().setFromObject(outline[1], true);
    expect(max.y).toBeGreaterThan(bare.max.y - 0.25);
    expect(max.x - min.x).toBeGreaterThan((bare.max.x - bare.min.x) * 0.9);
    vehicle.setHover(false);
    expect(vehicle.hovered).toBe(false);
  });

  it('createVehicle_inAnotherWorld_ignoresTheStyle', () => {
    for (const theme of THEME_NAMES.filter((name) => name !== 'classic')) {
      const names = (style?: typeof id) =>
        createVehicle(kind, 7, theme, style).group.children.map(({ type, name }) => `${type} ${name}`);
      expect(names(id)).toEqual(names());
    }
  });
});

it('christmasBus_withReducedMotion_keepsItsLightsSteady', () => {
  installFakeCanvas();
  const blinking = (reduced: boolean) => {
    installMatchMedia(reduced);
    const { group } = createVehicle('bus', 7, 'classic', 'christmas');
    let count = 0;
    group.traverse((object) => {
      const { material } = object as THREE.Mesh;
      if (material && Object.hasOwn(material, 'onBeforeRender')) count++;
    });
    return count;
  };
  expect(blinking(false)).toBeGreaterThan(0);
  expect(blinking(true)).toBe(0);
  vi.restoreAllMocks();
});
