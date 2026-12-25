import { mix, Sculpt, smooth } from './figure-sculpt';
import { aim, newAxis, newHeading, reach, spell, wrapped } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { tint } from './street-tint';
import { SIGNAL } from './street-walks';

const [SLATE, NAVY, CORAL, BUFF, INK, LEG] = [0x2f6f8f, 0x1b3f63, 0xf0825e, 0xf6dcae, 0x14161c, 0x7a5440].map((hex) =>
  tint(hex)
);

const BODY: Prop = {
  name: 'piper-body',
  model: (grain) => {
    const near = grain === 'near';
    const profile = [
      [-0.26, 0.118, 0.026, 0.006],
      [-0.12, 0.122, 0.026, 0.02],
      [-0.075, 0.125, 0.05, 0.046],
      [-0.01, 0.13, 0.066, 0.064],
      [0.05, 0.15, 0.06, 0.066],
      [0.088, 0.19, 0.044, 0.05],
      [0.105, 0.228, 0.04, 0.042],
      [0.125, 0.252, 0.034, 0.034],
      [0.148, 0.254, 0.018, 0.018],
      [0.2, 0.246, 0.002, 0.002],
    ] as const;
    const columns = near ? 10 : 6;
    const rings = near ? profile : profile.filter((_, i) => i !== 1 && i !== 6);
    const sculpt = new Sculpt().sheet(rings.length, columns, (r, c) => {
      const [z, y, rx, ry] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const below = Math.cos(angle) < 0.15;
      const beak = r >= rings.length - 2;
      const tone = beak ? INK : z < -0.1 ? NAVY : below && z > 0.1 ? CORAL : below && z > -0.08 ? BUFF : SLATE;
      return { x: Math.sin(angle) * rx, y: y + Math.cos(angle) * ry, z, tone };
    });
    for (const side of [-1, 1]) {
      sculpt.bar([side * 0.026, 0.09, 0.01], [side * 0.028, 0.004, 0.02], 0.007, 0.005, 4, LEG);
      sculpt.ball(side * 0.031, 0.262, 0.128, 0.008, 0.009, 0.009, 5, 4, INK);
      if (!near) continue;
      for (const toe of [-0.4, 0.4])
        sculpt.bar([side * 0.028, 0.006, 0.018], [side * 0.028 + toe * 0.03, 0.005, 0.062], 0.004, 0.003, 3, LEG);
    }
    return sculpt.finish();
  },
};

/** Opens like a fan when its owner sings. */
const FEATHER: Prop = {
  name: 'piper-crest',
  model: (grain) => {
    const columns = grain === 'near' ? 5 : 4;
    return new Sculpt()
      .tube(
        [
          { at: [0, 0, 0], rx: 0.008, ry: 0.004, tone: SLATE },
          { at: [0, 0.055, -0.012], rx: 0.013, ry: 0.004, tone: CORAL },
          { at: [0, 0.1, -0.03], rx: 0.021, ry: 0.005, tone: CORAL },
          { at: [0, 0.124, -0.042], rx: 0, ry: 0, tone: BUFF },
        ],
        columns
      )
      .finish();
  },
};

const WING: Prop = {
  name: 'piper-wing',
  model: (grain) => {
    const [rows, columns] = grain === 'near' ? [6, 5] : [3, 3];
    return new Sculpt()
      .sheet(
        rows,
        columns,
        (r, c) => {
          const [along, back] = [r / (rows - 1), c / (columns - 1)];
          return {
            x: along * (0.3 - 0.05 * back),
            y: 0.014 * Math.sin(Math.PI * back) * (1 - along),
            z: 0.07 - 0.085 * along ** 2 - back * mix(0.17, 0.035, along ** 1.7),
            tone: back > 0.7 ? NAVY : back > 0.45 ? BUFF : SLATE,
          };
        },
        false
      )
      .finish();
  },
};

const PERCH = 4.1;
const CANON = 0.42;
const FEATHERS = 5;
const TAKES_OFF = 18.6;
const FLIGHT = 6.4;
const TURN = Math.PI * 2;

interface Bird {
  body: Piece;
  crest: Piece[];
  wings: Piece[];
  shade: Piece;
  quirk: number;
}
interface Spot {
  angle: number;
  out: number;
  yaw: number;
}

const way = newHeading();
const at = newAxis();
const HERE = newAxis();

/** One sings, the next one answers, and the tune ends in a lap of the square. */
export class Pipers {
  private readonly birds: Bird[];
  private readonly spots: Spot[];

  constructor(
    private readonly puppets: Puppets,
    count: number,
    { sx, sz }: { sx: number; sz: number }
  ) {
    const corner = Math.atan2(sx, sz);
    this.birds = Array.from({ length: count }, (_, i) => ({
      body: puppets.piece(BODY, 0xffffff),
      crest: Array.from({ length: FEATHERS }, () => puppets.piece(FEATHER, 0xffffff)),
      wings: [0, 1].map(() => puppets.piece(WING, 0xffffff, 'thin')),
      shade: puppets.piece('shade', 0xffffff, 'shade'),
      quirk: i * 1.9,
    }));
    this.spots = this.birds.map((_, i) => {
      const side = (i - (count - 1) / 2) * 0.5;
      const x = sx * PERCH + sz * side + (i % 2) * 0.36 * sx;
      const z = sz * PERCH - sx * side + (i % 2) * 0.36 * sz;
      return { angle: Math.atan2(x, z), out: Math.hypot(x, z), yaw: corner + Math.PI + side * 0.7 };
    });
  }

  tick(t: number) {
    const { birds, spots } = this;
    const round = Math.floor(t / SIGNAL);
    const now = wrapped(t, SIGNAL);
    for (let i = 0; i < birds.length; i++) {
      const place = wrapped(i + round, birds.length);
      const from = spots[place];
      const to = spots[(place + 1) % birds.length];
      const k = (now - TAKES_OFF - place * CANON) / FLIGHT;
      if (k > 0 && k < 1) this.fly(birds[i], t, k, from, to);
      else this.sing(birds[i], t, now, place, k >= 1 ? to : from);
    }
  }

  private sing(bird: Bird, t: number, now: number, place: number, { angle, out, yaw }: Spot) {
    const { puppets } = this;
    const { quirk } = bird;
    const tune = wrapped(now, 6) - place * CANON;
    const song = spell(tune, 0, 0.25, 1.1, 1.5);
    const idle = 1 - song;
    const peck = idle * 0.75 * Math.max(0, Math.sin(t * 1.7 + quirk)) ** 8;
    const hop = 0.05 * Math.abs(Math.sin(Math.PI * smooth(0, 0.4, tune) * (tune < 0.4 ? 1 : 0)));
    const turn = yaw + 0.5 * Math.sin(t * 0.35 + quirk) * idle;
    puppets.frame(Math.sin(angle) * out, 0.014, Math.cos(angle) * out, turn, 1.35);
    puppets.put(bird.shade, 0, 0.01, 0, [0.09, 1, 0.15]);
    HERE[0] = 0;
    HERE[1] = hop;
    HERE[2] = 0;
    const pitch = peck - 0.34 * song + 0.05 * song * Math.sin(t * 24);
    aim(way, pitch, 0);
    puppets.fix(bird.body, HERE, way);
    this.crest(bird, song);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      aim(way, pitch, 0);
      reach(at, way, HERE, side * 0.052, 0.165, 0.03);
      SIZE[0] = side * 0.32;
      SIZE[1] = 1;
      SIZE[2] = 1.15;
      puppets.fix(bird.wings[i], at, aim(way, pitch, 0, -side * (1.25 - 0.25 * song)), SIZE);
    }
  }

  private crest({ crest }: Bird, open: number) {
    for (let j = 0; j < crest.length; j++) {
      const lean = (j - (crest.length - 1) / 2) * mix(0.14, 0.75, open);
      reach(at, way, HERE, 0, 0.278, 0.112);
      this.puppets.fix(crest[j], at, aim(CROWN, mix(-1.05, -0.15, open), 0, lean), mix(0.95, 1.3, open));
    }
  }

  private fly(bird: Bird, t: number, k: number, from: Spot, to: Spot) {
    const { puppets } = this;
    const lap = smooth(0, 1, k) * 0.35 + k * 0.65;
    const whole = to.angle - from.angle + TURN;
    const angle = from.angle + whole * lap;
    const aloft = smooth(0, 0.18, k) * smooth(1, 0.8, k);
    const out = mix(mix(from.out, to.out, k), 5.05, aloft);
    const up = 0.014 + (3 + 0.9 * Math.sin(k * 9 + bird.quirk)) * aloft;
    const flare = spell(k, 0, 0.02, 0.04, 0.1) + spell(k, 0.9, 0.96, 0.99, 1);
    puppets.frame(Math.sin(angle) * out, up, Math.cos(angle) * out, angle + Math.PI / 2, 1.35);
    puppets.put(bird.shade, 0, 0.012 - up / 1.35, 0, [0.09 * (1 - aloft * 0.4), 1, 0.15 * (1 - aloft * 0.4)]);
    HERE[0] = 0;
    HERE[1] = 0;
    HERE[2] = 0;
    aim(way, -0.12 - 0.5 * flare, 0, -0.32 * aloft);
    puppets.fix(bird.body, HERE, way);
    this.crest(bird, 0.2);
    const glide = smooth(0.35, 0.8, Math.sin(k * 21 + bird.quirk)) * aloft;
    const flap = mix(0.95 * Math.sin(t * 20 + bird.quirk), 0.16, glide);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      aim(way, -0.12 - 0.5 * flare, 0, -0.32 * aloft);
      reach(at, way, HERE, side * 0.045, 0.165, 0.02);
      SIZE[0] = side * 1.25;
      SIZE[1] = 1;
      SIZE[2] = 1.15;
      puppets.fix(bird.wings[i], at, aim(way, -0.2 - 0.4 * flare, 0, side * flap - 0.32 * aloft), SIZE);
    }
  }
}

const SIZE: [number, number, number] = [1, 1, 1];
const CROWN = newHeading();
