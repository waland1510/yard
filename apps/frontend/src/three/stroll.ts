import * as THREE from 'three';
import { BODY_HEIGHT, type Footing, STEP_DOWN } from './footing';
import { Head } from './head';
import type { Company } from './throng';

const TALL = { upright: 1.7, low: 1.05 };
const LOW_BODY = 1.1;
const PACE = { walk: 3, run: 5.6, low: 1.5 };
const PICK_UP = { ground: 9, air: 5 };
const SETTLE = 8;
const STRIDE = 1.5;
const BOB = { up: 0.022, side: 0.012 };
const SURVEY_MS = 4;
const LONGEST_STEP = 0.1;
const JUMP = { speed: 4.4, gravity: 14.5, patience: 0.14 };
/** Whoever jumps down this far must be able to jump back up with `JUMP`. */
const LEDGE = 0.9;
const DEEPEST = 10;
const OVER_HEAD = 0.12;
const BROW = { far: 0.8, step: 0.05, slope: 3, before: 0.15, quick: 16, fastest: 5 };
const KNEES = { give: 0.3, most: 1.6, stiffness: 12 };
const ASIDE = { most: 0.4, step: 0.08, ahead: 0.3, turns: [0.7, 1.1, Math.PI / 2] };
const STUCK = 0.2;
const HURRY = 0.92;
const SHOVE = 2;

const TURN = 2.1;

const KEYS: Readonly<Record<string, readonly [ahead: number, aside: number]>> = {
  KeyW: [1, 0],
  ArrowUp: [1, 0],
  KeyS: [-1, 0],
  ArrowDown: [-1, 0],
  KeyD: [0, 1],
  KeyA: [0, -1],
};

const TURNS: Readonly<Record<string, number>> = { ArrowLeft: 1, ArrowRight: -1 };
const LOW_KEY = 'KeyC';
const JUMP_KEY = 'Space';

const WRITING = 'input, textarea, select, [contenteditable="true"]';

function isTaken(target: EventTarget | null, code: string): boolean {
  if (document.querySelector('[aria-modal="true"]')) return true;
  if (!(target instanceof Element)) return false;
  const lists = code.startsWith('Arrow') ? ', ul' : '';
  const buttons = code === JUMP_KEY ? ', button, a[href], summary' : '';
  return target.closest(WRITING + lists + buttons) !== null;
}

export type Whereabouts = 'walking' | 'aboard' | 'riding' | 'away';
export type Footfall = 'step' | 'land';

export interface Shift {
  higher: number;
  turn: THREE.Quaternion;
}

export interface Sway {
  side: number;
  up: number;
  readonly lean: THREE.Vector3;
}

export interface Stroll {
  tick: (dt: number, yaw: number) => void;
  steer: (ahead: number, aside: number) => void;
  jump: () => void;
  crouch: (low: boolean) => void;
  haste: () => number;
  readonly sway: Sway;
  halt: () => void;
  /** Must be called when anything else has moved `eye`, or the old height comes back. */
  restart: () => void;
  shift: (to: Shift) => void;
  detach: () => void;
}

export interface StrollOptions {
  eye: THREE.Vector3;
  getFooting: () => Footing | null;
  getCompany?: () => Pick<Company, 'clear'> | null;
  getState: () => Whereabouts;
  turnBy: (angle: number) => void;
  onWalked?: (metres: number) => void;
  isSteady: () => boolean;
  onFootfall?: (kind: Footfall, force: number) => void;
}

const runShare = (pace: number) => Math.min(1, Math.max(0, (pace - PACE.walk) / (PACE.run - PACE.walk)));

export function createStroll({
  eye,
  getFooting,
  getCompany,
  getState,
  turnBy,
  onWalked,
  isSteady,
  onFootfall,
}: StrollOptions): Stroll {
  const held = new Set<string>();
  const stick = { ahead: 0, aside: 0 };
  const speed = { x: 0, z: 0 };
  const head = new Head();
  const sway = { side: 0, up: 0, lean: head.lean };
  let ducked = false;
  let low = false;
  /** Must stay null until the first step: a camera put up high stays there until then. */
  let feet: number | null = null;
  let ground = 0;
  let under = 0;
  let rising = 0;
  let airborne = false;
  let free = true;
  let jumpFor = 0;
  let tall = TALL.upright;
  let lag = 0;
  let dip = 0;
  let dipping = 0;
  let walked = 0;
  let turning = 0;
  let hurry = 0;
  let passes = 1;
  let steep = 0;
  let sinking = 0;

  const stand = () => {
    speed.x = 0;
    speed.z = 0;
    turning = 0;
    hurry = 0;
  };
  const halt = () => {
    held.clear();
    stick.ahead = 0;
    stick.aside = 0;
    jumpFor = 0;
    stand();
  };
  const jump = () => {
    jumpFor = JUMP.patience;
  };

  function onKeyDown(event: KeyboardEvent) {
    const state = getState();
    if (state === 'away' || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const { code } = event;
    const leaps = code === JUMP_KEY && state === 'walking';
    const mine = code in KEYS || code in TURNS || code === LOW_KEY || leaps;
    if (!mine && !code.startsWith('Shift')) return;
    if (isTaken(event.target, code)) return;
    if (leaps && !event.repeat) jump();
    if (!leaps) held.add(code);
    if (mine) event.preventDefault();
  }
  const onKeyUp = ({ code }: KeyboardEvent) => {
    // A Mac does not say which keys were let go while Cmd was down.
    if (code.startsWith('Meta')) halt();
    held.delete(code);
  };
  // Must capture, ahead of the shortcuts of the page: S also turns the sound off.
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', halt);

  const bodyHeight = () => (low ? LOW_BODY : BODY_HEIGHT);

  function setFeet(next: number) {
    lag += (feet ?? next) - next;
    feet = next;
  }

  /** Whoever got where nobody may land (`!free`) must still be able to jump about there. */
  function landing(footing: Footing, x: number, z: number, from: number): number | null {
    const floor = footing.floorAt(x, z, from, DEEPEST);
    if (floor === null) return null;
    const drop = ground - floor - 0.01;
    if (!airborne && drop <= STEP_DOWN) return floor;
    const may = footing.mayLand?.(x, z, floor);
    if (may === undefined || !free) return drop <= LEDGE ? floor : null;
    return may ? floor : null;
  }

  function go(footing: Footing, dx: number, dz: number, high: number) {
    const [x, z] = [eye.x + dx, eye.z + dz];
    const indoors = footing.isIndoors?.(x, z, high) ?? false;
    const from = indoors ? Math.min(high, ground) : high;
    const next = landing(footing, x, z, from);
    if (next === null) return false;
    const falls = airborne || next < from - STEP_DOWN - 0.01;
    const at = falls ? from : next;
    const tightness = (px: number, pz: number, y: number) => footing.crowding(px, pz, y, bodyHeight());
    // Whoever starts out inside something may still walk out of it.
    if (tightness(x, z, at) > tightness(eye.x, eye.z, from)) return false;
    if (indoors && airborne) {
      const bumps = (px: number, pz: number) => footing.headroom(px, pz, high, true) < eye.y - high;
      if (tightness(x, z, high) > tightness(eye.x, eye.z, high) || (bumps(x, z) && !bumps(eye.x, eye.z))) return false;
    }
    eye.x = x;
    eye.z = z;
    under = next;
    if (!falls) {
      ground = next;
      setFeet(next);
    } else if (!airborne) {
      airborne = true;
      rising = 0;
    }
    return true;
  }

  function gapBeside(footing: Footing, ax: number, az: number, side: number): number {
    const from = feet ?? 0;
    const tight = footing.crowding(eye.x, eye.z, from, bodyHeight());
    const foothold = (x: number, z: number, near: number) => {
      const floor = footing.floorAt(x, z, near, LEDGE);
      return floor !== null && footing.crowding(x, z, floor, bodyHeight()) <= tight ? floor : null;
    };
    let beside: number | null = from;
    for (let aside = ASIDE.step; aside <= ASIDE.most; aside += ASIDE.step) {
      const [x, z] = [eye.x - az * side * aside, eye.z + ax * side * aside];
      beside = foothold(x, z, beside);
      if (beside === null) break;
      let ahead: number | null = beside;
      for (let on = ASIDE.step; ahead !== null && on <= ASIDE.ahead; on += ASIDE.step)
        ahead = foothold(x + ax * on, z + az * on, ahead);
      if (ahead !== null) return aside;
    }
    return Number.POSITIVE_INFINITY;
  }

  function goRound(footing: Footing, dx: number, dz: number) {
    const far = Math.hypot(dx, dz);
    const [same, other] = [passes, -passes].map((side) => gapBeside(footing, dx / far, dz / far, side));
    if (Math.min(same, other) > ASIDE.most) return false;
    const side = other < same ? -passes : passes;
    passes = side;
    for (const turn of ASIDE.turns) {
      const [along, across] = [Math.cos(turn), Math.sin(turn) * side];
      if (go(footing, dx * along - dz * across, dx * across + dz * along, feet ?? 0)) return true;
    }
    return false;
  }

  function advance(footing: Footing, dx: number, dz: number) {
    if (go(footing, dx, dz, feet ?? 0)) return;
    const { x, z } = eye;
    const [across, along] = [go(footing, dx, 0, feet ?? 0), go(footing, 0, dz, feet ?? 0)];
    const got = Math.hypot(eye.x - x, eye.z - z);
    if (got < STUCK * Math.hypot(dx, dz) && goRound(footing, dx, dz)) return;
    if (!across) speed.x = 0;
    if (!along) speed.z = 0;
  }

  function giveWay(footing: Footing, dt: number, at: number) {
    const way = getCompany?.()?.clear(eye.x, eye.z, at);
    const far = way ? Math.hypot(way.x, way.z) : 0;
    if (!way || far < 1e-4) return;
    const share = Math.min(1, ((Math.hypot(speed.x, speed.z) + SHOVE) * dt) / far);
    const [dx, dz] = [way.x * share, way.z * share];
    if (!go(footing, dx, dz, at)) {
      go(footing, dx, 0, at);
      go(footing, 0, dz, feet ?? at);
    }
    const against = (speed.x * way.x + speed.z * way.z) / far;
    if (against >= 0) return;
    speed.x -= (against * way.x) / far;
    speed.z -= (against * way.z) / far;
  }

  function findFeet(footing: Footing) {
    const { x, y, z } = eye;
    const below = (height: number) => footing.floorAt(x, z, y - height, LEDGE);
    // Whoever was put into a seat has their eyes much nearer to the floor.
    const floor = below(TALL.upright) ?? below(TALL.low) ?? footing.floorAt(x, z, 0) ?? 0;
    feet = floor;
    ground = floor;
    under = floor;
    free = footing.mayLand?.(x, z, floor) !== false;
    tall = TALL.upright;
    lag = eye.y - floor - tall;
  }

  function fall(footing: Footing, dt: number, from: number) {
    const above = footing.headroom(eye.x, eye.z, from, true);
    rising -= JUMP.gravity * dt;
    if (rising > 0 && above < TALL.upright + OVER_HEAD) rising = 0;
    const next = from + rising * dt;
    if (next > under) {
      feet = next;
      return;
    }
    // A jump off the foot of a stair must not end on its first step.
    if (rising > 0) return setFeet(under);
    const hit = -rising;
    airborne = false;
    rising = 0;
    feet = next;
    ground = under;
    setFeet(under);
    dipping -= Math.min(KNEES.most, hit * KNEES.give);
    onFootfall?.('land', Math.min(2, 0.7 + hit * 0.25));
  }

  function lookUp(footing: Footing, at: number): number {
    const pace = Math.hypot(speed.x, speed.z);
    let soon = footing.headroom(eye.x, eye.z, at, true) - OVER_HEAD;
    let floor = at;
    const eyes = tall + lag + dip;
    steep = 0;
    sinking = 0;
    for (let far = BROW.step; pace > 0.3 && far < BROW.far; far += BROW.step) {
      const [x, z] = [eye.x + (speed.x / pace) * far, eye.z + (speed.z / pace) * far];
      const next = footing.floorAt(x, z, floor, LEDGE);
      if (next === null || footing.crowding(x, z, next, bodyHeight()) > 0) break;
      floor = next;
      if (far < 0.35) steep = Math.abs(floor - at) / 0.33;
      const left = Math.max(BROW.step, far - BROW.before);
      const high = (sits: boolean) => floor - at + footing.headroom(x, z, floor, sits) - OVER_HEAD;
      soon = Math.min(soon, high(true) + BROW.slope * left);
      sinking = Math.max(sinking, ((eyes - high(false)) * pace) / left);
    }
    return soon;
  }

  function duck(footing: Footing, dt: number, at: number) {
    const wants = ducked || held.has(LOW_KEY);
    if (wants) low = true;
    else if (low) {
      const taller = footing.crowding(eye.x, eye.z, at) > footing.crowding(eye.x, eye.z, at, LOW_BODY);
      if (!taller) low = false;
    }
    const soon = lookUp(footing, at);
    const goal = Math.max(0.6, Math.min(low ? TALL.low : TALL.upright, soon));
    const latest = tall + lag - Math.min(sinking, BROW.fastest) * dt;
    lag += tall - goal;
    tall = goal;
    lag = Math.min(lag * Math.exp(-(goal === soon ? BROW.quick : SETTLE) * dt), Math.max(0, latest - tall));
    if (Math.abs(lag) < 0.001) lag = 0;
    dipping -= (KNEES.stiffness ** 2 * dip + 2 * KNEES.stiffness * dipping) * dt;
    dip += dipping * dt;
    const most = Math.max(0.6, footing.headroom(eye.x, eye.z, at) - OVER_HEAD);
    lag -= Math.min(BROW.fastest * dt, Math.max(0, tall + lag + dip - most));
  }

  function wish(): { ahead: number; aside: number; pace: number } {
    let { ahead, aside } = stick;
    for (const code of held) {
      ahead += KEYS[code]?.[0] ?? 0;
      aside += KEYS[code]?.[1] ?? 0;
    }
    const size = Math.hypot(ahead, aside);
    if (size < 0.05) return { ahead: 0, aside: 0, pace: 0 };
    const runs = held.has('ShiftLeft') || held.has('ShiftRight') || Math.hypot(stick.ahead, stick.aside) > HURRY;
    const top = low ? PACE.low : runs && ahead > 0 ? PACE.run : PACE.walk;
    return { ahead: ahead / size, aside: aside / size, pace: (top * Math.min(1, size)) / Math.hypot(1, steep) };
  }

  function tread(distance: number, pace: number) {
    const before = Math.floor(walked / STRIDE + 0.5);
    walked += distance;
    onWalked?.(distance);
    if (!airborne && Math.floor(walked / STRIDE + 0.5) !== before)
      onFootfall?.('step', low ? 0.35 : Math.min(1.6, pace / PACE.walk));
  }

  return {
    sway,
    tick(dt, yaw) {
      const footing = getFooting();
      footing?.survey(SURVEY_MS);
      const state = getState();
      if (state === 'away') return halt();
      if (state === 'riding') return stand();
      const blend = 1 - Math.exp(-PICK_UP.ground * dt);
      const turn = [...held].reduce((sum, code) => sum + (TURNS[code] ?? 0), 0) * TURN;
      turning = turn || Math.abs(turning) > 0.01 ? turning + (turn - turning) * blend : 0;
      if (turning) turnBy(turning * dt);
      if (!footing?.ready) return;

      const { ahead, aside, pace } = wish();
      const wantsAnything = pace > 0 || jumpFor > 0 || ducked || held.has(LOW_KEY);
      if (feet === null) {
        if (!wantsAnything) return;
        findFeet(footing);
      }
      const grip = airborne ? 1 - Math.exp(-PICK_UP.air * dt) : blend;
      speed.x += ((-Math.sin(yaw) * ahead + Math.cos(yaw) * aside) * pace - speed.x) * grip;
      speed.z += ((-Math.cos(yaw) * ahead - Math.sin(yaw) * aside) * pace - speed.z) * grip;
      let distance = Math.hypot(speed.x, speed.z) * dt;
      if (!pace && distance < 0.0005) {
        speed.x = 0;
        speed.z = 0;
        distance = 0;
      }

      if (jumpFor > 0) {
        jumpFor -= dt;
        if (!airborne && !low) {
          airborne = true;
          rising = JUMP.speed;
          jumpFor = 0;
        }
      }
      const steps = Math.ceil(distance / LONGEST_STEP);
      const from = { x: eye.x, z: eye.z };
      for (let i = 0; i < steps; i++) advance(footing, (speed.x * dt) / steps, (speed.z * dt) / steps);
      giveWay(footing, dt, feet ?? 0);
      if (airborne) fall(footing, dt, feet ?? 0);
      else free = footing.mayLand?.(eye.x, eye.z, ground) !== false;
      duck(footing, dt, feet ?? 0);

      const now = Math.hypot(speed.x, speed.z);
      tread(Math.hypot(eye.x - from.x, eye.z - from.z), now);
      hurry += (runShare(now) - hurry) * (1 - Math.exp(-6 * dt));
      eye.y = (feet ?? 0) + tall + lag + dip;
      const share = isSteady() || airborne ? 0 : Math.min(1.5, now / PACE.walk) * (low ? 0.5 : 1);
      const beat = (walked / STRIDE) * Math.PI;
      sway.up += (-Math.abs(Math.sin(beat)) * share * BOB.up - sway.up) * Math.min(1, 14 * dt);
      sway.side += (Math.cos(beat) * share * BOB.side - sway.side) * Math.min(1, 14 * dt);
      head.follow(eye, footing, dt);
    },
    steer(ahead, aside) {
      stick.ahead = ahead;
      stick.aside = aside;
    },
    jump,
    crouch(on) {
      ducked = on;
    },
    haste: () => hurry,
    halt,
    restart() {
      stand();
      feet = null;
      airborne = false;
      rising = 0;
      lag = 0;
      dip = 0;
      dipping = 0;
      walked = 0;
      low = false;
      sway.up = 0;
      sway.side = 0;
      head.forget();
    },
    shift({ higher, turn }) {
      head.turn(turn);
      const { x, z } = new THREE.Vector3(speed.x, 0, speed.z).applyQuaternion(turn);
      speed.x = x;
      speed.z = z;
      if (feet !== null) feet += higher;
      ground += higher;
      under += higher;
    },
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', halt);
    },
  };
}
