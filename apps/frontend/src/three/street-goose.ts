import { mix, Sculpt, smooth } from './figure-sculpt';
import { SWIRL } from './street-finery';
import { aim, newAxis, newHeading, reach } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { tint } from './street-tint';
import type { Moment } from './street-walks';

const [ORANGE, INK, GREY] = [0xf08a2c, 0x1a1614, 0xb9b2a4].map((hex) => tint(hex));

const BODY: Prop = {
  name: 'goose-body',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [12, 14] : [6, 7];
    const sculpt = new Sculpt().tube(
      Array.from({ length: rows }, (_, r) => {
        const k = r / (rows - 1);
        const fat = Math.sin(Math.PI * mix(0.05, 0.96, k) ** 0.86) ** 0.72;
        return {
          at: [0, 0.075 * (1 - k) ** 3 + 0.035 * k, mix(-0.33, 0.21, k)] as const,
          rx: 0.132 * fat,
          ry: 0.14 * fat,
          tone: 0.88 + 0.14 * k,
        };
      }),
      columns,
      'z'
    );
    for (const side of [-1, 1])
      sculpt.tube(
        [
          [0.13, 0.03, 0],
          [0.08, 0.035, 0.07],
          [-0.06, 0.04, 0.1],
          [-0.2, 0.06, 0.065],
          [-0.36, 0.095, 0],
        ].map(([z, y, tall], r) => ({
          at: [side * (0.108 - 0.014 * r), y, z] as const,
          rx: tall * 0.42,
          ry: tall,
          tone: r > 2 ? GREY : 1.04 - 0.05 * r,
        })),
        near ? 9 : 5,
        'z'
      );
    return sculpt.finish();
  },
};

const NECK: Prop = {
  name: 'goose-neck',
  model: (grain) =>
    new Sculpt()
      .tube(
        [
          [-0.3, 0],
          [-0.15, 0.3],
          [0.1, 0.36],
          [1, 0.33],
          [1.2, 0.22],
          [1.3, 0],
        ].map(([y, wide]) => ({ at: [0, y, 0] as const, rx: wide, ry: wide })),
        grain === 'near' ? 9 : 6
      )
      .finish(),
};

const HEAD: Prop = {
  name: 'goose-head',
  model: (grain) => {
    const near = grain === 'near';
    const sculpt = new Sculpt().ball(0, 0.016, 0.022, 0.044, 0.046, 0.064, near ? 11 : 7, near ? 7 : 5).tube(
      [
        { at: [0, 0.012, 0.062], rx: 0.03, ry: 0.034, tone: ORANGE },
        { at: [0, 0.004, 0.105], rx: 0.024, ry: 0.02, tone: ORANGE },
        { at: [0, -0.006, 0.15], rx: 0.021, ry: 0.011, tone: ORANGE },
        { at: [0, -0.009, 0.165], rx: 0, ry: 0, tone: INK },
      ],
      near ? 9 : 5,
      'z'
    );
    for (const side of [-1, 1]) sculpt.ball(side * 0.04, 0.032, 0.044, 0.008, 0.01, 0.01, 6, 4, INK);
    return sculpt.finish();
  },
};

const FOOT: Prop = {
  name: 'goose-foot',
  model: (grain) =>
    new Sculpt()
      .bar([0, 0.18, 0], [0, 0.012, 0], 0.017, 0.013, grain === 'near' ? 6 : 4)
      .sheet(
        2,
        5,
        (r, c) => {
          const angle = ((c / 4) * 2 - 1) * 0.6;
          const out = r === 0 ? 0 : 0.105 * (c % 2 ? 0.82 : 1);
          return { x: Math.sin(angle) * out, y: r === 0 ? 0.022 : 0.006, z: Math.cos(angle) * out - 0.02, tone: 0.92 };
        },
        false
      )
      .finish(),
};

const WING: Prop = {
  name: 'goose-wing',
  model: (grain) => {
    const [rows, columns] = grain === 'near' ? [6, 6] : [3, 4];
    const sculpt = new Sculpt();
    for (const under of [false, true])
      sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const out = r / (rows - 1);
          const back = under ? 1 - c / (columns - 1) : c / (columns - 1);
          return {
            x: out * 0.56,
            y: (under ? -0.005 : 0.01) + 0.05 * Math.sin(out * 2.4) - 0.04 * back * back,
            z: 0.08 - 0.1 * out - back * 0.27 * (1 - 0.72 * out ** 1.6),
            tone: back > 0.62 ? GREY : under ? 0.84 : 1.04,
          };
        },
        false
      );
    return sculpt.finish();
  },
};

const HIGH = 0.31;
const JOINTS = 4;
const LINK = 0.085;
const STRIDE = 0.34;
const PROUD = [0.5, 0.05, -0.18, 0.12, 0.08];
const LUNGE = [1.25, 1.05, 0.7, 0.3, 0.1];
const SIZE: [number, number, number] = [1, 1, 1];

const way = newHeading();
const at = newAxis();
const HERE = newAxis();

export class Goose {
  private readonly body: Piece;
  private readonly neck: Piece[];
  private readonly head: Piece;
  private readonly feet: Piece[];
  private readonly wings: Piece[];
  private readonly shade: Piece;
  private readonly wig: Piece | null;
  private readonly all: Piece[];

  constructor(
    private readonly puppets: Puppets,
    private readonly tall: number,
    private readonly quirk: number,
    { feathers = 0xf7f3e8, wig, neck = feathers }: { feathers?: number; wig?: number; neck?: number } = {}
  ) {
    this.body = puppets.piece(BODY, feathers);
    this.neck = Array.from({ length: JOINTS }, () => puppets.piece(NECK, neck));
    this.head = puppets.piece(HEAD, neck);
    this.feet = [0, 1].map(() => puppets.piece(FOOT, neck === feathers ? 0xf08a2c : neck, 'thin'));
    this.wings = [0, 1].map(() => puppets.piece(WING, feathers, 'thin'));
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.wig = wig === undefined ? null : puppets.piece(SWIRL, wig, 'hair');
    this.all = [this.body, ...this.neck, this.head, ...this.feet, ...this.wings, this.shade];
    if (this.wig) this.all.push(this.wig);
  }

  hide() {
    for (const piece of this.all) this.puppets.hide(piece);
  }

  /** `fuss` runs from a calm waddle to beating wings and a stretched neck. */
  pose(m: Moment, t: number, ground: number, fuss: number, gaze = 0) {
    if (m.size < 0.02) {
      this.hide();
      return;
    }
    const { puppets, tall, quirk } = this;
    const beat = (m.gone / STRIDE + quirk) * Math.PI * 2;
    const going = smooth(0.05, 0.5, m.pace);
    const roll = 0.15 * going * Math.sin(beat);
    const hop = 0.07 * fuss * Math.abs(Math.sin(t * 9 + quirk));
    puppets.frame(m.x, ground, m.z, m.yaw + 0.1 * going * Math.cos(beat), tall * m.size);
    puppets.block(0.18, 0.7);
    puppets.put(this.shade, 0, 0.012, 0, [0.24, 1, 0.36]);

    const up = HIGH + hop + 0.012 * going * Math.cos(beat * 2) + 0.006 * Math.sin(t * 1.8 + quirk);
    HERE[0] = 0.02 * going * Math.sin(beat);
    HERE[1] = up;
    HERE[2] = 0;
    puppets.fix(this.body, HERE, aim(way, -0.04 - 0.2 * fuss, 0, roll));

    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      const phase = beat + (i ? Math.PI : 0);
      const lift = Math.max(0, Math.sin(phase)) * 0.06 * going;
      const ahead = -Math.cos(phase) * STRIDE * 0.25 * going;
      puppets.put(this.feet[i], side * 0.068, lift + hop * 0.8, ahead, 1, lift * 7);

      aim(way, -0.04 - 0.2 * fuss, 0, roll);
      reach(at, way, HERE, side * 0.09, 0.06, 0.06);
      const spread = smooth(0.05, 0.5, fuss);
      if (spread < 0.02) puppets.hide(this.wings[i]);
      else {
        SIZE[0] = side * spread;
        SIZE[1] = spread;
        SIZE[2] = spread;
        const flap = 0.75 * Math.sin(t * 19 + quirk);
        puppets.fix(this.wings[i], at, aim(way, -0.15, 0, side * flap), SIZE);
      }
    }

    aim(way, -0.04, 0, roll);
    reach(at, way, HERE, 0, 0.05, 0.15);
    const thrust = 0.14 * going * Math.sin(beat * 2);
    for (let j = 0; j <= JOINTS; j++) {
      const pitch = mix(PROUD[j], LUNGE[j], fuss * 0.7) + (j < 2 ? thrust : j === 3 ? -thrust : 0);
      aim(way, pitch, (gaze * (j + 0.5)) / JOINTS, 0);
      if (j === JOINTS) break;
      const thin = mix(0.13, 0.1, j / JOINTS);
      SIZE[0] = thin;
      SIZE[1] = LINK * 1.15;
      SIZE[2] = thin;
      puppets.fix(this.neck[j], at, way, SIZE);
      reach(at, way, at, 0, LINK * 1.15, 0);
    }
    puppets.fix(this.head, at, way, 1.25);
    if (!this.wig) return;
    const slip = 0.12 * Math.sin(beat - 0.6) * going + 0.2 * fuss * Math.sin(t * 9);
    reach(at, way, at, 0, -0.018 + 0.05 * fuss, 0.004);
    puppets.fix(this.wig, at, aim(way, 0.02, gaze, slip), 0.72);
  }
}
