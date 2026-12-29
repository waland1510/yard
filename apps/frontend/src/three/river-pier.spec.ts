// @vitest-environment jsdom
import * as THREE from 'three';
import { THEME_NAMES } from '../core/theme-registry';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { footingAround, wander } from '../test/on-foot';
import { buildStop } from './london-stops';
import { markWater } from './mesh-flags';
import { BERTH } from './river-pier';
import { liveryFor } from './stop-liveries';
import { ROAD_HALF } from './street-plan';
import { createVehicle } from './vehicle-factory';

const QUAY = ROAD_HALF + 1;
const TIERS = ['high', 'low'] as const;

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

function moored(theme: string, quality: (typeof TIERS)[number]) {
  const scene = new THREE.Scene();
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(QUAY - 30, 0, 0));
  const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(QUAY + 30, -0.1, 0));
  markWater(river);
  const kept = <T>(made: T) => made;
  const pier = buildStop('river', 40, 'east', kept, kept, [], quality === 'high', theme);
  scene.add(bank, river, pier);
  scene.updateMatrixWorld(true);
  const ferry = createVehicle('river', 7, theme, 'standard', quality);
  ferry.group.position.copy(pier.localToWorld((liveryFor(theme).pier.berth ?? BERTH).clone()));
  ferry.group.rotation.y = Math.PI / 2;
  scene.add(ferry.group);
  scene.updateMatrixWorld(true);
  const reached = wander(footingAround(scene, [ferry], 24), new THREE.Vector3(3, 0, pier.position.z));
  return { pier, ferry, reached };
}

const CASES = THEME_NAMES.flatMap((theme) => TIERS.map((tier) => [theme, tier] as const));

it.each(CASES)('pier_in_%s_on_%s_canBeWalkedToItsEnd', (theme, tier) => {
  const { pier, reached } = moored(theme, tier);
  expect(reached(pier.localToWorld(new THREE.Vector3(0, 0, 7.4)))).toBeGreaterThan(0.15);
  expect(reached(pier.localToWorld(new THREE.Vector3(2.6, 0, 7)))).toBeNull();
});

it.each(CASES)('ferry_in_%s_on_%s_liesBesideThePier', (theme, tier) => {
  const { pier, ferry } = moored(theme, tier);
  const hull = new THREE.Box3().setFromObject(ferry.hitMesh, true);
  const end = pier.localToWorld(new THREE.Vector3(0, 0.5, 7.4));
  expect(hull.distanceToPoint(end)).toBeGreaterThan(0.2);
  expect(hull.distanceToPoint(end)).toBeLessThan(3);
});

it.each(TIERS)('londonFerry_on_%s_isBoardedOverTheGangplank', (tier) => {
  const { ferry, reached } = moored('classic', tier);
  const deck = ferry.group.localToWorld(new THREE.Vector3(0.3, 0, -3.2));
  expect(reached(deck)).toBeGreaterThan(0.3);
});
