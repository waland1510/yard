import type { VehicleStyleId } from '../core/wardrobe';
import { createConvertible, createDreamCamper, createDreamSlide, createPinkYacht } from './barbie-vehicles';
import { VEHICLE_TAILORS } from './vehicle-styles';
import {
  createBus,
  createFerry,
  createTaxi,
  createUnderground,
  type VehicleHandle,
  type VehicleKind,
} from './vehicles';
import { createApparitionPoint, createFlooFireplace, createKnightBus, createPortkey } from './wizarding-vehicles';

type VehicleSet = Record<VehicleKind, (targetNodeId: number) => VehicleHandle>;

const LONDON: VehicleSet = {
  taxi: createTaxi,
  bus: createBus,
  underground: createUnderground,
  river: createFerry,
};

const VEHICLE_SETS: Record<string, VehicleSet> = {
  classic: LONDON,
  'harry-potter': {
    taxi: createApparitionPoint,
    bus: createKnightBus,
    underground: createFlooFireplace,
    river: createPortkey,
  },
  barbie: {
    taxi: createConvertible,
    bus: createDreamCamper,
    underground: createDreamSlide,
    river: createPinkYacht,
  },
};

/** The street vehicle for a transport in the given theme's world. Only London's own come in other styles. */
export function createVehicle(
  kind: VehicleKind,
  targetNodeId: number,
  themeId: string,
  style: VehicleStyleId = 'standard'
): VehicleHandle {
  const set = VEHICLE_SETS[themeId] ?? LONDON;
  const make = (set === LONDON && VEHICLE_TAILORS[kind][style]) || set[kind];
  return make(targetNodeId);
}
