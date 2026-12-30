// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { createPovControls } from './controls';
import type { Footing } from './footing';

const FLAT: Footing = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => Number.POSITIVE_INFINITY,
};
const BESIDE_THE_TAXI = { position: new THREE.Vector3(4, 1.7, -9), yaw: Math.PI, pitch: 0.1 };

function onTheStreet(ground: { now: Footing } = { now: FLAT }) {
  installMatchMedia();
  const canvas = document.body.appendChild(document.createElement('canvas'));
  let holder: Element | null = canvas;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => holder });
  document.exitPointerLock = vi.fn(() => {
    holder = null;
  });
  const camera = new THREE.PerspectiveCamera();
  const ticks: ((dt: number) => void)[] = [];
  const onVehicleClick = vi.fn();
  const onUse = vi.fn();
  const onTorch = vi.fn();
  const street = { covered: false };
  const controls = createPovControls({
    canvas,
    camera,
    getVehicles: () => [],
    onVehicleClick,
    onHoverChange: vi.fn(),
    addTick: (tick) => {
      ticks.push(tick);
      return () => undefined;
    },
    getFooting: () => ground.now,
    onUse,
    onTorch,
    isCovered: () => street.covered,
  });
  onTestFinished(() => {
    controls.detach();
    canvas.remove();
    Reflect.deleteProperty(document, 'pointerLockElement');
  });
  const pass = (seconds: number) => {
    for (let i = 0; i < seconds * 50; i++) for (const tick of ticks) tick(0.02);
  };
  const hold = (mouse: boolean) => {
    holder = mouse ? canvas : null;
  };
  return { controls, camera, canvas, hold, pass, onUse, onTorch, street };
}

it('controls_duringARide_keepTheMouse', () => {
  const { controls } = onTheStreet();
  controls.disable();
  expect(controls.isPointerLocked()).toBe(true);
  controls.enable();
  controls.detach();
  expect(controls.isPointerLocked()).toBe(false);
});

it('controls_duringARide_leaveTheCameraToIt', () => {
  const { controls, camera, canvas, pass } = onTheStreet();
  controls.disable();
  camera.position.set(1, 2, 3);
  const before = camera.quaternion.clone();
  fireEvent.keyDown(window, { code: 'KeyW' });
  fireEvent.keyDown(window, { code: 'ArrowLeft' });
  fireEvent.pointerMove(canvas, { movementX: 300 });
  pass(1);
  expect(camera.position.toArray()).toEqual([1, 2, 3]);
  expect(camera.quaternion.equals(before)).toBe(true);
});

it('controls_keyHeldThroughARide_walksOnFromWhereItEnds', () => {
  const { controls, camera, pass } = onTheStreet();
  fireEvent.keyDown(window, { code: 'KeyW' });
  pass(0.5);
  controls.disable();
  pass(1);
  controls.resetView();
  controls.standAt(BESIDE_THE_TAXI);
  expect(camera.position.toArray()).toEqual([4, 1.7, -9]);
  expect(camera.rotation.reorder('YXZ').x).toBeCloseTo(0.1);
  controls.enable();
  pass(1);
  expect(camera.position.z).toBeGreaterThan(-7);
  expect(camera.position.x).toBeCloseTo(4, 1);
});

it('controls_keyLetGoDuringARide_standsStill', () => {
  const { controls, camera, pass } = onTheStreet();
  fireEvent.keyDown(window, { code: 'KeyW' });
  controls.disable();
  fireEvent.keyUp(window, { code: 'KeyW' });
  controls.standAt(BESIDE_THE_TAXI);
  controls.enable();
  pass(1);
  expect(camera.position.z).toBe(-9);
});

describe('a view that opened on a landmark', () => {
  const lookingUp = { ...BESIDE_THE_TAXI, pitch: 0.35 };
  const tilt = ({ camera }: ReturnType<typeof onTheStreet>) =>
    new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ').x;

  it('controls_walkingOff_lookAheadAgain', () => {
    const street = onTheStreet();
    street.controls.standAt(lookingUp);
    street.pass(1);
    expect(tilt(street)).toBeCloseTo(0.35);
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    street.pass(0.6);
    expect(tilt(street)).toBeGreaterThan(0.1);
    street.pass(3);
    expect(tilt(street)).toBeCloseTo(0);
  });

  it('controls_onceThePlayerLooksUpOrDown_leaveItThere', () => {
    const street = onTheStreet();
    street.controls.standAt(lookingUp);
    street.controls.turnBy(0.4, -0.1);
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    street.pass(3);
    expect(tilt(street)).toBeCloseTo(0.25);
  });
});

it('controls_aboardSomethingThatTurns_walkInItsOwnFrame_andStepOffWithoutAJolt', () => {
  const { controls, camera, pass } = onTheStreet();
  const bus = new THREE.Group();
  bus.position.set(10, 0, 0);
  bus.rotation.y = Math.PI / 2;
  controls.standAt({ position: new THREE.Vector3(10, 1.7, 1), yaw: 0, pitch: 0 });
  const seen = () => camera.getWorldDirection(new THREE.Vector3());
  const before = { at: camera.position.clone(), way: seen() };
  controls.goAboard(bus);
  pass(0.1);
  expect(camera.position.distanceTo(before.at)).toBeLessThan(1e-6);
  expect(seen().distanceTo(before.way)).toBeLessThan(1e-6);

  bus.position.x += 5;
  bus.rotation.y += Math.PI / 2;
  pass(0.02);
  expect(camera.position.x).toBeCloseTo(16);
  expect(seen().x).toBeCloseTo(-1);

  fireEvent.keyDown(window, { code: 'KeyW' });
  pass(1);
  fireEvent.keyUp(window, { code: 'KeyW' });
  pass(1);
  expect(camera.position.x).toBeLessThan(14);
  expect(camera.position.z).toBeCloseTo(0, 5);
  const there = camera.position.clone();
  controls.goAboard(null);
  bus.position.x += 50;
  pass(0.1);
  expect(camera.position.distanceTo(there)).toBeLessThan(0.01);
});

it('controls_goAboardInMidStride_neitherSwayNorSoleIsLost', () => {
  const { controls, camera, pass } = onTheStreet();
  const ferry = new THREE.Group();
  ferry.position.set(3, 0.8, -9);
  ferry.updateMatrixWorld();
  fireEvent.keyDown(window, { code: 'KeyW' });
  pass(1.1);
  const before = camera.position.clone();
  controls.goAboard(ferry);
  controls.goAboard(null);
  fireEvent.keyUp(window, { code: 'KeyW' });
  expect(camera.position.distanceTo(before)).toBeLessThan(1e-6);
  pass(2);
  expect(camera.position.x).toBeCloseTo(0, 5);
  expect(camera.position.y).toBeCloseTo(1.7, 3);
});

it('controls_goAboardOnceSetDownLower_standWhereThePictureIs', () => {
  const level = (height: number): Footing => ({
    ...FLAT,
    floorAt: (_x, _z, feet, drop = 0.4) => (feet - height > drop ? null : height),
    isIndoors: () => true,
  });
  const ground = { now: level(1.7) };
  const { controls, camera, pass } = onTheStreet(ground);
  const step = () => {
    fireEvent.keyDown(window, { code: 'KeyW' });
    pass(0.5);
    fireEvent.keyUp(window, { code: 'KeyW' });
    pass(1);
  };
  controls.standAt({ position: new THREE.Vector3(2, 3.4, 1), yaw: 0, pitch: 0 });
  step();
  expect(camera.position.y).toBeCloseTo(3.4, 2);
  const { z } = camera.position;
  camera.position.y = 1.7;
  ground.now = level(0);
  controls.goAboard(new THREE.Group());
  step();
  expect(camera.position.y).toBeCloseTo(1.7, 2);
  expect(camera.position.z).toBeLessThan(z - 0.5);
});

const turned = () => {
  const bus = new THREE.Group();
  bus.position.set(4, 0.4, -2);
  bus.rotation.y = Math.PI / 2;
  bus.updateMatrixWorld();
  return bus;
};

it('controls_goAboardWhileTheHeadLeans_thePictureStays', () => {
  const beam = { ...FLAT, clear: (point: THREE.Vector3) => point.setX(Math.min(point.x, -0.2)) };
  const ground: { now: Footing } = { now: beam };
  const { controls, camera, pass } = onTheStreet(ground);
  fireEvent.keyDown(window, { code: 'KeyW' });
  pass(0.5);
  fireEvent.keyUp(window, { code: 'KeyW' });
  pass(2);
  expect(camera.position.x).toBeCloseTo(-0.2, 2);
  const before = camera.position.clone();
  ground.now = { ...FLAT, clear: () => undefined };
  controls.goAboard(turned());
  pass(0.02);
  expect(camera.position.distanceTo(before)).toBeLessThan(0.06);
  pass(1);
  expect(camera.position.x).toBeCloseTo(0, 3);
});

it('controls_goAboardInMidStride_keepsItsDirection', () => {
  const { controls, camera, pass } = onTheStreet();
  fireEvent.keyDown(window, { code: 'KeyW' });
  pass(1);
  const before = camera.position.clone();
  controls.goAboard(turned());
  pass(0.02);
  const step = camera.position.clone().sub(before);
  expect(step.z).toBeLessThan(-0.02);
  expect(Math.abs(step.x)).toBeLessThan(0.005);
});

it('controls_rightButton_looksCloserWhileHeld', () => {
  const { camera, pass } = onTheStreet();
  pass(1);
  const wide = camera.fov;
  fireEvent.mouseDown(window, { button: 2 });
  pass(1);
  expect(camera.fov).toBeLessThan(wide / 2);
  fireEvent.mouseUp(window, { button: 2 });
  pass(1);
  expect(camera.fov).toBe(wide);
});

it.each(['the mouse', 'the key while Cmd is down'])('controls_lost_%s_whileLookingCloser_looksNormalAgain', (what) => {
  const { camera, hold, pass } = onTheStreet();
  pass(1);
  const wide = camera.fov;
  fireEvent.keyDown(window, { code: 'KeyZ' });
  pass(1);
  expect(camera.fov).toBeLessThan(wide / 2);
  if (what === 'the mouse') {
    hold(false);
    pass(0.1);
    hold(true);
  } else fireEvent.keyUp(window, { code: 'MetaLeft' });
  pass(1);
  expect(camera.fov).toBe(wide);
});

it('controls_useKey_usesWhatIsLookedAt', () => {
  const { controls, onUse } = onTheStreet();
  fireEvent.keyDown(window, { code: 'KeyE' });
  fireEvent.keyDown(window, { code: 'KeyE', repeat: true });
  expect(onUse).toHaveBeenCalledTimes(1);
  controls.disable();
  fireEvent.keyDown(window, { code: 'KeyE' });
  expect(onUse).toHaveBeenCalledTimes(1);
});

it('controls_streetCoveredByAFilm_neitherWalkNorTurnNorUse', () => {
  const { camera, canvas, pass, onUse, onTorch, street } = onTheStreet();
  const before = camera.quaternion.clone();
  street.covered = true;
  for (const code of ['KeyW', 'KeyE', 'KeyF', 'Space']) fireEvent.keyDown(window, { code });
  fireEvent.pointerMove(canvas, { movementX: 300 });
  street.covered = false;
  pass(1);
  expect(onUse).not.toHaveBeenCalled();
  expect(onTorch).not.toHaveBeenCalled();
  expect(camera.position.toArray()).toEqual([0, 1.7, 0]);
  expect(camera.quaternion.equals(before)).toBe(true);
});

it('controls_torchKey_worksOnlyWhereThePlayerWalks', () => {
  const { controls, onTorch } = onTheStreet();
  fireEvent.keyDown(window, { code: 'KeyF' });
  fireEvent.keyDown(window, { code: 'KeyF', repeat: true });
  fireEvent.keyDown(window, { code: 'KeyF', metaKey: true });
  expect(onTorch).toHaveBeenCalledTimes(1);
  controls.disable();
  fireEvent.keyDown(window, { code: 'KeyF' });
  expect(onTorch).toHaveBeenCalledTimes(1);
});
