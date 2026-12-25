// @vitest-environment jsdom
import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { makeRng } from './rng';
import { buildStreetLife, type StreetLifeOptions } from './street-life';
import { ALL_DIRS, QUADRANTS, ROAD_HALF, SIDE_STREET } from './street-plan';
import { Puppets } from './street-puppets';
import { Sweeper } from './street-sweeper';
import { newMoment, RIDING, ride, SIGNAL, type StreetPlan, stroll } from './street-walks';

type Scene = StreetLifeOptions['scene'];
const SCENES: readonly Scene[] = [
  'city',
  'soho',
  'kensington',
  'east',
  'southbank',
  'north',
  'bloomsbury',
  'harry-potter',
  'barbie',
  'hunger-games',
  'toronto',
];

const plan = (change: Partial<StreetPlan> = {}): StreetPlan => ({
  roads: ALL_DIRS,
  rivers: new Set(),
  stations: new Set(),
  stops: { north: 'bus', east: 'taxi', south: 'taxi' },
  sideStreets: true,
  ...change,
});

const life = (scene: Scene, change: Partial<StreetLifeOptions> = {}) =>
  buildStreetLife({
    nodeId: 57,
    scene,
    plan: plan({ sideStreets: scene !== 'harry-potter' && scene !== 'barbie' }),
    quality: 'high',
    parked: 5,
    ...change,
  });

const instanced = (group: THREE.Object3D) => {
  const found: THREE.InstancedMesh[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.InstancedMesh) found.push(object);
  });
  return found;
};

function* spots(meshes: readonly THREE.InstancedMesh[]) {
  for (const { name, count, instanceMatrix } of meshes) {
    const m = instanceMatrix.array;
    for (let i = 0; i < count; i++) {
      const at = i * 16;
      if (m[at + 5] === 0 && m[at + 4] === 0 && m[at + 6] === 0) continue;
      yield { name, i, x: m[at + 12], y: m[at + 13], z: m[at + 14] };
    }
  }
}

beforeEach(() => installMatchMedia());
afterEach(() => vi.restoreAllMocks());

it.each(SCENES)('streetLife_%s_staysOutOfTheParkedVehiclesAndOffTheCamera', (scene) => {
  const { group, tick } = life(scene);
  const meshes = instanced(group).filter(({ name }) => name !== 'life-leaf');
  for (let t = 0; t < SIGNAL * 6; t += 0.25) {
    tick(t);
    for (const { name, x, y, z } of spots(meshes)) {
      const [across, along] = Math.abs(x) > Math.abs(z) ? [Math.abs(z), Math.abs(x)] : [Math.abs(x), Math.abs(z)];
      const parked = across < 3.7 && along > 7.1 && along < 25 && y < 4;
      if (parked) throw new Error(`${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is inside a parked vehicle at ${t} s`);
      if (Math.hypot(x, z) < 3)
        throw new Error(`${name} is ${Math.hypot(x, z).toFixed(1)} m from the camera at ${t} s`);
    }
  }
});

it.each(['kensington', 'soho', 'barbie'] as const)('streetLife_%s_neverPops', (scene) => {
  const { group, tick } = life(scene);
  const heads = instanced(group).filter(({ name }) => name === 'life-head');
  const step = 0.1;
  let before = new Map<number, { x: number; z: number }>();
  for (let t = 0; t < SIGNAL * 8; t += step) {
    tick(t);
    const now = new Map([...spots(heads)].map(({ i, x, z }) => [i, { x, z }]));
    for (const [i, here] of t === 0 ? [] : now) {
      const last = before.get(i);
      if (last) expect(Math.hypot(here.x - last.x, here.z - last.z)).toBeLessThan(0.8);
      else expect(offstage(here)).toBe(true);
    }
    for (const [i, last] of before)
      if (!now.has(i)) expect(offstage(last), `${i} at ${last.x}, ${last.z}, ${t}`).toBe(true);
    before = now;
  }
  expect(before.size).toBeGreaterThan(8);
});

const offstage = ({ x, z }: { x: number; z: number }) =>
  (Math.min(Math.abs(x), Math.abs(z)) > 13 && Math.max(Math.abs(x), Math.abs(z)) > SIDE_STREET.from) ||
  Math.max(Math.abs(x), Math.abs(z)) > 80;

it.each(['city', 'kensington', 'north'] as const)('streetLife_%s_peopleWalkRoundEachOther', (scene) => {
  const { group, tick } = life(scene);
  const heads = instanced(group).filter(({ name }) => name === 'life-head');
  let seen = 0;
  let inside = 0;
  for (let t = 0; t < SIGNAL * 8; t += 0.5) {
    tick(t);
    const people = [...spots(heads)];
    seen += people.length;
    people.forEach((a, i) => {
      for (const b of people.slice(0, i)) if (Math.hypot(a.x - b.x, a.z - b.z) < 0.4) inside++;
    });
  }
  expect(inside / seen).toBeLessThan(0.01);
});

it('streetLife_sameStop_meetsTheSamePeople', () => {
  const [a, b] = [life('east'), life('east')].map(({ group, tick }) => {
    tick(33);
    return instanced(group).map(({ instanceMatrix, instanceColor }) => [
      [...instanceMatrix.array],
      [...(instanceColor?.array ?? [])],
    ]);
  });
  expect(a).toEqual(b);
});

it('streetLife_reducedMotion_holdsOnePose', () => {
  installMatchMedia(true);
  const { group, tick } = life('north');
  const meshes = instanced(group);
  const before = meshes.map(({ instanceMatrix }) => [...instanceMatrix.array]);
  tick(12);
  tick(47);
  expect(meshes.map(({ instanceMatrix }) => [...instanceMatrix.array])).toEqual(before);
});

it('streetLife_lowQuality_isQuieter', () => {
  const people = (quality: 'high' | 'low') =>
    instanced(life('soho', { quality }).group)
      .filter(({ name }) => name === 'life-head')
      .reduce((sum, { count }) => sum + count, 0);
  expect(people('low')).toBeLessThan(people('high') * 0.6);
  expect(people('low')).toBeGreaterThan(4);
});

it.each(['high', 'low'] as const)('corgis_inKensingtonOn%s_areThreeAndOneWearsACrown', (quality) => {
  const piece = vi.spyOn(Puppets.prototype, 'piece');
  const corgis = instanced(life('kensington', { quality }).group).filter(({ name }) => name === 'life-corgi');
  expect(corgis.map(({ count }) => count)).toEqual([3]);
  expect(piece.mock.calls.filter(([thing]) => typeof thing === 'object' && thing.name === 'crown')).toHaveLength(1);
});

it('sweeper_atFourStops_worksAtSomeKerbsOnHighOnly', () => {
  const pose = vi.spyOn(Sweeper.prototype, 'pose');
  const spotsOn = (quality: 'high' | 'low') => {
    pose.mockClear();
    for (const nodeId of [1, 2, 3, 4]) life('city', { nodeId, quality }).dispose();
    return pose.mock.calls.map(([x, z]) => [Math.abs(x), Math.abs(z)].sort((a, b) => a - b));
  };
  expect(spotsOn('low')).toHaveLength(0);
  const spots = spotsOn('high');
  expect(spots.length).toBeGreaterThan(0);
  expect(spots.length).toBeLessThan(4);
  for (const [across, along] of spots) {
    expect(across - ROAD_HALF).toBeGreaterThan(0.2);
    expect(across - ROAD_HALF).toBeLessThan(0.6);
    expect(along).toBeLessThan(SIDE_STREET.from);
  }
});

it('stroll_atEveryCrossing_isAcrossBeforeTheBicyclesCome', () => {
  const m = newMoment();
  for (let seed = 1; seed < 60; seed++) {
    const outing = stroll(plan(), makeRng(seed), { speed: 1.2, crossings: 2 });
    for (let t = 0; outing && t < outing.period; t += 0.25) {
      outing.at(t, m);
      const phase = t % SIGNAL;
      const onTheRoad = m.size > 0 && Math.min(Math.abs(m.x), Math.abs(m.z)) < ROAD_HALF - 0.4;
      if (onTheRoad) expect(phase).toBeLessThan(RIDING.from);
    }
  }
});

it('stroll_besideStationsAndRivers_findsAnotherWay', () => {
  const quiet = plan({
    roads: ['north', 'south'],
    rivers: new Set(['east'] as const),
    stations: new Set(['SW'] as const),
  });
  const m = newMoment();
  for (let seed = 1; seed < 40; seed++) {
    const outing = stroll(quiet, makeRng(seed), { speed: 1.2, crossings: 1 });
    for (let t = 0; outing && t < outing.period; t += 0.5) {
      outing.at(t, m);
      if (m.size > 0) expect(m.x > 9 && Math.abs(m.z) < 7).toBe(false);
    }
  }
});

it('ride_whereBusesStop_choosesAnotherRoad', () => {
  const m = newMoment();
  for (let seed = 1; seed < 40; seed++) {
    const outing = ride(plan(), makeRng(seed), 5);
    for (let t = 0; outing && t < outing.period; t += 0.25) {
      outing.at(t, m);
      const besideTheShelter = m.size > 0 && m.z < -10 && m.z > -16 && m.x < -4 && m.x > -7;
      expect(besideTheShelter).toBe(false);
    }
  }
  expect(ride(plan({ roads: ['north'] }), makeRng(1), 5)).toBeNull();
});

it('streetLife_oneRoadAndStationsEverywhere_stillBuilds', () => {
  const lonely = plan({ roads: ['west'], stops: { west: 'underground' }, stations: new Set(QUADRANTS) });
  const { group, tick, dispose } = life('city', { plan: lonely });
  expect(() => tick(3)).not.toThrow();
  expect(group.children.length).toBeGreaterThan(0);
  dispose();
});

it('streetLife_dispose_freesEveryPuppet', () => {
  const { group, dispose } = life('soho');
  const held = new Set<THREE.BufferGeometry | THREE.Material>();
  for (const { geometry, material } of instanced(group)) {
    for (const thing of [geometry, ...[material].flat()]) held.add(thing);
  }
  for (const thing of held) {
    const free = () => held.delete(thing);
    if (thing instanceof THREE.Material) thing.addEventListener('dispose', free);
    else thing.addEventListener('dispose', free);
  }
  expect(held.size).toBeGreaterThan(10);
  dispose();
  expect(held.size).toBe(0);
});
