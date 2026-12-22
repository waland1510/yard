import type { Ctx, StreetAtlas } from './street-atlas';
import type { House } from './street-houses';
import type { StreetKit } from './street-kit';

export type Rng = () => number;

export interface Dressing {
  house: (rng: Rng) => House;
  corner: (rng: Rng, turn: number) => { house: House; face: (kit: StreetKit, width: number, height: number) => void };
  /** Fills the court where no road leaves. The arm's frame: z runs away from the junction. */
  court: (kit: StreetKit, rng: Rng) => void;
  /** Stands at the kerb: z points at the road. */
  lamp: (kit: StreetKit, near: boolean) => void;
  furniture?: (kit: StreetKit, rng: Rng, spot: number) => void;
  overhead?: (kit: StreetKit, rng: Rng, z: number) => void;
  skyline?: (kit: StreetKit, rng: Rng, arm: number) => void;
}

export interface DistrictLook {
  wall: (ctx: Ctx, size: number) => void;
  road: number;
  paving: number;
  wet?: number;
  night: boolean;
  shine: number;
  lamps: { colour: number; intensity: number; reach: number };
  setback: number;
  dress: (atlas: StreetAtlas, rng: Rng) => Dressing;
}
