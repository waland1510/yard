import type { Painter } from './street-atlas';
import type { WARDROBES } from './street-cast';

export interface SetDress {
  /** Everybody dressed while the set is built comes from this wardrobe. */
  wardrobe?: keyof typeof WARDROBES;
  /** Painted in place of the atlas cell of that name, at the size of the original. */
  signs?: Readonly<Record<string, Painter>>;
}

const LONDON: SetDress = {};
let worn = LONDON;

export const setDress = (): SetDress => worn;

/** Sets are built in one go, so what is worn here reaches all of a set and nothing else. */
export function dressedIn<T>(dress: SetDress, build: () => T): T {
  const before = worn;
  worn = dress;
  try {
    return build();
  } finally {
    worn = before;
  }
}
