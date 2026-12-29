import type { Bystander } from './bystanders';
import type { Corner } from './corner-front';
import type { GroundKind } from './ground-surfaces';
import type { House } from './house-plan';
import type { StreetAtlas } from './street-atlas';
import type { WARDROBES } from './street-cast';
import type { StreetKit } from './street-kit';
import type { WallPainter } from './wall-relief';

export type Rng = () => number;

export type Reach = readonly [left: number, right: number];

export interface Dressing {
  house: (rng: Rng, beside?: House) => House;
  corner: (
    rng: Rng,
    turn: number
  ) => {
    house: House;
    front?: Corner;
    face: (kit: StreetKit, width: number, height: number) => void;
  };
  /** Fills the court where no road leaves. The arm's frame: z runs away from the junction. */
  court: (kit: StreetKit, rng: Rng, reach?: Reach) => void;
  /** Where the river starts, in metres along the arm: `basin` in the middle, `quays` at the sides. */
  waterside?: { basin: number; quays: number };
  /** In the arm's frame, as `court`. */
  company?: { wardrobe: keyof typeof WARDROBES; people: readonly Bystander[] };
  /** Stands at the kerb: z points at the road. */
  lamp: (kit: StreetKit, near: boolean) => void;
  /** The lamps are bright by day too, so night puts no flame into them. */
  globes?: boolean;
  furniture?: (kit: StreetKit, rng: Rng, spot: number) => void;
  overhead?: (kit: StreetKit, rng: Rng, z: number) => void;
  skyline?: (kit: StreetKit, rng: Rng, arm: number) => void;
}

export interface DistrictLook {
  wall: WallPainter;
  road: number;
  paving: number;
  roadKind?: GroundKind;
  pavingKind?: GroundKind;
  markings?: 'crossings' | 'none';
  /** London puts an amber globe at each end of a crossing. */
  beacons?: false;
  wet?: number;
  night: boolean;
  shine: number;
  lamps: { colour: number; intensity: number; reach: number };
  setback: number;
  water?: { body: number; silt: number };
  /** Must leave room for the pictures that the season adds, or the atlas throws. */
  sheet?: number;
  dress: (atlas: StreetAtlas, rng: Rng) => Dressing;
}
