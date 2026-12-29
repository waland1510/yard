import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { afro, mane } from './big-hair';
import type { Direction } from './directions';
import { bearing, type Vec } from './figure-maths';
import { Sculpt, smooth, type Tone } from './figure-sculpt';
import { Manners } from './manners';
import { pickFrom } from './rng';
import { Mannequin, type Outfit } from './street-mannequin';
import { armSideQuadrant, type Quadrant } from './street-plan';
import type { Piece, Prop, Puppets } from './street-puppets';
import { SKATE, SOLE, skate, skates, strap } from './street-skates';
import { castAs, type Stance, strike } from './street-stance';
import { tint } from './street-tint';
import { armSpot, type Moment, newMoment, Outing, openCorners, SIGNAL, type StreetPlan } from './street-walks';

const TURN = Math.PI * 2;

export const RINK = 4.4;
/** Laps round the player for a way out at the first, second, third road on the left, or back where they came from. */
const LAPS = [1, 1.25, 1.5, 0.75] as const;
const STEPS = 32;
/** The last walker is off the zebra by then. */
const GREEN_FOR_WHEELS = 16.6;
const ZEBRA = 6.6;
const TURNING = 47;
const STROKE = 1.36;

const CLOCKWISE: readonly Direction[] = ['north', 'east', 'south', 'west'];

export interface Circuit {
  outing: Outing;
  /** Corners that nobody skates across. */
  quiet: readonly Quadrant[];
  rings: readonly { from: number; to: number }[];
}

/**
 * Up one road, round the player, down another, and back at the next signal: two signals make a full circuit.
 * It is laid out beyond both ends of the period, because an outing slows down where its path stops.
 */
export function rink(plan: StreetPlan, rng: () => number): Circuit | null {
  const free = plan.roads.filter((dir) => plan.stops[dir] !== 'bus');
  const roads = free.length > 0 ? free : plan.roads;
  const corners = openCorners(plan);
  const routes = roads.flatMap((from) =>
    roads
      .filter((to) => (CLOCKWISE.indexOf(to) - CLOCKWISE.indexOf(from)) % 2 !== 0)
      .concat(from)
      .map((to) => {
        const swept = [from, to].flatMap((dir) => [armSideQuadrant(dir, 1), armSideQuadrant(dir, -1)]);
        return { from, to, quiet: corners.filter((corner) => !swept.includes(corner)) };
      })
  );
  if (routes.length === 0) return null;
  const turning = routes.filter(({ from, to, quiet }) => from !== to && quiet.length > 0);
  const calm = turning.length > 0 ? turning : routes.filter(({ quiet }) => quiet.length > 0);
  const { from, to, quiet } = pickFrom(rng, calm.length > 0 ? calm : routes);

  const outing = new Outing(armSpot(to, -RINK, ZEBRA), GREEN_FOR_WHEELS - SIGNAL);
  const rings: { from: number; to: number }[] = [];
  let gone = 0;
  for (const [here, there] of [
    [to, from],
    [from, to],
    [to, from],
  ]) {
    const quarters = (CLOCKWISE.indexOf(there) - CLOCKWISE.indexOf(here) + 6) % 4;
    const turns = Math.round(STEPS * LAPS[quarters]);
    const chord = 2 * RINK * Math.sin(TURN / STEPS / 2);
    const length = 2 * TURNING + (turns + STEPS / 2) * chord;
    const pace = length / SIGNAL;
    const [x, z] = armSpot(here, -RINK, 0);
    outing.go([x, z], pace);
    const angle = Math.atan2(x, z);
    for (let i = 1; i <= turns; i++) {
      const a = angle - (i / STEPS) * TURN;
      outing.go([Math.sin(a) * RINK, Math.cos(a) * RINK], pace);
    }
    rings.push({ from: gone + ZEBRA, to: gone + ZEBRA + turns * chord });
    outing.go(armSpot(there, RINK, TURNING), pace);
    for (let i = 1; i <= STEPS / 2; i++) {
      const a = (i / STEPS) * TURN;
      outing.go(armSpot(there, RINK * Math.cos(a), TURNING + RINK * Math.sin(a)), pace);
    }
    outing.go(armSpot(there, -RINK, ZEBRA), pace);
    gone += length;
  }
  outing.period = 2 * SIGNAL;
  return { outing, quiet, rings };
}

const BOOMBOX: Prop = {
  name: 'boombox',
  model: (grain) => {
    const near = grain === 'near';
    const [shell, dark, silver, pink, lemon, mint] = [0xffffff, 0x2b2340, 0xdfe6f2, 0xff3f96, 0xffe05c, 0x3fd0c0].map(
      (hex) => tint(hex)
    );
    const sculpt = new Sculpt().block([0, -0.15, 0], [0.15, 0.3, 0.54], { belly: 0.02, foot: 0.85, tone: shell });
    const round = near ? 16 : 8;
    const dish = (z: number, y: number, size: number, hub: Tone) =>
      sculpt.tube(
        [
          { at: [0.07, y, z], rx: size, ry: size, tone: silver },
          { at: [0.094, y, z], rx: size, ry: size, tone: silver },
          { at: [0.096, y, z], rx: size * 0.84, ry: size * 0.84, tone: dark },
          { at: [0.084, y, z], rx: size * 0.4, ry: size * 0.4, tone: dark },
          { at: [0.098, y, z], rx: size * 0.3, ry: size * 0.3, tone: hub },
          { at: [0.1, y, z], rx: 0, ry: 0, tone: hub },
        ],
        round,
        'x'
      );
    dish(-0.165, -0.025, 0.098, pink);
    dish(0.165, -0.025, 0.098, pink);
    sculpt.block([0.078, -0.09, 0], [0.02, 0.085, 0.12], { belly: 0, tone: dark });
    if (near)
      for (const [i, tone] of [pink, lemon, mint, lemon, pink].entries())
        sculpt.block([0.078, 0.06, -0.09 + i * 0.045], [0.026, 0.045, 0.03], { belly: 0, tone });
    sculpt
      .bar([0, 0.13, -0.19], [0, 0.22, -0.17], 0.013, 0.013, 5, silver)
      .bar([0, 0.13, 0.19], [0, 0.22, 0.17], 0.013, 0.013, 5, silver)
      .bar([0, 0.22, -0.185], [0, 0.22, 0.185], 0.017, 0.017, 6, pink)
      .bar([-0.03, 0.14, 0.24], [-0.06, 0.52, 0.3], 0.007, 0.004, 4, silver);
    return sculpt.finish();
  },
};

const NOTE: Prop = {
  name: 'quaver',
  model: (grain) => {
    const near = grain === 'near';
    const sculpt = new Sculpt();
    for (const x of [-0.3, 0.3])
      sculpt
        .ball(x, 0, 0, 0.21, 0.15, 0.1, near ? 9 : 6, near ? 6 : 4)
        .bar([x + 0.17, 0, 0], [x + 0.17, 0.95, 0], 0.045, 0.045, 4);
    return sculpt.bar([-0.16, 0.92, 0], [0.5, 0.92, 0], 0.09, 0.09, 4).finish();
  },
};

const CRIMPED: Prop = {
  name: 'crimped',
  model: (grain) => {
    const near = grain === 'near';
    const locks = mane(grain, { locks: 9, drop: 0.26, spread: 0.1, waves: 2.4, thick: 0.036, open: 0.95, seed: 77 });
    const crown = new Sculpt().ball(0, 0.105, -0.018, 0.088, 0.058, 0.108, near ? 14 : 8, near ? 8 : 5, 0.95).finish();
    const hair = mergeGeometries([locks, crown]);
    locks.dispose();
    crown.dispose();
    return hair;
  },
};
const CLOUD: Prop = { name: 'afro', model: afro };

const PLAIN = { hat: undefined, scarf: undefined, umbrella: undefined, bag: undefined, phone: false } as const;

const LEADER = castAs('man', {
  ...PLAIN,
  cut: 'tee',
  coat: 0xffd23f,
  trim: 0xff3f96,
  shirt: 0xffffff,
  legs: 0x2fb7c9,
  shoes: 0xffffff,
  skin: 0x8c5839,
  hair: 0x2a1712,
  hairstyle: CLOUD,
});

const TRIO: readonly Outfit[] = [
  castAs('woman', {
    ...PLAIN,
    cut: 'skater',
    coat: 0xff4f9f,
    trim: 0xffe05c,
    legs: 0xffb8d9,
    shoes: 0xffffff,
    skin: 0xe8b896,
    hair: 0xd9652e,
    hairstyle: CRIMPED,
  }),
  castAs('woman', {
    ...PLAIN,
    cut: 'skater',
    coat: 0x35c9c0,
    trim: 0xff5fa8,
    legs: 0xa8f0e6,
    shoes: 0xffffff,
    skin: 0x7a4c34,
    hair: 0x1d1210,
    hairstyle: CLOUD,
  }),
  castAs('woman', {
    ...PLAIN,
    cut: 'skater',
    coat: 0xffdf4a,
    trim: 0x9a6bff,
    legs: 0xfff3b0,
    shoes: 0xffffff,
    skin: 0xf0c8a8,
    hair: 0x3a241a,
    hairstyle: 'bob',
  }),
];

interface Member {
  figure: Mannequin;
  boots: readonly Piece[];
  ahead: number;
  manners: Manners;
}

const NOTES = [0x5b2fd0, 0xff2f8f, 0x0f9fb8, 0xffffff];
const NOTE_LIFE = 2.2;

export class RollerCrew {
  readonly outing: Outing;
  private readonly leader: Member;
  private readonly trio: Member[];
  private readonly boombox: Piece;
  private readonly notes: Piece[];
  private readonly m: Moment = newMoment();

  constructor(
    private readonly puppets: Puppets,
    private readonly circuit: Circuit,
    fine: boolean
  ) {
    this.outing = circuit.outing;
    const member = (outfit: Outfit, ahead: number): Member => ({
      figure: new Mannequin(puppets, outfit),
      boots: skates(puppets),
      ahead,
      manners: new Manners(puppets.throng, 'skates'),
    });
    this.leader = member(LEADER, 0.5);
    this.trio = TRIO.slice(0, fine ? 3 : 2).map((outfit, i) => member(outfit, -0.03 - i * 0.36));
    this.boombox = puppets.piece(BOOMBOX, 0xff8cc4);
    this.notes = NOTES.slice(0, fine ? 4 : 2).map((colour) => puppets.piece(NOTE, colour));
  }

  /** How far round the ring, from 0 to 1, or -1 on the road. */
  private round({ gone }: Moment) {
    const { rings } = this.circuit;
    for (let i = 0; i < rings.length; i++) {
      const { from, to } = rings[i];
      if (gone > from && gone < to) return (gone - from) / (to - from);
    }
    return -1;
  }

  tick(t: number, footing: (x: number, z: number) => number) {
    const { outing, m } = this;
    const beat = t / STROKE;
    for (const { figure, boots, ahead, manners } of this.trio) {
      outing.at(t, m, ahead);
      manners.mind(m, t);
      figure.stand(m.x, footing(m.x, m.z), m.z, m.yaw);
      const k = this.round(m);
      const cheer = smooth(0.3, 0.38, k) * (1 - smooth(0.62, 0.7, k));
      skate(figure, boots, { beat, going: 1, bank: 0.24 * leaning(k), cheer });
    }
    this.lead(t, beat, footing);
  }

  private lead(t: number, beat: number, footing: (x: number, z: number) => number) {
    const { outing, m, puppets, boombox, notes } = this;
    const { figure, boots, ahead, manners } = this.leader;
    outing.at(t, m, ahead);
    manners.mind(m, t);
    const ground = footing(m.x, m.z);
    const bank = 0.2 * leaning(this.round(m));
    figure.stand(m.x, ground, m.z, m.yaw + Math.PI);
    const stance = swizzle(beat, bank);
    const palms = strike(figure, stance);
    strap(figure, boots, stance.feet);
    figure.darken(0, 0, 0.38, 0.4);

    const bump = 0.014 * Math.max(0, Math.cos(beat * TURN * 2)) ** 4;
    const [left, right] = palms;
    const [dx, dz] = [left[0] - right[0], left[2] - right[2]];
    puppets.fix(
      boombox,
      [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2 + 0.2, (left[2] + right[2]) / 2],
      bearing(Math.atan2(left[1] - right[1], Math.hypot(dx, dz)), Math.atan2(-dx, -dz), -0.1),
      1 + bump * 4
    );

    for (let i = 0; i < notes.length; i++) {
      const age = (t + (i * NOTE_LIFE) / notes.length) % NOTE_LIFE;
      const k = age / NOTE_LIFE;
      const size = 0.13 * smooth(0, 0.12, k) * (1 - smooth(0.7, 1, k));
      puppets.put(
        notes[i],
        0.2 + 0.2 * Math.sin(age * 3 + i * 2),
        2.3 + 0.7 * k,
        0.1 - 0.3 * k,
        size,
        0,
        Math.PI / 2,
        0.3 * Math.sin(age * 4 + i)
      );
    }
  }
}

const leaning = (k: number) => smooth(0, 0.08, k) * (1 - smooth(0.92, 1, k));

function swizzle(beat: number, bank: number): Stance & { feet: NonNullable<Stance['feet']> } {
  const open = 0.5 - 0.5 * Math.cos(beat * TURN * 2);
  const opening = Math.sin(beat * TURN * 2);
  const groove = Math.sin(beat * TURN);
  const tilt = Math.sin(bank);
  const foot = (side: number) => ({
    at: [side * (0.08 + 0.17 * open) - 0.06 * tilt, SOLE, 0.05 * side * groove] as Vec,
    out: -0.42 * opening,
    pole: [side * 0.5, 0, 1] as Vec,
  });
  return {
    hips: [0.05 * groove + 0.72 * tilt, SKATE - 0.05 - 0.075 * open, -0.07],
    pelvis: [0.1, 0.24 * groove, -bank * 0.9 - 0.08 * groove],
    chest: [0.1 + 0.05 * open, 0.3 - 0.14 * groove, -bank],
    head: [0.1 * open - 0.02, 0.62 + 0.14 * groove, 0.1 * groove - bank * 0.4],
    feet: [foot(1), foot(-1)],
    hands: [
      { at: [0.12, 1.87 + 0.02 * groove, -0.2], still: true, curl: 1.2, pole: [1, -0.2, -0.4] },
      { at: [-0.16, 1.87 - 0.02 * groove, 0.2], still: true, curl: 1.2, pole: [-1, -0.2, 0.4] },
    ],
  };
}
