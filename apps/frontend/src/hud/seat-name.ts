import type { RoleType } from '@yard/shared-utils';
import { characterFor, getTheme } from '../core/theme-registry';

/** Mr. X, or the detective's number: what a seat is called whatever world the game is set in. */
export const seatName = (role: RoleType): string => characterFor(getTheme('classic'), role).name;
