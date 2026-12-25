// @vitest-environment jsdom
import type * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { makeRng } from './rng';
import { Addressee, POST } from './street-addressee';
import { buildStreetLife, type StreetLifeOptions } from './street-life';
import { MINUTE } from './street-owl-post';
import { ALL_DIRS, QUADRANTS } from './street-plan';
import { type Piece, Puppets } from './street-puppets';
import { RINK, rink } from './street-roller-crew';
import { SOLE, stride } from './street-skates';
import { armSpot, newMoment, RIDING, SIGNAL, type StreetPlan } from './street-walks';

type Scene = StreetLifeOptions['scene'];
type Tier = StreetLifeOptions['quality'];

const LONDON: readonly Scene[] = ['city', 'soho', 'kensington', 'east', 'southbank', 'north', 'bloomsbury'];
const THEMED = ['harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const FLYING = /^owl-body|^flying-broom$|^piper-body$/;
const ACTS =
  /^owl|^flying-broom$|^scarf-end$|^letter$|^scold|^mailbag$|^roller-skate$|^paw-skate$|^boombox$|^quaver$|^cushion$|^flamingo|^goose|^gift|^lens|^piper|^usher/;
const ZEBRA = 6.6;
/** Its addressee waits on a corner without a lamp. */
const CORNER_HOUSE = 5;
const LAMP = { across: 5.55, along: 8.2, top: 4.35 };

const plan = (change: Partial<StreetPlan> = {}): StreetPlan => ({
  roads: ALL_DIRS,
  rivers: new Set(),
  stations: new Set(),
  stops: { north: 'bus', east: 'taxi', south: 'taxi' },
  sideStreets: true,
  ...change,
});

interface Prop {
  name: string;
  piece: Piece;
}

function stage(scene: Scene, nodeId: number, quality: Tier = 'high', change: Partial<StreetPlan> = {}) {
  const spy = vi.spyOn(Puppets.prototype, 'piece');
  const life = buildStreetLife({ nodeId, scene, plan: plan(change), quality, parked: 5 });
  const props = spy.mock.calls.map(
    ([thing], i): Prop => ({
      name: typeof thing === 'string' ? thing : thing.name,
      piece: spy.mock.results[i].value,
    })
  );
  spy.mockRestore();
  return { ...life, props };
}

function place({ piece: { pool, index } }: Prop) {
  const m = pool.matrices;
  const at = index * 16;
  if (Math.hypot(m[at], m[at + 1], m[at + 2]) < 1e-4) return null;
  const [x, y, z] = [m[at + 12], m[at + 13], m[at + 14]];
  const [across, along] = Math.abs(x) > Math.abs(z) ? [Math.abs(z), Math.abs(x)] : [Math.abs(x), Math.abs(z)];
  return { x, y, z, across, along };
}

beforeEach(() => installMatchMedia());
afterEach(() => vi.restoreAllMocks());

it.each(LONDON)('streetLife_%s_keepsItsPigeonsAndMeetsNobodyFromTheOtherWorlds', (scene) => {
  const names = stage(scene, 57).props.map(({ name }) => name);
  expect(names).toContain('pigeon');
  expect(names.filter((name) => ACTS.test(name))).toEqual([]);
});

it.each(THEMED)('streetLife_%s_hasNoLondonPigeons', (scene) => {
  const names = stage(scene, 57).props.map(({ name }) => name);
  expect(names).not.toContain('pigeon');
  expect(names.filter((name) => ACTS.test(name)).length).toBeGreaterThan(20);
});

it.each(
  THEMED.flatMap((scene) =>
    (['high', 'low'] as const).flatMap((tier) => [20, 57, CORNER_HOUSE].map((node) => [scene, tier, node] as const))
  )
)('acts_in%sOn%sAtStop%i_keepClearOfThePlayerAndTheStreet', (scene, tier, node) => {
  const change: Partial<StreetPlan> = node === CORNER_HOUSE ? { roads: ['south', 'west'], stops: {} } : {};
  const { props, tick } = stage(scene, node, tier, change);
  const acts = props.filter(({ name }) => ACTS.test(name));
  for (let t = 0; t < MINUTE; t += 0.1) {
    tick(t);
    for (const act of acts) {
      const at = place(act);
      if (!at) continue;
      const { x, y, z, across, along } = at;
      const where = `${act.name} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} after ${t.toFixed(1)} s`;
      if (Math.hypot(x, z) < 3) throw new Error(`${where} is too near the player`);
      if (across < 3.7 && along > 7.1 && along < 25 && y < 6.2) throw new Error(`${where} is inside a parked vehicle`);
      if (y < 0) throw new Error(`${where} is under the street`);
      if (!FLYING.test(act.name)) continue;
      if (across > 7.5 && along > 7.5) throw new Error(`${where} is inside a house`);
      if (along > 14 && y < 8.9) throw new Error(`${where} is in the ropes`);
      const offLamp = Math.hypot(across - LAMP.across, along - LAMP.along);
      if (offLamp < 0.6 && y < LAMP.top) throw new Error(`${where} is inside a lamp`);
    }
  }
});

it.each(THEMED)('acts_in%s_neverPop', (scene) => {
  const { props, tick } = stage(scene, 20);
  const acts = props.filter(
    ({ name }) => FLYING.test(name) || /^roller-skate$|^flamingo-body$|^mailbag$|^goose-body$|^usher-shako$/.test(name)
  );
  expect(acts.length).toBeGreaterThan(scene === 'toronto' ? 3 : 6);
  let before: ReturnType<typeof place>[] = [];
  for (let t = 0; t <= MINUTE * 2 + 1; t += 0.05) {
    tick(t);
    const now = acts.map(place);
    now.forEach((here, i) => {
      const last = before[i];
      if (t === 0 || (!here && !last)) return;
      const where = `${acts[i].name} after ${t.toFixed(2)} s`;
      if (here && last) expect(Math.hypot(here.x - last.x, here.y - last.y, here.z - last.z), where).toBeLessThan(0.9);
      else expect((here ?? last)?.along, where).toBeGreaterThan(43);
    });
    before = now;
  }
});

it.each(THEMED.filter((scene) => scene !== 'toronto'))('acts_in%s_standOnTheSameCornersOnEveryDevice', (scene) => {
  const still = /^mailbag$|^flamingo-body$|^cushion$|^letter$|^gift-hamper$|^piper-body$/;
  const corners = (['high', 'low'] as const).map((tier) => {
    const { props, tick } = stage(scene, 77, tier);
    tick(50);
    const seen = props
      .filter(({ name }) => still.test(name))
      .map((prop) => `${prop.name} ${Math.sign(place(prop)?.x ?? 0)} ${Math.sign(place(prop)?.z ?? 0)}`);
    return new Set(seen);
  });
  expect(corners[0].size).toBeGreaterThan(1);
  expect(corners[1]).toEqual(corners[0]);
});

it.each(THEMED)('acts_in%sOnLow_areFewer', (scene) => {
  const count = (tier: Tier) => stage(scene, 20, tier).props.length;
  expect(count('low')).toBeLessThan(count('high') * 0.7);
});

it.each(THEMED)('acts_in%sWithReducedMotion_holdOnePose', (scene) => {
  installMatchMedia(true);
  const { props, tick } = stage(scene, 20);
  const before = props.map(place);
  tick(12);
  tick(47);
  expect(props.map(place)).toEqual(before);
});

it.each(THEMED)('acts_in%sAtADeadEndOrBetweenStations_stillBuild', (scene) => {
  const crowded = stage(scene, 5, 'high', { roads: ['west'], stops: {}, stations: new Set(QUADRANTS) });
  expect(() => crowded.tick(20)).not.toThrow();
  const deadEnd = stage(scene, 5, 'high', { roads: ['west'], stops: { west: 'bus' } });
  expect(() => deadEnd.tick(20)).not.toThrow();
});

it('owlPost_everyMinute_bringsALetterToHisHatAndThenHisHands', () => {
  const pose = vi.spyOn(Addressee.prototype, 'pose');
  const { props, tick } = stage('harry-potter', 20);
  const gap = (t: number, to: 'crown' | 'palms') => {
    tick(t);
    const who = pose.mock.contexts.at(-1) as Addressee;
    const letters = props.filter(({ name }) => name === 'letter').map(place);
    return Math.min(
      ...letters.map((at) => (at ? Math.hypot(at.x - who[to][0], at.y - who[to][1], at.z - who[to][2]) : Infinity))
    );
  };
  expect(gap(POST.caught + 0.4, 'palms')).toBeLessThan(0.1);
  expect(gap(POST.second - 1, 'crown')).toBeGreaterThan(1.5);
  expect(gap(POST.lands + 1, 'crown')).toBeLessThan(0.1);
  expect(gap(POST.read + 2, 'palms')).toBeLessThan(0.1);
  expect(gap(POST.away + 0.5, 'palms')).toBeGreaterThan(40);
});

it('rink_atEveryJunction_passesWhenNobodyIsCrossing', () => {
  const m = newMoment();
  const [here, there] = [newMoment(), newMoment()];
  for (const roads of [ALL_DIRS, ['north', 'south'], ['east', 'south'], ['west']] as const) {
    for (let seed = 1; seed < 12; seed++) {
      const circuit = rink(plan({ roads }), makeRng(seed));
      if (!circuit) throw new Error('nowhere to skate');
      const { outing } = circuit;
      expect(outing.period).toBe(SIGNAL * 2);
      for (let t = 0; t < outing.period; t += 0.1) {
        outing.at(t, m);
        expect(m.size).toBe(1);
        expect(Math.hypot(m.x, m.z)).toBeGreaterThan(4);
        const [across, along] = Math.abs(m.x) > Math.abs(m.z) ? [m.z, m.x] : [m.x, m.z];
        expect(Math.abs(across)).toBeLessThan(RINK + 0.05);
        if (Math.abs(along) > 5.4 && Math.abs(along) < ZEBRA) {
          expect(t % SIGNAL).toBeGreaterThan(RIDING.from - 0.6);
          expect(t % SIGNAL).toBeLessThan(SIGNAL - 0.5);
        }
      }
      outing.at(outing.period - 0.01, here);
      outing.at(outing.period + 0.01, there);
      expect(Math.hypot(here.x - there.x, here.z - there.z)).toBeLessThan(0.2);
    }
  }
  expect(rink(plan({ roads: [] }), makeRng(1))).toBeNull();
});

it.each([
  ['a crossroads', {}],
  ['a straight road', { roads: ['north', 'south'], stops: {} }],
  ['a bend', { roads: ['east', 'south'], stops: {} }],
  ['a dead end', { roads: ['west'], stops: {} }],
  ['four bus stops', { stops: { north: 'bus', east: 'bus', south: 'bus', west: 'bus' } }],
  ['a station', { stations: new Set(['NE'] as const) }],
] satisfies [string, Partial<StreetPlan>][])('flamingos_at%s_standClearOfTheSkaters', (_, change) => {
  for (const node of [3, 20, 57, 77]) {
    const { props, tick } = stage('barbie', node, 'high', change);
    const birds = props.filter(({ name }) => name === 'flamingo-body');
    const wheels = props.filter(({ name }) => name === 'roller-skate');
    expect(birds).toHaveLength(3);
    for (let t = 0; t < MINUTE; t += 0.1) {
      tick(t);
      const flock = birds.map(place);
      for (const wheel of wheels.map(place))
        for (const bird of flock)
          if (wheel && bird) expect(Math.hypot(wheel.x - bird.x, wheel.z - bird.z)).toBeGreaterThan(0.6);
    }
  }
});

it('stride_throughABeat_glidesOnOneSkateWhileTheOtherComesHome', () => {
  let highest = 0;
  for (let beat = 0; beat < 2; beat += 0.02) {
    const { feet, hips = [0, 0, 0] } = stride({ beat, going: 1, bank: 0, cheer: 0 });
    const [left, right] = feet.map(({ at }) => at[1] - SOLE);
    expect(Math.min(left, right)).toBeLessThan(0.02);
    highest = Math.max(highest, left, right);
    if (Math.max(left, right) > 0.1) expect(Math.sign(hips[0])).toBe(left > right ? -1 : 1);
  }
  expect(highest).toBeGreaterThan(0.12);
});

it('stride_whenALegPushesBack_theArmOnThatSideReachesForward', () => {
  const { feet, hands } = stride({ beat: 0.58, going: 1, bank: 0, cheer: 0 });
  expect(feet[0].at[2]).toBeLessThan(feet[1].at[2] - 0.3);
  expect(hands[0].at[2]).toBeGreaterThan(hands[1].at[2] + 0.4);
});

it('beginner_onHisSkates_neverLetsGoOfTheBeacon', () => {
  const { props, tick } = stage('barbie', 20);
  const [cushion] = props.filter(({ name }) => name === 'cushion');
  const poles = ALL_DIRS.map((dir) => armSpot(dir, -5.45, 7.3));
  for (let t = 0; t < MINUTE; t += 0.5) {
    tick(t);
    const at = place(cushion);
    expect(Math.min(...poles.map(([x, z]) => Math.hypot(x - (at?.x ?? 0), z - (at?.z ?? 0))))).toBeLessThan(0.9);
  }
});

it('streetLife_backgroundTraffic_isPaintedInEachWorldsOwnColours', () => {
  const paints = [LONDON[0], ...THEMED].map((scene) => {
    const { group } = stage(scene, 20);
    const bus = group.getObjectByName('traffic-bus') as THREE.InstancedMesh | undefined;
    return bus?.geometry.getAttribute('color').array.slice(0, 3).join();
  });
  expect(paints).not.toContain(undefined);
  expect(new Set(paints).size).toBe(THEMED.length + 1);
});
