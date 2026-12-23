import type { TransportKind } from './map-data';

export type JourneyMode = 'cinematic' | 'quick' | 'instant';
export type JourneyPhase = 'boarding' | 'riding' | 'arriving' | 'alighting';

export interface JourneyTiming {
  approachMs: number;
  rideMs: number;
  arriveMs: number;
}

/** The dark moment in which one street is swapped for the next. */
export const DARK_MS = 120;
export const ALIGHT_MS = 700;
export const CAPTION_LEAD_MS = 250;

export const JOURNEY_TIMING: Record<TransportKind, JourneyTiming> = {
  taxi: { approachMs: 550, rideMs: 1500, arriveMs: 1500 },
  bus: { approachMs: 650, rideMs: 1800, arriveMs: 1500 },
  underground: { approachMs: 500, rideMs: 2500, arriveMs: 900 },
  river: { approachMs: 600, rideMs: 2000, arriveMs: 1500 },
};

/** When the train doors have shut and the view turns to the window, as a share of the ride. */
export const DOORS_SHUT = 0.34;

export function journeyMs(ride: TransportKind): number {
  const { approachMs, rideMs, arriveMs } = JOURNEY_TIMING[ride];
  return approachMs + rideMs + DARK_MS + arriveMs + ALIGHT_MS;
}
