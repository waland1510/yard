/** `journey-score` repeats it, in seconds from the start. */
export const STAMP = 0.6;
export const LEAVE = 1.3;
const AIR = 1.17;
const DOWN = 0.18;
export const STRIDE = AIR + DOWN;

export interface Step {
  done: number;
  down: number;
  air: number;
}

export function gait(clock: number): Step {
  const since = Math.max(0, clock - STAMP + DOWN);
  const done = Math.floor(since / STRIDE);
  const within = since - done * STRIDE;
  return { done, down: Math.min(1, within / DOWN), air: Math.max(0, (within - DOWN) / AIR) };
}

export const landing = (nth: number) => STAMP - DOWN + nth * STRIDE;

export function arc(air: number): number {
  const eased = air - 0.035 * Math.sin(2 * Math.PI * air);
  return 1 - Math.abs(2 * eased - 1) ** 2.3;
}

export const bend = (down: number) => Math.sin(Math.PI * down ** 0.75);

export const lift = (air: number) => (arc(Math.min(1, air + 0.01)) - arc(Math.max(0, air - 0.01))) / 0.02;
