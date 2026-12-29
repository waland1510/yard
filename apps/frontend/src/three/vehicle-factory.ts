import type { VehicleStyleId } from '../core/wardrobe';
import type { QualityTier } from './post-processing';
import { VEHICLE_TAILORS } from './vehicle-styles';
import {
  createBus,
  createFerry,
  createTaxi,
  createUnderground,
  type VehicleHandle,
  type VehicleKind,
} from './vehicles';
import { type VehicleSet, worldVehicles } from './world-vehicles';

const LONDON: VehicleSet = {
  taxi: (node, fine) => createTaxi(node, {}, fine),
  bus: (node, fine) => createBus(node, {}, fine),
  underground: (node, fine) => createUnderground(node, {}, fine),
  river: (node, fine) => createFerry(node, {}, fine),
};

/** The street vehicle for a transport in the given theme's world. Only London's own come in other styles. */
export function createVehicle(
  kind: VehicleKind,
  targetNodeId: number,
  themeId: string,
  style: VehicleStyleId = 'standard',
  quality: QualityTier = 'high'
): VehicleHandle {
  const make = worldVehicles.get(themeId)?.[kind] ?? VEHICLE_TAILORS[kind][style] ?? LONDON[kind];
  return make(targetNodeId, quality === 'high');
}
