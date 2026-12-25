import { useShallow } from 'zustand/react/shallow';
import { personNamed, type TypedNames, typedNames } from '../core/cast';
import type { BlockedStops } from '../core/move-validator';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';

/** What people typed, by seat. Stays the same object while players only move about. */
export const useTypedNames = (): TypedNames => useGameStateStore(useShallow((s) => typedNames(s.players)));

/** What the detectives in the way go by. Stays the same object while anybody else changes their name. */
export const useGuardNames = (blocked: BlockedStops): TypedNames =>
  useGameStateStore(
    useShallow((s) => {
      const names = typedNames(s.players);
      const theme = getTheme(s.theme);
      return Object.fromEntries([...blocked.values()].map((role) => [role, personNamed(role, names, theme).name]));
    })
  );
