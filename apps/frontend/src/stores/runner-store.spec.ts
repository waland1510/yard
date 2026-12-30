const KEY = 'yard-fpv-runner-prefs';

async function load(saved?: object | string) {
  vi.resetModules();
  window.localStorage.clear();
  if (saved) window.localStorage.setItem(KEY, typeof saved === 'string' ? saved : JSON.stringify(saved));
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

describe('runnerStore walking', () => {
  it('runnerStore_setFeel_changesOnlyWhatIsGivenAndIsRemembered', async () => {
    const { state } = await load({ feel: { sensitivity: 1.7, bobbing: false } });
    state().setFeel({ inverted: true });
    vi.resetModules();
    const { useRunnerStore } = await import('./runner-store');
    expect(useRunnerStore.getState().feel).toEqual({ sensitivity: 1.7, inverted: true, view: 66, bobbing: false });
  });

  it.each([undefined, 'fast', { view: 400, sensitivity: 'lots' }])(
    'runnerStore_savedFeel_%j_isCompletedAndKeptWithinReason',
    async (feel) => {
      const { state } = await load({ feel });
      const { VIEW, EASY_FEEL } = await import('../core/walking-feel');
      expect(state().feel).toEqual({ ...EASY_FEEL, view: typeof feel === 'object' ? VIEW.most : EASY_FEEL.view });
    }
  );
});

describe('runnerStore staged surface', () => {
  it('runnerStore_whileAPageStagesASurface_showsItWithoutTouchingTheChosenOne', async () => {
    const { state, selectActiveSurface } = await load({ viewMode: 'map' });
    state().stageSurface('fpv');
    expect(selectActiveSurface(state())).toBe('fpv');
    state().toggleSurface();
    expect(selectActiveSurface(state())).toBe('map');
    state().toggleSurface();
    state().setMuted(true);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}')).toMatchObject({ viewMode: 'map', muted: true });
    state().stageSurface(null);
    expect(selectActiveSurface(state())).toBe('map');
  });
});

describe('runnerStore season', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  const drawn = async () => (await import('../core/seasons')).timeOfYear('classic', new Date(2027, 4, 1))?.season;

  it.each([undefined, 'monsoon', null])('runnerStore_savedSeason_%s_goesByTheCalendar', async (seasonLook) => {
    const { state } = await load({ seasonLook });
    expect(state().seasonLook).toBe('auto');
    expect(await drawn()).toBeUndefined();
  });

  it('runnerStore_setSeasonLook_changesTheStreetsAndIsRemembered', async () => {
    const { state } = await load();
    state().setSeasonLook('autumn');
    expect(await drawn()).toBe('autumn');
    state().setMuted(true);
    vi.resetModules();
    const { useRunnerStore } = await import('./runner-store');
    expect(useRunnerStore.getState().seasonLook).toBe('autumn');
    expect(await drawn()).toBe('autumn');
  });

  it('runnerStore_seasonInTheAddress_isShownButNotSavedAndGivesWayToAChoice', async () => {
    window.history.replaceState(null, '', '/?season=spring');
    const { state, selectSeasonLook } = await load({ seasonLook: 'summer' });
    expect(selectSeasonLook(state())).toBe('spring');
    expect(await drawn()).toBe('spring');
    state().setMuted(true);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}').seasonLook).toBe('summer');
    state().setSeasonLook('winter');
    expect(selectSeasonLook(state())).toBe('winter');
    expect(await drawn()).toBe('winter');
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

describe('runnerStore names', () => {
  it('runnerStore_setName_keepsTheSeatAndWhoeverYouAreViewingAs', async () => {
    const { state } = await load();
    state().setIdentity('detective1', 'Ada');
    state().setViewingAs('detective3');
    state().setName('Ace');
    expect(state()).toMatchObject({
      myName: 'Ace',
      lastUsername: 'Ace',
      myRole: 'detective1',
      viewingAs: 'detective3',
    });
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}').lastUsername).toBe('Ace');
  });

  it('runnerStore_nameSquad_changesOnlyTheseSeatsAndIsRemembered', async () => {
    const barbie = { detective1: 'Kipper' };
    const { state } = await load({ squadNames: { barbie, classic: { detective1: 'Biscuit', detective2: 'Kettle' } } });
    state().nameSquad('classic', { detective1: '', detective3: 'Gumshoe' });
    const names = { barbie, classic: { detective2: 'Kettle', detective3: 'Gumshoe' } };
    expect(state().squadNames).toEqual(names);

    state().setMuted(true);
    vi.resetModules();
    const { useRunnerStore } = await import('./runner-store');
    expect(useRunnerStore.getState().squadNames).toEqual(names);
  });

  it('runnerStore_nameSquad_givingANicknameToSomebodyElse_leavesOnlyOneOfThem', async () => {
    const barbie = { detective1: 'Biscuit' };
    const { state } = await load({ squadNames: { barbie, classic: { detective1: 'Biscuit', detective2: 'Kettle' } } });
    state().nameSquad('classic', { detective3: 'BISCUIT' });
    expect(state().squadNames).toEqual({ barbie, classic: { detective2: 'Kettle', detective3: 'BISCUIT' } });
  });

  it.each([
    ['nothingReadable', '{"squadNames":'],
    ['nothing', 'null'],
    ['rubbish', { squadNames: 'Biscuit', lastUsername: { name: 'Ada' } }],
  ])('runnerStore_whereTheBrowserStored %s_startsWithoutNamesAndLearnsThem', async (_, saved) => {
    const { state } = await load(saved);
    expect(state()).toMatchObject({ myName: '', lastUsername: '' });
    expect(state().squadNames).toEqual({});
    state().nameSquad('classic', { detective1: 'Biscuit' });
    expect(state().squadNames).toEqual({ classic: { detective1: 'Biscuit' } });
  });

  it('runnerStore_whereNothingCanBeStored_stillRenames', async () => {
    const { state } = await load();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    state().setName('Ace');
    state().nameSquad('classic', { detective1: 'Biscuit' });
    full.mockRestore();
    expect(state()).toMatchObject({ myName: 'Ace', squadNames: { classic: { detective1: 'Biscuit' } } });
  });
});

it('runnerStore_pairedViewMayFollowAnotherDetectiveButCannotSwitchToTheFugitive', async () => {
  const { state } = await load();
  state().setIdentity('detective1', 'Ada');
  state().setViewingAs('detective2');
  state().setViewingAs('culprit');
  expect(state().viewingAs).toBe('detective2');
});
