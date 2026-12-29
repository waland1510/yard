import type * as THREE from 'three';
import type { JourneyPhase } from '../core/journey-timing';
import type { Footing } from './footing';
import type { Company } from './throng';
import type { VehicleHandle } from './vehicle-kit';
import type { World } from './world';

export interface NextStop {
  back: VehicleHandle | undefined;
  vehicles: readonly VehicleHandle[];
  footing: Footing;
  crowd?: Pick<Company, 'blocks'>;
  /** Also takes away the old vehicle: move the player to `back` first. */
  reveal: () => void;
}

/** A trip must end early, and without an error, when `signal` aborts. */
export interface RideStage {
  world: Pick<World, 'scene' | 'camera' | 'setRoofs' | 'setBackdrop' | 'prepareHidden'> &
    Partial<Pick<World, 'renderer'>>;
  from?: number;
  vehicle: VehicleHandle;
  parked: readonly VehicleHandle[];
  footing: Footing | null;
  crowd?: Pick<Company, 'blocks'>;
  snowing: boolean;
  signal: AbortSignal;
  setPhase: (phase: JourneyPhase) => void;
  walkIn: (carrier: THREE.Object3D, footing: Footing) => void;
  turnBy: (yaw: number, pitch?: number) => void;
  /** Call it once, when nobody can see the street: it takes away all but `vehicle`. */
  changeStreets: () => Promise<NextStop>;
}
