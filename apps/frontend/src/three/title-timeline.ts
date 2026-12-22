import type { TitleSound } from '../core/title-score';

export interface TitleCue {
  /** Metres along the road, measured from the middle of the shot; the bus heads left and the cab right. */
  bus: number;
  cab: number;
  /** 0 shut, 1 wide open. */
  door: number;
  /** How far he is along his walk to the cab, 0 to 1. Null while he is out of sight. */
  walk: number | null;
  /** 0 facing the cab, 1 facing the camera. */
  look: number;
  /** 0 on the road, 1 inside the cab. */
  board: number;
}

export const TITLE_SECONDS = 27;
/** The moment he looks at you: the one frame to show when nothing may move. */
export const TITLE_STILL = 9.6;
export const WALK_SECONDS = 3.6;

const BUS_START = 0.6;
const BUS_FROM = 44;
const BUS_SPEED = 15;
/** The bus fills the frame, so he can appear behind it unseen. */
const ENTRANCE = BUS_START + BUS_FROM / BUS_SPEED;
const WALK_AT = ENTRANCE + 0.4;
const LOOK_AT = WALK_AT + WALK_SECONDS;
const BOARD_AT = LOOK_AT + 3.1;
const DOOR_SHUTS_AT = BOARD_AT + 1.5;
const LEAVE_AT = DOOR_SHUTS_AT + 1.1;
const NEXT_CAB_AT = 19.5;
const NEXT_CAB_SECONDS = 5;
const NEXT_CAB_FROM = -46;
const DOOR_OPENS_AT = 25.2;

const FOOTSTEP_SECONDS = 0.45;
const SOUNDS: readonly (readonly [number, TitleSound])[] = [
  [ENTRANCE - 1.5, 'bus'],
  ...Array.from(
    { length: Math.floor(WALK_SECONDS / FOOTSTEP_SECONDS) },
    (_, i) => [WALK_AT + (i + 0.5) * FOOTSTEP_SECONDS, 'step'] as const
  ),
  [LOOK_AT + 0.8, 'hat'],
  [DOOR_SHUTS_AT + 0.3, 'door'],
  [LEAVE_AT, 'cab-leaves'],
  [LEAVE_AT + 2.6, 'bell'],
  [LEAVE_AT + 5.8, 'bell'],
  [NEXT_CAB_AT + 0.8, 'cab-arrives'],
];

/** What should be heard as the clock moves from one moment to a slightly later one. */
export function titleSounds(from: number, to: number): TitleSound[] {
  const a = from % TITLE_SECONDS;
  const b = a + (to - from);
  return SOUNDS.filter(([at]) => (at > a && at <= b) || (at + TITLE_SECONDS > a && at + TITLE_SECONDS <= b)).map(
    ([, sound]) => sound
  );
}

function ramp(t: number, from: number, seconds: number): number {
  const x = Math.min(1, Math.max(0, (t - from) / seconds));
  return x * x * (3 - 2 * x);
}

export function titleCue(seconds: number): TitleCue {
  const t = ((seconds % TITLE_SECONDS) + TITLE_SECONDS) % TITLE_SECONDS;
  const board = ramp(t, BOARD_AT, 1.3);
  const arriving = t >= NEXT_CAB_AT;
  const braking = 1 - Math.min(1, (t - NEXT_CAB_AT) / NEXT_CAB_SECONDS);
  const pulledAway = Math.max(0, t - LEAVE_AT);
  return {
    bus: BUS_FROM - Math.max(0, t - BUS_START) * BUS_SPEED,
    cab: arriving ? NEXT_CAB_FROM * braking * braking : 1.9 * pulledAway * pulledAway,
    door: arriving ? ramp(t, DOOR_OPENS_AT, 0.9) : 1 - ramp(t, DOOR_SHUTS_AT, 0.35),
    walk: t < ENTRANCE || board === 1 ? null : Math.min(1, Math.max(0, (t - WALK_AT) / WALK_SECONDS)),
    look: ramp(t, LOOK_AT, 0.7) - ramp(t, BOARD_AT - 0.6, 0.6),
    board,
  };
}
