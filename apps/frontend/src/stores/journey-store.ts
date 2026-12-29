import type { RoleType } from '@yard/shared-utils';
import { create } from 'zustand';
import { type JourneyLine, journeyLine, type Trip } from '../core/journey-lines';
import type { JourneyPhase } from '../core/journey-timing';
import { nodeDisplayName } from '../core/map-data';
import { useGameStateStore } from './game-state-store';

export interface Journey extends Trip {
  id: number;
  controller: AbortController;
  line: JourneyLine;
  place: string;
  onFoot: boolean;
}

interface JourneyStore {
  /** The trip this player is on. Nobody else's is ever put here. */
  journey: Journey | null;
  phase: JourneyPhase;
  board: (
    trip: { ride: Trip['ride']; role: RoleType; destination: number; secret: boolean; onFoot?: boolean },
    controller?: AbortController
  ) => void;
  setPhase: (phase: JourneyPhase) => void;
  finish: () => void;
}

let trips = 0;

export const useJourneyStore = create<JourneyStore>((set) => ({
  journey: null,
  phase: 'boarding',

  board: ({ ride, role, destination, secret, onFoot = false }, controller = new AbortController()) => {
    const { theme, channel, moves } = useGameStateStore.getState();
    const trip: Trip = { ride, theme, role, destination, hushed: secret && ride !== 'river' };
    trips += 1;
    set({
      phase: 'boarding',
      journey: {
        ...trip,
        id: trips,
        controller,
        onFoot,
        line: journeyLine(trip, channel, moves),
        place: nodeDisplayName(destination, trip.theme),
      },
    });
  },
  setPhase: (phase) => set({ phase }),
  finish: () => set({ journey: null }),
}));

export const selectTravelling = (s: JourneyStore): boolean => s.journey !== null;
export const selectOnFoot = (s: JourneyStore): boolean => s.journey?.onFoot ?? false;
