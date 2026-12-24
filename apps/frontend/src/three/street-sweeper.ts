import { hanging, LEFT, type Vec } from './figure-maths';
import { mix, Sculpt, smooth } from './figure-sculpt';
import { Mannequin, type Outfit } from './street-mannequin';
import type { Piece, Prop, Puppets } from './street-puppets';
import { strike } from './street-stance';

const SHAFT = 1.42;
const STROKE = 1.7;
const SHIFT = 13;

export const OVERALLS: Partial<Outfit> = {
  cut: 'jacket',
  weave: 'hiVis',
  coat: 0xe8752a,
  shirt: 0x2a2d35,
  trim: 0x2a2d35,
  legs: 0x23283a,
  shoes: 0x1c1916,
  gloves: 0x2b2f33,
  hat: { kind: 'beanie', colour: 0x1f2a44 },
  cowl: undefined,
  scarf: undefined,
  umbrella: undefined,
  bag: undefined,
  rucksack: undefined,
  phone: false,
};

const BROOM: Prop = {
  name: 'broom',
  model: (grain) => {
    const near = grain === 'near';
    return new Sculpt()
      .block([0, 0, 0], [0.44, 0.075, 0.05], { top: 0.8, tone: [0.1, 0.075, 0.05], foot: 0.7 })
      .block([0, 0.072, 0], [0.42, 0.035, 0.06], { tone: [0.42, 0.24, 0.12] })
      .bar([0, 0.1, 0], [0, SHAFT, 0], 0.014, 0.012, near ? 7 : 4, [0.55, 0.38, 0.2])
      .finish();
  },
};

const STEEL = [0.3, 0.32, 0.34] as const;
const TYRE = [0.03, 0.03, 0.032] as const;
const BIN = [0.028, 0.1, 0.07] as const;

const BARROW: Prop = {
  name: 'barrow',
  model: (grain) => {
    const columns = grain === 'near' ? 14 : 7;
    const sculpt = new Sculpt()
      .block([0, 0.13, 0.03], [0.42, 0.74, 0.4], { top: 1.16, belly: 0.02, tone: BIN, foot: 0.6 })
      .block([0, 0.87, 0.03], [0.52, 0.05, 0.5], { top: 0.86, belly: 0.03, tone: [0.04, 0.135, 0.095] })
      .bar([-0.24, 1.02, -0.4], [0.24, 1.02, -0.4], 0.015, 0.015, 6, TYRE)
      .bar([0, 0, 0.2], [0, 0.16, 0.2], 0.02, 0.02, 5, STEEL)
      .block([0.3, 0.2, 0.08], [0.02, 0.34, 0.24], { top: 0.9, tone: [0.36, 0.37, 0.38] })
      .bar([0.3, 0.5, 0.08], [0.3, 1.3, 0.08], 0.014, 0.014, 5, [0.5, 0.35, 0.2]);
    for (const side of [1, -1]) {
      sculpt
        .ball(side * 0.255, 0.17, -0.14, 0.032, 0.17, 0.17, columns, 8, TYRE)
        .ball(side * 0.272, 0.17, -0.14, 0.022, 0.1, 0.1, columns, 6, STEEL)
        .bar([side * 0.23, 0.72, -0.17], [side * 0.23, 1.02, -0.4], 0.014, 0.014, 6, STEEL);
    }
    return sculpt.finish();
  },
};

const BARROW_AT = [0.72, -0.62] as const;

export class Sweeper {
  private readonly figure: Mannequin;
  private readonly broom: Piece;
  private readonly barrow: Piece;
  private readonly shade: Piece;

  constructor(
    private readonly puppets: Puppets,
    outfit: Outfit,
    private readonly quirk: number,
    private readonly beside: 1 | -1 = 1
  ) {
    this.figure = new Mannequin(puppets, outfit);
    this.broom = puppets.piece(BROOM, 0xffffff);
    this.barrow = puppets.piece(BARROW, 0xffffff);
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
  }

  pose(x: number, z: number, yaw: number, t: number, ground: number) {
    const { figure, puppets } = this;
    const shift = ((t + this.quirk) % SHIFT) / SHIFT;
    const work = smooth(0, 0.05, shift) * smooth(0.76, 0.7, shift);
    const beat = ((t + this.quirk) / STROKE) * Math.PI * 2;
    const reach = Math.cos(beat) * work;
    const lift = 0.09 * Math.max(0, -Math.sin(beat)) * work;
    const breath = 0.004 * Math.sin(t * 1.4);

    figure.stand(x, ground, z, yaw);
    const head: Vec = [mix(0.06, 0.02, work) + 0.36 * reach, 0.005 + lift - 0.04 * work, mix(0.42, 0.74, work)];
    const grip: Vec = [-0.12 + 0.07 * reach, mix(1.32, 1.2, work) + breath, mix(0.36, 0.2, work)];
    const way = hanging(grip, head, LEFT);
    const along = (share: number): Vec => [
      mix(head[0], grip[0], share),
      mix(head[1], grip[1], share),
      mix(head[2], grip[2], share) - 0.02,
    ];
    strike(figure, {
      hips: [0.035 * reach, breath - 0.05 * work, -0.04 * work],
      pelvis: [0.1 * work, 0.1 * reach, 0],
      chest: [mix(0.02, 0.26, work), 0.3 * reach, 0.03 * reach],
      head: [mix(-0.04, 0.3, work), mix(0.5 * Math.sin(t * 0.31 + this.quirk), 0.2 * reach, work), 0],
      feet: [
        { at: [0.16, 0.08, 0.13], out: 0.25 },
        { at: [-0.14, 0.08, -0.12], out: 0.4 },
      ],
      hands: [
        { at: along(mix(0.86, 0.62, work)), still: true, curl: 1.45, pole: [0.8, -0.6, -0.3] },
        { at: along(1), still: true, curl: 1.45, pole: [-0.9, -0.4, -0.5] },
      ],
    });
    puppets.fix(this.broom, head, way);
    figure.darken(0, 0, 0.34, 0.36);

    puppets.frame(x, ground, z, yaw);
    const [bx, bz] = [this.beside * BARROW_AT[0], BARROW_AT[1]];
    puppets.put(this.barrow, bx, 0, bz, 1, 0, this.beside * 0.5);
    puppets.put(this.shade, bx, 0.006, bz, [0.42, 1, 0.42]);
  }
}
