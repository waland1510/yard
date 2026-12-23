describe('AI_DETECTIVE_POLICY', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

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
