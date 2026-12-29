import { Manners } from './manners';
import { newMoment } from './street-walks';
import { type Stranger, Throng } from './throng';

const STEP = 1 / 60;
const at = (x: number, z: number, vx = 0, vz = 0): Stranger => ({ x, z, vx, vz });

interface Trip {
  stranger: ((t: number) => Stranger | null) | Stranger | null;
  pace?: number;
  by?: ConstructorParameters<typeof Manners>[1];
  seconds?: number;
  throng?: Throng;
  include?: [number, number];
}

function walk({ stranger, pace = 1.3, by, seconds = 12, throng = new Throng(), include }: Trip) {
  const manners = new Manners(throng, by);
  if (include) manners.include(...include);
  const steps = [];
  for (let t = 0; t < seconds; t += STEP) {
    throng.stranger = typeof stranger === 'function' ? stranger(t) : stranger;
    const m = { ...newMoment(), z: (t - 5) * pace, pace, size: 1 };
    manners.mind(m, t);
    const { x = 99, z = 99 } = throng.stranger ?? {};
    steps.push({ ...m, near: Math.hypot(m.x - x, m.z - z) });
  }
  return steps;
}

const nearest = (steps: { near: number }[]) => Math.min(...steps.map(({ near }) => near));

describe('manners', () => {
  it('mind_nobodyAbout_changesNothing', () => {
    for (const { x, yaw, regard } of walk({ stranger: null })) expect([x, yaw, regard]).toEqual([0, 0, 0]);
  });

  it.each([-0.4, -0.1, 0, 0.1, 0.4])('mind_playerStandsInTheWayAt%s_goesRoundAndBack', (x) => {
    const steps = walk({ stranger: at(x, 0) });
    expect(nearest(steps)).toBeGreaterThan(0.6);
    expect(Math.abs(steps[steps.length - 1].x)).toBeLessThan(0.03);
  });

  it('mind_playerToOneSide_passesOnTheOther', () => {
    const extremes = (x: number) => walk({ stranger: at(x, 0) }).map((step) => step.x);
    expect(Math.min(...extremes(0.3))).toBeLessThan(-0.3);
    expect(Math.max(...extremes(0.3))).toBeLessThan(0.05);
    expect(Math.max(...extremes(-0.3))).toBeGreaterThan(0.3);
  });

  it('mind_playerWellOutOfTheWay_keepsToTheirPath', () => {
    for (const { x } of walk({ stranger: at(1.2, 0) })) expect(x).toBe(0);
  });

  it('mind_onTheWayRound_neverJumps', () => {
    const steps = walk({ stranger: at(0.05, 0) });
    for (let i = 1; i < steps.length; i++) {
      expect(Math.abs(steps[i].x - steps[i - 1].x)).toBeLessThan(1.2 * STEP);
      expect(Math.abs(steps[i].yaw - steps[i - 1].yaw)).toBeLessThan(0.08);
    }
  });

  it('mind_somethingStandsOnTheShorterSide_takesTheLongerOne', () => {
    const throng = new Throng();
    throng.trouble = (x) => (x < 0 ? 2 : 0);
    const steps = walk({ stranger: at(0.2, 0), throng });
    expect(Math.max(...steps.map(({ x }) => x))).toBeGreaterThan(0.7);
    expect(nearest(steps)).toBeGreaterThan(0.6);
  });

  it('mind_playerComesRunning_stepsAsideSooner', () => {
    const steps = walk({ stranger: (t) => at(0, 5 - 4 * (t - 3), 0, -4) });
    expect(nearest(steps)).toBeGreaterThan(0.45);
  });

  it('mind_wideParty_keepsAllOfThemClear', () => {
    const steps = walk({ stranger: at(0, 0), include: [0.27, 0] });
    expect(nearest(steps)).toBeGreaterThan(0.85);
  });

  it('mind_askedTwiceInOnePicture_movesThemOnce', () => {
    const throng = new Throng();
    const manners = new Manners(throng);
    throng.stranger = at(0, 1);
    const place = (t: number) => {
      const m = { ...newMoment(), pace: 1.3, size: 1 };
      manners.mind(m, t);
      return m.x;
    };
    place(0);
    place(0.05);
    const first = place(0.1);
    expect(first).not.toBe(0);
    expect(place(0.1)).toBe(first);
  });

  it('mind_waitingAtTheKerb_doesNotShuffle', () => {
    for (const { x, z } of walk({ stranger: at(0.2, 0.4), pace: 0 })) expect([x, z]).toEqual([0, 0]);
  });

  it('mind_playerNear_looksAtThem', () => {
    const steps = walk({ stranger: at(1.4, 0) });
    const before = steps[Math.round(3.9 / STEP)];
    expect(before.regard).toBeGreaterThan(0.4);
    expect(before.glance).toBeGreaterThan(0.5);
    expect(steps[Math.round(10 / STEP)].regard).toBeLessThan(0.05);
  });

  describe.each([
    ['acrossTheirPath', Math.PI / 2],
    ['fromBehind', 0],
    ['fromInFront', Math.PI],
    ['atASlant', Math.PI / 4],
    ['atASlantAgainstThem', (Math.PI * 3) / 4],
  ])('mind_playerRides_%s', (_, course) => {
    const [ux, uz] = [Math.sin(course), Math.cos(course)];
    const gap = (late: number, slow: boolean, rides: boolean) => {
      const along = (t: number) => (slow ? 3 : 6.5) * (t - 5 - late);
      const stranger = (t: number) => {
        const speed = slow ? 3 : 6.5;
        return { ...at(ux * along(t), uz * along(t), ux * speed, uz * speed), rides };
      };
      const steps = walk({ stranger, pace: 1.5, seconds: 9 });
      return Math.min(
        ...steps.map(({ x, z }, i) => {
          const done = along(i * STEP);
          const [px, pz] = [x - ux * done, z - uz * done];
          const s = Math.max(-0.8, Math.min(1.3, px * ux + pz * uz));
          return Math.hypot(px - ux * s, pz - uz * s);
        })
      );
    };

    it.each([
      [-0.5, false],
      [-0.2, false],
      [0, false],
      [0.2, false],
      [0.5, false],
      [-0.4, true],
      [0, true],
      [0.4, true],
    ])('%s_secondsLate_slow%s_leavesRoomForTheWheels', (late, slow) => {
      expect(gap(late, slow, true)).toBeGreaterThan(0.5);
    });
  });

  it('mind_bicycle_ringsOnceAndClearsThePlayer', () => {
    const throng = new Throng();
    const steps = walk({ stranger: at(0, 0), pace: 5, by: 'bicycle', throng });
    expect(throng.rings).toBe(1);
    expect(nearest(steps)).toBeGreaterThan(0.55);
  });

  it('mind_walker_neverRings', () => {
    const throng = new Throng();
    walk({ stranger: at(0, 0), throng });
    expect(throng.rings).toBe(0);
  });

  it('mind_afterAGap_startsOnTheirPathAgain', () => {
    const throng = new Throng();
    const manners = new Manners(throng);
    throng.stranger = at(0, 1);
    for (let t = 0; t < 1; t += STEP) manners.mind({ ...newMoment(), pace: 1.3, size: 1 }, t);
    const m = { ...newMoment(), pace: 1.3, size: 1 };
    manners.mind(m, 40);
    expect([m.x, m.yaw]).toEqual([0, 0]);
  });
});
