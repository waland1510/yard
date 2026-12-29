import { useSyncExternalStore } from 'react';
import { detectDeviceProfile, isTouchPrimary } from '../core/device-surface';

const NARROW_QUERY = '(max-width: 600px)';

function subscribeNarrow(onChange: () => void): () => void {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function isNarrowViewport(): boolean {
  return window.matchMedia(NARROW_QUERY).matches;
}

/** destination-list.css puts the list of moves on top of the map up to this width. */
const LIST_COVERS_MAP = '(max-width: 1320px)';

export const listCoversMap = (): boolean => window.matchMedia(LIST_COVERS_MAP).matches;

/** True at phone widths, where fixed HUD clusters have to stack instead of sharing a row. */
export function useNarrowViewport(): boolean {
  return useSyncExternalStore(subscribeNarrow, isNarrowViewport, () => false);
}

export function useTouchPrimary(): boolean {
  return isTouchPrimary(detectDeviceProfile());
}
