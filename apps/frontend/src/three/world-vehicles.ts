import { arrivals } from '../core/arrivals';
import type { VehicleHandle, VehicleKind } from './vehicle-kit';

export type VehicleSet = Record<VehicleKind, (targetNodeId: number, fine: boolean) => VehicleHandle>;

async function wizarding(): Promise<VehicleSet> {
  const { createApparitionPoint, createFlooFireplace, createKnightBus, createPortkey } = await import(
    './wizarding-vehicles'
  );
  return {
    taxi: createApparitionPoint,
    bus: createKnightBus,
    underground: createFlooFireplace,
    river: createPortkey,
  };
}

async function dream(): Promise<VehicleSet> {
  const [{ createConvertible, createDreamCamper, createPinkYacht }, { createDreamSlide }] = await Promise.all([
    import('./barbie-vehicles'),
    import('./dream-slide'),
  ]);
  return { taxi: createConvertible, bus: createDreamCamper, underground: createDreamSlide, river: createPinkYacht };
}

async function capitol(): Promise<VehicleSet> {
  const [{ createSunwheel }, { createSkimmer }, { createCometStation }, { createMarigold }] = await Promise.all([
    import('./panem-chariot'),
    import('./panem-hovercraft'),
    import('./panem-station'),
    import('./panem-boat'),
  ]);
  return { taxi: createSunwheel, bus: createSkimmer, underground: createCometStation, river: createMarigold };
}

async function toronto(): Promise<VehicleSet> {
  const { createCityBike, createIslandFerry, createStreetcar, createSubway } = await import('./toronto-vehicles');
  return { taxi: createCityBike, bus: createStreetcar, underground: createSubway, river: createIslandFerry };
}

export const worldVehicles = arrivals<VehicleSet>(
  { 'harry-potter': wizarding, barbie: dream, 'hunger-games': capitol, toronto },
  "Vehicles: London's stand in for"
);
