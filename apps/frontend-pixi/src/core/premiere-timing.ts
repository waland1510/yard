// Both the audio and the renderer use the page clock. Entering street view,
// resuming audio, or returning from a ride can start them at different times.
const EXPOSURES_MS = [0, 640, 1590, 2110, 2920, 4040];
const PERIOD_MS = 5000;

export function premiereTiming(now: number) {
  const elapsed = Math.max(0, now);
  const offset = elapsed % PERIOD_MS;
  let index = 0;
  while (index + 1 < EXPOSURES_MS.length && offset >= EXPOSURES_MS[index + 1]) index++;
  return {
    shot: Math.floor(elapsed / PERIOD_MS) * EXPOSURES_MS.length + index,
    age: offset - EXPOSURES_MS[index],
    next: (EXPOSURES_MS[index + 1] ?? PERIOD_MS) - offset,
  };
}
