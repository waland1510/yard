// @vitest-environment jsdom
import * as THREE from 'three';
import {
  BANK,
  BOND_STREET,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  type Direction,
  KINGS_CROSS,
  LIVERPOOL_STREET,
  landmarkScene,
  NATURAL_HISTORY_MUSEUM,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  TRAFALGAR_SQUARE,
} from '../core/map-data';
import { getActiveDirections, getConnections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { levelCuts, type Spot } from '../test/level-cuts';
import { installMatchMedia } from '../test/match-media';
import { buildIntersection } from './intersection';
import type { StopKind } from './london-stops';
import type { QualityTier } from './post-processing';
import { loadWorld } from './worlds';

const WORLDS = ['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const CROWDED = [
  BANK,
  BOND_STREET,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  KINGS_CROSS,
  LIVERPOOL_STREET,
  NATURAL_HISTORY_MUSEUM,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  TRAFALGAR_SQUARE,
].map((id) => [landmarkScene(id), id] as const);
/** An ordinary junction with three bus stops and a taxi rank. */
const WHITECHAPEL = 72;

const RANK: readonly StopKind[] = ['taxi', 'bus', 'river', 'underground'];
const PEOPLE = /^(life-|night-crowd|crowd-|commuter|shopping-bags|suitcases)/;
const AIRY = /^(loose-petals|heart-steam)$/;
const CELL = 0.1;
const SHOULDER = 2;
const PASSING = 0.34;

function arrive(id: number, quality: QualityTier, theme = 'classic') {
  const connections = getConnections(id);
  const stops: Partial<Record<Direction, StopKind>> = {};
  for (const { direction, kind } of connections) {
    const known = stops[direction];
    if (!known || RANK.indexOf(kind) > RANK.indexOf(known)) stops[direction] = kind;
  }
  const place = buildIntersection(
    new THREE.Scene(),
    id,
    getActiveDirections(id),
    undefined,
    stops,
    [],
    landmarkScene(id),
    { quality, life: true, parked: connections.length, theme }
  );
  place.tick(0, 0);
  return place;
}

const isSolid = ({ name, material }: THREE.Mesh) =>
  !PEOPLE.test(name) &&
  !AIRY.test(name) &&
  [material].flat().every((each) => !(each instanceof THREE.ShaderMaterial) && each.blending === THREE.NormalBlending);

function heads(group: THREE.Group, name: string) {
  const found: { at: Spot; size: number }[] = [];
  const place = new THREE.Matrix4();
  group.traverse((part) => {
    if (part.name !== name || !(part instanceof THREE.InstancedMesh)) return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, place);
      const e = place.premultiply(part.matrixWorld).elements;
      found.push({ at: [e[12], e[14]], size: Math.hypot(e[0], e[1], e[2]) });
    }
  });
  const tallest = Math.max(...found.map(({ size }) => size));
  return found.filter(({ size }) => size > tallest * 0.6).map(({ at }) => at);
}

function footprint(group: THREE.Group, chosen: (part: THREE.Mesh) => boolean) {
  const taken = new Set<string>();
  for (const [[ax, az], [bx, bz]] of levelCuts(group, [0.4, 0.9, 1.4], chosen)) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / CELL) + 1;
    for (let i = 0; i <= steps; i++)
      taken.add(
        `${Math.round((ax + ((bx - ax) * i) / steps) / CELL)},${Math.round((az + ((bz - az) * i) / steps) / CELL)}`
      );
  }
  expect(taken.size).toBeGreaterThan(100);
  return ([x, z]: Spot) => {
    const [column, row] = [Math.round(x / CELL), Math.round(z / CELL)];
    for (let i = -SHOULDER; i <= SHOULDER; i++)
      for (let k = -SHOULDER; k <= SHOULDER; k++) if (taken.has(`${column + i},${row + k}`)) return true;
    return false;
  };
}

beforeAll(async () => {
  await Promise.all(WORLDS.map(loadWorld));
});
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

describe.each(WORLDS.flatMap((theme) => CROWDED.map((place) => [theme, ...place] as const)))(
  '%s %s',
  (theme, _, id) => {
    it.each(['high', 'low'] as const)('streetCrowd_on_%s_walksIntoNothingAndNobody', (quality) => {
      const { group, tick, dispose } = arrive(id, quality, theme);
      const isTaken = footprint(group, isSolid);
      const standing = heads(group, 'life-head');
      expect(heads(group, 'crowd-faces')).not.toHaveLength(0);
      const bumps = new Set<string>();
      for (let t = 0; t < 150; t += 0.5) {
        tick(t, t);
        const walking = heads(group, 'crowd-faces');
        for (const [i, [x, z]] of walking.entries()) {
          const at = `${x.toFixed(0)}, ${z.toFixed(0)}`;
          if (walking.slice(i + 1).some(([px, pz]) => Math.hypot(x - px, z - pz) < PASSING))
            bumps.add(`each other at ${at}`);
          if (isTaken([x, z])) bumps.add(`something at ${at}`);
          if (standing.some(([px, pz]) => Math.hypot(x - px, z - pz) < 0.3)) bumps.add(`somebody at ${at}`);
        }
      }
      expect([...bumps]).toEqual([]);
      dispose();
    });
  }
);

it.each(['high', 'low'] as const)('passersBy_on_%s_walkClearOfBusStopsAndTaxiRanks', (quality) => {
  const { group, tick, dispose } = arrive(WHITECHAPEL, quality);
  const isTaken = footprint(group, (part) => part.parent === group);
  const bumps = new Set<string>();
  for (let t = 0; t < 240; t += 0.5) {
    tick(t);
    for (const [x, z] of heads(group, 'life-head').filter(isTaken)) bumps.add(`${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
  expect([...bumps]).toEqual([]);
  dispose();
});
