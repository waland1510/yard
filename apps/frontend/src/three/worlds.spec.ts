// @vitest-environment jsdom
import { installFakeCanvas } from '../test/fake-canvas';
import { LANDMARKS } from './landmarks';
import { createVehicle } from './vehicle-factory';
import { worldVehicles } from './world-vehicles';
import { hasWorld, landmarkStaging, loadWorld, worldSky } from './worlds';

vi.mock('./dream-sets', () => {
  throw new Error('offline');
});

const LOADING = { timeout: 60_000 };
beforeAll(installFakeCanvas);

it('loadWorld_whenTheDownloadFails_letsLondonStandInUnderTheWorldsSky', async () => {
  const complaint = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(loadWorld('barbie')).resolves.toBeUndefined();
  expect(complaint).toHaveBeenCalledTimes(1);
  complaint.mockRestore();
  expect(hasWorld('barbie')).toBe(true);
  expect(landmarkStaging('bank', 'barbie')).toBe(LANDMARKS.bank);
  expect(worldSky('bank', 'barbie')).toBe('barbie');
});

it(
  'hasWorld_whileItsVehiclesAreStillToCome_isFalse',
  async () => {
    let arrive: () => void = () => undefined;
    const load = vi.spyOn(worldVehicles, 'load').mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const loading = loadWorld('toronto');
    await vi.waitFor(() => expect(landmarkStaging('bank', 'toronto')).not.toBe(LANDMARKS.bank), LOADING);
    expect(hasWorld('toronto')).toBe(false);
    load.mockRestore();
    arrive();
    await Promise.all([loading, loadWorld('toronto')]);
    expect(hasWorld('toronto')).toBe(true);
    expect(createVehicle('taxi', 1, 'toronto').group.name).toContain('city-bike');
  },
  LOADING.timeout
);

it('loadWorld_classic_hasNothingToFetch', async () => {
  expect(hasWorld('classic')).toBe(true);
  await expect(loadWorld('classic')).resolves.toBeUndefined();
});
