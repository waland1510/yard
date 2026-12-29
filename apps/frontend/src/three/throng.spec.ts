import * as THREE from 'three';
import type { Footing } from './footing';
import { companyOf, gather, solidly, Throng } from './throng';

const eyes = (x: number, z: number, y = 1.7) => new THREE.Vector3(x, y, z);

function streetOf(...crowds: { at?: [number, number]; yaw?: number; throng: Throng }[]) {
  const street = new THREE.Group();
  for (const { at = [0, 0], yaw = 0, throng } of crowds) {
    const group = new THREE.Group();
    group.position.set(at[0], 0, at[1]);
    group.rotation.y = yaw;
    gather(group, throng);
    street.add(group);
  }
  return companyOf(street);
}

function one(x: number, z: number, y = 0, wide = 0.24, tall = 1.75) {
  const throng = new Throng();
  throng.stands(x, y, z, wide, tall);
  throng.settle();
  return throng;
}

describe('company', () => {
  it('clear_rightInFrontOfSomebody_pushesStraightBack', () => {
    const { x, z } = streetOf({ throng: one(0, 0) }).clear(0.3, 0, 0);
    expect(x).toBeCloseTo(0.18, 5);
    expect(z).toBeCloseTo(0, 5);
  });

  it('clear_atArmsLength_leavesOneAlone', () => {
    expect(streetOf({ throng: one(0, 0) }).clear(0.5, 0, 0)).toEqual({ x: 0, z: 0 });
  });

  it('clear_onTopOfSomebody_stillFindsAWayOut', () => {
    expect(streetOf({ throng: one(0, 0) }).clear(0, 0, 0).x).toBeCloseTo(0.48, 5);
  });

  it.each([
    ['overADog', 0.7, 0, 0.5],
    ['underABalloon', 0, 2.4, 1.75],
  ])('clear_%s_isFree', (_, feet, y, tall) => {
    expect(streetOf({ throng: one(0, 0, y, 0.24, tall) }).clear(0.1, 0, feet)).toEqual({ x: 0, z: 0 });
  });

  it('clear_whoIsNoLongerThere_isInNobodysWay', () => {
    const throng = one(0, 0);
    const company = streetOf({ throng });
    throng.settle();
    expect(company.clear(0.1, 0, 0)).toEqual({ x: 0, z: 0 });
  });

  it('clear_inAGroupThatStandsElsewhereAndTurned_pushesInTheStreet', () => {
    const throng = one(2, 0);
    const company = streetOf({ throng, at: [10, 5], yaw: Math.PI / 2 });
    const { x, z } = company.clear(10.3, 3, 0);
    expect(x).toBeCloseTo(0.18, 5);
    expect(z).toBeCloseTo(0, 5);
  });

  it.each([
    ['whoStands', 0, true],
    ['whoWalks', 0.02, false],
  ])('blocks_somebody_%s_onlyIfTheyStayThere', (_, step, stays) => {
    const throng = one(0, 0);
    const company = streetOf({ throng });
    throng.stands(step, 0, 0, 0.24, 1.75);
    throng.settle();
    expect(company.blocks(0.3, 0)).toBe(stays);
    expect(company.blocks(0.6, 0)).toBe(false);
    expect(company.clear(0.3, 0, 0).x).toBeGreaterThan(0);
  });

  it('meet_somebodyWalking_tellsPlaceAndSpeedInTheirOwnFrame', () => {
    const throng = new Throng();
    const company = streetOf({ throng, at: [10, 0], yaw: Math.PI / 2 });
    company.meet(eyes(10, -1), 0.1);
    company.meet(eyes(10, -1.3), 0.1);
    const { x, z, vx, vz } = throng.stranger ?? { x: 0, z: 0, vx: 0, vz: 0 };
    expect([x, z, vx, vz].map((n) => Math.round(n * 1000) / 1000 + 0)).toEqual([1.3, 0, 3, 0]);
  });

  it('meet_somebodyPutElsewhere_isNotARunner', () => {
    const throng = new Throng();
    const company = streetOf({ throng });
    company.meet(eyes(0, 0), 0.016);
    company.meet(eyes(9, 0), 0.016);
    expect(throng.stranger).toMatchObject({ x: 9, vx: 0 });
  });

  it.each([
    ['nobody', null],
    ['somebodyUpstairs', eyes(0, 0, 4)],
  ])('meet_%s_isNoStranger', (_, whom) => {
    const throng = new Throng();
    const company = streetOf({ throng });
    company.meet(eyes(0, 0), 0.016);
    company.meet(whom, 0.016);
    expect(throng.stranger).toBeNull();
  });

  it('rang_afterABell_isToldOnce', () => {
    const throng = new Throng();
    const company = streetOf({ throng: new Throng() }, { throng });
    throng.rings++;
    expect([company.rang(), company.rang()]).toEqual([true, false]);
  });

  it('learn_wallsKerbsAndWater_areTrouble', () => {
    const throng = new Throng();
    const ground: Footing = {
      ready: true,
      survey: () => undefined,
      floorAt: (x) => (x < -5 ? null : x > 5 ? 0.1 : 0),
      crowding: (x) => (x < 0 ? 9 : 0),
      headroom: () => Number.POSITIVE_INFINITY,
    };
    const company = streetOf({ throng });
    expect(throng.trouble(-1, 0, false)).toBe(0);
    company.learn(ground);
    expect(throng.trouble(1, 0, false)).toBe(0);
    expect(throng.trouble(-1, 0, false)).toBe(2);
    expect(throng.trouble(-6, 0, false)).toBe(2);
    expect(throng.trouble(6, 0, false)).toBe(0);
    expect(throng.trouble(6, 0, true)).toBeCloseTo(0.8, 5);
  });
});

it('solidly_aThingThatDrivesAbout_isInTheWayWhereItIsNow', () => {
  const [street, set, toy] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  set.position.set(4, 0, 0);
  set.rotation.y = Math.PI / 2;
  street.add(set.add(toy));
  const note = solidly(set, [
    {
      of: toy,
      at: [
        [0, 0, 1],
        [0, 0, -1],
      ],
      wide: 0.5,
      tall: 2,
    },
  ]);
  note();
  const company = companyOf(street);
  expect(company.clear(5.1, 0, 0).x).toBeCloseTo(0.64, 5);
  expect(company.clear(4, 0, 0)).toEqual({ x: 0, z: 0 });
  toy.position.z = 6;
  note();
  expect(company.clear(5.1, 0, 0)).toEqual({ x: 0, z: 0 });
  expect(company.clear(11.1, 0, 0).x).toBeCloseTo(0.64, 5);
});

it('companyOf_somebodyWhoWasSentHome_isInNobodysWay', () => {
  const [street, stage] = [new THREE.Group(), new THREE.Group()];
  const [singer, drummer] = [new THREE.Mesh(), new THREE.Mesh()];
  street.add(stage.add(singer, drummer));
  const band = one(0, 0);
  band.bodies = [singer, drummer];
  gather(stage, band);
  singer.removeFromParent();
  expect(companyOf(street).clear(0.3, 0, 0).x).toBeCloseTo(0.18, 5);
  drummer.removeFromParent();
  expect(companyOf(street).clear(0.3, 0, 0)).toEqual({ x: 0, z: 0 });
});
