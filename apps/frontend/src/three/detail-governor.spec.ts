import { createDetailGovernor, type DetailGovernor } from './detail-governor';

/** Plays a stretch of time on a machine whose frame time depends on the sharpness, and counts the changes. */
function play(governor: DetailGovernor, seconds: number, cost: (pixelRatio: number) => number): number {
  let changes = 0;
  for (let t = 0; t < seconds * 1000; ) {
    const ms = Math.max(1000 / 60, cost(governor.pixelRatio));
    if (governor.frame(ms)) changes++;
    t += ms;
  }
  return changes;
}

const pixels = (full: number) => (ratio: number) => full * (ratio / 2) ** 2;

describe('detailGovernor', () => {
  it('detailGovernor_onAFastMachine_staysSharp', () => {
    const governor = createDetailGovernor(2);
    expect(play(governor, 60, pixels(12))).toBe(0);
    expect(governor.pixelRatio).toBe(2);
  });

  it('detailGovernor_whenPixelsAreTheCost_softensUntilItIsSmooth', () => {
    const governor = createDetailGovernor(2);
    play(governor, 6, pixels(38));
    expect(pixels(38)(governor.pixelRatio)).toBeLessThan(20);
    expect(governor.pixelRatio).toBeGreaterThanOrEqual(1);
  });

  it('detailGovernor_whenSofteningDoesNotHelp_goesBackToSharp', () => {
    const governor = createDetailGovernor(2);
    const changes = play(governor, 25, () => 33);
    expect(governor.pixelRatio).toBe(2);
    expect(changes).toBe(2);
  });

  it('detailGovernor_whenTheStreetGetsLighter_sharpensAgain', () => {
    const governor = createDetailGovernor(2);
    play(governor, 6, pixels(38));
    play(governor, 90, pixels(10));
    expect(governor.pixelRatio).toBe(2);
  });

  it('detailGovernor_onTheEdge_doesNotPump', () => {
    const governor = createDetailGovernor(2);
    play(governor, 10, pixels(30));
    expect(play(governor, 300, pixels(30))).toBeLessThanOrEqual(10);
  });

  it('detailGovernor_withASingleStall_doesNothing', () => {
    const governor = createDetailGovernor(2);
    play(governor, 3, pixels(12));
    expect(governor.frame(900)).toBe(false);
    expect(play(governor, 5, pixels(12))).toBe(0);
  });

  it('detailGovernor_whileSettling_ignoresSlowFrames', () => {
    const governor = createDetailGovernor(2);
    play(governor, 3, pixels(12));
    governor.settle(5000);
    expect(play(governor, 4, pixels(60))).toBe(0);
  });

  it('detailGovernor_afterALongHitchWhileSettling_keepsSettling', () => {
    const governor = createDetailGovernor(2);
    governor.settle(3000);
    governor.frame(60_000);
    expect(play(governor, 2.5, pixels(60))).toBe(0);
  });

  it('detailGovernor_onAnOrdinaryScreen_keepsThreeQuartersAtLeast', () => {
    const governor = createDetailGovernor(1);
    play(governor, 20, (ratio) => 60 * ratio ** 2);
    expect(governor.pixelRatio).toBe(0.75);
  });
});
