import { passingBy } from './journey-passing';
import type { TransportKind } from './map-data';
import { THEME_NAMES } from './theme-registry';

const RIDES: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];
const everyRide = THEME_NAMES.flatMap((theme) => RIDES.map((ride) => ({ theme, ride })));

function meet(theme: (typeof THEME_NAMES)[number], ride: TransportKind, trip: number) {
  const sounds: { until: number; peak: number }[] = [];
  passingBy(
    theme,
    ride,
    trip
  )(
    {
      tone: (_type, _pitch, at, { peak, attack = 0, decay }) => sounds.push({ until: at + attack + decay, peak }),
      hiss: (at, { peak, attack = 0, decay }) => sounds.push({ until: at + attack + decay, peak }),
    },
    0
  );
  return sounds;
}

describe('passingBy', () => {
  it.each(everyRide)('passingBy_$theme $ride_isNewEachTimeAndSoonGone', ({ theme, ride }) => {
    const trips = Array.from({ length: 12 }, (_, trip) => meet(theme, ride, trip));
    const heard = trips.map((sounds) => JSON.stringify(sounds));
    expect(new Set(heard).size).toBeGreaterThanOrEqual(3);
    expect(heard.some((sounds, i) => sounds === heard[i - 1])).toBe(false);
    for (const { until, peak } of trips.flat()) {
      expect(until).toBeLessThan(1.1);
      expect(peak).toBeLessThanOrEqual(0.3);
    }
  });
});
