import { mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import { Manners } from './manners';
import { Mannequin, type Outfit } from './street-mannequin';
import { type Axis, aim, newAxis, newHeading, spell, wrapped } from './street-pose';
import type { Procession } from './street-procession';
import type { Piece, Prop, Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';
import { tint } from './street-tint';
import { newMoment } from './street-walks';

export const USHERS = { speed: 1.2, apart: 1.05 } as const;
/** Two steps in a second, on the move or marking time. */
const BEAT = 0.98;
const STEP = USHERS.speed / BEAT / 2;
const LESSON = 13;

const [PLUM, COPPER, CORAL, CREAM] = [0x4a2350, 0xd58a3e, 0xf2694a, 0xfbeccb].map((hex) => tint(hex));

const SHAKO: Prop = {
  name: 'usher-shako',
  model: (grain) => {
    const near = grain === 'near';
    const columns = near ? 18 : 9;
    const rings: readonly (readonly [y: number, out: number, tone: Tone])[] = [
      [0.118, 0.096, COPPER],
      [0.146, 0.098, COPPER],
      [0.147, 0.095, PLUM],
      [0.3, 0.112, PLUM],
      [0.301, 0.116, COPPER],
      [0.324, 0.116, COPPER],
      [0.325, 0, PLUM],
    ];
    const sculpt = new Sculpt().sheet(rings.length, columns, (r, c) => {
      const [y, out, tone] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      return { x: Math.sin(angle) * out, y, z: Math.cos(angle) * out * 1.1 - 0.008, tone };
    });
    const plumes = near ? 7 : 5;
    for (let i = 0; i < plumes; i++) {
      const lean = ((i / (plumes - 1)) * 2 - 1) * 0.95;
      const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
      sculpt.tube(
        [0, 0.45, 0.8, 1].map((k, r) => {
          const wide = [0.008, 0.026, 0.022, 0.002][r];
          return {
            at: [sin * 0.24 * k, 0.29 + cos * 0.24 * k, 0.1 - 0.05 * k * k] as const,
            rx: wide,
            ry: wide * 0.5,
            tone: r === 3 ? CREAM : i % 2 ? CORAL : CREAM,
          };
        }),
        near ? 6 : 4
      );
    }
    return sculpt.ball(0, 0.235, 0.112, 0.028, 0.028, 0.012, near ? 9 : 6, near ? 6 : 4, COPPER).finish();
  },
};

const BATON: Prop = {
  name: 'usher-baton',
  model: (grain) => {
    const near = grain === 'near';
    return new Sculpt()
      .bar([0, -0.42, 0], [0, 0.42, 0], 0.012, 0.012, near ? 7 : 4, CREAM)
      .ball(0, 0.47, 0, 0.062, 0.062, 0.062, near ? 11 : 6, near ? 7 : 4, COPPER)
      .ball(0, -0.44, 0, 0.026, 0.026, 0.026, near ? 7 : 5, 4, CORAL)
      .finish();
  },
};

const BOOT: Prop = {
  name: 'usher-boot',
  model: (grain) =>
    new Sculpt()
      .tube(
        [
          { at: [0, 0.2, -0.012], rx: 0.052, ry: 0.058, tone: COPPER },
          { at: [0, 0.172, -0.012], rx: 0.06, ry: 0.066, tone: COPPER },
          { at: [0, 0.168, -0.01], rx: 0.055, ry: 0.061, tone: CREAM },
          { at: [0, 0.02, 0], rx: 0.045, ry: 0.056, tone: CREAM },
          { at: [0, -0.03, 0.02], rx: 0.045, ry: 0.082, tone: CREAM },
          { at: [0, -0.058, 0.045], rx: 0.048, ry: 0.126, tone: CREAM },
          { at: [0, -0.062, 0.045], rx: 0.049, ry: 0.128, tone: PLUM },
          { at: [0, -0.078, 0.045], rx: 0.048, ry: 0.126, tone: PLUM },
          { at: [0, -0.078, 0.045], rx: 0, ry: 0, tone: PLUM },
        ],
        grain === 'near' ? 11 : 6
      )
      .finish(),
};

const GLOVE: Prop = {
  name: 'usher-glove',
  model: (grain) => {
    const near = grain === 'near';
    return new Sculpt()
      .ball(0, -0.012, 0.004, 0.032, 0.056, 0.044, near ? 9 : 6, near ? 7 : 4)
      .ball(0, 0.004, 0.044, 0.015, 0.03, 0.017, near ? 7 : 4, near ? 5 : 3, 0.95)
      .finish();
  },
};

const FACES = [0xe0ac86, 0x8c5839, 0xecc2a8, 0x6f432b, 0xd39a72];

const uniform = (i: number): Outfit =>
  castAs(i % 2 ? 'woman' : 'man', {
    cut: 'tunic',
    coat: 0x12665f,
    trim: 0xd58a3e,
    shirt: 0xf0c45a,
    legs: 0x4a2350,
    shoes: 0x1c1420,
    gloves: 0xfbf3e2,
    skin: FACES[i % FACES.length],
    hair: 0x2a1d16,
    hairstyle: i % 2 ? 'bun' : 'crop',
    hat: { kind: SHAKO, colour: 0xffffff },
    scale: 1,
    physique: { girth: i === 3 ? 1.12 : 0.98, shoulders: 1.06, hips: 0.98, legs: 1, head: 1 },
  });

interface Pace {
  phase: number;
  going: number;
  slump: number;
  proud: number;
}

interface Usher {
  figure: Mannequin;
  boots: Piece[];
  gloves: Piece[];
  manners: Manners;
}

/** The city's own guard of honour. One of them has never once been on the beat for long. */
export class Ushers {
  private readonly crew: Usher[];
  private readonly baton: Piece;
  private readonly m = newMoment();
  private readonly pace: Pace = { phase: 0, going: 0, slump: 0, proud: 0 };

  constructor(
    private readonly puppets: Puppets,
    private readonly line: Procession,
    count: number,
    private readonly ground: (x: number, z: number) => number
  ) {
    this.crew = Array.from({ length: count }, (_, i) => ({
      figure: new Mannequin(puppets, uniform(i)),
      boots: [0, 1].map(() => puppets.piece(BOOT, 0xffffff)),
      gloves: [0, 1].map(() => puppets.piece(GLOVE, 0xfbf3e2)),
      manners: new Manners(puppets.throng),
    }));
    this.baton = puppets.piece(BATON, 0xffffff);
  }

  tick(t: number) {
    const { crew, line, m, pace } = this;
    for (let i = 0; i < crew.length; i++) {
      line.at(t, i * USHERS.apart, m);
      crew[i].manners.mind(m, t);
      if (m.size < 0.02) {
        crew[i].figure.hide();
        for (const piece of [...crew[i].boots, ...crew[i].gloves]) this.puppets.hide(piece);
        if (i === 0) this.puppets.hide(this.baton);
        continue;
      }
      crew[i].figure.stand(m.x, this.ground(m.x, m.z), m.z, m.yaw, m.size);
      pace.phase = t * BEAT;
      pace.going = Math.min(1, m.pace / USHERS.speed);
      pace.slump = 0;
      pace.proud = 0;
      if (i === crew.length - 1) stray(t, pace);
      this.march(crew[i], t, i === 0);
    }
  }

  private march({ figure, boots, gloves }: Usher, t: number, leads: boolean) {
    const { pace, puppets } = this;
    const { phase, going, slump, proud } = pace;
    const beat = phase * Math.PI * 2;
    const swing = Math.sin(beat);
    const bounce = 0.022 * Math.abs(Math.cos(beat));
    foot(FEET[0], phase, going, 1);
    foot(FEET[1], phase + 0.5, going, -1);
    const pump = 0.1 * Math.abs(Math.sin(beat));
    HANDS[0][0] = 0.25;
    HANDS[0][1] = 0.9 + 0.1 * Math.abs(swing);
    HANDS[0][2] = 0.06 - 0.36 * swing * (0.45 + 0.55 * going);
    HANDS[1][0] = leads ? -0.3 : -0.25;
    HANDS[1][1] = leads ? 1.42 + pump : 0.9 + 0.1 * Math.abs(swing);
    HANDS[1][2] = leads ? 0.3 : 0.06 + 0.36 * swing * (0.45 + 0.55 * going);
    const palms = strike(figure, {
      hips: [0, bounce - 0.015, -0.01],
      pelvis: [0.01, 0.05 * swing, 0],
      chest: [0.02 + 0.12 * slump - 0.05 * proud, -0.09 * swing, 0],
      head: [-0.06 + 0.62 * slump - 0.16 * proud, 0.05 * Math.sin(t * 0.7) * (1 - slump), 0],
      feet: [
        { at: FEET[0].at, toe: FEET[0].toe, out: 0.08 },
        { at: FEET[1].at, toe: FEET[1].toe, out: 0.08 },
      ],
      hands: [
        { at: HANDS[0], curl: 1.1 },
        { at: HANDS[1], curl: 1.4 },
      ],
    });
    figure.darken(0, 0, 0.34, 0.42);
    for (let i = 0; i < 2; i++) {
      puppets.fix(boots[i], FEET[i].at, aim(way, FEET[i].toe, (i ? -1 : 1) * 0.08));
      puppets.fix(gloves[i], palms[i], figure.rig.hands[i].way);
    }
    const [, right] = palms;
    if (leads) puppets.put(this.baton, right[0], right[1] + 0.04, right[2] + 0.02, 1, 0.12, 0, 0.3 + 0.12 * swing);
  }
}

const way = newHeading();

interface Boot {
  at: Axis;
  toe: number;
}
const FEET: readonly [Boot, Boot] = [
  { at: newAxis(), toe: 0 },
  { at: newAxis(), toe: 0 },
];
const HANDS = [newAxis(), newAxis()] as const;

/** A planted boot travels back exactly as fast as its owner goes forward. */
function foot(out: Boot, phase: number, going: number, side: number) {
  const k = wrapped(phase, 1);
  const w = Math.max(0, (k - 0.5) * 2);
  const along = k < 0.5 ? 0.5 - 2 * k : smooth(0, 1, w) - 0.5;
  const lift = Math.sin(Math.PI * w);
  out.at[0] = side * 0.085;
  out.at[1] = 0.08 + 0.24 * lift;
  out.at[2] = along * STEP * going + 0.17 * lift;
  out.toe = 0.42 * lift * (1 - w);
}

function stray(t: number, pace: Pace) {
  const u = wrapped(t, LESSON);
  const found = spell(u, 6.4, 7, 9.4, 10.6);
  pace.phase += mix(0.25, 0, found);
  pace.slump = spell(u, 4.2, 4.7, 6.8, 7.2);
  pace.proud = spell(u, 7.1, 7.5, 9.6, 10.4);
}
