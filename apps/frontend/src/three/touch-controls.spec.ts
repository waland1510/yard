// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import * as THREE from 'three';
import { EASY_FEEL } from '../core/walking-feel';
import { installMatchMedia } from '../test/match-media';
import type { PovControlsOpts } from './controls';
import type { Footing } from './footing';
import { createTouchControls } from './touch-controls';
import type { VehicleHandle } from './vehicle-kit';

const FLAT: Footing = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => Number.POSITIVE_INFINITY,
};

function parkedAhead(): VehicleHandle {
  const group = new THREE.Group();
  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 3));
  hitMesh.position.set(0, 1.7, -8);
  group.add(hitMesh);
  group.updateMatrixWorld(true);
  return {
    group,
    hitMesh,
    kind: 'bus',
    targetNodeId: 1,
    setHover: vi.fn(),
    dispose: vi.fn(),
  } as unknown as VehicleHandle;
}

function onTheStreet(options: Partial<PovControlsOpts> = {}) {
  installMatchMedia();
  const canvas = document.body.appendChild(document.createElement('canvas'));
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
  const name = document.body.appendChild(document.createElement('button'));
  name.className = 'vehicle-label';
  const camera = new THREE.PerspectiveCamera(66, 1);
  const ticks: ((dt: number) => void)[] = [];
  const bus = parkedAhead();
  const onVehicleClick = vi.fn();
  const controls = createTouchControls({
    canvas,
    camera,
    getVehicles: () => [bus],
    onVehicleClick,
    onHoverChange: vi.fn(),
    addTick: (tick) => {
      ticks.push(tick);
      return () => undefined;
    },
    getFooting: () => FLAT,
    ...options,
  });
  onTestFinished(() => {
    controls.detach();
    canvas.remove();
    name.remove();
  });
  const pass = (seconds: number) => {
    for (let i = 0; i < seconds * 50; i++) for (const tick of ticks) tick(0.02);
    camera.updateMatrixWorld();
  };
  pass(0.02);
  const heading = () => camera.rotation.clone().reorder('YXZ').y;
  return { bus, camera, canvas, controls, heading, name, onVehicleClick, pass };
}

const finger = (clientX: number, clientY: number, identifier = 1) => ({ clientX, clientY, identifier });
const put = (on: Element, touch: ReturnType<typeof finger>) =>
  fireEvent.touchStart(on, { touches: [touch], changedTouches: [touch] });
const slide = (on: Element, touch: ReturnType<typeof finger>) =>
  fireEvent.touchMove(on, { touches: [touch], changedTouches: [touch] });
const lift = (on: Element, touch: ReturnType<typeof finger>) =>
  fireEvent.touchEnd(on, { touches: [], changedTouches: [touch] });

it('touchControls_tapOnAVehicle_ridesIt', () => {
  const { bus, canvas, onVehicleClick } = onTheStreet();
  put(canvas, finger(200, 200));
  lift(canvas, finger(203, 201));
  expect(onVehicleClick).toHaveBeenCalledExactlyOnceWith(bus);
});

it.each(['canvas', 'name'] as const)('touchControls_dragThatBeginsOnThe_%s_turnsTheViewAndRidesNothing', (where) => {
  const { [where]: start, heading, onVehicleClick } = onTheStreet();
  put(start, finger(200, 200));
  slide(start, finger(260, 200));
  slide(start, finger(300, 200));
  lift(start, finger(300, 200));
  expect(heading()).toBeCloseTo(-0.5, 5);
  expect(onVehicleClick).not.toHaveBeenCalled();
});

it('touchControls_tapOnAName_leavesTheRideToTheNameItself', () => {
  const { name, onVehicleClick } = onTheStreet();
  put(name, finger(200, 200));
  lift(name, finger(200, 200));
  expect(onVehicleClick).not.toHaveBeenCalled();
});

it('touchControls_secondFinger_doesNotTakeTheViewFromTheFirst', () => {
  const { canvas, heading } = onTheStreet();
  put(canvas, finger(200, 200));
  const other = finger(50, 200, 2);
  fireEvent.touchStart(canvas, { touches: [finger(200, 200), other], changedTouches: [other] });
  slide(canvas, finger(150, 200, 2));
  expect(heading()).toBeCloseTo(0, 5);
});

it('touchControls_nameGoneWithAFingerOnIt_leavesTheViewToTheNextFinger', () => {
  const { canvas, heading, name } = onTheStreet();
  put(name, finger(200, 200));
  name.remove();
  put(canvas, finger(100, 100, 2));
  slide(canvas, finger(140, 100, 2));
  expect(heading()).toBeCloseTo(-0.2, 5);
});

it('touchControls_stick_walksUntilItIsLetGo', () => {
  const { camera, controls, pass } = onTheStreet();
  controls.steer(0.8, 0);
  pass(1);
  expect(camera.position.z).toBeLessThan(-1.5);
  controls.steer(0, 0);
  pass(1);
  const stopped = camera.position.z;
  pass(1);
  expect(camera.position.z).toBeCloseTo(stopped, 3);
});

it('touchControls_duringARide_neitherTurnNorWalkNorRide', () => {
  const { camera, canvas, controls, heading, onVehicleClick, pass } = onTheStreet();
  controls.disable();
  controls.steer(1, 0);
  put(canvas, finger(200, 200));
  slide(canvas, finger(300, 200));
  lift(canvas, finger(300, 200));
  put(canvas, finger(200, 200));
  lift(canvas, finger(200, 200));
  pass(1);
  expect(heading()).toBeCloseTo(0, 5);
  expect(camera.position.z).toBeCloseTo(0, 5);
  expect(onVehicleClick).not.toHaveBeenCalled();
});

it('touchControls_widerViewChosen_openTheViewSoFar', () => {
  const { camera, pass } = onTheStreet({ getFeel: () => ({ ...EASY_FEEL, view: 85 }) });
  pass(2);
  expect(camera.fov).toBe(85);
});

it.each(['Space', 'KeyS', 'ArrowDown'])('touchControls_mapOpen_leave%sToThePage', (code) => {
  const map = { open: true };
  const { camera, name, pass } = onTheStreet({ isCovered: () => map.open });
  expect(fireEvent.keyDown(name, { code })).toBe(true);
  pass(1);
  expect(camera.position.toArray()).toEqual([0, 1.7, 0]);
  map.open = false;
  expect(fireEvent.keyDown(document.body, { code })).toBe(false);
});
