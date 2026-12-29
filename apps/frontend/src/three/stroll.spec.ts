// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import * as THREE from 'three';
import { createFooting, type Footing } from './footing';
import { createRoomFooting } from './room-footing';
import { createStroll, type StrollOptions, type Whereabouts } from './stroll';
import { companyOf, gather, Throng } from './throng';

const FLAT: Footing = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => Number.POSITIVE_INFINITY,
};
const box = (...[x0, y0, z0, x1, y1, z1]: [number, number, number, number, number, number]) =>
  new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const GROUND = box(-20, -1, -20, 20, 0, 20);

function setOut(footing: Partial<Footing> = {}, height = 1.7, options: Partial<StrollOptions> = {}) {
  const camera = { position: new THREE.Vector3(0, height, 0) };
  const state: { now: Whereabouts } = { now: 'walking' };
  const turnBy = vi.fn();
  const onFootfall = vi.fn();
  const stroll = createStroll({
    eye: camera.position,
    getFooting: () => ({ ...FLAT, ...footing }),
    getState: () => state.now,
    turnBy,
    isSteady: () => true,
    onFootfall,
    ...options,
  });
  onTestFinished(stroll.detach);
  const heights: number[] = [];
  const pass = (seconds: number, yaw = 0) => {
    for (let i = 0; i < seconds * 50; i++) {
      stroll.tick(0.02, yaw);
      heights.push(camera.position.y);
    }
  };
  return { camera, stroll, state, pass, turnBy, onFootfall, heights };
}
const press = (code: string) => fireEvent.keyDown(window, { code });
const release = (code: string) => fireEvent.keyUp(window, { code });

describe('createStroll', () => {
  it.each([
    ['KeyW', 0, 0, -1],
    ['ArrowDown', 0, 0, 1],
    ['KeyD', 0, 1, 0],
    ['KeyW', Math.PI / 2, -1, 0],
  ])('%s_facing%d_walksThatWay', (code, yaw, x, z) => {
    const { camera, pass } = setOut();
    press(code);
    pass(2, yaw);
    const { position } = camera;
    expect(position.x * x + position.z * z).toBeGreaterThan(4);
    expect(Math.abs(position.x * z) + Math.abs(position.z * x)).toBeLessThan(0.01);
  });

  it.each([
    ['ArrowLeft', 1],
    ['ArrowRight', -1],
  ])('stroll_%s_turnsOnTheSpot', (code, way) => {
    const { camera, pass, turnBy } = setOut();
    press(code);
    pass(1);
    release(code);
    pass(2);
    const turned = turnBy.mock.calls.reduce((sum, [angle]) => sum + angle, 0);
    expect(turned * way).toBeGreaterThan(1.5);
    expect(turned * way).toBeLessThan(3);
    expect(camera.position.x).toBe(0);
    const { length } = turnBy.mock.calls;
    pass(1);
    expect(turnBy).toHaveBeenCalledTimes(length);
  });

  it('stroll_shiftHeld_runs', () => {
    const { camera, pass } = setOut();
    press('KeyW');
    pass(1);
    const walked = camera.position.z;
    press('ShiftLeft');
    pass(1);
    expect(camera.position.z - walked).toBeLessThan(walked * 1.5);
  });

  it('stroll_keyReleased_comesToAStop', () => {
    const { camera, pass } = setOut();
    press('KeyW');
    pass(1);
    release('KeyW');
    pass(1.5);
    const { z } = camera.position;
    pass(1);
    expect(camera.position.z).toBe(z);
  });

  it('wall_isNotWalkedThrough_butSlidAlong', () => {
    const { camera, pass } = setOut({ crowding: (_, z) => (z < -2 ? 1 : 0) });
    press('KeyW');
    press('KeyD');
    pass(3);
    expect(camera.position.z).toBeGreaterThanOrEqual(-2);
    expect(camera.position.x).toBeGreaterThan(4);
  });

  it.each([
    ['aPole', box(-0.02, 0, -2.02, 0.02, 2.4, -1.98), 0.05],
    ['aPole', box(-0.02, 0, -2.02, 0.02, 2.4, -1.98), -0.12],
    ['theCornerOfAWall', box(-4, 0, -2.2, 0, 2.4, -2), 0.1],
    ['theEndOfATable', box(-2, 0, -2.3, 0.2, 0.9, -1.7), 0.06],
  ])('%s_walkedAtOffCentre_isGotRound', (_, thing, x) => {
    const { camera, pass } = setOut(createRoomFooting([GROUND, thing]));
    camera.position.x = x;
    press('KeyW');
    pass(2.5);
    expect(camera.position.z).toBeLessThan(-3);
    expect(Math.abs(camera.position.x - x)).toBeLessThan(0.5);
  });

  it('wall_walkedStraightAt_holdsStill', () => {
    const { camera, pass } = setOut(createRoomFooting([GROUND, box(-4, 0, -2.2, 4, 2.4, -2)]));
    press('KeyW');
    pass(1.5);
    const { x, z } = camera.position;
    pass(1);
    expect(z).toBeCloseTo(-1.83, 1);
    expect(Math.hypot(camera.position.x - x, camera.position.z - z)).toBeLessThan(0.001);
    expect(Math.abs(x)).toBeLessThan(0.01);
  });

  it('stroll_gapTooNarrow_holdsStillBeforeIt', () => {
    const posts = [box(-0.5, 0, -2.1, -0.14, 2, -1.9), box(0.14, 0, -2.1, 0.5, 2, -1.9)];
    const { camera, pass } = setOut(createRoomFooting([GROUND, ...posts]));
    camera.position.x = 0.03;
    press('KeyW');
    pass(1.5);
    expect(camera.position.z).toBeGreaterThan(-1.95);
    let last = camera.position.clone();
    let moved = 0;
    for (let i = 0; i < 50; i++) {
      pass(0.02);
      moved += Math.hypot(camera.position.x - last.x, camera.position.z - last.z);
      last = camera.position.clone();
    }
    expect(moved).toBeLessThan(0.05);
  });

  it('stroll_nowhereToStand_stopsAtTheEdge', () => {
    const { camera, pass } = setOut({ floorAt: (_, z) => (z < -1 ? null : 0) });
    press('KeyW');
    pass(3);
    expect(camera.position.z).toBeGreaterThanOrEqual(-1);
  });

  it('highViewpoint_staysUntilTheFirstStep_thenComesDownToEyeLevel', () => {
    const { camera, pass } = setOut({}, 5);
    pass(1);
    expect(camera.position.y).toBe(5);
    press('KeyW');
    pass(2);
    expect(camera.position.y).toBeCloseTo(1.7, 1);
  });

  it('stroll_keysPressedAwayFromTheStreet_areLeftAlone', () => {
    const { camera, state, pass } = setOut();
    state.now = 'away';
    expect(press('KeyW')).toBe(true);
    state.now = 'walking';
    pass(1);
    expect(camera.position.z).toBe(0);
  });

  it('stroll_backwards_isNotAlsoAShortcutOfThePage', () => {
    const shortcut = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
    document.body.addEventListener('keydown', shortcut);
    onTestFinished(() => document.body.removeEventListener('keydown', shortcut));
    const { camera, pass } = setOut();
    fireEvent.keyDown(document.body, { code: 'KeyS', key: 's' });
    pass(1);
    expect(shortcut).toHaveReturnedWith(true);
    expect(camera.position.z).toBeGreaterThan(1);
  });

  it.each([
    ['<ul><li><button></button></li></ul>', 'ArrowDown', true],
    ['<ul><li><button></button></li></ul>', 'Space', true],
    ['<ul><li><button></button></li></ul>', 'KeyW', false],
    ['<button></button>', 'Space', true],
    ['<button></button>', 'ArrowDown', false],
    ['<div role="dialog" aria-modal="true"></div><button></button>', 'KeyW', true],
  ])('stroll_focusIn_%s_%sIsLeftToIt_%s', (page, code, left) => {
    const place = document.body.appendChild(document.createElement('div'));
    place.innerHTML = page;
    onTestFinished(() => place.remove());
    const { camera, pass } = setOut();
    const button = place.querySelector('button');
    if (!button) throw new Error('nothing has the focus');
    expect(fireEvent.keyDown(button, { code })).toBe(left);
    pass(0.2);
    expect(camera.position.equals(new THREE.Vector3(0, 1.7, 0))).toBe(left);
  });

  it('stroll_typing_doesNotWalk', () => {
    const field = document.body.appendChild(document.createElement('input'));
    onTestFinished(() => field.remove());
    const { camera, pass } = setOut();
    expect(fireEvent.keyDown(field, { code: 'KeyW' })).toBe(true);
    pass(1);
    expect(camera.position.z).toBe(0);
  });

  it('stroll_losingTheStreet_letsGoOfTheKeys', () => {
    const { camera, state, pass } = setOut();
    press('KeyW');
    state.now = 'away';
    pass(0.1);
    state.now = 'walking';
    pass(1);
    expect(camera.position.z).toBe(0);
  });

  it('keysPressedDuringARide_areNoShortcuts_andWaitForItsEnd', () => {
    const { camera, state, pass } = setOut();
    state.now = 'riding';
    expect(press('KeyS')).toBe(false);
    pass(1);
    expect(camera.position.z).toBe(0);
    state.now = 'walking';
    pass(1);
    expect(camera.position.z).toBeGreaterThan(1);
  });

  it('space_jumps_andLandsAgain', () => {
    const { camera, pass, heights, onFootfall } = setOut();
    press('Space');
    release('Space');
    pass(1.5);
    expect(Math.max(...heights)).toBeGreaterThan(2.1);
    expect(Math.max(...heights)).toBeLessThan(2.5);
    expect(camera.position.y).toBeCloseTo(1.7, 2);
    expect(onFootfall.mock.calls.filter(([kind]) => kind === 'land')).toHaveLength(1);
  });

  it('space_inSomethingMoving_isLeftToThePage', () => {
    const { state, pass, heights } = setOut();
    state.now = 'aboard';
    expect(press('Space')).toBe(true);
    pass(0.5);
    expect(Math.max(...heights)).toBeLessThan(1.71);
  });

  it('jump_indoors_getsNobodyOntoOrOverAnything', () => {
    const { camera, pass, heights } = setOut(createRoomFooting([GROUND, box(-2, 0, -4, 2, 0.8, -1.5)]));
    press('ShiftLeft');
    press('KeyW');
    for (let i = 0; i < 10; i++) {
      press('Space');
      pass(0.3);
    }
    expect(Math.max(...heights)).toBeGreaterThan(2.1);
    pass(1);
    expect(camera.position.z).toBeGreaterThan(-1.5);
    expect(camera.position.y).toBeCloseTo(1.7, 1);
  });

  it.each([
    ['OntoTheRoofOfALowerRoom', box(-2, 0, -1, 2, 0.8, 4), box(-2, 1.8, -6, 2, 1.9, -1.2), 1, 4],
    ['UnderACanopy', GROUND, box(-2, 1.9, -6, 2, 2, -1), 0.4, 4],
    ['UnderACanopyOneStepDown', box(-2, 0, -1, 2, 0.4, 4), box(-2, 2.2, -6, 2, 2.36, -1), 0.3, 2],
  ])('jump_indoors%s_getsNeitherTheBodyNorTheHeadThroughIt', (_, deck, roof, before, at) => {
    const { camera, stroll } = setOut(createRoomFooting([deck, box(-2, -1, -6, 2, 0, -1), roof]), deck.max.y + 1.7);
    camera.position.z = roof.max.z + before;
    const beneath: number[] = [];
    press('KeyW');
    for (let i = 0; i < 150; i++) {
      if (i === at) press('Space');
      stroll.tick(0.02, 0);
      if (camera.position.z < roof.max.z - 0.01) beneath.push(camera.position.y);
    }
    expect(beneath.length).toBeGreaterThan(20);
    expect(Math.max(...beneath)).toBeLessThan(roof.min.y);
  });

  it('stairs_areWalkedUp_andJumpingAtTheirFootStillJumps', () => {
    const steps = Array.from({ length: 6 }, (_, i) => box(-2, 0, -20, 2, (i + 1) * 0.27, -1 - i * 0.3));
    const { camera, pass, heights } = setOut(createRoomFooting([GROUND, ...steps]));
    press('KeyW');
    press('Space');
    pass(0.4);
    expect(Math.max(...heights)).toBeGreaterThan(2.1);
    pass(2);
    expect(camera.position.y).toBeCloseTo(1.7 + 6 * 0.27, 1);
  });

  it('crouching_isLowerAndSlower_andStandsUpOnlyWhereThereIsRoom', () => {
    const under = (z: number) => z < -1 && z > -4;
    const { camera, pass } = setOut({
      crowding: (_, z, __, tall = 1.6) => Number(under(z) && tall > 1.3),
      headroom: (_, z) => (under(z) ? 1.3 : Number.POSITIVE_INFINITY),
    });
    press('KeyW');
    pass(2);
    expect(camera.position.z).toBeGreaterThan(-1);
    press('KeyC');
    pass(1.2);
    release('KeyW');
    release('KeyC');
    pass(1);
    expect(camera.position.z).toBeLessThan(-1.2);
    expect(camera.position.z).toBeGreaterThan(-3.2);
    expect(camera.position.y).toBeCloseTo(1.05, 1);
    press('KeyW');
    pass(3);
    expect(camera.position.z).toBeLessThan(-4);
    expect(camera.position.y).toBeCloseTo(1.7, 1);
  });

  describe('in a surveyed street', () => {
    type Part = readonly [size: [number, number, number], at: [number, number, number]];
    function street(...parts: readonly Part[]): Footing {
      const scene = new THREE.Scene();
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2)));
      for (const [size, at] of parts) scene.add(new THREE.Mesh(new THREE.BoxGeometry(...size).translate(...at)));
      const footing = createFooting(scene, [], 12);
      footing.survey(Number.POSITIVE_INFINITY);
      return footing;
    }
    const YARD: readonly Part[] = [
      [
        [4, 1.2, 0.1],
        [0, 0.6, -3],
      ],
      [
        [4, 1.2, 0.1],
        [0, 0.6, -7],
      ],
      [
        [0.1, 1.2, 4],
        [-2, 0.6, -5],
      ],
      [
        [0.1, 1.2, 4],
        [2, 0.6, -5],
      ],
    ];
    const STEP: Part = [
      [1, 0.4, 1],
      [0, 0.2, -2.3],
    ];

    it('jump_getsOntoABench_andAWalkOffItsEdgeFallsBack', () => {
      const { camera, pass } = setOut(
        street([
          [4, 0.8, 2.6],
          [0, 0.4, -2.7],
        ])
      );
      press('KeyW');
      pass(1.5);
      expect(camera.position.z).toBeGreaterThan(-1.5);
      press('Space');
      pass(0.7);
      expect(camera.position.y).toBeCloseTo(2.5, 1);
      pass(2);
      expect(camera.position.z).toBeLessThan(-4);
      expect(camera.position.y).toBeCloseTo(1.7, 1);
    });

    it('jumps_atAHouse_endWhereTheyBegan', () => {
      const { camera, pass } = setOut(
        street([
          [8, 6, 0.6],
          [0, 3, -4],
        ])
      );
      press('ShiftLeft');
      press('KeyW');
      for (let i = 0; i < 12; i++) {
        press('Space');
        pass(0.35);
      }
      pass(1);
      expect(camera.position.y).toBeCloseTo(1.7, 1);
      expect(camera.position.z).toBeGreaterThan(-3.7);
    });

    it('jumps_overAFenceWithoutAWayBack_endOnTheFence', () => {
      const footing = street(...YARD, STEP);
      const { camera, pass } = setOut(footing);
      press('KeyW');
      for (let i = 0; i < 10; i++) {
        press('Space');
        pass(0.35);
      }
      pass(1);
      const { x, y, z } = camera.position;
      const floor = footing.floorAt(x, z, y - 1.7);
      expect(z).toBeGreaterThan(-3.21);
      expect(floor).toBeCloseTo(1.2, 1);
      expect(footing.mayLand?.(x, z, floor ?? 0)).toBe(true);
    });

    it('jumps_atALowFenceRoundLandWithoutAWayIn_endBeforeIt', () => {
      const { camera, pass } = setOut(
        street([
          [30, 0.7, 0.1],
          [0, 0.35, -3],
        ])
      );
      press('ShiftLeft');
      press('KeyW');
      for (let i = 0; i < 10; i++) {
        press('Space');
        pass(0.35);
      }
      pass(1);
      expect(camera.position.z).toBeGreaterThan(-2.95);
      expect(camera.position.y).toBeCloseTo(1.7, 1);
    });

    it('fence_somebodyStandsOn_isLeftWithoutAJump', () => {
      const { camera, pass } = setOut(street(...YARD));
      camera.position.set(0, 2.9, -3);
      press('KeyS');
      pass(1.5);
      expect(camera.position.y).toBeCloseTo(1.7, 1);
      expect(camera.position.z).toBeGreaterThan(-2);
    });

    it('yard_somebodyIsIn_canBeWalkedAndJumpedAbout', () => {
      const { camera, pass, heights } = setOut(street(...YARD));
      camera.position.set(0, 1.7, -5);
      press('KeyW');
      press('Space');
      pass(0.5);
      expect(Math.max(...heights)).toBeGreaterThan(2.1);
      expect(camera.position.z).toBeLessThan(-5.4);
    });
  });

  it('keyLetGoWhileCmdIsDown_whichNobodyIsTold_isLetGoWithIt', () => {
    const { camera, pass } = setOut();
    press('KeyW');
    pass(0.5);
    press('MetaLeft');
    release('MetaLeft');
    pass(0.5);
    const { z } = camera.position;
    pass(1);
    expect(camera.position.z).toBeCloseTo(z, 2);
  });

  it('crouch_byAButton_lastsUntilItIsPressedAgain', () => {
    const { camera, stroll, state, pass } = setOut();
    stroll.crouch(true);
    pass(1);
    fireEvent.blur(window);
    state.now = 'away';
    pass(0.5);
    state.now = 'walking';
    pass(1);
    expect(camera.position.y).toBeCloseTo(1.05, 1);
    stroll.crouch(false);
    pass(1);
    expect(camera.position.y).toBeCloseTo(1.7, 1);
  });

  it('jump_whereTheHeadIsBentAlready_goesNoHigher', () => {
    const { pass, heights } = setOut(createRoomFooting([GROUND, box(-20, 1.5, -20, 20, 4, 20)]));
    press('KeyW');
    pass(1);
    for (let i = 0; i < 6; i++) {
      press('Space');
      pass(0.4);
    }
    expect(Math.max(...heights.slice(50))).toBeLessThan(1.5);
  });

  it('lowCeiling_isDucked_andStopsAJump', () => {
    const { pass, heights } = setOut(createRoomFooting([GROUND, box(-20, 1.75, -20, 20, 2, 20)]));
    press('KeyW');
    pass(1);
    press('Space');
    pass(1);
    expect(Math.max(...heights.slice(50))).toBeLessThan(1.75);
  });

  describe('stairs under a floor', () => {
    const [RISE, TREAD, COUNT] = [0.26, 0.24, 9];
    const steps = Array.from({ length: COUNT }, (_, i) =>
      box(-0.6, -4, -1 - (i + 1) * TREAD, 0.6, -i * RISE, -1 - i * TREAD)
    );
    const upstairs = box(-3, -0.3, -1, 3, 0, 5);
    const downstairs = box(-3, -4, -12, 3, -RISE * COUNT, 5);
    const lintel = box(-3, -0.3, -9, 3, 0, -1 - 7 * TREAD);

    it.each([
      ['walking', false],
      ['running', true],
    ])('stairs_%sDownUnderAFloor_neverComesNearItsEdge', (_, runs) => {
      const footing = createRoomFooting([upstairs, downstairs, lintel, ...steps]);
      const { camera, stroll, pass } = setOut(footing);
      const seen: THREE.Vector3[] = [];
      press('KeyW');
      if (runs) press('ShiftLeft');
      while (camera.position.z > -5 && seen.length < 400) {
        pass(0.02);
        seen.push(camera.position.clone().add(stroll.sway.lean));
      }
      expect(camera.position.y).toBeCloseTo(1.7 - RISE * COUNT, 1);
      for (const at of seen) expect(lintel.distanceToPoint(at)).toBeGreaterThan(0.1);
      for (const [i, at] of seen.slice(1).entries()) expect(at.distanceTo(seen[i])).toBeLessThan(0.23);
    });

    it('stairs_steepOnes_takeLongerThanTheFlat', () => {
      const timeFor = (footing: Footing) => {
        const { camera, pass } = setOut(footing);
        press('KeyW');
        let ticks = 0;
        for (; camera.position.z > -3 && ticks < 400; ticks++) pass(0.02);
        release('KeyW');
        return ticks;
      };
      const flat = timeFor(createRoomFooting([GROUND]));
      expect(timeFor(createRoomFooting([upstairs, downstairs, ...steps]))).toBeGreaterThan(flat * 1.3);
    });
  });

  it('seat_walkedUpTo_isSunkIntoSmoothly', () => {
    const { camera, pass, heights } = setOut(createRoomFooting([GROUND], [box(-1, 0, -2.6, 1, 1.28, -2)]));
    press('KeyW');
    press('ShiftLeft');
    pass(0.42);
    release('KeyW');
    pass(1);
    expect(camera.position.z).toBeLessThan(-2);
    expect(camera.position.z).toBeGreaterThan(-2.6);
    expect(camera.position.y).toBeCloseTo(1.16, 1);
    for (const [i, height] of heights.slice(1).entries()) expect(Math.abs(height - heights[i])).toBeLessThan(0.12);
  });

  it('seat_somebodyIsPutInto_canBeLeftOnFoot', () => {
    const car = [box(-1, -0.4, -1, 1, 0.34, 1), GROUND];
    const { camera, heights, pass } = setOut(createRoomFooting(car, [box(-1, 0.34, -1, 1, 1.42, 1)]), 1.3);
    press('KeyW');
    pass(0.2);
    expect(Math.max(...heights.map((height) => Math.abs(height - 1.3)))).toBeLessThan(0.01);
    pass(1.5);
    expect(camera.position.z).toBeLessThan(-2);
    expect(camera.position.y).toBeCloseTo(1.7, 1);
  });

  it('stick_walksAndRuns_asFarAsItIsPushed', () => {
    const { camera, stroll, pass } = setOut();
    stroll.steer(0.5, 0);
    pass(1);
    const strolled = -camera.position.z;
    stroll.steer(1, 0);
    pass(1);
    expect(strolled).toBeLessThan(1.6);
    expect(-camera.position.z - strolled).toBeGreaterThan(4);
    expect(stroll.haste()).toBeGreaterThan(0.9);
    stroll.steer(0, 0);
    pass(2);
    expect(stroll.haste()).toBeLessThan(0.1);
  });

  it('stroll_steps_areHeardOnceAStride', () => {
    const { pass, onFootfall } = setOut();
    press('KeyW');
    pass(4);
    const steps = onFootfall.mock.calls.length;
    expect(steps).toBeGreaterThan(6);
    expect(steps).toBeLessThan(10);
  });

  it('stroll_unreadGround_isSurveyedFirst', () => {
    const survey = vi.fn();
    const { camera, pass } = setOut({ ready: false, survey });
    press('KeyW');
    pass(0.2);
    expect(survey).toHaveBeenCalled();
    expect(camera.position.z).toBe(0);
  });
});

describe('stroll among people', () => {
  function among(...people: [x: number, z: number][]) {
    const throng = new Throng();
    const place = (spots: readonly [number, number][]) => {
      for (const [x, z] of spots) throng.stands(x, 0, z, 0.24, 1.75);
      throng.settle();
    };
    place(people);
    const street = new THREE.Group();
    gather(street, throng);
    const company = companyOf(street);
    return { place, getCompany: () => company };
  }

  it('stroll_walkingUpToSomebody_comesNoCloser', () => {
    const { camera, pass } = setOut({}, 1.7, among([0, -2]));
    press('KeyW');
    pass(3);
    expect(camera.position.z).toBeGreaterThan(-1.58);
    expect(camera.position.z).toBeLessThan(-1.4);
  });

  it('stroll_runningIntoSomebody_doesNotGoThrough', () => {
    const { camera, pass } = setOut({}, 1.7, among([0, -3]));
    press('ShiftLeft');
    press('KeyW');
    pass(3);
    expect(camera.position.z).toBeGreaterThan(-2.7);
  });

  it('stroll_walkingPastAShoulder_slidesRound', () => {
    const { camera, pass } = setOut({}, 1.7, among([0.12, -2]));
    press('KeyW');
    pass(4);
    expect(camera.position.z).toBeLessThan(-5);
    expect(camera.position.x).toBeLessThan(-0.25);
  });

  it('stroll_somebodyWalksIntoThem_movesAlong', () => {
    const { place, getCompany } = among([1, 0]);
    const { camera, pass } = setOut({}, 1.7, { getCompany });
    press('KeyW');
    pass(0.1);
    release('KeyW');
    pass(1);
    const { z } = camera.position;
    for (let x = 1; x > 0; x -= 0.02) {
      place([[x, z]]);
      pass(0.02);
    }
    expect(camera.position.x).toBeLessThan(-0.4);
    expect(camera.position.x).toBeGreaterThan(-0.6);
  });

  it('stroll_pushedAgainstAWall_staysInTheStreet', () => {
    const wall = createRoomFooting([GROUND, box(-1, 0, -5, -0.3, 3, 5)]);
    const { place, getCompany } = among([1, 0]);
    const { camera, pass } = setOut(wall, 1.7, { getCompany });
    press('KeyW');
    pass(0.1);
    release('KeyW');
    for (let x = 1; x > -0.4; x -= 0.02) {
      place([[x, camera.position.z]]);
      pass(0.02);
    }
    expect(camera.position.x).toBeGreaterThan(-0.14);
  });

  it('stroll_standingInsideSomebody_canWalkOut', () => {
    const { camera, pass } = setOut({}, 1.7, among([0, 0.1]));
    press('KeyW');
    pass(1);
    expect(camera.position.z).toBeLessThan(-1.5);
  });
});
