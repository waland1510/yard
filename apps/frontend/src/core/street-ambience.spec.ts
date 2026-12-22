import { FakeAudio, installFakeAudio } from '../test/fake-audio';
import { startStreetAmbience, streetSounds } from './street-ambience';
import { THEME_NAMES } from './theme-registry';

const NODES = Array.from({ length: 199 }, (_, i) => i + 1);

describe('street ambience', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installFakeAudio();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('streetSounds_sameStop_neverChange', () => {
    const street = { node: 42, theme: 'classic', siren: true } as const;
    expect(streetSounds(street)).toEqual(streetSounds({ ...street }));
  });

  it('streetSounds_acrossLondon_differFromStopToStop', () => {
    const mixes = new Set(NODES.map((node) => streetSounds({ node, theme: 'classic', siren: true }).join()));
    expect(mixes.size).toBeGreaterThan(12);
  });

  it('streetSounds_forMrX_haveNoStraySiren', () => {
    const heard = (siren: boolean) => NODES.flatMap((node) => streetSounds({ node, theme: 'classic', siren }));
    expect(heard(true)).toContain('siren');
    expect(heard(false)).not.toContain('siren');
  });

  it.each(THEME_NAMES)('streetAmbience_%s_finishesEachSoundBeforeTheNext', (theme) => {
    let heard = 0;
    for (const node of NODES.slice(0, 10)) {
      const ambience = startStreetAmbience({ node, theme, siren: true });
      const audio = FakeAudio.last;
      let busyUntil = 0;
      for (let tick = 0; tick < 200; tick++) {
        const { length } = audio.sources;
        vi.advanceTimersByTime(200);
        audio.currentTime += 0.2;
        const fresh = audio.sources.slice(length);
        if (fresh.length === 0) continue;
        heard += 1;
        const starts = fresh.flatMap((s) => s.start.mock.calls.map(([at]) => at ?? 0));
        const stops = fresh.flatMap((s) => s.stop.mock.calls.map(([at]) => at ?? 0));
        expect(Math.min(...starts)).toBeGreaterThanOrEqual(busyUntil - 0.25);
        busyUntil = Math.max(...stops);
      }
      ambience?.stop();
    }
    expect(heard).toBeGreaterThan(30);
  });

  it('streetAmbience_stopped_schedulesNothingMoreAndLetsGo', () => {
    const ambience = startStreetAmbience({ node: 7, theme: 'classic', siren: true });
    const audio = FakeAudio.last;
    const { length } = audio.sources;
    ambience?.stop();
    ambience?.stop();
    vi.advanceTimersByTime(60_000);
    expect(audio.sources).toHaveLength(length);
    expect(audio.close).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
