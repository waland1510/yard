import type { Vec } from './figure-maths';
import { blend, type Grain, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { Airborne } from './street-flight';
import { aim, newAxis, newHeading, reach, within } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { tint } from './street-tint';

const TURN = Math.PI * 2;
const NECK: Vec = [0, 0.045, 0.15];
const HIP: Vec = [0, -0.055, -0.05];
const SHOULDER = { x: 0.078, y: 0.05, z: 0.075 } as const;
const ARM = 0.33;
const HAND = 0.44;
const UPRIGHT = -0.98;
const LEG = 0.17;
const STANDING = 0.262;

interface Feathers {
  back: number;
  bars: number;
  breast: number;
  face: number;
  rim: number;
  eyes: number;
  tufts?: boolean;
}

export const PLUMAGES = {
  tawny: { back: 0xa8703c, bars: 0x4c2c16, breast: 0xe0b983, face: 0xe9cfa2, rim: 0x5a3417, eyes: 0x1c120c },
  snowy: { back: 0xf4f1ea, bars: 0x4d4a55, breast: 0xffffff, face: 0xffffff, rim: 0xd9d6d2, eyes: 0xffc21a },
  eagle: {
    back: 0x8f6436,
    bars: 0x2e1c10,
    breast: 0xd49a56,
    face: 0xc99a62,
    rim: 0x2b190d,
    eyes: 0xff8a12,
    tufts: true,
  },
  barn: { back: 0xe3b468, bars: 0xa2783c, breast: 0xfff6e4, face: 0xfffaf0, rim: 0xb07c3a, eyes: 0x120d0a },
  grey: {
    back: 0x9a9ba4,
    bars: 0x4b4c56,
    breast: 0xd8d8dc,
    face: 0xe4e2e4,
    rim: 0x3c3d46,
    eyes: 0xffd02e,
    tufts: true,
  },
} as const satisfies Record<string, Feathers>;

export type Plumage = keyof typeof PLUMAGES;

const FEATHERS: Record<Plumage, Feathers> = PLUMAGES;

const BODY: readonly (readonly [z: number, y: number, wide: number, up: number, down: number])[] = [
  [-0.235, -0.004, 0.03, 0.02, 0.02],
  [-0.2, -0.004, 0.066, 0.04, 0.05],
  [-0.14, -0.002, 0.098, 0.066, 0.088],
  [-0.06, 0, 0.12, 0.084, 0.112],
  [0.02, 0, 0.128, 0.094, 0.116],
  [0.085, 0.006, 0.122, 0.094, 0.106],
  [0.135, 0.02, 0.1, 0.082, 0.086],
  [0.17, 0.038, 0.07, 0.056, 0.06],
];

function body(plumage: Plumage): Prop {
  const { back, bars, breast } = FEATHERS[plumage];
  const [coat, dark, pale] = [back, bars, breast].map((hex) => tint(hex));
  return {
    name: `owl-body-${plumage}`,
    model: (grain) => {
      const near = grain === 'near';
      const rings = near ? BODY : BODY.filter((_, i) => i % 2 === 0 || i === BODY.length - 1);
      const columns = near ? 14 : 7;
      const sculpt = new Sculpt().sheet(rings.length, columns, (r, c) => {
        const [z, y, wide, up, down] = rings[r];
        const angle = (c / columns) * TURN;
        const high = Math.cos(angle);
        const belly = smooth(0.25, -0.35, high);
        const fleck = near ? hill(Math.sin(c * 2.4 + r * 2.1), 1, 0.55) : 0.2;
        return {
          x: Math.sin(angle) * wide,
          y: y + high * (high > 0 ? up : down),
          z,
          tone: blend(blend(coat, dark, fleck * 0.55), blend(pale, dark, fleck * 0.38), belly),
        };
      });
      const quills = near ? 5 : 3;
      for (let i = 0; i < quills; i++) {
        const spread = (i / (quills - 1)) * 2 - 1;
        const [x, tip] = [spread * 0.045, -0.335 + 0.022 * spread * spread];
        const half = near ? 0.027 : 0.04;
        sculpt.sheet(near ? 5 : 3, 4, (r, c) => {
          const along = r / (near ? 4 : 2);
          const [side, face] = [
            [-1, 0],
            [0, 1],
            [1, 0],
            [0, -1],
          ][c];
          const end = along === 1 ? 0.35 : 1;
          return {
            x: x * mix(0.5, 1.5, along) + side * half * end * mix(0.6, 1, along),
            y: -0.004 + face * 0.006 + 0.006 * Math.abs(spread),
            z: mix(-0.17, tip, along),
            tone: blend(coat, dark, r % 2 ? 0.75 : 0.1),
          };
        });
      }
      return sculpt.finish();
    },
  };
}

function head(plumage: Plumage): Prop {
  const { back, bars, face, rim, eyes, tufts } = FEATHERS[plumage];
  const [coat, dark, disc, ring, iris] = [back, bars, face, rim, eyes].map((hex) => tint(hex));
  const [pupil, bill, glint]: Tone[] = [
    [0.006, 0.005, 0.006],
    [0.09, 0.07, 0.045],
    [1.4, 1.4, 1.4],
  ];
  return {
    name: `owl-head-${plumage}`,
    model: (grain) => {
      const near = grain === 'near';
      const [rows, columns] = near ? [11, 18] : [6, 10];
      const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
        const lat = (r / (rows - 1) - 0.5) * Math.PI;
        const angle = (c / columns) * TURN;
        const [s, k] = [Math.sin(angle) * Math.cos(lat), Math.cos(angle) * Math.cos(lat)];
        const [x, y] = [s * 0.125, 0.075 + Math.sin(lat) * 0.108];
        const front = smooth(0.15, 0.55, k);
        const cheek = Math.min(Math.hypot(Math.abs(x) - 0.047, y - 0.078), Math.hypot(x, (y - 0.05) * 0.8)) / 0.062;
        const edge = hill(cheek, 1.12, 0.24) * front;
        const inside = smooth(1.12, 0.92, cheek) * front;
        const fleck = near ? hill(Math.sin(c * 3.1 + r * 1.7), 1, 0.5) * 0.5 : 0.15;
        return {
          x,
          y,
          z: k * 0.106 - 0.012 * inside + 0.008 * edge,
          tone: blend(blend(blend(coat, dark, fleck), disc, inside), ring, edge * 0.85),
        };
      });
      for (const side of [-1, 1]) {
        const [x, y] = [side * 0.049, 0.086];
        sculpt.ball(x, y, 0.076, 0.036, 0.036, 0.022, near ? 12 : 7, near ? 7 : 4, iris);
        sculpt.ball(x * 0.99, y, 0.0885, 0.02, 0.021, 0.0135, near ? 10 : 6, near ? 6 : 4, pupil);
        if (near) {
          sculpt.ball(x + 0.009, y + 0.01, 0.0985, 0.0055, 0.0055, 0.004, 6, 4, glint);
          sculpt.sheet(
            3,
            7,
            (r, c) => {
              const across = (c / 6) * 2 - 1;
              return {
                x: x + across * 0.04 + side * 0.004,
                y: y + 0.021 + 0.015 * (1 - across * across) + side * across * 0.012 + r * 0.005,
                z: 0.103 - 0.016 * r - 0.022 * Math.abs(across) ** 2,
                tone: blend(disc, ring, 0.35 + r * 0.3),
              };
            },
            false
          );
        }
        if (tufts) {
          sculpt.bar([side * 0.066, 0.145, 0.022], [side * 0.106, 0.258, -0.012], 0.027, 0.003, near ? 6 : 4, ring);
        }
      }
      sculpt.tube(
        [
          { at: [0, 0.066, 0.086] as const, rx: 0.016, ry: 0.02, tone: bill },
          { at: [0, 0.05, 0.112] as const, rx: 0.011, ry: 0.015, tone: bill },
          { at: [0, 0.027, 0.121] as const, rx: 0.003, ry: 0.004, tone: bill },
        ],
        near ? 7 : 4,
        'z'
      );
      return sculpt.finish();
    },
  };
}

function legs(plumage: Plumage): Prop {
  const { breast, bars } = FEATHERS[plumage];
  const [down, claw] = [tint(breast), tint(0xd9a24a)];
  const shaded = blend(down, tint(bars), 0.25);
  return {
    name: `owl-legs-${plumage}`,
    model: (grain) => {
      const near = grain === 'near';
      const sculpt = new Sculpt();
      for (const side of [-1, 1]) {
        sculpt.tube(
          [
            { at: [side * 0.046, -LEG + 0.022, 0.004] as const, rx: 0.015, ry: 0.015, tone: shaded },
            { at: [side * 0.047, -0.1, 0] as const, rx: 0.026, ry: 0.027, tone: down },
            { at: [side * 0.047, -0.03, 0] as const, rx: 0.044, ry: 0.05, tone: down },
            { at: [side * 0.042, 0.03, 0] as const, rx: 0.02, ry: 0.024, tone: down },
          ],
          near ? 8 : 5
        );
        for (const [x, z] of near
          ? [
              [-0.024, 0.052],
              [0, 0.06],
              [0.024, 0.052],
              [0, -0.034],
            ]
          : [[0, 0.055]])
          sculpt.bar(
            [side * 0.046, -LEG + 0.026, 0.004],
            [side * 0.046 + x, -LEG + 0.006, z],
            near ? 0.01 : 0.026,
            0.005,
            near ? 5 : 4,
            claw
          );
      }
      return sculpt.finish();
    },
  };
}

function wing(plumage: Plumage, side: 1 | -1, part: 'arm' | 'hand'): Prop {
  const { back, bars, breast } = FEATHERS[plumage];
  const [coat, dark, pale] = [back, bars, breast].map((hex) => tint(hex));
  const outer = part === 'hand';
  const span = outer ? HAND : ARM;
  return {
    name: `owl-${part}-${plumage}-${side}`,
    model: (grain: Grain) => {
      const near = grain === 'near';
      const [rows, columns] = near ? [outer ? 13 : 6, 6] : [outer ? 7 : 3, 3];
      const surface = (along: number, c: number, r: number, under: boolean) => {
        const chord = c / (columns - 1);
        const notch = outer && r % 2 ? smooth(0.25, 0.6, along) * smooth(0.45, 1, chord) : 0;
        const deep = outer
          ? 0.225 * (1 - 0.25 * along) * Math.sqrt(Math.max(0, 1 - along ** 3.4))
          : mix(0.2, 0.228, along);
        const lead = outer ? 0.082 - 0.09 * along ** 2.2 : mix(0.06, 0.082, along);
        const depth = Math.max(0.004, deep * (1 - notch * 0.32));
        const arched = 0.03 * Math.sin(Math.PI * Math.min(1, chord * 1.25)) * (outer ? 1 - along * 0.7 : 1);
        const thick = 0.011 * (1 - chord) * (outer ? 1 - along * 0.8 : 1);
        const stripe = hill(Math.sin(chord * 13 + along * 2), 1, 0.7) * smooth(0.15, 0.35, chord);
        const upper = blend(coat, dark, 0.12 + stripe * 0.62 + (outer ? along * 0.2 : 0));
        return {
          x: side * along * span,
          y: arched + (under ? -thick - 0.003 : thick),
          z: lead - chord * depth,
          tone: under ? blend(pale, dark, stripe * 0.42 + (outer ? along * 0.12 : 0)) : upper,
        };
      };
      return new Sculpt()
        .sheet(rows, columns * 2, (r, c) => {
          const under = c >= columns;
          return surface(r / (rows - 1), under ? columns * 2 - 1 - c : c, r, under);
        })
        .finish();
    },
  };
}

export interface Manner {
  look: number;
  nod: number;
  tilt: number;
  beat: number;
  clutch: number;
  shrug: number;
}

export const newManner = (): Manner => ({ look: 0, nod: 0, tilt: 0, beat: 2.9, clutch: 0, shrug: 0 });

const chest = newHeading();
const facing = newHeading();
const folded = newHeading();
const spread = newHeading();
const limb = newHeading();
const spot = newAxis();
const wrist = newAxis();
const armSize: [number, number, number] = [1, 1, 1];
const handSize: [number, number, number] = [1, 1, 1];
const SHADOW: Vec = [0.24, 1, 0.24];

export class Owl {
  readonly grip = newAxis();
  private readonly body: Piece;
  private readonly head: Piece;
  private readonly legs: Piece;
  private readonly arms: readonly [Piece, Piece];
  private readonly hands: readonly [Piece, Piece];
  private readonly shade: Piece | null;
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    plumage: Plumage,
    private readonly quirk: number,
    private readonly scale = 1,
    grounded = false
  ) {
    const piece = (prop: Prop) => puppets.piece(prop, 0xffffff);
    this.body = piece(body(plumage));
    this.head = piece(head(plumage));
    this.legs = piece(legs(plumage));
    this.arms = [piece(wing(plumage, 1, 'arm')), piece(wing(plumage, -1, 'arm'))];
    this.hands = [piece(wing(plumage, 1, 'hand')), piece(wing(plumage, -1, 'hand'))];
    this.shade = grounded ? puppets.piece('shade', 0xffffff, 'shade') : null;
  }

  hide() {
    if (this.gone) return;
    this.gone = true;
    const { puppets } = this;
    puppets.hide(this.body);
    puppets.hide(this.head);
    puppets.hide(this.legs);
    for (let i = 0; i < 2; i++) {
      puppets.hide(this.arms[i]);
      puppets.hide(this.hands[i]);
    }
    if (this.shade) puppets.hide(this.shade);
  }

  /** `air.y` is the ground under its feet when it stands, and the middle of its body when it flies. */
  pose(air: Airborne, t: number, manner: Manner, size = 1) {
    if (size < 0.02) {
      this.hide();
      return;
    }
    this.gone = false;
    const { puppets, quirk } = this;
    const scale = this.scale * size;
    const { perch, flare } = air;
    const upright = Math.max(perch, flare * 0.62);
    const climb = Math.max(-0.7, Math.min(0.7, Math.atan2(air.rise, Math.max(2, air.speed))));
    const work = Math.max(smooth(-1.6, 0.6, air.rise), flare) * (1 - perch);
    const phase = (t * manner.beat + quirk) * TURN;
    const stroke = Math.sin(phase);
    const breath = 0.012 * Math.sin(t * 1.9 + quirk * 5);
    const heave = -0.03 * work * Math.sin(phase + 0.5);

    puppets.frame(air.x, air.y, air.z, air.yaw, scale);
    aim(chest, mix(-climb * 0.8, UPRIGHT, upright) + breath, 0, air.bank * (1 - perch));
    const middle = STANDING * perch + heave;
    spot[0] = 0;
    spot[1] = middle;
    spot[2] = 0;
    puppets.fix(this.body, spot, chest);

    reach(wrist, chest, spot, NECK[0], NECK[1], NECK[2]);
    aim(facing, manner.nod + 0.12 * (1 - perch), manner.look, manner.tilt + air.bank * 0.25 * (1 - perch));
    puppets.fix(this.head, wrist, facing);

    reach(wrist, chest, spot, HIP[0], HIP[1], HIP[2]);
    const dangle = mix(mix(1.25, 0.12, manner.clutch), -0.75, flare * (1 - perch));
    aim(limb, mix(dangle, 0, perch), 0);
    puppets.fix(this.legs, wrist, limb);
    const drop = LEG * scale;
    const [sin, cos] = [Math.sin(air.yaw), Math.cos(air.yaw)];
    const back = (wrist[2] - limb[1][2] * LEG) * scale;
    this.grip[0] = air.x + wrist[0] * scale * cos + back * sin;
    this.grip[1] = air.y + wrist[1] * scale - limb[1][1] * drop;
    this.grip[2] = air.z + back * cos - wrist[0] * scale * sin;

    const open = Math.max(1 - perch, manner.shrug);
    const shut = 1 - open;
    const lift = mix(0.1, 0.12 + 0.72 * stroke, work) + manner.shrug * perch * (0.45 + 0.4 * stroke);
    const late = Math.sin(phase - 0.95);
    const tip = mix(0.04, 0.1 + 0.62 * late - 0.25 * Math.max(0, -late), work) + manner.shrug * perch * 0.4 * late;
    armSize[0] = mix(1, 0.6, shut);
    handSize[0] = mix(1, 0.54, shut);
    handSize[2] = mix(1, 0.72, shut);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      reach(wrist, chest, spot, side * SHOULDER.x, SHOULDER.y, SHOULDER.z);
      aim(folded, mix(0.05 - 0.22 * work * stroke, 1.32, shut), side * mix(0.12, 1.66, shut), side * lift * open);
      within(spread, chest, folded);
      puppets.fix(this.arms[i], wrist, spread, armSize);
      reach(wrist, spread, wrist, side * ARM * armSize[0] * 0.985, 0.002, 0);
      aim(
        folded,
        mix(0.04 - 0.3 * work * late, 1.3, shut),
        side * mix(0.2, 2.02, shut),
        side * mix(lift + tip, 0.02, shut)
      );
      within(spread, chest, folded);
      puppets.fix(this.hands[i], wrist, spread, handSize);
    }
    if (this.shade) {
      const near = 1 - smooth(0.05, 1.6, air.y);
      puppets.frame(air.x, 0.03, air.z, air.yaw, scale);
      aim(folded, 0, 0);
      puppets.put(this.shade, 0, 0, 0, SHADOW, 0, 0, 0);
      if (near < 0.02) puppets.hide(this.shade);
    }
  }
}
