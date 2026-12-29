import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import type { Guest } from './room-guests';
import type { Outlook } from './room-outlook';
import { BLOCKS } from './window-light';
import { type Opening, type WindowPlan, windowPlan } from './window-plan';
import { roomSteps } from './window-room';
import { type Person, peopleSteps } from './window-stage';

const HOLE: Opening = { x: 0, back: 0, yaw: 0, w: 1.5, h: 2 };
const HOME: Outlook = { kind: 'home', room: [2.6, 3.4, 3.6, 0.9], panes: [2, 4], light: 1.6, drapes: 1 };
const OFFICE: Outlook = { kind: 'office', room: [2.8, 4.7, 6, 0.7], panes: [3, 4], light: 1.8, drapes: 0 };
const PUB: Outlook = {
  kind: 'shop',
  room: [4.8, 3.4, 5.5, 0.6],
  panes: [2, 1],
  light: 1.3,
  drapes: 0,
  guest: 'drinkers',
};
const LUCKS = Array.from({ length: 12 }, (_, i) => (i + 0.5) / 12);
const ROOMS = { home: HOME, office: OFFICE, pub: PUB, cafe: { ...PUB, guest: 'coffee' } } as const;

function finish<T>(steps: Generator<undefined, T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
const furnished = (plan: WindowPlan) => finish(roomSteps(plan, 1));
const peopled = (folk: readonly Person[]) => finish(peopleSteps(folk));
const trianglesOf = ({ index }: THREE.BufferGeometry) => (index?.count ?? 0) / 3;

function boundsOf(geometry: THREE.BufferGeometry): THREE.Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox ?? new THREE.Box3();
}

const soundness = ({ attributes, index }: THREE.BufferGeometry) => {
  const { count } = attributes.position;
  const corners = [...(index?.array ?? [])];
  return {
    broken: Object.values(attributes).filter(({ array }) => [...array].some((value) => !Number.isFinite(value))).length,
    uneven: Object.values(attributes).filter((each) => each.count !== count).length,
    loose: corners.filter((corner) => corner >= count).length,
  };
};

beforeEach(installFakeCanvas);

it.each(Object.entries(ROOMS))('roomSteps_%s_isSoundAndWithinItsBudget', (_, outlook) => {
  for (const luck of LUCKS) {
    const { geometry, light } = furnished(windowPlan(outlook, [HOLE], luck));
    expect(soundness(geometry)).toEqual({ broken: 0, uneven: 0, loose: 0 });
    expect(trianglesOf(geometry)).toBeGreaterThan(3_000);
    expect(trianglesOf(geometry)).toBeLessThan(20_000);
    expect(light.blocks.length).toBeLessThanOrEqual(BLOCKS);
  }
});

it.each(Object.entries(ROOMS))('roomSteps_%s_keepsInsideItsWalls', (_, outlook) => {
  const [across, up, depth] = outlook.room;
  const walls = new THREE.Box3(
    new THREE.Vector3(-0.12, -0.05, -depth - 0.12),
    new THREE.Vector3(across + 0.12, up + 0.12, 0.12)
  );
  for (const luck of LUCKS) {
    const { min, max } = boundsOf(furnished(windowPlan(outlook, [HOLE], luck)).geometry);
    expect(walls.containsPoint(min), `from ${min.toArray()}`).toBe(true);
    expect(walls.containsPoint(max), `to ${max.toArray()}`).toBe(true);
  }
});

it('roomSteps_theSamePlan_buildsTheSameRoom', () => {
  const corners = () => [...furnished(windowPlan(OFFICE, [HOLE], 0.4)).geometry.attributes.position.array];
  expect(corners()).toEqual(corners());
});

it('roomSteps_whereNobodyIsAtHome_lightsNoLamp', () => {
  for (const luck of LUCKS) {
    const { light } = furnished(windowPlan({ ...HOME, light: 0 }, [HOLE], luck));
    expect(light.lit).toBe(false);
    expect(light.gloom).toEqual([0, 0, 0]);
  }
});

it.each<Guest>(['cat', 'plant'])('roomSteps_%s_sitsOnTheSillAndNeedsNobody', (guest) => {
  const { folk } = furnished(windowPlan({ ...HOME, guest }, [HOLE], 0.4));
  expect(folk).toHaveLength(0);
});

it.each<[Guest, number]>([
  ['reader', 1],
  ['pianist', 1],
  ['telly', 1],
  ['lookout', 1],
  ['dancers', 2],
])('peopleSteps_%s_areModelledAtFullSize', (guest, count) => {
  for (const luck of LUCKS.slice(0, 6)) {
    const { folk } = furnished(windowPlan({ ...HOME, guest }, [HOLE], luck));
    expect(folk).toHaveLength(count);
    const people = peopled(folk);
    expect(soundness(people)).toEqual({ broken: 0, uneven: 0, loose: 0 });
    expect(trianglesOf(people)).toBeLessThan(4_500 * count);
    const { min, max } = boundsOf(people);
    expect(min.y).toBeGreaterThan(-0.05);
    expect(max.y).toBeGreaterThan(1.1);
    expect(max.y).toBeLessThan(2.1);
  }
});

it('roomSteps_telly_standsInFrontOfTheChairInAMirroredRoomToo', () => {
  const glows = LUCKS.map((luck) => {
    const plan = windowPlan({ ...HOME, guest: 'telly' }, [HOLE], luck);
    const { folk, light } = furnished(plan);
    const [x = 0] = light.lamps.find(({ flicker }) => flicker === 'telly')?.at ?? [];
    const { way = 1 } = plan.guest ?? {};
    return { way, ahead: way * (x - folk[0].place.elements[12]) };
  });
  expect(new Set(glows.map(({ way }) => way))).toEqual(new Set([1, -1]));
  expect(Math.min(...glows.map(({ ahead }) => ahead))).toBeGreaterThan(0.4);
});

it.each(['pub', 'cafe'] as const)('peopleSteps_%s_seatsACrowdWithinItsBudget', (name) => {
  for (const luck of LUCKS.slice(0, 4)) {
    const { folk } = furnished(windowPlan(ROOMS[name], [HOLE], luck));
    expect(folk.length).toBeGreaterThan(1);
    expect(trianglesOf(peopled(folk))).toBeLessThan(15_000);
  }
});
