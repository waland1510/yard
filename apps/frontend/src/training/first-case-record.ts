import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';

const STORAGE_KEY = 'yard-first-case';
const CLOSED = 'closed';

export function hasClosedFirstCase(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === CLOSED;
  } catch {
    return false;
  }
}

export function closeFirstCase(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, CLOSED);
  } catch {
    // Private browsing: the case still plays, it just isn't remembered.
  }
}

/** Nobody has finished the training or taken a seat in a game on this device. */
export function isNewcomer(): boolean {
  return (
    !hasClosedFirstCase() &&
    useRunnerStore.getState().lastUsername === '' &&
    useCareerStore.getState().games.length === 0
  );
}
