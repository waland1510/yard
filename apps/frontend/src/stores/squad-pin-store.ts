import type { SquadPin } from '@yard/shared-utils';
import { create } from 'zustand';

interface SquadPinStore {
  channel: string | null;
  /** Null until the server shares them, which it only does with detectives. */
  pins: readonly SquadPin[] | null;
  /** The next tap on the map drops a pin instead of moving. */
  placing: boolean;
  enter: (channel: string) => void;
  share: (pins: readonly SquadPin[]) => void;
  setPlacing: (placing: boolean) => void;
}

export const useSquadPinStore = create<SquadPinStore>((set, get) => ({
  channel: null,
  pins: null,
  placing: false,

  enter: (channel) => {
    if (get().channel !== channel) set({ channel, pins: null, placing: false });
  },
  share: (pins) => set({ pins }),
  setPlacing: (placing) => set({ placing }),
}));
