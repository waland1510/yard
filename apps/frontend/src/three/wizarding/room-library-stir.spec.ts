// @vitest-environment jsdom
import * as THREE from 'three';
import { installMatchMedia } from '../../test/match-media';
import { type Spot, TubeKit, type TubeLight } from '../tube-light';
import { libraryInterior } from './room-library-bus';
import { girthAt } from './room-library-cocoon';
import { COUNTER, DECKS, halfAt, LEDGE, NOSE, TAIL, TROLLEY, TROLLEYS, WELL } from './room-library-plan';
import { FOLDED } from './room-library-reading';
import { LOOSE, LOOSE_PARTS, libraryStir } from './room-library-stir';
import { HEAD, inItsFrame } from './room-library-tortoise';

const RATE = 30;
const LEAVES = 14;
const STOPS = 42;
const [LOWER, MIDDLE, TOP] = DECKS;
const { smoothstep } = THREE.MathUtils;

const pace = (at: number) =>
  (10 + 3 * Math.sin(at * 1.1)) * smoothstep(at, LEAVES, LEAVES + 2) * (1 - smoothstep(at, STOPS - 1.2, STOPS));

interface Seen {
  at: number;
  poses: readonly THREE.Matrix4[];
  lights: readonly TubeLight[];
}

function ride(until: number, look: (seen: Seen) => void, eye: Spot = [0, 2.03, -1.6]) {
  const poses = Array.from({ length: LOOSE_PARTS }, () => new THREE.Matrix4());
  const lights = libraryInterior.parts.map(({ light }) => light());
  for (const light of lights) light.eye.value.set(...eye);
  const stir = libraryStir(poses, lights);
  let metres = 0;
  for (let i = 0; i <= until * RATE; i++) {
    const at = i / RATE;
    metres += pace(at) / RATE;
    stir(500 + at, metres);
    look({ at, poses, lights });
  }
  return { poses, lights };
}

const corners: THREE.Vector3[][] = Array.from({ length: LOOSE_PARTS }, () => []);
beforeAll(() => {
  for (const part of libraryInterior.parts) {
    const kit = new TubeKit(true);
    part.build(kit, true);
    for (const { attributes } of [...kit.geometries(), ...(part.prints?.() ?? [])])
      for (let i = 0; i < attributes.position.count; i++) {
        const which = attributes.loose.getX(i) - 1;
        if (which >= 0) corners[which].push(new THREE.Vector3().fromBufferAttribute(attributes.position, i));
      }
  }
});
beforeEach(() => installMatchMedia(false));

type Home = (at: THREE.Vector3) => boolean;
const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
const inTheShell: Home = ({ x, y, z }) =>
  Math.abs(x) < halfAt(y) && y > LOWER.floor - 0.01 && y < TOP.ceiling && z > TAIL[1] && z < NOSE[1];
const inTheWell: Home = ({ x, z }) => Math.abs(x) < WELL.half && Math.abs(z) < WELL.end;
const clearOfTheCocoon: Home = ({ x, y, z }) =>
  Math.abs(x) < WELL.half + 0.02 && Math.abs(z) < WELL.end && Math.hypot(x, z) > girthAt(y) + 0.03;
const HANDLE = 0.09;
const onItsSpot =
  (i: number): Home =>
  ({ y, z }) =>
    y > MIDDLE.floor && Math.abs(z - TROLLEYS[i].z) < TROLLEYS[i].long / 2 + TROLLEY.roll + HANDLE;

const HOMES: readonly (readonly [name: string, parts: readonly number[], isHome: Home])[] = [
  ['Cocoon', [LOOSE.cocoon], inTheWell],
  ['Moths', range(LOOSE.moths, 3), inTheWell],
  ['Wings', range(LOOSE.wings, 6), clearOfTheCocoon],
  ['Ladder', [LOOSE.ladder], ({ y, z }) => y < LOWER.ceiling && z < COUNTER.z0],
  ['Librarian', [LOOSE.keeper], ({ y, z }) => y < LOWER.ceiling && z > COUNTER.z0],
  ['Tortoise', [LOOSE.neck, LOOSE.tortoise], ({ y }) => y > LEDGE + 0.003],
  ['FirstTrolley', [LOOSE.trolleys], onItsSpot(0)],
  ['SecondTrolley', [LOOSE.trolleys + 1], onItsSpot(1)],
  ['Book', range(LOOSE.halves, 2), ({ y }) => y > MIDDLE.floor + 0.789],
  ['Readers', range(LOOSE.readers, 3), ({ y }) => y > TOP.floor + 0.8 && y < TOP.ceiling],
  ['Needles', [LOOSE.needles], ({ y }) => y > TOP.floor + 0.6],
];

describe('libraryStir', () => {
  it('libraryStir_itsHomes_nameEveryPieceThatMoves', () => {
    expect(HOMES.flatMap(([, parts]) => parts).sort((a, b) => a - b)).toEqual(range(0, LOOSE_PARTS));
    for (const [i, own] of corners.entries()) expect(own.length, `piece ${i}`).toBeGreaterThan(0);
  });

  it.each(HOMES)('libraryStir_onARide_keepsThe%sWhereItBelongs', (_, parts, isHome) => {
    const spot = new THREE.Vector3();
    const astray = new Set<string>();
    let frame = 0;
    ride(STOPS + 6, ({ at, poses }) => {
      if (frame++ % 5) return;
      for (const part of parts)
        for (const corner of corners[part]) {
          spot.copy(corner).applyMatrix4(poses[part]);
          if (!inTheShell(spot) || !isHome(spot))
            astray.add(`${part} after ${at.toFixed(1)} s at ${spot.toArray().map((v) => v.toFixed(3))}`);
        }
    });
    expect([...astray].slice(0, 3)).toEqual([]);
  });

  it('libraryStir_theBookOnTheTrolley_shutsItselfAndDropsOpenAtTheFirstJolt', () => {
    const folds: number[] = [];
    const [turn, part] = [new THREE.Quaternion(), new THREE.Matrix4()];
    ride(LEAVES + 4, ({ poses }) => {
      part.copy(poses[LOOSE.trolleys]).invert().multiply(poses[LOOSE.halves]);
      folds.push(2 * Math.acos(Math.min(1, Math.abs(turn.setFromRotationMatrix(part).w))));
    });
    expect(folds[RATE]).toBeCloseTo(0, 1);
    expect(folds[(LEAVES - 1) * RATE]).toBeCloseTo(FOLDED.turn, 1);
    expect(folds.at(-1)).toBeCloseTo(0, 1);
  });

  it.each([
    [-0.15, -1.7],
    [-0.15, -2.6],
  ])('libraryStir_somebodyAtTheLedgeAt%s_%s_isLookedAtByTheTortoise', (x, z) => {
    const eye: Spot = [x, 1.5, z];
    const stand = inItsFrame(new THREE.Matrix4());
    const [ahead, to] = [new THREE.Vector3(), new THREE.Vector3()];
    let nearest = Math.PI;
    let farthest = 0;
    ride(
      LEAVES,
      ({ poses }) => {
        const head = poses[LOOSE.tortoise].clone().multiply(stand);
        ahead.set(0, 0, 1).transformDirection(head);
        to.set(...eye).sub(new THREE.Vector3(...HEAD).applyMatrix4(head));
        const off = ahead.angleTo(to);
        nearest = Math.min(nearest, off);
        farthest = Math.max(farthest, off);
      },
      eye
    );
    expect(nearest).toBeLessThan(0.15);
    expect(farthest).toBeGreaterThan(nearest + 0.2);
  });

  it('libraryStir_forWhoeverPrefersLittleMotion_leavesEverythingStill', () => {
    installMatchMedia(true);
    const { poses, lights } = ride(STOPS, () => undefined);
    for (const [i, pose] of poses.entries()) expect(pose.equals(new THREE.Matrix4()), `piece ${i}`).toBe(true);
    for (const [i, { light }] of libraryInterior.parts.entries()) {
      const { rowAt, rowHue, rowSpan } = light();
      expect(lights[i].rowAt.value).toEqual(rowAt.value);
      expect(lights[i].rowHue.value).toEqual(rowHue.value);
      expect(lights[i].rowSpan.value).toEqual(rowSpan.value);
    }
  });
});
