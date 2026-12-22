import type { RoleType } from '@yard/shared-utils';
import { create } from 'zustand';
import type { ThemeName } from '../core/theme-registry';
import {
  type Look,
  lookFor,
  putOn,
  readWardrobe,
  STANDARD_WARDROBE,
  type Wardrobe,
  type WardrobeItem,
} from '../core/wardrobe';

const STORAGE_KEY = 'yard-wardrobe';

interface WardrobeStore {
  worn: Wardrobe;
  /** The wardrobe draws its own 3D picture, so the title screen rests meanwhile. */
  browsing: boolean;
  wear: (item: WardrobeItem) => void;
  setBrowsing: (browsing: boolean) => void;
}

function load(otherwise: Wardrobe): Wardrobe {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? otherwise : readWardrobe(JSON.parse(saved));
  } catch {
    return otherwise;
  }
}

export const useWardrobeStore = create<WardrobeStore>((set, get) => ({
  worn: load(STANDARD_WARDROBE),
  browsing: false,

  wear(item) {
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
