import { TITLE_SECONDS, TITLE_STILL, titleCue, titleSounds } from './title-timeline';

const EVERY_FRAME = Array.from({ length: TITLE_SECONDS * 60 }, (_, i) => i / 60);

describe('titleCue', () => {
  it('titleCue_whenHeAppearsOrVanishes_isHiddenFromTheCamera', () => {
    let before = titleCue(0);
    for (const t of EVERY_FRAME) {
      const now = titleCue(t);
      if (before.walk === null && now.walk !== null) expect(Math.abs(now.bus)).toBeLessThan(1);
      if (before.walk !== null && now.walk === null) expect(now.board).toBe(1);
      before = now;
    }
  });

  it('titleCue_whileHeIsBoarding_keepsTheCabStillAndTheDoorOpen', () => {
    for (const cue of EVERY_FRAME.map(titleCue)) {
      if (cue.walk !== null) expect(cue).toMatchObject({ cab: 0, door: 1 });
      if (Math.abs(cue.cab) > 0.1) expect(cue.door).toBe(0);
    }
  });

  it('titleCue_atTheStill_hasHimLookingAtTheCamera', () => {
    expect(titleCue(TITLE_STILL)).toMatchObject({ walk: 1, look: 1, board: 0 });
  });

  it('titleCue_acrossTheLoop_startsWhereItEnded', () => {
    const [end, start] = [titleCue(TITLE_SECONDS - 0.001), titleCue(0)];
    expect(end.cab).toBeCloseTo(start.cab);
    expect(end.door).toBeCloseTo(start.door);
    expect(end.walk).toBe(start.walk);
  });
});

describe('titleSounds', () => {
  const heard = (from: number, to: number) => {
    const sounds: string[] = [];
    for (let t = from; t < to; t += 1 / 60) sounds.push(...titleSounds(t, t + 1 / 60));
    return sounds;
  };

  it('titleSounds_overOneLoop_playsEachSoundOnceInOrder', () => {
    const order = heard(0, TITLE_SECONDS).filter((sound) => sound !== 'step');
    expect(order).toEqual(['bus', 'hat', 'door', 'cab-leaves', 'bell', 'bell', 'cab-arrives']);
  });

  it('titleSounds_onLaterLoops_repeats', () => {
    expect(heard(TITLE_SECONDS, TITLE_SECONDS * 2)).toEqual(heard(0, TITLE_SECONDS));
  });
});
