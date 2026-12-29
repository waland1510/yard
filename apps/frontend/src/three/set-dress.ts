import type { Steps } from './in-turns';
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

/** Put on anew for every step, or what is built in the pauses would wear it too. */
export function* dressInTurns<T>(dress: SetDress, steps: Steps<T>): Steps<T> {
  for (;;) {
    const before = worn;
    worn = dress;
    let step: IteratorResult<void, T>;
    try {
      step = steps.next();
    } finally {
      worn = before;
    }
    if (step.done) return step.value;
    yield;
  }
}
