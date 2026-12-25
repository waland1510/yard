import { mix, smooth } from './figure-sculpt';
import { FAN_COLLAR, RUFF, SWIRL, TOWER } from './street-finery';
import { LensDrone } from './street-lens';
import { FLAT, Mannequin } from './street-mannequin';
import { type Axis, aim, newAxis, newHeading, spell, wrapped } from './street-pose';
import type { Piece, Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';
import { SIGNAL } from './street-walks';

const ROAD_Y = 0.02;
const STAGE = 6.7;
const HOLD = 3.4;
const TURN = Math.PI * 2;

type Turn = readonly [number, number, number];
interface Attitude {
  left: Turn;
  right: Turn;
  chest: Turn;
  head: Turn;
  hip: number;
}

const ATTITUDES: readonly Attitude[] = [
  {
    left: [0.22, 1.02, 0.02],
    right: [-0.36, 1.86, 0.02],
    chest: [-0.08, 0.25, 0.1],
    head: [-0.2, 0.3, 0.12],
    hip: 0.06,
  },
  {
    left: [0.1, 1.5, 0.2],
    right: [-0.23, 1.02, 0.03],
    chest: [0.02, -0.35, -0.08],
    head: [0.02, 0.55, -0.14],
    hip: -0.06,
  },
  { left: [0.42, 1.76, -0.02], right: [-0.42, 1.76, -0.02], chest: [-0.14, 0, 0], head: [-0.3, 0, 0], hip: 0 },
  { left: [0.24, 1.0, 0.0], right: [-0.3, 1.74, -0.04], chest: [0, 0.7, 0.06], head: [-0.05, -0.55, 0.1], hip: 0.07 },
];
const SULK: Attitude = {
  left: [0.23, 1.02, 0.04],
  right: [-0.23, 1.02, 0.04],
  chest: [0.05, 0, 0],
  head: [0.06, 0.5, 0.06],
  hip: 0.05,
};
/** Something else catches the camera's eye here, once in every signal. */
const BORED = { from: 19.4, to: 26.4 } as const;

const hands = [newAxis(), newAxis()] as const;
const chest = newAxis();
const head = newAxis();

function blend(out: Axis, a: Turn, b: Turn, k: number) {
  for (let i = 0; i < 3; i++) out[i] = mix(a[i], b[i], k);
}
const lean = (out: Axis, to: Turn, k: number) => {
  for (let i = 0; i < 3; i++) out[i] = mix(out[i], to[i], k);
};

export class Poser {
  private readonly figure: Mannequin;
  private readonly drone: LensDrone;

  constructor(
    puppets: Puppets,
    private readonly angle: number,
    fine = true
  ) {
    this.figure = new Mannequin(
      puppets,
      castAs('woman', {
        cut: 'gown',
        coat: 0x7a4fc9,
        trim: 0xf0c45a,
        skin: 0xf3e9e2,
        hair: 0xe3b13f,
        hairstyle: TOWER,
        hat: { kind: FAN_COLLAR, colour: 0xf0c45a, look: 'thin' },
        scale: 1.02,
        physique: { girth: 0.94, shoulders: 1.04, hips: 1.05, legs: 1.02, head: 0.98 },
      })
    );
    this.drone = new LensDrone(puppets, 0.7, fine);
  }

  tick(t: number) {
    const { figure, angle } = this;
    const beat = t / HOLD;
    const i = Math.floor(beat);
    const share = beat - i;
    const snap = smooth(0.02, 0.17, share);
    const now = ATTITUDES[wrapped(i, ATTITUDES.length)];
    const last = ATTITUDES[wrapped(i - 1, ATTITUDES.length)];
    const u = wrapped(t, SIGNAL);
    const alone = spell(u, BORED.from + 0.7, BORED.from + 1.5, BORED.to - 0.4, BORED.to + 0.2);
    blend(hands[0], last.left, now.left, snap);
    blend(hands[1], last.right, now.right, snap);
    blend(chest, last.chest, now.chest, snap);
    blend(head, last.head, now.head, snap);
    lean(hands[0], SULK.left, alone);
    lean(hands[1], SULK.right, alone);
    lean(chest, SULK.chest, alone);
    lean(head, SULK.head, alone);
    const hip = mix(mix(last.hip, now.hip, snap), SULK.hip, alone);
    const huff = alone * 0.05 * Math.max(0, Math.sin(t * 7));
    const [x, z] = [Math.sin(angle) * STAGE, Math.cos(angle) * STAGE];
    figure.stand(x, ROAD_Y, z, angle + Math.PI);
    strike(figure, {
      hips: [hip, -0.015 + 0.008 * Math.sin(t * 1.4), 0],
      pelvis: [0, chest[1] * 0.4, -hip * 1.6],
      chest: [chest[0], chest[1], chest[2]],
      head: [head[0] - huff, head[1] + chest[1] * 0.4, head[2]],
      hands: [
        { at: hands[0], curl: 0.3 },
        { at: hands[1], curl: 0.3 },
      ],
    });
    figure.darken(0, -0.04, 0.42, 0.48);

    const bored = spell(u, BORED.from, BORED.from + 1.1, BORED.to - 1.1, BORED.to);
    const around = 0.62 * Math.sin(t * 0.42) * (1 - bored);
    const reach = mix(1.55, 1.75, bored);
    const yawed = angle + Math.PI + around;
    const dx = x + Math.sin(yawed) * reach;
    const dz = z + Math.cos(yawed) * reach;
    const flash = spell(share, 0.24, 0.27, 0.3, 0.42) * (1 - bored);
    const up = 1.62 + 0.16 * Math.sin(t * 0.9) + 0.75 * bored;
    const swivel = bored * (2.1 + 0.7 * Math.sin((u - BORED.from) * 1.1));
    this.drone.pose(t, dx, up, dz, yawed + Math.PI + swivel, 0.1 + 0.12 * bored, 0.2 * Math.cos(t * 0.42), flash);
  }
}

const ROUND = SIGNAL;
const HIGH = 4.3;

/** A second camera on patrol: it glides to one side of the square after another and looks about. */
export class Patrol {
  private readonly drone: LensDrone;

  constructor(
    puppets: Puppets,
    private readonly start: number
  ) {
    this.drone = new LensDrone(puppets, 3.1);
  }

  tick(t: number) {
    const leg = (t / ROUND) * 4 + this.start;
    const i = Math.floor(leg);
    const share = leg - i;
    const glide = smooth(0.52, 1, share);
    const angle = ((i + glide) / 4) * TURN + 0.4;
    const out = 6.3;
    const moving = 4 * glide * (1 - glide);
    const look = spell(share, 0.05, 0.2, 0.44, 0.56) * 1.1 * Math.sin(share * 11 + i * 1.7);
    const [x, z] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const yaw = angle + mix(look, Math.PI / 2, moving);
    this.drone.pose(t, x, HIGH + 0.25 * Math.sin(t * 0.5), z, yaw, 0.42 - 0.2 * moving, -0.22 * moving, 0);
  }
}

const GUST = 10;
const tilt = newHeading();
const WIG_SIZE: [number, number, number] = [1, 1, 1];

/** A private war between one tall wig and the wind. */
export class WindyWig {
  private readonly figure: Mannequin;
  private readonly wig: Piece;

  constructor(
    private readonly puppets: Puppets,
    private readonly angle: number
  ) {
    this.figure = new Mannequin(
      puppets,
      castAs('woman', {
        cut: 'dress',
        coat: 0xe3b13f,
        trim: 0xf4f1ea,
        legs: 0x7a4fc9,
        shoes: 0x7a4fc9,
        skin: 0x8c5839,
        hair: 0x1c1512,
        hairstyle: 'crop',
        gloves: 0xf4f1ea,
        hat: { kind: RUFF, colour: 0xfaf5e8 },
        physique: { girth: 0.96, shoulders: 1.1, hips: 1.04, legs: 1, head: 0.98 },
      })
    );
    this.wig = puppets.piece(SWIRL, 0x27b3a6, 'hair');
  }

  tick(t: number) {
    const { figure, puppets, angle, wig } = this;
    const u = wrapped(t, GUST);
    const gust = spell(u, 1.5, 2.4, 5.6, 6.6);
    const off = spell(u, 2.9, 3.4, 4.5, 5.1);
    const pat = spell(u, 6.8, 7.4, 8.6, 9.3);
    const shake = gust * Math.sin(t * 15) * 0.02;
    const [x, z] = [Math.sin(angle) * STAGE, Math.cos(angle) * STAGE];
    figure.stand(x, ROAD_Y, z, angle + Math.PI - 0.35);
    const grab = Math.max(gust, pat);
    const high = 1.9 + 0.16 * off + 0.03 * pat * Math.abs(Math.sin(t * 7));
    const wide = mix(0.17, 0.13, off);
    const arc = 0.24 * Math.sin(Math.PI * grab);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      hands[i][0] = mix(side * 0.25, side * wide + 0.12 * off + 0.1 * gust, grab) + side * arc;
      hands[i][1] = mix(0.9, high, grab);
      hands[i][2] = mix(0.06, 0.02, grab);
    }
    const slant = 0.17 * gust;
    strike(figure, {
      hips: [-0.06 * gust, -0.02 - 0.05 * gust, 0],
      pelvis: [0.02, 0, slant * 0.4],
      chest: [0.05 * gust, 0.1 * Math.sin(t * 0.6) * (1 - gust), slant + shake],
      head: [0.1 * gust - 0.25 * off, 0.3 * Math.sin(t * 0.55) * (1 - grab), slant * 0.5 - shake],
      feet: [
        { at: [0.1 + 0.05 * gust, 0.08, 0.02], out: 0.2 },
        { at: [-0.1 - 0.16 * gust, 0.08, -0.03], out: 0.25 },
      ],
      hands: [
        { at: hands[0], curl: 0.5, pole: [1, mix(-0.5, 0.1, grab), mix(-0.7, 0.2, grab)] },
        { at: hands[1], curl: 0.5, pole: [-1, mix(-0.5, 0.1, grab), mix(-0.7, 0.2, grab)] },
      ],
    });
    figure.darken(0, 0, 0.36, 0.36);
    const { neck } = figure.rig;
    HERE[0] = neck[0] + 0.02 * gust + 0.13 * off;
    HERE[1] = neck[1] + 0.02 + 0.13 * off;
    HERE[2] = neck[2];
    for (let i = 0; i < 3; i++) WIG_SIZE[i] = FLAT[i] * 0.99;
    aim(tilt, 0.04 * gust, 0.25 * off, -slant * 0.6 - 0.34 * off + shake * 4);
    puppets.fix(wig, HERE, tilt, WIG_SIZE);
  }
}
const HERE = newAxis();
