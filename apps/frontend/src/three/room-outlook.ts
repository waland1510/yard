import type * as THREE from 'three';
import type { Guest } from './room-guests';
import type { RoomKind } from './room-picture';
import type { Stock } from './stock-art';

export interface BayWindow {
  /** The same object for every window of one bay, or each gets a room of its own. */
  room: object;
  x: number;
  back: number;
  yaw: number;
}

export interface Outlook {
  kind: RoomKind;
  /** `sill` is above the room's own floor; the window must fit inside `across` by `up`. */
  room: readonly [across: number, up: number, depth: number, sill: number];
  panes: readonly [across: number, up: number];
  light: number;
  warmth?: number;
  drapes: number;
  bars?: { colour: THREE.Color; width: number };
  guest?: Guest;
  stock?: Stock;
  bay?: BayWindow;
}
