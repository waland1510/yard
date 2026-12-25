import type { Bed } from './sound-scene';

export const WIND: Bed = { cutoff: 300, level: 0.9, swell: [0.5, 13] };
export const DRAUGHT: Bed = { cutoff: 520, level: 0.4, swell: [0.6, 9] };
export const EMBERS: Bed = { cutoff: 210, level: 1.1, swell: [0.3, 5] };
export const WATER: Bed = { cutoff: 640, level: 0.75, swell: [0.5, 4.2] };
export const LAKE: Bed = { cutoff: 380, level: 0.7, swell: [0.6, 6.5] };
export const SURF: Bed = { cutoff: 760, level: 0.85, swell: [0.8, 7.5] };
export const CROWD: Bed = { cutoff: 520, level: 0.7, swell: [0.45, 5.6] };
export const SIMMER: Bed = { cutoff: 1300, level: 0.32, swell: [0.35, 3.1] };
export const BREEZE: Bed = { cutoff: 1500, level: 0.2, swell: [0.5, 8] };
