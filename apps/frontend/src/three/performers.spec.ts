import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { outline, survey } from '../test/set-contract';
import { streetBand } from './camden-band';
import { disposeLandmark } from './dispose-landmark';
import { iceSkaters } from './ice-skaters';
import { atOnce } from './in-turns';
import { lionDance } from './lion-dance';
import { cafeGuests } from './marylebone-diners';
import { palaceGuards } from './palace-guards';
import { parkSwans } from './park-swans';
import { piazzaShow } from './piazza-show';
import { portobelloCycle } from './portobello-cycle';
import type { QualityTier } from './post-processing';
import { premiereCrowd } from './premiere-crowd';

type Build = (group: THREE.Group, quality: QualityTier) => (t: number) => unknown;

const glow = new THREE.Texture();
const CASTS: Record<string, Build> = {
  guards: palaceGuards,
  piazza: (group, quality) => atOnce(piazzaShow(group, glow, quality)),
  band: (group, quality) => atOnce(streetBand(group, quality)),
  lion: (group, quality) => atOnce(lionDance(group, quality)),
  skaters: (group, quality) => atOnce(iceSkaters(group, quality)),
  premiere: (group, quality) => atOnce(premiereCrowd(group, true, quality)),
  cycle: portobelloCycle,
  diners: cafeGuests,
  swans: (group, quality) => parkSwans(group, quality).glide,
};
const NAMES = Object.keys(CASTS);

beforeAll(installFakeCanvas);

function stage(name: string, quality: QualityTier = 'high') {
  const group = new THREE.Group();
  const tick = CASTS[name](group, quality);
  return { group, tick, dispose: () => disposeLandmark(group, []) };
}

it.each(NAMES)('performers_%s_playTheSameEveryTime', (name) => {
  const [first, second] = [stage(name), stage(name)];
  first.tick(4.7);
  for (const t of [0, 9.3, 4.7]) second.tick(t);
  expect(outline(second.group)).toEqual(outline(first.group));
});

it.each(NAMES)('performers_%s_standSomewhereAtEveryMoment', (name) => {
  const { group, tick } = stage(name);
  for (const t of [0, 0.4, 3.1, 11.8, 17.95, 63.2]) {
    tick(t);
    expect(outline(group).join()).not.toMatch(/NaN|Infinity/);
  }
});

it.each(NAMES)('performers_%s_costLessOnTheLowTier', (name) => {
  const [high, low] = [survey(stage(name)), survey(stage(name, 'low'))];
  expect(low.triangles).toBeLessThan(high.triangles * 0.7);
  expect(low.draws).toBeLessThanOrEqual(high.draws);
});

it.each(NAMES)('performers_%s_leaveNothingBehind', (name) => {
  const cast = stage(name);
  cast.tick(2);
  expect(survey(cast).left).toEqual([]);
});
