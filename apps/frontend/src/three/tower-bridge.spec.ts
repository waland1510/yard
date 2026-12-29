// @vitest-environment jsdom
import * as THREE from 'three';
import { LIFT_PERIOD, STEAMER_CROSSING } from '../core/bridge-timing';
import { landmarkScene, TOWER_BRIDGE } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { CORDON } from './street-cordon';
import { buildTowerBridge } from './tower-bridge';
import { BRIDGE_DEPTH, HALF_GAP, liftAngle, OPEN_ANGLE, shipCourse } from './tower-bridge-ships';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (name === 'createLinearGradient' || name === 'createRadialGradient') return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_towerBridge_isFoundAtItsStop', () => {
  expect(landmarkScene(TOWER_BRIDGE)).toBe('tower-bridge');
});

it.each(['low', 'high'] as const)('towerBridge_railingAt_%s_guardsTheQuayUpToTheClosedRoad', (quality) => {
  installMatchMedia(true);
  const { group, dispose } = buildTowerBridge(quality);
  group.updateMatrixWorld(true);
  const west = new THREE.Vector3(-1, 0, 0);
  const guarded = (along: number) =>
    new THREE.Raycaster(new THREE.Vector3(-12.5, 1.25, along), west, 0, 2).intersectObject(group).length > 0;
  for (const along of [-CORDON, -36.5, -2.5, 8.5, CORDON]) expect(guarded(along)).toBe(true);
  dispose();
});

it('towerBridge_fullCycle_keepsTheShippingChannelClear', () => {
  const ship = new THREE.Vector4();
  const boat = new THREE.Vector4();
  let nearest = Infinity;
  let narrowest = Infinity;
  for (let frame = 0; frame <= LIFT_PERIOD * 30; frame++) {
    const t = frame / 30;
    shipCourse(t, true, ship);
    shipCourse(t, false, boat);
    // Compare the hull extents along both axes. The launch travels broadside,
    // while the steamer turns from bow-on to broadside after clearing the span.
    const sin = Math.abs(Math.sin(ship.z));
    const cos = Math.abs(Math.cos(ship.z));
    const lateral = Math.abs(ship.x - boat.x) - (7.2 * sin + 2 * cos) - 9.2;
    const longitudinal = Math.abs(ship.y - boat.y) - (7.2 * cos + 2 * sin) - 1.7;
    nearest = Math.min(nearest, Math.max(lateral, longitudinal));
    // Allow the full bow or stern length plus the half width of the road.
    if (Math.abs(ship.y - BRIDGE_DEPTH) < 9.25) {
      const angle = liftAngle(t);
      const gap = HALF_GAP * (1 - Math.cos(angle)) - 0.65 * Math.sin(angle);
      narrowest = Math.min(narrowest, gap - Math.abs(ship.x));
    }
  }
  expect(narrowest).toBeGreaterThan(2.05);
  expect(nearest).toBeGreaterThan(3);
  expect(liftAngle(0)).toBe(0);
  expect(liftAngle(STEAMER_CROSSING)).toBe(OPEN_ANGLE);
  expect(liftAngle(18)).toBe(0);
  expect(liftAngle(LIFT_PERIOD + STEAMER_CROSSING)).toBe(OPEN_ANGLE);
});

it.each([true, false])('towerBridge_reducedMotion_%s_keepsLeavesAndReflectionsInSync', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildTowerBridge();
  const leaves = scene.group.getObjectsByProperty('name', 'bascule');
  const ship = scene.group.getObjectByName('thames-steamer') as THREE.Group;
  const water = scene.group.getObjectByName('bridge-river') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const disposeMaterial = vi.spyOn(water.material, 'dispose');
  const disposeMesh = vi.spyOn(water.geometry, 'dispose');
  const start = ship.position.clone();
  expect(leaves).toHaveLength(2);
  scene.tick(80, STEAMER_CROSSING);
  expect(leaves[0].rotation.z).toBe(OPEN_ANGLE);
  expect(leaves[1].rotation.z).toBe(-OPEN_ANGLE);
  if (!reduced) expect(ship.position.z).toBe(-BRIDGE_DEPTH);
  expect(ship.position.equals(start)).toBe(reduced);
  scene.tick(100, 20);
  expect(leaves[0].rotation.z).toBe(reduced ? OPEN_ANGLE : 0);
  expect(water.material.uniforms.angle.value).toBe(leaves[0].rotation.z);
  expect(water.material.uniforms.steamer.value.x).toBe(ship.position.x);
  expect(water.material.uniforms.steamer.value.y).toBe(-ship.position.z);
  scene.dispose();
  expect(disposeMaterial).toHaveBeenCalledOnce();
  expect(disposeMesh).toHaveBeenCalledOnce();
});
