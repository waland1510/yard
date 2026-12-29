import { createFootsteps, type Ground } from './footsteps';
import type { Synth } from './synth';

function heard() {
  const tone = vi.fn();
  const hiss = vi.fn();
  const close = vi.fn();
  const make = vi.fn(() => ({ audio: { currentTime: 0 }, tone, hiss, close }) as unknown as Synth);
  return { steps: createFootsteps(make), make, tone, hiss, close };
}

const GROUNDS: readonly Ground[] = ['stone', 'snow', 'wood', 'metal', 'tile'];

it.each(GROUNDS)('footsteps_on%s_areHeard_louderWhenRunning', (ground) => {
  const { steps, tone, hiss } = heard();
  steps.fall(ground, 1);
  steps.fall(ground, 1.6);
  expect(hiss).toHaveBeenCalled();
  const peaks = tone.mock.calls.filter(([type]) => type === 'sine').map(([, , , shape]) => shape.peak);
  expect(peaks[1]).toBeGreaterThan(peaks[0]);
});

it('footsteps_useOneSoundCard_andNoneBeforeTheFirstStep', () => {
  const { steps, make, close } = heard();
  expect(make).not.toHaveBeenCalled();
  steps.fall('stone', 1);
  steps.fall('stone', 1);
  expect(make).toHaveBeenCalledTimes(1);
  steps.stop();
  expect(close).toHaveBeenCalled();
  steps.fall('stone', 1);
  expect(make).toHaveBeenCalledTimes(1);
});
