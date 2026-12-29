// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { createCometStation } from '../panem-station';
import type { Room } from '../vehicle-kit';
import { ARCH, HALL } from './room-comet-plan';

const STANDING = 1.7;
const CLOSE = 0.2;
const PAVEMENT = new THREE.Vector3(0, STANDING, 1.5);
const DOORSTEP = [0, 0.2] as const;

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});

const hallOf = (fine: boolean): Room => {
  const { entrance } = createCometStation(7, fine);
  if (!entrance?.solids) throw new Error('no way in');
  const street = new THREE.Box3(new THREE.Vector3(-3.2, -0.3, 0.9), new THREE.Vector3(3.2, 0, 2.4));
  return { bounds: new THREE.Box3(), solids: [street, ...entrance.solids] };
};

describe.each([true, false])('the marble hall, fine: %s', (fine) => {
  it('hall_upTheSteps_leadsToTheTrainAndOutAgain', () => {
    const way = walkThrough(hallOf(fine), PAVEMENT, [DOORSTEP, [0, -1.5], [0, -3.05], [0, -1.5], DOORSTEP, [0, 1.6]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of way.slice(0, 5)) expect(eye.y - ARCH.floor).toBeCloseTo(STANDING, 1);
    expect(way[5].eye.y).toBeCloseTo(STANDING, 1);
  });

  it('hall_besideTheCounterAndTheSofa_canBeStoodIn', () => {
    const way = walkThrough(hallOf(fine), PAVEMENT, [DOORSTEP, [0, -1.6], [-1.3, -1.9], [0, -1.6], [1.6, -1.7]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
  });

  it.each([
    ['side', [3.4, -1.7]],
    ['other side', [-3.4, -1.7]],
    ['back', [2.2, -5]],
  ] as const)('hall_throughIts_%s_isNoWay', (_, place) => {
    const [, , { eye }] = walkThrough(hallOf(fine), PAVEMENT, [DOORSTEP, [0, -1.6], place]);
    expect(Math.abs(eye.x)).toBeLessThan(HALL.half);
    expect(eye.z).toBeGreaterThan(HALL.edge - 0.1);
  });
});
