import { create } from 'zustand';
import { automatedSeats, type Remark, remarkAfter } from '../core/radio-banter';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from './game-state-store';
import { useRunnerStore } from './runner-store';

interface RadioStore {
  /** The remark waiting for a quiet moment, or being heard now. */
  remark: Remark | null;
  heardAt: number;
  finish: (id: number) => void;
  /** Listen in on the game until the returned function is called. */
  follow: () => () => void;
}

export const useRadioStore = create<RadioStore>((set, get) => ({
  remark: null,
  heardAt: 0,

  finish: (id) => {
    if (get().remark?.id === id) set({ remark: null });
  },

  follow: () => {
    // Other devices keep calling a seat an AI's after somebody takes it, and a person whose
    // connection drops is still a person, so everyone ever seen in a seat is remembered.
    const humans = new Set<string>(useGameStateStore.getState().occupiedRoles);
    const stop = useGameStateStore.subscribe((state, previous) => {
      const { channel, moves, players, status, theme, occupiedRoles } = state;
      if (channel !== previous.channel) humans.clear();
      for (const role of occupiedRoles) humans.add(role);
      if (channel !== previous.channel || status !== 'active') {
        if (get().remark) set({ remark: null });
        return;
      }
      if (moves.length !== previous.moves.length + 1) return;
      const automated = automatedSeats(players, { channel, viewer: useRunnerStore.getState().myRole, humans });
      const remark = remarkAfter(moves, { name: channel, theme: getTheme(theme), players, automated });
      if (remark) set({ remark, heardAt: Date.now() });
    });
    return () => {
      stop();
      set({ remark: null });
    };
  },
}));
