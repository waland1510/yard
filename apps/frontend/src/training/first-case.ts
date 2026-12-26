import { BUCKINGHAM_PALACE, neighborsOf, WESTMINSTER } from '../core/map-data';

export const ROOKIE = 'detective1';
export const CHASE = { from: 101, to: 83 };
export const SIGHTING = WESTMINSTER;
export const ARREST = BUCKINGHAM_PALACE;
export const SQUAD = [
  { from: 140, to: 126, role: 'detective2' },
  { from: 116, to: 127, role: 'detective3' },
] as const;

// A fourth officer was already guarding this road when the cab left Westminster.
export const GUARDED = 114;
export const TRAIL = neighborsOf(SIGHTING, 'taxi').filter((node) => node !== GUARDED);

export type Scene = 'chase' | 'departing' | 'clue' | 'searching' | 'arrest' | 'caught' | 'closed';
export const CHAPTER = {
  chase: 1,
  departing: 1,
  clue: 2,
  searching: 2,
  arrest: 3,
  caught: 3,
  closed: 3,
} as const;

export function remaining(checked: number) {
  return TRAIL.filter((node) => !SQUAD.slice(0, checked).some((officer) => officer.to === node));
}
