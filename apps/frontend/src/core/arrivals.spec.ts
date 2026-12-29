import { arrivals } from './arrivals';

it('arrivals_ofLondon_areAlwaysThere', async () => {
  const things = arrivals<string>({ toronto: async () => 'goose' }, 'Things');
  expect(things.has('classic')).toBe(true);
  expect(things.has('toronto')).toBe(false);
  await things.load('classic');
  expect(things.get('classic')).toBeNull();
});

it('arrivals_askedForTwice_areFetchedOnce', async () => {
  const fetcher = vi.fn(async () => 'goose');
  const things = arrivals({ toronto: fetcher }, 'Things');
  await Promise.all([things.load('toronto'), things.load('toronto')]);
  await things.load('toronto');
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect([things.has('toronto'), things.get('toronto')]).toEqual([true, 'goose']);
});

it('arrivals_thatFailOnce_areFetchedAgain', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => 'goose').mockRejectedValueOnce(new Error('offline'));
  const things = arrivals({ toronto: fetcher }, 'Things');
  const loading = things.load('toronto');
  await vi.runAllTimersAsync();
  await loading;
  vi.useRealTimers();
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(things.get('toronto')).toBe('goose');
});

it('arrivals_thatFail_countAsArrivedWithNothing', async () => {
  vi.useFakeTimers();
  const complaint = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const things = arrivals<string>({ toronto: () => Promise.reject(new Error('offline')) }, 'Things');
  const loading = things.load('toronto');
  await vi.runAllTimersAsync();
  await loading;
  vi.useRealTimers();
  expect(complaint).toHaveBeenCalledWith('Things', 'toronto', expect.any(Error));
  expect([things.has('toronto'), things.get('toronto')]).toEqual([true, null]);
  complaint.mockRestore();
});
