import { DEFAULT_MIX, loudness, readMix } from './sound-levels';

describe('readMix', () => {
  it.each([undefined, null, 'loud', 7, []])('readMix_withNothingUsable_playsEverythingInFull (%s)', (saved) => {
    expect(readMix(saved)).toEqual(DEFAULT_MIX);
  });

  it('readMix_withADamagedChannel_keepsTheOthers', () => {
    expect(readMix({ music: { on: false, volume: 0.4 }, effects: { on: 'yes', volume: 9 }, voices: 3 })).toEqual({
      music: { on: false, volume: 0.4 },
      effects: { on: true, volume: 1 },
      voices: DEFAULT_MIX.voices,
    });
  });
});

describe('loudness', () => {
  it('loudness_whenSwitchedOff_isSilentAtAnyVolume', () => {
    expect(loudness({ on: false, volume: 1 })).toBe(0);
  });

  it('loudness_atHalfTheSlider_isAQuarterOfTheGain', () => {
    expect(loudness({ on: true, volume: 0.5 })).toBe(0.25);
  });
});

describe('routeEffects', () => {
  it('routeEffects_afterTheFirstClick_putsTheBusBehindTheEffectsLevel', async () => {
    vi.resetModules();
    const param = () => ({ value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn() });
    const gains: { gain: ReturnType<typeof param>; connect: ReturnType<typeof vi.fn>; context: object }[] = [];
    const speakers = { speakers: true };
    class FakeAudio {
      state = 'running';
      currentTime = 2;
      get destination() {
        return speakers;
      }
      createGain() {
        const node = { gain: param(), connect: vi.fn(), context: this };
        gains.push(node);
        return node;
      }
      resume = vi.fn();
    }
    vi.stubGlobal('AudioContext', FakeAudio);
    const { getContext } = await import('./audio-bus');
    const levels = await import('./sound-levels');
    levels.setSoundLevels({ effects: 0.25, music: 1, voices: 1 });

    const stop = levels.routeEffects();
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('pointerdown'));

    expect(gains).toHaveLength(1);
    expect(gains[0].gain.value).toBe(0.25);
    expect(gains[0].connect).toHaveBeenCalledWith(speakers);
    expect(getContext()?.destination).toBe(gains[0]);
    levels.setSoundLevels({ effects: 0.81, music: 1, voices: 1 });
    expect(gains[0].gain.setTargetAtTime).toHaveBeenCalledWith(0.81, 2, 0.03);
    stop();
    vi.unstubAllGlobals();
  });
});
