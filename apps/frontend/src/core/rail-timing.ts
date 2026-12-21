// The page clock lets a newly unmuted station join a train already in motion.
// The two platforms alternate, with five seconds to brake and ten at rest.
export const ARRIVAL_INTERVAL = 10;
export const BRAKE_SECONDS = ARRIVAL_INTERVAL / 2;

export function platformPhase(seconds: number, platform: 0 | 1) {
  return (seconds + platform * ARRIVAL_INTERVAL) % (ARRIVAL_INTERVAL * 2);
}

export function platformDistance(phase: number) {
  const away = Math.max(0, Math.abs(phase - ARRIVAL_INTERVAL) - BRAKE_SECONDS);
  return 27 * (away / BRAKE_SECONDS) ** 2;
}
