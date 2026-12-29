import { THEME_NAMES } from '../core/theme-registry';
import { worldVehicles } from '../three/world-vehicles';

/** For `beforeAll`: until a world's vehicles are there, London's silently stand in for them. */
export const everyVehicle = () => Promise.all(THEME_NAMES.map(worldVehicles.load));
