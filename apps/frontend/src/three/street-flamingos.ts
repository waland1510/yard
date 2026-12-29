import { mix, Sculpt, smooth } from './figure-sculpt';
import { aim, newAxis, newHeading, reach, spell, wrapped } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { tint } from './street-tint';
import { type Moment, newMoment, type Outing, SIGNAL } from './street-walks';

const [INK, IVORY, YOLK] = [0x1b1418, 0xfff0e4, 0xffe28a].map((hex) => tint(hex));

const TORSO: Prop = {
  name: 'flamingo-body',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [13, 16] : [7, 9];
    const sculpt = new Sculpt().tube(
      Array.from({ length: rows }, (_, r) => {
        const k = r / (rows - 1);
        const fat = Math.sin(Math.PI * k ** 0.8) ** 0.75;
        return {
          at: [0, 0.03 * Math.cos(k * 3) + 0.05 * smooth(0.7, 1, k), mix(-0.27, 0.23, k)] as const,
          rx: 0.118 * fat,
          ry: 0.128 * fat,
          tone: 0.92 + 0.12 * k,
        };
      }),
      columns,
      'z'
    );
    for (const side of [-1, 1])
      sculpt.tube(
        [
          [0.13, 0.05, 0],
          [0.1, 0.05, 0.07],
          [0, 0.045, 0.098],
          [-0.14, 0.03, 0.085],
          [-0.26, 0.005, 0.045],
          [-0.36, -0.03, 0],
        ].map(([z, y, tall], r) => ({
          at: [side * (0.1 - 0.012 * r), y, z] as const,
          rx: tall * 0.4,
          ry: tall,
          tone: r > 3 ? INK : 1.18 - 0.06 * r,
        })),
        near ? 10 : 6,
        'z'
      );
    return sculpt.finish();
  },
};

const LINK: Prop = {
  name: 'flamingo-neck',
  model: (grain) => {
    const rings = [
      [-0.32, 0],
      [-0.24, 0.24],
      [0, 0.35],
      [1, 0.33],
      [1.22, 0.23],
      [1.3, 0],
    ];
    return new Sculpt()
      .tube(
        rings.map(([y, wide]) => ({ at: [0, y, 0] as const, rx: wide, ry: wide * 1.08 })),
        grain === 'near' ? 10 : 6
      )
      .finish();
  },
};

const FACE: Prop = {
  name: 'flamingo-head',
  model: (grain) => {
    const near = grain === 'near';
    const sculpt = new Sculpt().ball(0, 0.012, 0.02, 0.041, 0.046, 0.062, near ? 12 : 7, near ? 8 : 5).tube(
      [
        { at: [0, 0.008, 0.06], rx: 0.026, ry: 0.032, tone: IVORY },
        { at: [0, 0, 0.1], rx: 0.024, ry: 0.031, tone: IVORY },
        { at: [0, -0.012, 0.132], rx: 0.022, ry: 0.028, tone: IVORY },
        { at: [0, -0.02, 0.139], rx: 0.0215, ry: 0.027, tone: INK },
        { at: [0, -0.055, 0.155], rx: 0.014, ry: 0.018, tone: INK },
        { at: [0, -0.085, 0.15], rx: 0, ry: 0, tone: INK },
      ],
      near ? 9 : 6,
      'z'
    );
    for (const side of [-1, 1]) {
      sculpt.ball(side * 0.034, 0.026, 0.042, 0.011, 0.014, 0.014, near ? 8 : 5, near ? 5 : 4, YOLK);
      sculpt.ball(side * 0.041, 0.027, 0.045, 0.006, 0.008, 0.008, 6, 4, INK);
    }
    return sculpt.finish();
  },
};

const shank = (foot: boolean): Prop => ({
  name: foot ? 'flamingo-shin' : 'flamingo-thigh',
  model: (grain) => {
    const columns = grain === 'near' ? 7 : 5;
    const sculpt = new Sculpt().bar([0, 0.01, 0], [0, -1, 0], foot ? 0.013 : 0.019, 0.011, columns);
    sculpt.ball(0, 0, 0, 0.021, foot ? 0.055 : 0.03, 0.021, columns, 4, 0.85);
    if (foot) {
      sculpt.sheet(
        3,
        5,
        (r, c) => {
          const angle = ((c / 4) * 2 - 1) * 0.62;
          const out = r === 0 ? 0 : 0.105 * (c % 2 ? 0.84 : 1);
          return {
            x: Math.sin(angle) * out,
            y: r === 2 ? -1.005 : r === 0 ? -0.975 : -0.988,
            z: Math.cos(angle) * out,
            tone: 0.9,
          };
        },
        false
      );
    }
    return sculpt.finish();
  },
});
const THIGH = shank(false);
const SHIN = shank(true);

const FAN: Prop = {
  name: 'flamingo-wing',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [7, 7] : [4, 5];
    const sculpt = new Sculpt();
    for (const under of [false, true])
      sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const out = r / (rows - 1);
          const back = under ? 1 - c / (columns - 1) : c / (columns - 1);
          const chord = 0.24 * (1 - 0.35 * out) * (r === rows - 1 ? 0.45 : 1);
          return {
            x: out * 0.52,
            y: (under ? -0.006 : 0.012) + 0.05 * Math.sin(out * 2.4) - 0.05 * back * back,
            z: 0.07 - 0.12 * out - back * chord,
            tone: back > 0.6 ? INK : under ? 0.86 : 1.06,
          };
        },
        false
      );
    return sculpt.finish();
  },
};

/** Between the ring of the skaters and the zebras. */
const POND = 4.1;
const JOINTS = 6;
const LINK_LONG = 0.098;
const HIGH = 0.74;
const THIGH_LONG = 0.33;
const SHIN_LONG = 0.36;
const PINKS = [0xff8fbf, 0xff6fa6, 0xffa9b8];
/** Pitch of every joint of the neck, from the shoulders up. The last number is the head. */
const PROUD = [1.0, 0.42, -0.42, -0.5, -0.12, 0.42, 0.34];
const PERISCOPE = [0.35, 0.05, -0.08, -0.05, 0.02, 0.1, 0.05];
const PREEN = [0.75, -0.15, -1.05, -1.75, -2.3, -2.75, -3.5];
const SUPPER = [1.35, 1.7, 2.05, 2.45, 2.75, 2.9, 2.75];
const DRILL = 7.5;

interface Bird {
  body: Piece;
  neck: Piece[];
  head: Piece;
  thighs: Piece[];
  shins: Piece[];
  wings: Piece[];
  shade: Piece;
  x: number;
  z: number;
  yaw: number;
  tall: number;
  late: number;
  quirk: number;
}

const way = newHeading();
const at = newAxis();
const tip = newAxis();
const HERE = newAxis();
const SIZE: [number, number, number] = [1, 1, 1];

export class Flamingos {
  private readonly birds: Bird[];
  private readonly alarms: number[] = [];
  private readonly loop: number;
  private readonly m: Moment = newMoment();

  constructor(
    private readonly puppets: Puppets,
    count: number,
    corner: { sx: number; sz: number },
    private readonly show: Outing | null
  ) {
    const { sx, sz } = corner;
    const inward = Math.atan2(-sx, -sz);
    this.birds = Array.from({ length: count }, (_, i) => {
      const side = i - (count - 1) / 2;
      const colour = PINKS[i % PINKS.length];
      const leg = 0xff7a8f;
      return {
        body: puppets.piece(TORSO, colour),
        neck: Array.from({ length: JOINTS }, () => puppets.piece(LINK, colour)),
        head: puppets.piece(FACE, colour),
        thighs: [0, 1].map(() => puppets.piece(THIGH, leg)),
        shins: [0, 1].map(() => puppets.piece(SHIN, leg)),
        wings: [0, 1].map(() => puppets.piece(FAN, colour, 'thin')),
        shade: puppets.piece('shade', 0xffffff, 'shade'),
        x: sx * POND + sz * side * 0.6,
        z: sz * POND - sx * side * 0.6,
        yaw: inward + side * 0.8 + sx * sz * 0.9,
        tall: 1.02 - 0.09 * ((i * 2) % 3),
        late: 0.16 * i,
        quirk: i * 2.3,
      };
    });
    this.loop = show?.period ?? SIGNAL;
    let near = false;
    for (let t = 0; show && t < this.loop; t += 0.1) {
      show.at(t, this.m, 0.5);
      const now = this.m.size > 0 && Math.hypot(this.m.x - sx * POND, this.m.z - sz * POND) < 2.4;
      if (now && !near) this.alarms.push(t);
      near = now;
    }
  }

  tick(t: number) {
    const { show, m, birds, loop } = this;
    let watching = 0;
    if (show) {
      show.at(t, m);
      const far = Math.hypot(m.x, m.z);
      watching = m.size * (1 - smooth(16, 24, far));
    }
    const now = wrapped(t, loop);
    for (const bird of birds) {
      let since = Infinity;
      for (const alarm of this.alarms) since = Math.min(since, wrapped(now - alarm - bird.late, loop));
      this.pose(bird, t, watching, since);
    }
  }

  private pose(bird: Bird, t: number, watching: number, since: number) {
    const { puppets, m } = this;
    const { quirk, tall } = bird;
    const flap = spell(since, 0, 0.25, 1.5, 2.1);
    const hop = 0.42 * Math.sin(Math.PI * Math.min(1, since / 1.9)) ** 0.8 * (since < 1.9 ? 1 : 0);

    const drill = wrapped(t, DRILL * 2);
    const other = drill > DRILL;
    const beat = wrapped(drill, DRILL);
    const change = spell(beat, 0, 0.3, 0.45, 0.8);
    const raised = other ? 1 : 0;

    const mood = wrapped(t + quirk * 3.1, 18);
    const preen = spell(mood, 6, 7.2, 10, 11.2) * (1 - watching) * (1 - flap);
    const supper = spell(mood, 12.5, 13.8, 16, 17.2) * (1 - watching) * (1 - flap);
    const alert = Math.max(watching * 0.85, flap);

    let gaze = 0.5 * Math.sin(t * 0.5 + quirk) * (1 - preen) * (1 - supper);
    if (watching > 0) {
      const aside = Math.atan2(m.x - bird.x, m.z - bird.z) - bird.yaw;
      gaze = mix(gaze, Math.max(-2.2, Math.min(2.2, Math.atan2(Math.sin(aside), Math.cos(aside)))), watching);
    }
    const bob = 0.012 * Math.sin(t * 1.6 + quirk) - 0.035 * change;
    puppets.frame(bird.x, 0.012 + hop, bird.z, bird.yaw, tall);
    puppets.block(0.17, 1.3);
    puppets.put(bird.shade, 0, 0.012 - hop / tall, 0, [0.2 * (1 - hop), 1, 0.3 * (1 - hop)]);

    const lean = 0.05 + 0.16 * supper - 0.3 * flap;
    const sway = (raised ? 1 : -1) * -0.05 * (1 - change) * (1 - flap);
    aim(way, lean, 0, sway);
    HERE[0] = 0;
    HERE[1] = HIGH + bob;
    HERE[2] = 0;
    puppets.fix(bird.body, HERE, way);

    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      const folded = (i === raised ? 1 - change : 0) * (1 - flap);
      const dangle = flap * (0.35 + 0.15 * Math.sin(t * 11 + i * 2));
      HERE[0] = 0;
      HERE[1] = HIGH + bob;
      HERE[2] = 0;
      aim(way, lean, 0, sway);
      reach(at, way, HERE, side * 0.045, -0.09, -0.02);
      const drop = (at[1] - 0.012) / (THIGH_LONG + SHIN_LONG);
      SIZE[0] = 1;
      SIZE[2] = 1;
      SIZE[1] = THIGH_LONG * mix(drop, 1, Math.max(folded, dangle));
      aim(way, -0.95 * folded + dangle * 0.5, 0, 0);
      puppets.fix(bird.thighs[i], at, way, SIZE);
      reach(tip, way, at, 0, -SIZE[1], 0);
      SIZE[1] = SHIN_LONG * mix(drop, 1, Math.max(folded, dangle));
      aim(way, 1.42 * folded + dangle * 1.1, 0, 0);
      puppets.fix(bird.shins[i], tip, way, SIZE);

      aim(way, lean, 0, sway);
      reach(at, way, HERE, side * 0.075, 0.07, 0.06);
      const beatOf = Math.sin(since * 17);
      aim(way, -0.15 + 0.2 * beatOf * flap, 0, side * (1.35 * (1 - flap) - flap * 0.75 * beatOf - 0.15 * flap));
      const spread = smooth(0, 0.35, flap);
      SIZE[0] = side * Math.max(1e-3, spread);
      SIZE[1] = spread;
      SIZE[2] = spread;
      if (spread < 0.01) puppets.hide(bird.wings[i]);
      else puppets.fix(bird.wings[i], at, way, SIZE);
    }

    aim(way, lean, 0, sway);
    HERE[0] = 0;
    HERE[1] = HIGH + bob;
    HERE[2] = 0;
    reach(at, way, HERE, 0, 0.055, 0.17);
    const calm = 1 - Math.max(preen, supper, alert);
    for (let j = 0; j <= JOINTS; j++) {
      const pitch =
        PROUD[j] * Math.max(0, calm) + PREEN[j] * preen + SUPPER[j] * supper * (1 - preen) + PERISCOPE[j] * alert;
      const swing = 0.05 * Math.sin(t * 1.1 + quirk + j * 0.5) * (1 - alert);
      const nibble = j === JOINTS ? 0.14 * (preen + supper) * Math.sin(t * 11) : 0;
      aim(way, pitch + swing + nibble, (gaze * (j + 0.6)) / JOINTS, 0);
      if (j === JOINTS) {
        puppets.fix(bird.head, at, way, 1.2);
        break;
      }
      const thin = mix(0.088, 0.064, j / JOINTS);
      SIZE[0] = thin;
      SIZE[1] = LINK_LONG;
      SIZE[2] = thin;
      puppets.fix(bird.neck[j], at, way, SIZE);
      reach(at, way, at, 0, LINK_LONG, 0);
    }
  }
}
