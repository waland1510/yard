import type { RoleType } from '@yard/shared-utils';
import { create } from 'zustand';
import type { ThemeName } from '../core/theme-registry';
import {
  isEarned,
  type Look,
  lookFor,
  onlyEarned,
  type Progress,
  progressFrom,
  putOn,
  readWardrobe,
  STANDARD_WARDROBE,
  type Wardrobe,
  type WardrobeItem,
} from '../core/wardrobe';
import { useCareerStore } from './career-store';
import { useMedalStore } from './medal-store';
import { seasonsWon, useSeasonStore } from './season-store';

const STORAGE_KEY = 'yard-wardrobe';

interface WardrobeStore {
  worn: Wardrobe;
  /** The wardrobe draws its own 3D picture, so the title screen lets go of its one meanwhile. */
  browsing: boolean;
  /** Puts something on. Does nothing while it is still to be earned. */
  wear: (item: WardrobeItem) => void;
  setBrowsing: (browsing: boolean) => void;
}

export const progressSoFar = (): Progress =>
  progressFrom(useCareerStore.getState().games, useMedalStore.getState().won, seasonsWon(useSeasonStore.getState()));

function load(otherwise: Wardrobe): Wardrobe {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? otherwise : onlyEarned(readWardrobe(JSON.parse(saved)), progressSoFar());
  } catch {
    return otherwise;
  }
}

export const useWardrobeStore = create<WardrobeStore>((set, get) => ({
  worn: load(STANDARD_WARDROBE),
  browsing: false,

  wear(item) {
    if (!isEarned(item, progressSoFar())) return;
    // Read afresh: another tab may have changed something else since this one opened.
    const worn = putOn(item, load(get().worn));
    set({ worn });
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(worn));
    } catch {
      // Private browsing: he still changes, it just isn't remembered.
    }
  },

  setBrowsing: (browsing) => set({ browsing }),
}));

export function currentLook(viewer: RoleType | null, theme: ThemeName): Look {
  return lookFor(viewer, useWardrobeStore.getState().worn, theme);
}
