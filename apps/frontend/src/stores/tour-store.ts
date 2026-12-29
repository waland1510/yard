import { create } from 'zustand';
import { legAt, stepAfter, TOUR_LEGS, type TourLeg, type TourStep } from '../core/tour-walk';

interface TourStore {
  /** Null while nobody is being shown around, which includes a visitor who has left the guide. */
  step: TourStep | null;
  start: () => void;
  /** Ends this step, unless something else has already ended it. */
  finish: (step: TourStep) => void;
  arrive: (node: number) => void;
  leave: () => void;
}

export const useTourStore = create<TourStore>((set, get) => ({
  step: null,

  start: () => set({ step: 'look' }),
  finish: (step) => {
    if (get().step === step) set({ step: stepAfter(step) });
  },
  arrive: (node) => {
    const leg = selectLeg(get());
    if (leg?.to === node) set({ step: TOUR_LEGS.find(({ from }) => from === node)?.ride ?? 'map' });
  },
  leave: () => set({ step: null }),
}));

export const selectLeg = ({ step }: Pick<TourStore, 'step'>): TourLeg | null => legAt(step);
