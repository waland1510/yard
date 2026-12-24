import { OUTFITS, STANDARD_WARDROBE, standardLook, VEHICLE_STYLES, type WardrobeItem } from '../core/wardrobe';

const item = (id: string) => [...OUTFITS, ...VEHICLE_STYLES].find((each) => each.id === id) as WardrobeItem;
const saved = () => JSON.parse(window.localStorage.getItem('yard-wardrobe') ?? 'null');

async function start(save: Record<string, string> = {}) {
  window.localStorage.clear();
  for (const [key, value] of Object.entries(save)) window.localStorage.setItem(key, value);
  vi.resetModules();
  await import('../test/english');
  return import('./wardrobe-store');
}

describe('wardrobeStore', () => {
  afterEach(() => vi.restoreAllMocks());

  it('wardrobeStore_wear_changesHimAndRemembersIt', async () => {
    const { useWardrobeStore } = await start();
    useWardrobeStore.getState().wear(item('tourist'));
    useWardrobeStore.getState().wear(item('black'));
    expect(saved()).toEqual({
      outfits: { ...STANDARD_WARDROBE.outfits, classic: 'tourist' },
      vehicles: { ...STANDARD_WARDROBE.vehicles, taxi: 'black' },
    });
  });

  it('wardrobeStore_wearingSomethingNotOwned_changesNothing', async () => {
    const { useWardrobeStore } = await start();
    useWardrobeStore.getState().wear(item('beefeater'));
    useWardrobeStore.getState().wear(item('christmas'));
    expect(useWardrobeStore.getState().worn).toEqual(STANDARD_WARDROBE);
    expect(saved()).toBeNull();
  });

  it('wardrobeStore_loadingAnEarnedOutfit_putsItOn', async () => {
    const { useWardrobeStore } = await start({
      'yard-medals': '["ghost"]',
      'yard-wardrobe': '{"outfits":{"classic":"phone-box"}}',
    });
    expect(useWardrobeStore.getState().worn.outfits.classic).toBe('phone-box');
  });

  it.each(['{"outfits"', 'null', '{"outfits":{"classic":"phone-box"}}'])(
    'wardrobeStore_loading_%s_withoutTheMedal_staysOrdinary',
    async (text) => {
      const { useWardrobeStore } = await start({ 'yard-wardrobe': text });
      expect(useWardrobeStore.getState().worn).toEqual(STANDARD_WARDROBE);
      useWardrobeStore.getState().wear(item('tourist'));
      expect(saved().outfits.classic).toBe('tourist');
    }
  );

  it('wardrobeStore_changedInAnotherTab_keepsBothChoices', async () => {
    const { useWardrobeStore } = await start();
    window.localStorage.setItem('yard-wardrobe', '{"vehicles":{"taxi":"black"}}');
    useWardrobeStore.getState().wear(item('tourist'));
    expect(saved().vehicles.taxi).toBe('black');
    expect(saved().outfits.classic).toBe('tourist');
  });

  it('wardrobeStore_withoutStorage_stillChangesHim', async () => {
    const { useWardrobeStore } = await start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('private browsing');
    });
    useWardrobeStore.getState().wear(item('tourist'));
    expect(useWardrobeStore.getState().worn.outfits.classic).toBe('tourist');
  });

  it('currentLook_forADetective_isOrdinaryWhateverTheDeviceHolds', async () => {
    const { currentLook, useWardrobeStore } = await start();
    useWardrobeStore.getState().wear(item('tourist'));
    useWardrobeStore.getState().wear(item('black'));
    expect(currentLook('detective3', 'classic')).toEqual(standardLook('classic'));
    expect(currentLook(null, 'classic')).toEqual(standardLook('classic'));
    expect(currentLook('culprit', 'classic')).toMatchObject({ outfit: 'tourist', vehicles: { taxi: 'black' } });
  });

  it('wardrobeStore_dressedMrX_joinsAndMovesWithoutAWordOfIt', async () => {
    const { useWardrobeStore } = await start({ 'yard-medals': '["ghost","team-effort","river-rat"]' });
    for (const id of ['phone-box', 'black', 'christmas', 'barge']) useWardrobeStore.getState().wear(item(id));
    expect(saved().outfits.classic).toBe('phone-box');
    const said: string[] = [];
    let open: () => void = () => undefined;
    class SocketStub {
      static readonly OPEN = 1;
      readyState = 1;
      onopen?: () => void;
      constructor(url: string) {
        said.push(url);
        open = () => this.onopen?.();
      }
      send(message: string) {
        said.push(message);
      }
      close() {
        this.readyState = 3;
      }
    }
    vi.stubGlobal('WebSocket', SocketStub);
    const { createWebSocketClient } = await import('../net/websocket-client');
    const client = createWebSocketClient('ws://yard.test/ws');
    client.connect({ channel: 'game-a', role: 'culprit', name: 'Val', clientId: 'val' });
    open();
    client.send('makeMove', { role: 'culprit', type: 'taxi', position: 8, secret: false, double: false });
    expect(said.join()).toContain('makeMove');
    expect(said.join()).not.toMatch(/outfit|wardrobe|phone-box|christmas|barge|"black"/);
    client.disconnect();
    vi.unstubAllGlobals();
  });
});
