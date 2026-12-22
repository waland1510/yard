import type { FoundCard } from '@yard/shared-utils';
import { create } from 'zustand';

interface CallingCardStore {
  channel: string | null;
  /** Null until the server has dealt; only Mr. X is ever told. */
  left: number | null;
  /** The line Mr. X will leave behind on his next move. */
  armed: string | null;
  /** Cards waiting to be shown, oldest first. */
  found: readonly FoundCard[];
  enter: (channel: string) => void;
  deal: (left: number) => void;
  arm: (line: string | null) => void;
  /** The armed card has gone out with a move. */
  played: () => void;
  discover: (card: FoundCard) => void;
  dismiss: () => void;
}

export const useCallingCardStore = create<CallingCardStore>((set, get) => ({
  channel: null,
  left: null,
  armed: null,
  found: [],

  enter: (channel) => {
    if (get().channel !== channel) set({ channel, left: null, armed: null, found: [] });
  },
  deal: (left) => set({ left }),
  arm: (line) => set({ armed: line }),
  played: () => set(({ left, armed }) => (armed && left ? { armed: null, left: left - 1 } : { armed: null })),
  discover: (card) => set(({ found }) => ({ found: [...found, card] })),
  dismiss: () => set(({ found }) => ({ found: found.slice(1) })),
}));
