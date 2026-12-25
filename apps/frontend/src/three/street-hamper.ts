import type { Direction } from './directions';
import type { Vec } from './figure-maths';
import { mix, smooth } from './figure-sculpt';
import { Flight, newAirborne } from './street-flight';
import { BASKET, ENVELOPE, LID, LOAF } from './street-hamper-props';
import { Mannequin } from './street-mannequin';
import { type Axis, aim, newAxis, newHeading, reach, spell, wrapped } from './street-pose';
import type { Piece, Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';
import { armSpot, SIGNAL } from './street-walks';

const MINUTE = SIGNAL * 2;
const ROAD_Y = 0.02;
const LANDS = 21;
const LEAVES = 34;
const OPENS = 23.4;
const TAKES = 25.2;
const BITES = [41, 43.6, 46.2, 48.8] as const;
/** Side by side in the nook between two zebras, so that the balloon never hides its finder. */
const FINDER = { out: 6.55, aside: -0.5 } as const;
const HAMPER = { out: 6.25, aside: 0.55 } as const;
/** How wide a berth the balloon gives the middle of the junction, where the player stands. */
const SKIRT = 5.6;

const over = (dir: Direction, across: number, along: number, y: number): Vec => {
  const [x, z] = armSpot(dir, across, along);
  return [x, y, z];
};

const air = newAirborne();
const way = newHeading();
const at = newAxis();
const HERE = newAxis();

/** A present for whoever is patient enough to stand and look up. */
export class GiftBalloon {
  private readonly arriving: Flight;
  private readonly leaving: Flight;
  private readonly finder: Mannequin;
  private readonly balloon: Piece;
  private readonly basket: Piece;
  private readonly lid: Piece;
  private readonly loaf: Piece;
  private readonly shade: Piece;
  private readonly yaw: number;
  /** How far the finder turns from the player to face the hamper. */
  private readonly towards: number;
  private readonly x: number;
  private readonly z: number;
  private readonly gift: Vec;

  constructor(
    private readonly puppets: Puppets,
    roads: readonly Direction[],
    { sx, sz }: { sx: number; sz: number },
    rng: () => number
  ) {
    const angle = Math.atan2(sx, sz);
    const spot = ({ out, aside }: { out: number; aside: number }): Vec => [
      Math.sin(angle) * out + Math.cos(angle) * aside,
      ROAD_Y,
      Math.cos(angle) * out - Math.sin(angle) * aside,
    ];
    [this.x, , this.z] = spot(FINDER);
    this.gift = spot(HAMPER);
    this.yaw = angle + Math.PI;
    const [dx, dz] = [this.gift[0] - this.x, this.gift[2] - this.z];
    const aside = wrapped(Math.atan2(dx, dz) - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.towards = aside;
    const from = roads[Math.floor(rng() * roads.length)];
    const others = roads.filter((dir) => dir !== from);
    const to = others[Math.floor(rng() * others.length)] ?? from;
    const above = (k: number, y: number): Vec => [this.gift[0] * k, y, this.gift[2] * k];
    /** A road that does not lead past the gift's corner would take the balloon over the player's head. */
    const round = (dir: Direction, y: number): Vec[] => {
      const [ax, az] = armSpot(dir, 0, 1);
      const along = ax * sx + az * sz;
      if (along > 0) return [];
      const [px, pz] = [sx - along * ax, sz - along * az];
      const reach = SKIRT / Math.hypot(px, pz);
      return [[px * reach, y, pz * reach]];
    };

    const route = (start: number) => {
      const flight = new Flight(over(from, 1.2, 74, 25), start)
        .to(over(from, 1, 40, 16.5), 5)
        .to(over(from, 0.6, 15, 10.6), 4);
      for (const knot of round(from, 8.4)) flight.to(knot, 2.4);
      return flight.to(above(0.8, 6.4), 2.4).to(above(0.96, 2.2), 1.05).to(this.gift, 0.75, this.yaw);
    };
    this.arriving = route(LANDS - route(0).now);
    this.leaving = new Flight(this.gift, LEAVES, this.yaw).to(above(0.96, 2), 0.8).to(above(0.8, 6.8), 1.6);
    for (const knot of round(to, 9)) this.leaving.to(knot, 2.4);
    this.leaving
      .to(over(to, -0.6, 15, 11.4), 3.2)
      .to(over(to, -1, 42, 17.5), 4.6)
      .to(over(to, -1.2, 76, 26), 5.4);

    this.finder = new Mannequin(
      puppets,
      castAs('man', {
        cut: 'coat',
        coat: 0x7b6a52,
        trim: 0xa8987c,
        shirt: 0xc9b892,
        legs: 0x3b342d,
        shoes: 0x3a2a1e,
        skin: 0xc18660,
        hair: 0x4a3324,
        hat: { kind: 'cap', colour: 0x55604a },
        beard: true,
      })
    );
    this.balloon = puppets.piece(ENVELOPE, 0xffffff);
    this.basket = puppets.piece(BASKET, 0xffffff);
    this.lid = puppets.piece(LID, 0xffffff);
    this.loaf = puppets.piece(LOAF, 0xffffff);
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
  }

  tick(t: number) {
    const minute = wrapped(t, MINUTE);
    this.float(minute, t);
    this.find(minute, t);
  }

  private float(minute: number, t: number) {
    const { puppets, arriving, leaving } = this;
    const early = minute - MINUTE;
    const incoming = early >= arriving.start ? early : minute;
    let size = 1;
    let swing = 0;
    if (incoming < LANDS && incoming >= arriving.start) {
      arriving.at(incoming, air);
      size = smooth(arriving.start, arriving.start + 1.5, incoming);
      swing = smooth(LANDS + 0.2, LANDS - 2, incoming);
    } else if (minute < LEAVES) {
      [air.x, air.y, air.z] = this.gift;
    } else if (minute < leaving.now) {
      leaving.at(minute, air);
      size = smooth(leaving.now, leaving.now - 1.5, minute);
      swing = smooth(LEAVES, LEAVES + 2, minute);
    } else {
      for (const piece of [this.balloon, this.basket, this.lid, this.shade]) puppets.hide(piece);
      return;
    }
    const rest = 1 - swing;
    const roll = swing * 0.16 * Math.sin(t * 1.5) + rest * 0.02 * Math.sin(t * 0.9);
    const pitch = swing * 0.1 * Math.sin(t * 1.13 + 1) + rest * 0.06;
    puppets.frame(air.x, air.y, air.z, this.yaw + swing * 0.5 * Math.sin(t * 0.33), size);
    HERE[0] = 0;
    HERE[1] = 0;
    HERE[2] = 0;
    puppets.fix(this.basket, HERE, aim(way, pitch * swing, 0, roll * swing));
    const open = spell(minute, OPENS, OPENS + 0.7, LEAVES - 1.6, LEAVES - 0.9);
    reach(at, way, HERE, 0, 0.3, -0.145);
    puppets.fix(this.lid, at, aim(way, pitch * swing - 1.9 * open, 0, roll * swing));
    puppets.fix(this.balloon, HERE, aim(way, pitch * 0.9, 0, roll));
    const height = air.y - ROAD_Y;
    const low = 1 - smooth(0.2, 7, height);
    if (low < 0.02) puppets.hide(this.shade);
    else puppets.put(this.shade, 0, 0.012 - height, 0, [0.42 * low, 1, 0.42 * low]);
  }

  private find(u: number, t: number) {
    const { finder, puppets, x, z, yaw, towards } = this;
    const hoping = spell(u, 7, 8.4, LANDS - 0.6, LANDS + 0.4);
    const stoop = spell(u, LANDS + 0.7, OPENS - 0.3, TAKES + 0.4, TAKES + 1.5);
    const show = spell(u, TAKES + 0.9, TAKES + 1.9, TAKES + 4.4, TAKES + 5.4);
    const holds = spell(u, TAKES - 0.4, TAKES + 0.2, BITES[3] + 0.5, BITES[3] + 1.4);
    const busy = spell(u, LANDS - 1, LANDS + 0.6, TAKES + 0.4, TAKES + 1.4);
    finder.stand(x, ROAD_Y, z, yaw + towards * mix(0.28, 1, busy));
    finder.darken(0, 0, 0.36, 0.38);
    const wave = spell(u, LEAVES + 0.2, LEAVES + 1, LEAVES + 4.6, LEAVES + 5.6);
    const cheer = show * Math.abs(Math.sin(t * 5.2));
    let bite = 0;
    for (const when of BITES) bite = Math.max(bite, spell(u, when - 0.5, when - 0.1, when + 0.2, when + 0.7));
    const idle = 1 - Math.max(hoping, holds, stoop);
    const sway = 0.03 * Math.sin(t * 0.8);
    const watch = idle * smooth(0.6, 0.9, Math.sin(t * 0.41));

    const rest = (i: 0 | 1): Axis => {
      const side = i ? -1 : 1;
      const hand = HANDS[i];
      set(hand, side * 0.24, 0.87, 0.06 + side * sway);
      toward(hand, side * 0.13, 1.42, 0.16, hoping);
      toward(hand, side * 0.17, 0.98, 0.42, stoop);
      toward(hand, side * 0.13, mix(1.16, 1.3, bite), mix(0.3, 0.2, bite), holds * (1 - stoop));
      toward(hand, side * 0.14, 1.88 + 0.05 * cheer, 0.12, show);
      if (i === 1) {
        toward(hand, -0.4 + 0.12 * Math.sin(t * 8), 1.74, 0.16, wave);
        toward(hand, -0.05, 1.2, 0.26, watch);
      }
      return hand;
    };
    const gaze = Math.max(hoping, wave);
    const [left, right] = strike(finder, {
      hips: [sway, -0.02 - 0.24 * stoop + 0.03 * cheer, -0.16 * stoop],
      pelvis: [0.5 * stoop, 0, 0],
      chest: [1.0 * stoop - 0.08 * gaze, 0, 0],
      head: [
        0.05 + 0.15 * stoop - 0.55 * gaze - 0.3 * show + 0.32 * watch + 0.18 * bite,
        0.35 * Math.sin(t * 0.5) * idle,
        0.1 * hoping * Math.sin(t * 1.1),
      ],
      hands: [
        { at: rest(0), curl: 0.6 },
        { at: rest(1), curl: 0.6 },
      ],
    });
    let uneaten = 1;
    for (const when of BITES) uneaten -= 0.25 * smooth(when, when + 0.25, u);
    if (u < TAKES - 0.2 || uneaten < 0.02) {
      puppets.hide(this.loaf);
      return;
    }
    const both = 1 - wave;
    const size = smooth(TAKES - 0.2, TAKES + 0.2, u);
    LONG[0] = size * mix(0.25, 1, uneaten);
    LONG[1] = size;
    LONG[2] = size;
    puppets.put(
      this.loaf,
      mix(left[0] - 0.05, (left[0] + right[0]) / 2, both),
      mix(left[1], (left[1] + right[1]) / 2, both) + 0.045,
      mix(left[2], (left[2] + right[2]) / 2, both) + 0.05,
      LONG,
      0.2
    );
  }
}

const HANDS = [newAxis(), newAxis()] as const;
const LONG: [number, number, number] = [1, 1, 1];

function set(out: Axis, x: number, y: number, z: number) {
  out[0] = x;
  out[1] = y;
  out[2] = z;
}

function toward(out: Axis, x: number, y: number, z: number, k: number) {
  out[0] = mix(out[0], x, k);
  out[1] = mix(out[1], y, k);
  out[2] = mix(out[2], z, k);
}
