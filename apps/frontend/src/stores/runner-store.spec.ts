const KEY = 'yard-fpv-runner-prefs';

async function load(saved?: object) {
  vi.resetModules();
  window.localStorage.clear();
  if (saved) window.localStorage.setItem(KEY, JSON.stringify(saved));
  const store = await import('./runner-store');
  const { soundLevel } = await import('../core/sound-levels');
  return { ...store, soundLevel, state: () => store.useRunnerStore.getState() };
}

describe('runnerStore journeys', () => {
  it.each([undefined, 'unknown', null])(
    'runnerStore_invalidOrMissingMode_%sDefaultsToCinematic',
    async (journeyMode) => {
      const { state } = await load({ journeyMode });
      expect(state().journeyMode).toBe('cinematic');
    }
  );

  it.each(['quick', 'instant', 'cinematic'] as const)('runnerStore_%s_survivesOtherChangesAndReload', async (mode) => {
    const { state } = await load({ journeyMode: 'quick', graphicsQuality: 'low' });
    state().setJourneyMode(mode);
    state().setMuted(true);
    state().reset();
    expect(state().journeyMode).toBe(mode);
    vi.resetModules();
    const { useRunnerStore } = await import('./runner-store');
    expect(useRunnerStore.getState()).toMatchObject({ journeyMode: mode, graphicsQuality: 'low', muted: true });
  });
});

describe('runnerStore sound', () => {
  it('runnerStore_withSettingsSavedBeforeTheMix_keepsThemAndPlaysEverything', async () => {
    const { state, selectMusicLevel } = await load({ muted: false, graphicsQuality: 'low', debugEnabled: true });
    expect(state().graphicsQuality).toBe('low');
    expect(selectMusicLevel(state())).toBe(1);
  });

  it('runnerStore_whoeverHadMutedBefore_staysMuted', async () => {
    const { state, selectEffectsLevel, selectMusicLevel, selectVoicesLevel, soundLevel } = await load({ muted: true });
    expect([selectEffectsLevel, selectMusicLevel, selectVoicesLevel].map((select) => select(state()))).toEqual([
      0, 0, 0,
    ]);
    expect(soundLevel('effects')).toBe(0);
  });

  it('runnerStore_musicSwitchedOff_leavesTheRestAndIsRemembered', async () => {
    const { state, soundLevel } = await load();
    state().setChannel('music', { on: false });
    expect(soundLevel('music')).toBe(0);
    expect(soundLevel('effects')).toBe(1);
    expect(soundLevel('voices')).toBe(1);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}').mix.music).toEqual({ on: false, volume: 1 });
  });

  it('runnerStore_muteAndUnmute_bringsTheMixBackAsItWas', async () => {
    const { state, soundLevel } = await load();
    state().setChannel('voices', { volume: 0.5 });
    state().setMuted(true);
    expect(soundLevel('voices')).toBe(0);
    state().setMuted(false);
    expect(soundLevel('voices')).toBe(0.25);
  });
});
