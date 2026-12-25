import type { VehicleStyleId } from '../core/wardrobe';
import { createConvertible, createDreamCamper, createPinkYacht } from './barbie-vehicles';
import { createDreamSlide } from './dream-slide';
import { createMarigold } from './panem-boat';
import { createSunwheel } from './panem-chariot';
import { createSkimmer } from './panem-hovercraft';
import { createCometStation } from './panem-station';
import type { QualityTier } from './post-processing';
import { createCityBike, createIslandFerry, createStreetcar, createSubway } from './toronto-vehicles';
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

type VehicleSet = Record<VehicleKind, (targetNodeId: number, fine: boolean) => VehicleHandle>;

const LONDON: VehicleSet = {
  taxi: (node, fine) => createTaxi(node, {}, fine),
  bus: (node, fine) => createBus(node, {}, fine),
  underground: (node, fine) => createUnderground(node, {}, fine),
  river: (node, fine) => createFerry(node, {}, fine),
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
  'hunger-games': {
    taxi: createSunwheel,
    bus: createSkimmer,
    underground: createCometStation,
    river: createMarigold,
  },
  toronto: {
    taxi: createCityBike,
    bus: createStreetcar,
    underground: createSubway,
    river: createIslandFerry,
  },
};

/** The street vehicle for a transport in the given theme's world. Only London's own come in other styles. */
export function createVehicle(
  kind: VehicleKind,
  targetNodeId: number,
  themeId: string,
  style: VehicleStyleId = 'standard',
  quality: QualityTier = 'high'
): VehicleHandle {
  const set = VEHICLE_SETS[themeId] ?? LONDON;
  const make = (set === LONDON && VEHICLE_TAILORS[kind][style]) || set[kind];
  return make(targetNodeId, quality === 'high');
}
