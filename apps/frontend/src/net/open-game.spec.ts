import { openGame } from './open-game';

const ANSWER = {
  createdGame: {
    channel: 'abc12',
    players: [
      { id: 1, role: 'culprit' },
      { id: 2, role: 'detective1' },
    ],
  },
};
const REQUEST = { theme: 'classic', withAI: true, length: 'full' } as const;

/** A server that sleeps for a while; `refuse` says which requests fail once it is up. */
function serve({ asleepFor = 0, refuse = (_path: string, _nth: number): boolean => false } = {}) {
  const wakesAt = Date.now() + asleepFor;
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    if (Date.now() < wakesAt) throw new TypeError('Failed to fetch');
    const path = url.replace(/^.*\/api/, '');
    calls.push(path);
    const nth = calls.filter((call) => call === path).length;
    if (refuse(path, nth)) return new Response('{}', { status: 500 });
    return new Response(JSON.stringify(ANSWER), { status: 200 });
  });
  return calls;
}

describe('openGame', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv('DEV', false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('openGame_whileTheServerSleeps_waitsAndNeverFallsBackToADemo', async () => {
    serve({ asleepFor: 120_000 });
    const opened = vi.fn();
    void openGame(REQUEST, 'culprit').then(opened);
    await vi.advanceTimersByTimeAsync(119_000);
    expect(opened).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(4000);
    expect(opened).toHaveBeenCalledWith(expect.objectContaining({ channel: 'abc12' }));
  });

  it('openGame_whenHandingASeatToTheAiFails_triesAgain', async () => {
    const calls = serve({ refuse: (path, nth) => path === '/players/2' && nth === 1 });
    const game = openGame(REQUEST, 'culprit');
    await vi.advanceTimersByTimeAsync(5000);
    expect((await game)?.channel).toBe('abc12');
    expect(calls.filter((path) => path === '/players/2')).toHaveLength(2);
  });

  it('openGame_whenAnAwakeServerKeepsRefusing_givesUpWithoutADemo', async () => {
    const calls = serve({ refuse: (path) => path === '/games' });
    const game = openGame(REQUEST, 'culprit');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await game).toBeNull();
    expect(calls.filter((path) => path === '/games')).toHaveLength(3);
  });

  it('openGame_whenAborted_stopsAskingAndCreatesNothing', async () => {
    const calls = serve({ asleepFor: 10_000 });
    const leaving = new AbortController();
    const game = openGame(REQUEST, 'culprit', leaving.signal);
    await vi.advanceTimersByTimeAsync(3000);
    leaving.abort();
    expect(await game).toBeNull();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(calls).toEqual([]);
  });

  it('openGame_onADevelopersMachineWithoutAServer_opensADemo', async () => {
    vi.stubEnv('DEV', true);
    serve({ asleepFor: 10_000 });
    expect((await openGame(REQUEST, 'culprit'))?.channel).toMatch(/^mock-/);
  });
});
