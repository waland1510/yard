// `platformPhase` needs seconds since the visit began: the station's sound counts from there too.
export const ARRIVAL_INTERVAL = 10;
export const BRAKE_SECONDS = ARRIVAL_INTERVAL / 2;

export function platformPhase(seconds: number, platform: 0 | 1) {
  return (seconds + platform * ARRIVAL_INTERVAL) % (ARRIVAL_INTERVAL * 2);
}

export function platformDistance(phase: number) {
  const away = Math.max(0, Math.abs(phase - ARRIVAL_INTERVAL) - BRAKE_SECONDS);
  return 27 * (away / BRAKE_SECONDS) ** 2;
}
