import * as THREE from 'three';
import { Gaze } from './controls';
import { heightAt, tubeGround } from './tube-course';
import { SHAFT } from './tube-shaft';
import { trainOf } from './tube-train';
import { createWalker, type Lead } from './tube-walker';
import { TUBE_TUNNEL } from './tunnel';

const FRAME = 1 / 60;
const UPRIGHT = 1.7;
const PLATFORM_FACING_THE_TRAIN = { x: 3, z: 0, yaw: Math.PI / 2 };

function setOut({ x, z, yaw } = PLATFORM_FACING_THE_TRAIN, floor = 0) {
  const root = new THREE.Group();
  root.position.set(12, -40, 7);
  root.rotation.y = 0.8;
  root.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera();
  const gaze = new Gaze(camera);
  gaze.standAt({ position: root.localToWorld(new THREE.Vector3(x, floor + UPRIGHT, z)), yaw: yaw + 0.8, pitch: 0 });
  const walker = createWalker(camera, root, (left, up) => gaze.turnBy(left, up), false);
  walker.walkOn(tubeGround(trainOf(TUBE_TUNNEL), { crowd: 0 }));
  walker.begin(floor);
  gaze.goAboard(walker.carrier);
  function pass(seconds: number, lead: Lead | null = null, own: () => void = () => undefined) {
    for (let i = 0; i < seconds / FRAME; i++) {
      own();
      gaze.settle();
      walker.look(FRAME);
      walker.carry(FRAME, lead);
    }
    gaze.settle();
    walker.look(FRAME);
  }
  const seen = () => root.worldToLocal(camera.position.clone());
  const facing = () => {
    const ahead = camera.getWorldDirection(new THREE.Vector3()).transformDirection(root.matrixWorld.clone().invert());
    return Math.atan2(-ahead.x, -ahead.z);
  };
  return { root, camera, gaze, walker, pass, seen, facing };
}

describe('createWalker', () => {
  it('walker_ledIntoTheTrain_getsThereAndLooksAlongIt', () => {
    const { walker, pass, seen, facing } = setOut();
    pass(3, { to: [0, 0], pace: 2.9, facing: Math.PI });
    expect(seen().x).toBeCloseTo(0, 1);
    expect(seen().y).toBeCloseTo(UPRIGHT, 2);
    expect(Math.cos(facing() - Math.PI)).toBeGreaterThan(0.99);
    expect(walker.eye.distanceTo(seen())).toBeLessThan(0.05);
  });

  it('walker_ledRoundACorner_neverTurnsTheFrameTheyWalkIn', () => {
    const { walker, pass } = setOut();
    pass(1, { to: [2.4, 1], pace: 2, facing: 0 });
    pass(1, { to: [1.8, -1], pace: 2, facing: 2, lift: -0.3 });
    expect(walker.carrier.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0, 6);
  });

  it('walker_ledByOthers_staysIdle', () => {
    const { walker, pass } = setOut();
    const before = walker.idle;
    pass(2, { to: [1, 0], pace: 2, facing: Math.PI, lift: 0.4 });
    expect(walker.idle).toBeGreaterThan(before + 1.9);
  });

  it.each([
    ['walks', (gaze: Gaze) => gaze.eye.setZ(gaze.eye.z + 0.03)],
    ['looksAround', (gaze: Gaze) => gaze.turnBy(0.02)],
    ['looksUp', (gaze: Gaze) => gaze.turnBy(0, 0.02)],
  ])('walker_whoever%s_isNoLongerIdle', (_, does) => {
    const { gaze, walker, pass } = setOut();
    pass(0.5, { to: [1, 0], pace: 2, facing: Math.PI });
    pass(0.1, null, () => does(gaze));
    expect(walker.idle).toBeLessThan(0.05);
  });

  it.each([
    ['Down', SHAFT.lanes.down, 12.4, -1],
    ['Up', SHAFT.lanes.up, 6.5, 1],
  ])('walker_standingOnTheEscalator%s_isCarriedAlong', (_, lane, from, way) => {
    const across = -lane;
    const { pass, seen } = setOut({ x: from, z: across, yaw: 0 }, heightAt(from));
    pass(1.5);
    const first = seen();
    pass(1);
    expect(Math.sign(seen().x - first.x)).toBe(way);
    expect(Math.sign(seen().y - first.y)).toBe(way);
    expect(Math.abs(seen().z - across)).toBeLessThan(0.01);
  });

  it('walker_seized_canOnlyLookAround', () => {
    const { walker } = setOut();
    walker.seize(true);
    expect(walker.footing.floorAt(0, 0, 0)).toBeNull();
    walker.seize(false);
    expect(walker.footing.floorAt(0, 0, 0)).toBeCloseTo(0, 5);
  });

  it('walker_intoAnotherHouse_standsWhereTheyAreToldTo', () => {
    const { root, gaze, camera, walker, pass } = setOut();
    pass(0.3);
    const house = new THREE.Group();
    house.position.set(-20, 0, 3);
    house.rotation.y = -1;
    walker.move(house, new THREE.Vector3(0.5, 1.9, -2), Math.PI);
    gaze.settle();
    expect(walker.carrier.parent).toBe(house);
    expect(root.children).not.toContain(walker.carrier);
    expect(house.worldToLocal(camera.position.clone()).distanceTo(new THREE.Vector3(0.5, 1.9, -2))).toBeLessThan(0.01);
    const ahead = camera.getWorldDirection(new THREE.Vector3());
    expect(ahead.dot(new THREE.Vector3(0, 0, 1).applyQuaternion(house.quaternion))).toBeGreaterThan(0.999);
  });

  it.each([
    ['WalkedDown', 12.4, 6.5, SHAFT.lanes.up],
    ['WalkedUp', 6.5, 12.4, SHAFT.lanes.down],
  ])('walker_whoever%sTheEscalators_standsOnTheFloorOfAnotherHouse', (_, from, to, lane) => {
    const { gaze, walker, pass, seen } = setOut({ x: from, z: lane, yaw: 0 }, heightAt(from));
    pass(0.1);
    const start = seen();
    const pace = (to - from) * FRAME;
    pass(1, null, () => {
      gaze.eye.x += pace;
      gaze.eye.y += heightAt(walker.eye.x + pace) - heightAt(walker.eye.x);
    });
    expect(Math.abs(seen().y - start.y)).toBeGreaterThan(1);
    const house = new THREE.Group();
    walker.move(house, new THREE.Vector3(0.5, 1.9, -2), 0);
    gaze.settle();
    expect(seen().y - UPRIGHT).not.toBeCloseTo(0.2, 1);
    expect(house.children[0].localToWorld(gaze.eye.clone()).y).toBeCloseTo(1.9, 1);
  });

  it('walker_setDownInAnotherHouse_pushesNobodyAbout', () => {
    const { walker, pass } = setOut({ x: 12.4, z: 0.72, yaw: 0 }, heightAt(12.4));
    pass(0.1);
    walker.move(new THREE.Group(), new THREE.Vector3(0.5, 1.9, -2), 0);
    const head = new THREE.Vector3(0.1, UPRIGHT, 0.2);
    walker.footing.clear?.(head, 0.11);
    expect(head.toArray()).toEqual([0.1, UPRIGHT, 0.2]);
  });

  it('walker_inASwayingTrain_keepsTheEyesWhereTheyAre', () => {
    const { walker, pass, seen, camera } = setOut({ x: 0, z: 0, yaw: Math.PI });
    pass(0.2);
    const before = seen();
    walker.sway(0, 0.02);
    pass(0.2);
    expect(seen().distanceTo(before)).toBeLessThan(0.01);
    expect(Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y)).toBeGreaterThan(0.015);
  });
});
