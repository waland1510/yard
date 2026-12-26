import { create } from 'zustand';
import { type CloseCall, type Danger, readCloseCall, readDanger } from '../core/manhunt';
import { getTheme } from '../core/theme-registry';
import { selectRules, useGameStateStore } from './game-state-store';
import { type RunnerStore, useRunnerStore } from './runner-store';

interface ManhuntStore {
  /** The nearest detective, once one is near. Only ever set on Mr. X's own screen. */
  danger: Danger | null;
  /** Counts every time a detective gets nearer than before. */
  alarms: number;
  closeCall: CloseCall | null;
  settle: () => void;
  /** Watch the game until the returned function is called. */
  follow: () => () => void;
}

/** The detectives must never learn where he is from what this screen shows. */
export function selectHunted({ myRole, viewingAs }: RunnerStore): boolean {
  return myRole === 'culprit' && (viewingAs ?? myRole) === 'culprit';
}

export const useManhuntStore = create<ManhuntStore>((set, get) => ({
  danger: null,
  alarms: 0,
  closeCall: null,

  settle: () => set({ closeCall: null }),

  follow: () => {
    let lastCallRound = 0;
    const look = () => {
      const { players, status } = useGameStateStore.getState();
      if (!selectHunted(useRunnerStore.getState()) || status !== 'active') {
        if (get().danger || get().closeCall || get().alarms) set({ danger: null, closeCall: null, alarms: 0 });
        return;
      }
      const danger = readDanger(players);
      const before = get().danger;
      if (danger?.stops === before?.stops && danger?.node === before?.node) return;
      const nearer = danger !== null && danger.stops < (before?.stops ?? Number.POSITIVE_INFINITY);
      set({ danger, alarms: get().alarms + (nearer ? 1 : 0) });
    };
    const offGame = useGameStateStore.subscribe((state, previous) => {
      if (state.channel !== previous.channel || state.status !== 'active') {
        lastCallRound = 0;
        set({ danger: null, alarms: 0, closeCall: null });
      } else if (
        state.moves.length === previous.moves.length + 1 &&
        selectHunted(useRunnerStore.getState()) &&
        !useRunnerStore.getState().revealing
      ) {
        // The log grows before the piece moves, so `previous` is always the board before this move.
        const closeCall = readCloseCall(previous.players, state.moves, getTheme(state.theme), selectRules(state));
        if (closeCall && closeCall.round !== lastCallRound) {
          lastCallRound = closeCall.round;
          set({ closeCall });
        }
      }
      look();
    });
    const offRunner = useRunnerStore.subscribe(look);
    look();
    return () => {
      offGame();
      offRunner();
      set({ danger: null, alarms: 0, closeCall: null });
    };
  },
}));
