import type { RoleType } from './shared-utils';

/** A detective's guess at where Mr. X is. The squad shares them; he is never told. */
export interface SquadPin {
  role: RoleType;
  node: number;
}

/** One pin each: a new one moves it, and null takes it down. */
export function placePin(pins: readonly SquadPin[], role: RoleType, node: number | null): SquadPin[] {
  const others = pins.filter((pin) => pin.role !== role);
  return node === null ? others : [...others, { role, node }];
}
