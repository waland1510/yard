import type { GameState, MoveType } from '@yard/shared-utils';
import { finishedState, type RecordedGame } from './case-review-demo';
import { BUCKINGHAM_PALACE, OXFORD_CIRCUS, PICCADILLY_CIRCUS, WESTMINSTER } from './map-data';

export const TOUR_CHANNEL = 'mock-tour';
export const VISITOR = 'detective1';

export type TourRide = Extract<MoveType, 'taxi' | 'bus' | 'underground'>;
export type TourStep = 'look' | 'walk' | TourRide | 'map' | 'lamps' | 'end';

export interface TourLeg {
  from: number;
  ride: TourRide;
  to: number;
}

export const TOUR_LEGS: readonly TourLeg[] = [
  { from: WESTMINSTER, ride: 'taxi', to: BUCKINGHAM_PALACE },
  { from: BUCKINGHAM_PALACE, ride: 'bus', to: OXFORD_CIRCUS },
  { from: OXFORD_CIRCUS, ride: 'underground', to: PICCADILLY_CIRCUS },
];

export const TOUR_STEPS: readonly TourStep[] = ['look', 'walk', 'taxi', 'bus', 'underground', 'map', 'lamps', 'end'];

/** Whoever knows how to walk may get into the taxi without being told to. */
export const legAt = (step: TourStep | null): TourLeg | null =>
  TOUR_LEGS.find(({ ride }) => ride === (step === 'look' || step === 'walk' ? 'taxi' : step)) ?? null;

export const stepAfter = (step: TourStep): TourStep => TOUR_STEPS[TOUR_STEPS.indexOf(step) + 1] ?? 'end';

export const isOnLeg = ({ ride, to }: TourLeg, vehicle: { kind: string; targetNodeId: number }): boolean =>
  vehicle.kind === ride && vehicle.targetNodeId === to;

/** Mr. X was sighted at Baker Street two moves ago, and nobody stands in the way of the walk. */
export const CHASE_SO_FAR: RecordedGame = {
  length: 'full',
  starts: [24, 126, 69, 12, 161, 66],
  log: `
0t38 1t114 2t86 3t3 4t160 5t65
0t24 1t115 2b116 3t4 4t159 5b67
0t13 1t126 2t128 3t3 4b161 5u79
0b52 1t115 2t129 3t12 4b107 5t63
0t69`,
};

export const tourState = (visitor: string): GameState => ({
  ...finishedState({ ...CHASE_SO_FAR, squad: [visitor] }, TOUR_CHANNEL),
  status: 'active',
});
