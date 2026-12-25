import { bearing, type Vec } from './figure-maths';
import { mix, smooth } from './figure-sculpt';
import { Mannequin } from './street-mannequin';
import { type Axis, newAxis, spell } from './street-pose';
import type { Piece, Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';

/** The order of a minute, in seconds. Everybody in the street who has to do with the post keeps to it. */
export const POST = {
  drop: 8.4,
  caught: 9.8,
  shouts: 12,
  bursts: 20,
  second: 37.4,
  lands: 38.9,
  found: 45,
  read: 46.4,
  away: 56,
} as const;

type Hands = readonly [left: Vec, right: Vec];

const both = (x: number, y: number, z: number): Hands => [
  [x, y, z],
  [-x, y, z],
];

const REST = both(0.255, 0.9, 0.07);
const BECKON = both(0.17, 1.84, 0.26);
const HOLD = both(0.115, 1.2, 0.33);
const EARS = both(0.128, 1.53, 0.045);
const FOLDED: Hands = [
  [-0.1, 1.15, 0.25],
  [0.09, 1.2, 0.275],
];
const SEEK = both(0.44, 1.17, 0.19);
const PLUCK: Hands = [
  [0.24, 0.95, 0.12],
  [-0.12, 1.87, 0.08],
];
const READ = both(0.13, 1.27, 0.31);
const TUCK: Hands = [
  [0.24, 0.95, 0.1],
  [0.07, 1.17, 0.17],
];
const SETTLE: Hands = [
  [0.25, 0.92, 0.08],
  [-0.15, 1.72, 0.09],
];

const DOWN: Hands = [
  [0.5, -0.55, -0.75],
  [-0.5, -0.55, -0.75],
];
const OUT: Hands = [
  [1, -0.35, -0.1],
  [-1, -0.35, -0.1],
];

const GESTURES = [FOLDED, BECKON, HOLD, EARS, SETTLE, SEEK, PLUCK, READ, TUCK] as const;
const blend = new Float32Array(GESTURES.length);
const palms = [newAxis(), newAxis()] as const;
const elbows = [newAxis(), newAxis()] as const;

export const voice = (u: number) =>
  smooth(-0.35, 0.75, Math.sin(u * 9.1) + 0.55 * Math.sin(u * 14.3 + 1)) *
  spell(u, POST.shouts, POST.shouts + 0.2, POST.bursts - 0.2, POST.bursts);

export class Addressee {
  readonly palms = newAxis();
  readonly crown = newAxis();
  readonly nose = newAxis();
  private readonly figure: Mannequin;
  private readonly hat: Piece;
  private readonly sin: number;
  private readonly cos: number;

  constructor(
    puppets: Puppets,
    private readonly x: number,
    private readonly z: number,
    readonly yaw: number,
    private readonly ground: number
  ) {
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
    this.figure = new Mannequin(
      puppets,
      castAs('man', {
        cut: 'robe',
        coat: 0xb4622a,
        trim: 0xe6c274,
        shirt: 0xe6c274,
        shoes: 0x3a2417,
        skin: 0xecc0a0,
        hair: 0xc9732e,
        hairstyle: 'none',
        beard: true,
        scarf: 0x2f6f6a,
        physique: { girth: 1.24, shoulders: 0.96, hips: 0.98, legs: 0.94, head: 1.06 },
        scale: 0.97,
      })
    );
    this.hat = puppets.piece('wizard', 0x2f6f6a);
  }

  private world(out: Axis, [x, y, z]: Vec) {
    const { scale } = this.figure.outfit;
    out[0] = this.x + (x * this.cos + z * this.sin) * scale;
    out[1] = this.ground + y * scale;
    out[2] = this.z + (z * this.cos - x * this.sin) * scale;
  }

  pose(u: number, t: number) {
    const { figure } = this;
    const { puppets, rig, outfit } = figure;
    const shout = voice(u);
    const scolded = spell(u, POST.shouts - 0.3, POST.shouts, POST.bursts + 0.3, POST.bursts + 1.4);
    const cowed = spell(u, POST.second - 1.6, POST.second - 0.9, POST.lands + 3.2, POST.lands + 4.1);
    const beckon = spell(u, 4.6, 5.8, POST.caught, POST.caught + 0.6);
    const hold = spell(u, POST.caught - 0.1, POST.caught + 0.5, POST.shouts - 0.5, POST.shouts - 0.2);
    const seek = spell(u, POST.lands + 3.6, POST.lands + 4.3, POST.found - 0.9, POST.found - 0.4);
    const pluck = spell(u, POST.found - 0.8, POST.found, POST.found + 0.5, POST.read);
    const read = spell(u, POST.read - 0.7, POST.read, POST.away - 2, POST.away - 1.2);
    const tuck = spell(u, POST.away - 1.8, POST.away - 1, POST.away, POST.away + 0.9);
    const settle = spell(u, POST.bursts + 1.2, POST.bursts + 1.9, POST.bursts + 2.8, POST.bursts + 3.6);
    const cross = spell(u, 24.6, 25.4, POST.second - 2.1, POST.second - 1.6);
    const ears = Math.max(scolded, cowed);
    const dread = spell(u, POST.caught + 0.5, POST.shouts - 0.4, POST.shouts, POST.shouts + 0.4);

    const breath = 0.004 * Math.sin(t * 1.7);
    const wave = beckon * spell(u, 4.8, 5.6, POST.drop - 0.6, POST.drop) * 0.07 * Math.sin(t * 9);
    const shake = 0.012 * (dread + scolded * shout) * Math.sin(t * 43);
    const tap = cross * Math.max(0, Math.sin(t * 7)) * smooth(0.1, 0.4, Math.sin(t * 0.8));
    const squash = 0.06 * scolded + 0.17 * cowed;
    const lean = 0.03 - scolded * (0.22 + 0.1 * shout) + cowed * 0.42 - beckon * 0.12 + read * 0.05;

    blend[0] = cross;
    blend[1] = beckon;
    blend[2] = hold;
    blend[3] = ears;
    blend[4] = settle;
    blend[5] = seek;
    blend[6] = pluck;
    blend[7] = read;
    blend[8] = tuck;
    for (let i = 0; i < 2; i++) {
      const palm = palms[i];
      for (let k = 0; k < 3; k++) {
        palm[k] = REST[i][k];
        for (let j = 0; j < GESTURES.length; j++) palm[k] = mix(palm[k], GESTURES[j][i][k], blend[j]);
        elbows[i][k] = mix(DOWN[i][k], OUT[i][k], Math.max(ears, cross * 0.6, settle * 0.6, seek * 0.4));
      }
      palm[0] += wave + shake;
      palm[1] += breath;
    }

    figure.stand(this.x, this.ground, this.z, this.yaw);
    const upturned = -0.42 * beckon - 0.22 * scolded + 0.34 * cowed + 0.24 * (hold + read) - 0.3 * seek;
    const puzzled = seek * Math.sin((u - POST.lands) * 4.4) * 0.8;
    const wary = cross * 0.5 * Math.sin(t * 0.7) + settle * 0.14 * Math.sin(t * 13);
    const gaze = bearing(
      upturned - 0.05 * scolded * shout,
      puzzled + wary + shake * 2,
      0.16 * cowed + 0.06 * Math.sin(t * 0.6) * cross
    );
    const [left, right] = strike(figure, {
      hips: [0.02 * Math.sin(t * 0.4) + shake, -squash, -0.02 - 0.05 * scolded - 0.08 * cowed],
      pelvis: [lean * 0.4, 0, 0],
      chest: [lean, shake * 3, 0],
      feet: [
        { at: [0.11, 0.08, 0.03 - 0.06 * scolded], out: 0.3 },
        { at: [-0.11, 0.08 + tap * 0.02, -0.02 + 0.09 * scolded], out: 0.3, toe: -0.3 * tap },
      ],
      hands: [
        { at: palms[0], pole: elbows[0], curl: 0.3 + 0.4 * read },
        { at: palms[1], pole: elbows[1], curl: 0.3 + 0.4 * read },
      ],
    });
    figure.face(gaze);

    const { neck } = rig;
    const [, up, front] = gaze;
    const hop =
      0.1 * shout + 0.42 * spell(u, POST.bursts - 0.05, POST.bursts + 0.25, POST.bursts + 0.3, POST.bursts + 0.75);
    const { head } = outfit.physique;
    const askew = 0.22 * spell(u, POST.shouts, POST.shouts + 1, POST.bursts + 1.8, POST.bursts + 2.6);
    const brim = bearing(
      upturned * 0.9 - hop * 0.5,
      puzzled + wary,
      askew + 0.16 * cowed + 0.12 * Math.sin(t * 11) * shout
    );
    puppets.fix(this.hat, [neck[0], neck[1] + hop, neck[2]], brim, [head * 1.1, head * 1.08, head * 1.1]);

    const tip = 0.43 * head;
    const [, over] = brim;
    this.world(this.crown, [neck[0] + over[0] * tip, neck[1] + hop + over[1] * tip, neck[2] + over[2] * tip]);
    this.world(this.palms, [
      mix((left[0] + right[0]) / 2, right[0], Math.max(pluck * (1 - read), tuck)),
      mix((left[1] + right[1]) / 2, right[1], Math.max(pluck * (1 - read), tuck)),
      mix((left[2] + right[2]) / 2, right[2], Math.max(pluck * (1 - read), tuck)) + 0.05,
    ]);
    this.world(this.nose, [
      neck[0] + front[0] * 0.8 + up[0] * 0.05,
      1.56 - 0.02 * scolded,
      Math.max(0.62, neck[2] + front[2] * 0.8),
    ]);
    figure.darken(0, 0, 0.4, 0.42);
  }
}
