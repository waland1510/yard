import type { RoleType, SquadPin } from '@yard/shared-utils';
import { pinLine } from '../core/move-feed';
import { notifications } from '../core/notification-service';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';

/** Takes in the squad's pins, and says so when a teammate has just placed one. */
export function hearPins(pins: readonly SquadPin[], pinnedBy?: RoleType): void {
  useSquadPinStore.getState().share(pins);
  const pin = pins.find(({ role }) => role === pinnedBy);
  if (!pin || pin.role === useRunnerStore.getState().myRole) return;
  const { players, theme } = useGameStateStore.getState();
  notifications.push('info', `📌 ${pinLine(pin, players, getTheme(theme))}`);
}
