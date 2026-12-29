import { glazed, type Head, windowHead } from './carved-front';
import { bricksOver, type Hole, ledge, reveal, riseOf, within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import type { Outlook, RoomKind } from './room-glass';
import type { Guest } from './room-guests';
import type { BayWindow } from './room-outlook';
import { type Shade, type StreetKit, shade } from './street-kit';
import { BAY } from './window-plan';

export interface Casement {
  panes: readonly [across: number, up: number];
  frame: Shade;
  head: Head | 'bricks' | 'none';
  first?: Head;
  rise?: number;
  kind?: RoomKind;
  drapes?: number;
  guests?: readonly Guest[];
  reveal?: number;
  sill?: boolean;
}

export interface Fitting {
  casement: Casement;
  brick: Shade;
  trim: Shade;
  lit: boolean;
  luck: number;
  room: readonly [across: number, up: number, sill: number];
  bay?: BayWindow & { guest?: Guest };
}

export const JOINERY_REACH = 30;
export const REVEAL = 0.16;
const AT_HOME = 0.45;
const ON_THE_SILL = 0.08;
const HOMEBODIES: readonly Guest[] = ['cat', 'plant'];
const LAMPS: Record<RoomKind, number> = { home: 1.6, office: 1.8, shop: 1 };

export function guestAt(kit: StreetKit, guests: readonly Guest[] | undefined, lit: boolean): Guest | undefined {
  const [chance, choice] = [kit.extra(), kit.extra()];
  const about = lit ? guests : guests?.filter((guest) => HOMEBODIES.includes(guest));
  if (!about?.length || chance > (lit ? AT_HOME : ON_THE_SILL)) return undefined;
  return about[Math.floor(choice * about.length)];
}

function outlookOf(kit: StreetKit, { casement, lit, room, bay }: Fitting): Omit<Outlook, 'bars'> {
  const { kind = 'home', panes, guests } = casement;
  const [across, up, sill] = room;
  const depth = kind === 'home' ? 3.6 : 6;
  return {
    kind,
    room: [across, up, bay ? depth + BAY.deep : depth, sill],
    panes,
    light: lit ? LAMPS[kind] : 0,
    drapes: casement.drapes ?? (kind === 'home' ? 1 : 0),
    guest: bay ? bay.guest : guestAt(kit, guests, lit),
    bay,
  };
}

export function sashes(kit: StreetKit, hole: Hole, fitting: Fitting, back = 0): void {
  const { casement, luck } = fitting;
  glazed(kit, hole, outlookOf(kit, fitting), {
    back,
    frame: casement.frame,
    near: within(kit, JOINERY_REACH),
    luck,
  });
}

/** The wall must have this hole: the window sits behind its face. */
export function fitWindow(kit: StreetKit, hole: Hole, fitting: Fitting): void {
  const { casement, brick, trim } = fitting;
  const { head, sill = true, reveal: back = REVEAL } = casement;
  const near = within(kit, JOINERY_REACH);
  reveal(kit, hole, back, trim);
  sashes(kit, hole, fitting, back);
  if (sill) ledge(kit, trim, [hole.x, hole.y - 0.1, 0], [hole.w + 0.2, 0.1, 0.13]);
  if (head === 'none') return;
  if (head !== 'bricks') {
    windowHead(kit, hole, head, trim);
    return;
  }
  const spring = hole.y + hole.h - riseOf(hole);
  const course = near ? 0.012 : 0.02;
  kit.shape(bricksOver(hole, 0.24), 'trim', brick, [hole.x, spring, course], [1, 1, 1]);
}

export function paintedWindow(kit: StreetKit, picture: UvRect, { x, y, w, h }: Hole, trim?: Shade): void {
  kit.pane(picture, x, y, 0.025, w, h);
  if (trim === undefined) return;
  ledge(kit, trim, [x, y - 0.13, 0], [w + 0.22, 0.13, 0.15]);
  ledge(kit, trim, [x, y + h, 0], [w + 0.18, 0.2, 0.1]);
}

export function bayLedges(kit: StreetKit, trim: Shade, w: number, { y, h }: { y: number; h: number }): void {
  ledge(kit, trim, [0, y - 0.14, 0], [w, 0.14, 0.12]);
  ledge(kit, trim, [0, y + h, 0], [w, 0.2, 0.1]);
}

export function flatWindow(kit: StreetKit, { x, y, w, h }: Hole, fitting: Fitting): void {
  const bars = { colour: shade(fitting.casement.frame), width: 0.035 };
  kit.room({ ...outlookOf(kit, fitting), bars }, [x, y, 0.025], [w, h], fitting.luck);
}
