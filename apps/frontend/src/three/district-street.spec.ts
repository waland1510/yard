// @vitest-environment jsdom
import * as THREE from 'three';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { createFooting } from './footing';
import { buildIntersection } from './intersection';
import type { StallKeeper } from './stall-keeper';
import type { Stall } from './street-kit';

const WITH_STALLS = 57;
const REACH = 47;
const CELL = 0.2;

function clockThatRuns(msPerLook: number) {
  let now = 0;
  return vi.spyOn(performance, 'now').mockImplementation(() => {
    now += msPerLook;
    return now;
  });
}

it('streetWithStalls_theyAreBuiltWhileItIsSurveyed_blocksTheWayWhereTheyStand', () => {
  installMatchMedia(false);
  installFakeCanvas();
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const scene = new THREE.Scene();
  const ways = getActiveDirections(WITH_STALLS);
  const street = buildIntersection(scene, WITH_STALLS, ways, undefined, {}, [], undefined, { quality: 'high' });
  onTestFinished(street.dispose);
  scene.updateMatrixWorld(true);
  const keeper = scene.getObjectByName('street-stalls') as StallKeeper;
  const [first]: readonly Stall[] = Reflect.get(keeper, 'stalls');
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(first.middle);
  camera.updateMatrixWorld(true);

  const clock = clockThatRuns(100);
  onTestFinished(() => clock.mockRestore());
  const meanwhile = createFooting(scene, [], REACH);
  for (let i = 0; i < 5000 && !meanwhile.ready; i++) {
    meanwhile.survey(150);
    keeper.update(camera);
  }
  expect(meanwhile.ready).toBe(true);
  clock.mockRestore();

  const afterwards = createFooting(scene, [], REACH);
  afterwards.survey(Number.POSITIVE_INFINITY);
  const open: string[] = [];
  for (const stall of keeper.children) {
    const { min, max } = new THREE.Box3().setFromObject(stall);
    for (let x = min.x; x < max.x; x += CELL)
      for (let z = min.z; z < max.z; z += CELL)
        if (afterwards.crowding(x, z, 0.1) > 0 && meanwhile.crowding(x, z, 0.1) === 0)
          open.push(`${x.toFixed(1)},${z.toFixed(1)}`);
  }
  expect(keeper.children.length).toBeGreaterThan(0);
  expect(open).toEqual([]);
});
