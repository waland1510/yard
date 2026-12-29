// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { visit } from '../../test/room-visit';
import { GATE } from '../river-pier';
import { isInside, type VehicleHandle } from '../vehicle-kit';
import { FERRY_ENTRANCE, FERRY_ROOM } from './room-ferry';
import { createIslandFerry } from './vehicle-ferry';

const [PIER, DECK, UPPER, UPRIGHT] = [0.26, 0.5, 2.5, 1.7];
const CLOSE = 0.2;
const eyesAt = (x: number, floor: number, z: number) => new THREE.Vector3(x, floor + UPRIGHT, z);

/** As `gangways` in river-pier.ts lays it, in the frame of the boat. */
function plank() {
  const [low, high] = [new THREE.Vector2(2.95, 0.28), new THREE.Vector2(1.25, 1.02)];
  const run = high.clone().sub(low);
  const board = new THREE.Mesh(new THREE.BoxGeometry(run.length(), 0.05, 1.1));
  board.rotation.z = Math.atan2(run.y, run.x);
  board.position.set((low.x + high.x) / 2, (low.y + high.y) / 2, -3.2);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2, PIER, 6));
  pier.position.set(3.95, PIER / 2, -3.2);
  for (const mesh of [board, pier]) mesh.updateMatrix();
  return [board, pier];
}

const STAIR_FOOT = [-0.8, -2.95] as const;
const STAIR_HEAD = [-0.8, -1.2] as const;

describe('createIslandFerry', () => {
  let ferry: VehicleHandle;
  beforeEach(() => {
    installFakeCanvas();
    installMatchMedia(false);
    ferry = createIslandFerry(7);
  });

  it('createIslandFerry_fromThePier_letsOneAboardAndAshoreAgain', () => {
    const places = [
      [2.1, -3.2],
      [0.9, -3.1],
      [0.1, -3.1],
      [0.02, -1.8],
      [0.1, -3.1],
      [0.9, -3.1],
      [3.6, -3.2],
    ] as const;
    const way = visit(ferry, eyesAt(3.6, PIER, -3.2), places, { beside: plank() });
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[2].eye.y).toBeCloseTo(DECK + UPRIGHT, 1);
    expect(way[3].eye.y).toBeCloseTo(DECK + UPRIGHT, 1);
    expect(Math.abs(way[6].eye.y - PIER - UPRIGHT)).toBeLessThan(0.1);
  });

  it('createIslandFerry_throughTheSaloon_leadsPastTheCaptainToTheBow', () => {
    const places = [
      [0, 1.1],
      [-0.6, 1.9],
      [-0.7, 2.9],
      [-0.3, 3.3],
    ] as const;
    const way = visit(ferry, eyesAt(0, DECK, -2), places);
    for (const { off, eye } of way) {
      expect(off).toBeLessThan(CLOSE);
      expect(eye.y).toBeCloseTo(DECK + UPRIGHT, 1);
    }
  });

  it('createIslandFerry_upTheStair_leadsAllRoundTheUpperDeckAndDownAgain', () => {
    const places = [
      STAIR_HEAD,
      [-0.75, 0],
      [-0.6, 2.2],
      [-0.75, 0],
      STAIR_HEAD,
      [0.75, -1.2],
      [0.75, 1.9],
      [0.75, -2.2],
      [0.6, -1.2],
      STAIR_HEAD,
      STAIR_FOOT,
    ] as const;
    const way = visit(ferry, eyesAt(-0.8, DECK, -3), places);
    expect(way[0].eye.y).toBeCloseTo(UPPER + UPRIGHT, 1);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way.at(-1)?.eye.y).toBeCloseTo(DECK + UPRIGHT, 1);
  });

  it.each([
    ['BenchInTheSaloon', DECK, [0, 0.4], [0.8, 0.4]],
    ['BenchOnTheUpperDeck', UPPER, [-0.8, 1.1], [-0.26, 1.1]],
    ['LockerAtTheStern', DECK, [0, -3.1], [-0.1, -3.55]],
    ['LockerAtTheBow', DECK, [-0.4, 2.85], [0.5, 2.85]],
  ] as const)('createIslandFerry_ontoThe%s_sitsDown', (_, floor, from, seat) => {
    const [stood, sat] = visit(ferry, eyesAt(from[0], floor, from[1]), [from, seat]);
    expect(stood.eye.y - floor).toBeGreaterThan(1.6);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y - floor).toBeLessThan(1.3);
  });

  it.each([
    [
      'UpperDeck',
      UPPER,
      [0.8, 0],
      [
        [3, 0],
        [0.75, 5],
        [-3, 0.2],
        [0.8, -5],
      ],
    ],
    [
      'Bow',
      DECK,
      [-0.3, 3.1],
      [
        [-3, 3.1],
        [-0.3, 6],
        [3, 3.3],
      ],
    ],
    [
      'Stern',
      DECK,
      [-0.2, -3.1],
      [
        [-3, -3.2],
        [-0.2, -6],
      ],
    ],
  ] as const)('createIslandFerry_overTheRailOfThe%s_letsNobodyFall', (_, floor, from, targets) => {
    for (const target of targets) {
      const [end] = visit(ferry, eyesAt(from[0], floor, from[1]), [target]);
      expect(end.eye.y).toBeGreaterThan(floor + 1.1);
      expect(Math.abs(end.eye.x)).toBeLessThan(1.2);
      expect(Math.abs(end.eye.z)).toBeLessThan(3.8);
    }
  });

  it('createIslandFerry_onTheWay_keepsOneOnBoard', () => {
    const [end] = visit(ferry, eyesAt(0.1, DECK, -3.1), [[3.6, -3.2]], { shut: true, beside: plank() });
    expect(end.eye.x).toBeLessThan(0.7);
  });

  it('createIslandFerry_steppingAboard_endsWhereOneCanStand', () => {
    const inside = FERRY_ENTRANCE.inside(eyesAt(3.4, PIER, -5));
    const spot = inside[inside.length - 1];
    expect(FERRY_ROOM.bounds.containsPoint(spot)).toBe(true);
    const [stood] = visit(ferry, spot, [[spot.x, spot.z]]);
    expect(stood.eye.y).toBeCloseTo(DECK + UPRIGHT, 1);
  });

  it('createIslandFerry_onEitherDeck_knowsThatOneIsInside', () => {
    ferry.group.updateMatrixWorld(true);
    for (const eye of [eyesAt(0, DECK, 0), eyesAt(0.8, UPPER, 0), eyesAt(0.8, UPPER + 0.67, 0)]) {
      expect(FERRY_ROOM.bounds.containsPoint(eye)).toBe(true);
      expect(isInside(ferry, ferry.group.localToWorld(eye))).toBe(true);
    }
  });

  it('createIslandFerry_atItsPier_opensItsBulwarkWhereTheGangplankEnds', () => {
    const [gate] = FERRY_ROOM.gates ?? [];
    const middle = (GATE.from + GATE.to) / 2 - 7.7;
    expect(gate.min.z).toBeLessThan(middle);
    expect(gate.max.z).toBeGreaterThan(middle);
  });
});
