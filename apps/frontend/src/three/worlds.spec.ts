// @vitest-environment jsdom
import { LANDMARKS } from './landmarks';
import { hasWorld, landmarkStaging, loadWorld, worldSky } from './worlds';

vi.mock('./dream-sets', () => {
  throw new Error('offline');
});

it('loadWorld_whenTheDownloadFails_letsLondonStandInUnderTheWorldsSky', async () => {
  const complaint = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(loadWorld('barbie')).resolves.toBeUndefined();
  expect(complaint).toHaveBeenCalledTimes(1);
  complaint.mockRestore();
  expect(hasWorld('barbie')).toBe(true);
  expect(landmarkStaging('bank', 'barbie')).toBe(LANDMARKS.bank);
  expect(worldSky('bank', 'barbie')).toBe('barbie');
});

it('loadWorld_classic_hasNothingToFetch', async () => {
  expect(hasWorld('classic')).toBe(true);
  await expect(loadWorld('classic')).resolves.toBeUndefined();
});
