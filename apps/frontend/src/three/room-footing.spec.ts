import * as THREE from 'three';
import type { Footing } from './footing';
import { createRoomFooting, standsIn, withRooms } from './room-footing';
import { block } from './vehicle-kit';

const FLOOR = block(-3, -1, -3, 3, 0, 3);
const STREET: Footing = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => 50,
};

describe('createRoomFooting', () => {
  it.each([
    ['aLowStep', 0.27, 0.27, 0],
    ['aKneeHighBox', 0.5, 0, 1],
    ['aTable', 0.8, 0, 1],
  ])('floorAt_%s_isClimbedOrStandsInTheWay', (_, high, floor, blocked) => {
    const footing = createRoomFooting([FLOOR, block(1, 0, -1, 2, high, 1)]);
    expect(footing.floorAt(1.5, 0, 0)).toBe(floor);
    expect(Number(footing.crowding(1.5, 0, 0) > 0)).toBe(blocked);
  });

  it('crowding_nearAWall_growsAsOneComesCloser', () => {
    const footing = createRoomFooting([FLOOR, block(1, 0, -1, 2, 2, 1)]);
    const crowding = [0.7, 0.88, 0.95, 1.2].map((x) => footing.crowding(x, 0, 0));
    expect(crowding[0]).toBe(0);
    expect(crowding).toEqual([...crowding].sort((a, b) => a - b));
    expect(crowding[1]).toBeGreaterThan(0);
  });

  it('crowding_onAStair_leavesRoomBeforeTheStepAfterNext', () => {
    const steps = [0, 1, 2, 3].map((i) => block(-1, 0, i * 0.17, 1, (i + 1) * 0.27, 3));
    const footing = createRoomFooting([FLOOR, ...steps]);
    for (let z = -0.5, feet = 0; z < 1; z += 0.02) {
      const next = footing.floorAt(0, z, feet);
      expect(next).not.toBeNull();
      feet = next ?? feet;
      expect(footing.crowding(0, z, feet)).toBe(0);
    }
  });

  it('headroom_underACeilingOrALid_isWhatIsLeft', () => {
    const footing = createRoomFooting([FLOOR, block(-3, 2.1, -3, 0, 2.3, 3)], [block(1, 0, -1, 2, 1.2, 1)]);
    expect(footing.headroom(-1, 0, 0)).toBeCloseTo(2.1);
    expect(footing.crowding(-1, 0, 0)).toBe(0);
    expect(footing.headroom(1.5, 0, 0, true)).toBeCloseTo(1.2);
    expect(footing.headroom(1.5, 0, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(footing.crowding(1.5, 0, 0)).toBe(0);
    expect(footing.headroom(0.5, 0, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  it('crowding_underABeam_isNone_unlessItHangsVeryLow', () => {
    const footing = createRoomFooting([FLOOR, block(-1, 1, -1, 0, 1.4, 1), block(1, 0.8, -1, 2, 1.4, 1)]);
    expect(footing.crowding(-0.5, 0, 0)).toBe(0);
    expect(footing.crowding(1.5, 0, 0)).toBeGreaterThan(0);
  });

  it.each([
    ['besideAWall', [0.95, 1, 0], [0.9, 1, 0]],
    ['insideAWall', [1.05, 1, 0], [0.9, 1, 0]],
    ['farFromAnything', [0.5, 1, 0], [0.5, 1, 0]],
    ['inACorner', [0.95, 0.04, 0], [0.9, 0.1, 0]],
  ])('clear_%s_movesOnlyAsFarAsNeeded', (_, from, to) => {
    const point = new THREE.Vector3(...from);
    createRoomFooting([FLOOR, block(1, 0, -1, 2, 2, 1)]).clear?.(point, 0.1);
    for (const [i, at] of point.toArray().entries()) expect(at).toBeCloseTo(to[i], 5);
  });

  it('floorAt_overAHole_isNothing', () => {
    expect(createRoomFooting([FLOOR]).floorAt(5, 0, 0)).toBeNull();
    expect(createRoomFooting([FLOOR]).floorAt(0, 0, 2)).toBeNull();
  });
});

describe('withRooms', () => {
  const owner = new THREE.Object3D();
  owner.position.set(10, 0.5, 0);
  owner.rotation.y = Math.PI / 2;
  const rooms = [
    { owner, bounds: block(-1, -0.1, -2, 1, 3, 2), footing: createRoomFooting([block(-1, -1, -2, 1, 0.4, 2)]) },
  ];

  it('withRooms_insideTheBounds_asksTheRoomInItsOwnFrame', () => {
    const footing = withRooms(STREET, rooms);
    expect(footing.floorAt(11.5, 0, 0.9)).toBeCloseTo(0.9);
    expect(footing.floorAt(10, 1.5, 0.9)).toBe(0);
    expect(footing.headroom(11.5, 0, 0.9)).toBe(Number.POSITIVE_INFINITY);
    expect(footing.headroom(0, 0, 0)).toBe(50);
  });

  it('withRooms_clear_movesAPointOutOfTheRoomsWallsOnly', () => {
    const wall = createRoomFooting([block(-1, -1, -2, 1, 0.4, 2), block(0.9, 0.4, -2, 1, 3, 2)]);
    const footing = withRooms(STREET, [{ ...rooms[0], footing: wall }]);
    const inside = owner.localToWorld(new THREE.Vector3(0.85, 1.5, 0.5));
    footing.clear?.(inside, 0.1);
    expect(
      owner
        .worldToLocal(inside)
        .toArray()
        .map((at) => +at.toFixed(5))
    ).toEqual([0.8, 1.5, 0.5]);
    const outside = owner.localToWorld(new THREE.Vector3(1.05, 1.5, 0.5));
    const before = outside.clone();
    footing.clear?.(outside, 0.1);
    expect(outside.distanceTo(before)).toBe(0);
  });

  it('withRooms_belowTheBounds_staysInTheStreet', () => {
    expect(withRooms(STREET, rooms).floorAt(11.5, 0, 0)).toBe(0);
  });

  it('withRooms_beforeTheStreetIsKnown_isNotReady', () => {
    const street = { ...STREET, ready: false };
    const footing = withRooms(street, rooms);
    expect(footing.ready).toBe(false);
    street.ready = true;
    expect(footing.ready).toBe(true);
  });
});

describe('standsIn', () => {
  const EYE = 1.7;
  const vehicle = () => {
    const group = new THREE.Group();
    group.position.set(20, 0, 5);
    group.rotation.y = Math.PI / 2;
    const room = {
      bounds: block(-1, 0, -4, 1, 2.6, 4),
      solids: [block(-1, 0, -4, 1, 0.4, 4), block(-1, 0.4, 3, 1, 2.4, 3.2)],
      gates: [block(-1, 0.4, -3.1, 1, 1.4, -3)],
    };
    return { group, room };
  };
  const at = (x: number, y: number, z: number) => vehicle().group.localToWorld(new THREE.Vector3(x, y, z));

  it.each([
    ['inTheAisle', at(0, 0.4 + EYE, 0), true],
    ['crouchingInTheAisle', at(0, 0.4 + 1.05, 0), true],
    ['inTheGate', at(0, 0.4 + EYE, -3.05), false],
    ['inTheWall', at(0, 0.4 + EYE, 3.1), false],
    ['onThePavement', at(2.2, EYE, 0), false],
  ])('standsIn_%s_is%s', (_, eyes, expected) => {
    expect(standsIn(vehicle(), eyes)).toBe(expected);
  });

  it('standsIn_aVehicleWithoutARoom_isNever', () => {
    expect(standsIn({ group: new THREE.Group() }, new THREE.Vector3(0, EYE, 0))).toBe(false);
  });
});
