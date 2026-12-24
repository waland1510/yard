import { footfall, planted, stepLength } from './figure-gait';

const WALKS = [1.05, 1.3, 1.5];

describe('footfall', () => {
  it.each(WALKS)('footfall_walkingAt%s_slidesBackAsFastAsTheWalkerMovesOn', (speed) => {
    const step = stepLength(speed);
    const down = planted(false);
    const [from, to] = [0.2 * down, 0.5 * down];
    const slid = footfall(from, step, false).ahead - footfall(to, step, false).ahead;
    expect(slid).toBeCloseTo((to - from) * step * 2, 5);
  });

  it.each([false, true])('footfall_running%s_neverJumps', (running) => {
    const step = stepLength(running ? 3.2 : 1.3);
    let last = footfall(0, step, running);
    for (let i = 1; i <= 400; i++) {
      const next = footfall((i / 400) % 1, step, running);
      expect(Math.abs(next.ahead - last.ahead)).toBeLessThan(0.05);
      expect(Math.abs(next.up - last.up)).toBeLessThan(0.02);
      last = next;
    }
  });

  it('footfall_walking_alwaysKeepsOneFootOnTheGround', () => {
    expect(planted(false)).toBeGreaterThan(0.5);
    expect(planted(true)).toBeLessThan(0.5);
  });

  it.each(WALKS)('stepLength_%sMetresASecond_givesANaturalCadence', (speed) => {
    const stepsPerMinute = (speed / stepLength(speed)) * 60;
    expect(stepsPerMinute).toBeGreaterThan(90);
    expect(stepsPerMinute).toBeLessThan(135);
  });
});
