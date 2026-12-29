import type * as THREE from 'three';
import { watchBodies } from '../test/posed-bodies';
import { type Cut, figureBody } from './figure-bodies';
import { BONES, DYES, FORE, LENGTHS, RESTS, RIGHT, UPPER } from './figure-bones';
import { figureHead } from './figure-heads';
import { type Bearing, hanging, stretched, type Vec } from './figure-maths';
import { Figures } from './street-figures';

const CUTS: readonly Cut[] = ['coat', 'jacket', 'parka', 'dress', 'robe'];
const values = (geometry: THREE.BufferGeometry, name: string) => Array.from(geometry.getAttribute(name).array);
const triangles = (geometry: THREE.BufferGeometry) =>
  (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;

describe.each(CUTS)('figureBody_%s', (cut) => {
  it('figureBody_builtTwice_isTheSame', () => {
    expect(values(figureBody(cut, 'near'), 'position')).toEqual(values(figureBody(cut, 'near'), 'position'));
  });

  it.each(['near', 'far'] as const)('figureBody_%s_isFiniteAndStandsOnTheGround', (grain) => {
    const body = figureBody(cut, grain);
    for (const name of Object.keys(body.attributes)) expect(values(body, name).every(Number.isFinite)).toBe(true);
    body.computeBoundingBox();
    expect(body.boundingBox?.min.y).toBeCloseTo(0, 1);
  });

  it('figureBody_farAway_costsLessThanHalf', () => {
    expect(triangles(figureBody(cut, 'far'))).toBeLessThan(triangles(figureBody(cut, 'near')) / 2);
  });

  it('figureBody_everyVertex_hangsOnRealBonesWithFullWeight', () => {
    const body = figureBody(cut, 'near');
    const [bones, weights] = [body.getAttribute('bones'), body.getAttribute('pulls')];
    for (let i = 0; i < bones.count; i++) {
      let sum = 0;
      for (let k = 0; k < bones.itemSize; k++) {
        const bone = bones.getComponent(i, k);
        expect(bone >= 0 && bone < BONES).toBe(true);
        sum += weights.getComponent(i, k);
      }
      expect(sum).toBeCloseTo(1, 4);
    }
  });
});

const ARMS: ReadonlySet<number> = new Set([UPPER, UPPER + RIGHT]);

function openEdges(body: THREE.BufferGeometry, isPart: (corner: number) => boolean) {
  const { position } = body.attributes;
  const place = (i: number) => [position.getX(i), position.getY(i), position.getZ(i)].map((v) => v.toFixed(5)).join();
  const corners = Array.from(body.index?.array ?? []);
  const uses = new Map<string, { count: number; high: number }>();
  for (let i = 0; i < corners.length; i += 3) {
    const face = corners.slice(i, i + 3);
    if (!face.some(isPart)) continue;
    face.forEach((from, k) => {
      const to = face[(k + 1) % 3];
      const edge = [place(from), place(to)].sort().join('|');
      const known = uses.get(edge) ?? { count: 0, high: Math.max(position.getY(from), position.getY(to)) };
      uses.set(edge, { ...known, count: known.count + 1 });
    });
  }
  return [...uses.values()].filter(({ count }) => count === 1);
}

const isArm = (body: THREE.BufferGeometry) => (corner: number) => ARMS.has(body.attributes.bones.getX(corner));

it.each(
  (['coat', 'jacket', 'parka', 'dress', 'robe', 'gown', 'tutu', 'skater', 'tails'] as const).flatMap((cut) =>
    (['near', 'far'] as const).map((grain) => [cut, grain] as const)
  )
)('figureBody_%s_%s_armsEndInClosedShoulders', (cut, grain) => {
  const body = figureBody(cut, grain);
  expect(openEdges(body, isArm(body)).filter(({ high }) => high > 1.25)).toEqual([]);
});

it.each(['near', 'far'] as const)('figureBody_%s_bareArmBelowAShortSleeve_startsInsideIt', (grain) => {
  const body = figureBody('tee', grain);
  const { position, dye } = body.attributes;
  const heights = (wanted: number) =>
    Array.from({ length: position.count }, (_, i) => i)
      .filter((i) => isArm(body)(i) && dye.getX(i) === wanted)
      .map((i) => position.getY(i));
  expect(Math.max(...heights(DYES.skin))).toBeGreaterThan(Math.min(...heights(DYES.coat)) + 0.04);
});

it.each(['near', 'far'] as const)('figureBody_%s_sharplyBentElbow_staysAsThick', (grain) => {
  const corners = watchBodies();
  const figures = new Figures();
  const [body, shape] = [figures.body('coat', []), figureBody('coat', grain)];
  const { position, core } = shape.attributes;
  const [side, height] = RESTS[FORE];
  const ring = Array.from({ length: position.count }, (_, i) => i).filter(
    (i) => Math.abs(core.getX(i) - side) < 1e-3 && Math.abs(position.getY(i) - height) < 0.016
  );
  const levels = [...new Set(ring.map((i) => position.getY(i)))];
  const upright: Bearing = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const thickness = (bend: number) => {
    const shoulder = RESTS[UPPER];
    const elbow: Vec = [shoulder[0], shoulder[1] - LENGTHS.upper, shoulder[2]];
    const wrist: Vec = [elbow[0], elbow[1] - LENGTHS.fore * Math.cos(bend), elbow[2] + LENGTHS.fore * Math.sin(bend)];
    figures.root(body, 0, 0, 0, 0, 1, 1);
    for (let bone = 0; bone < BONES; bone++) figures.bone(body, bone, RESTS[bone], upright);
    figures.bone(body, UPPER, shoulder, stretched(hanging(shoulder, elbow, [1, 0, 0]), 1.24, 1, 1.24));
    figures.bone(body, FORE, elbow, stretched(hanging(elbow, wrist, [1, 0, 0]), 1.24, 1, 1.24));
    const posed = corners(body.row, shape);
    return levels.map((level) => {
      const row = ring.filter((i) => position.getY(i) === level).map((i) => posed[i].at);
      return Math.min(...row.map((at) => Math.max(...row.map((other) => at.distanceTo(other)))));
    });
  };
  const [straight, bent] = [thickness(0), thickness(2.4)];
  vi.restoreAllMocks();
  expect(straight.length).toBeGreaterThan(0);
  straight.forEach((thick, i) => {
    expect(thick).toBeGreaterThan(0.1);
    expect(bent[i]).toBeCloseTo(thick, 3);
  });
});

it('figureHead_nearAndFar_sitsOnTheNeckAndLosesDetailFarAway', () => {
  const [near, far] = [figureHead('near'), figureHead('far')];
  near.computeBoundingBox();
  expect(near.boundingBox?.max.y).toBeGreaterThan(0.17);
  expect(near.boundingBox?.max.y).toBeLessThan(0.22);
  expect(triangles(far)).toBeLessThan(triangles(near) / 2);
});
