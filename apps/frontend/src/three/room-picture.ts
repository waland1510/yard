import type { Ctx } from './street-atlas';

export type RoomKind = 'home' | 'office' | 'shop';

export interface Picture {
  wide: number;
  tall: number;
  scale: number;
  draw: (ctx: Ctx) => void;
}
