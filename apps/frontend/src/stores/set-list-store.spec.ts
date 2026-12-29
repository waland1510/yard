// @vitest-environment jsdom

async function openStore() {
  vi.resetModules();
  return (await import('./set-list-store')).useSetListStore.getState();
}

describe('setListStore', () => {
  beforeEach(() => localStorage.clear());

  it('setListStore_nextGame_goesOnWhereTheLastOneStopped', async () => {
    const first = await openStore();
    expect([first.next('night'), first.next('night'), first.next('closing')]).toEqual([0, 1, 0]);
    const later = await openStore();
    expect(later.seed).toBe(first.seed);
    expect([later.next('night'), later.next('closing'), later.next('shadows')]).toEqual([2, 1, 0]);
  });

  it.each(['oops', '[]', '{"seed":7}', '{"seed":"a","heard":{"night":-1,"closing":"x"}}', '{"seed":"a","heard":7}'])(
    'setListStore_damagedRecord_%s_startsFromTheTop',
    async (saved) => {
      localStorage.setItem('yard-set-list', saved);
      const store = await openStore();
      expect(store.seed).toEqual(expect.any(String));
      expect([store.next('night'), store.next('closing')]).toEqual([0, 0]);
    }
  );

  it('setListStore_storageRefused_stillMovesOn', async () => {
    const refuse = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    const store = await openStore();
    expect([store.next('night'), store.next('night')]).toEqual([0, 1]);
    refuse.mockRestore();
  });
});
