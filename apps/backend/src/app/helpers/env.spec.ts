afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('AI_DETECTIVE_POLICY', () => {
  it.each([
    ['', 'heuristic', false],
    ['choose', 'heuristic', false],
    ['heuristic', 'heuristic', false],
    ['jev', 'jev', true],
  ])('env_withPolicy"%s"_plays%s', async (setting, policy, jevRuns) => {
    vi.stubEnv('AI_DETECTIVE_POLICY', setting);
    vi.stubEnv('TYPESAFE_API_KEY', 'test-key');
    const { ENV } = await import('./env');
    const { jevEnabled } = await import('./jev-client');
    expect(ENV.AI_DETECTIVE_POLICY).toBe(policy);
    expect(jevEnabled()).toBe(jevRuns);
  });
});

describe('AI_DEBUG_BROADCAST', () => {
  it.each([
    ['', false],
    ['false', false],
    ['true', true],
  ])('env_withDebugBroadcast"%s"_is%s', async (setting, on) => {
    vi.stubEnv('AI_DEBUG_BROADCAST', setting);
    const { ENV } = await import('./env');
    expect(ENV.AI_DEBUG_BROADCAST).toBe(on);
  });
});
