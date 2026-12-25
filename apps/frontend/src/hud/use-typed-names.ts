import { useShallow } from 'zustand/react/shallow';
import { type TypedNames, typedNames } from '../core/cast';
import { useGameStateStore } from '../stores/game-state-store';

/** What people typed, by seat. Stays the same object while players only move about. */
export const useTypedNames = (): TypedNames => useGameStateStore(useShallow((s) => typedNames(s.players)));
