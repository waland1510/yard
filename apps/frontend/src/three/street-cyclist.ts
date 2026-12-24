import { bearing, stretched, type Vec } from './figure-maths';
import { Mannequin, type Outfit } from './street-mannequin';
import type { Piece, Puppets } from './street-puppets';
import type { Moment } from './street-walks';

const WHEEL = 0.33;
const CRANK: Vec = [0, 0.3, -0.04];
const PEDAL = 0.165;

interface Load {
  books?: readonly number[];
  parcel?: number;
}

export class Cyclist {
  private readonly bike: Piece;
  private readonly wheels: Piece[];
  private readonly cranks: Piece[];
  private readonly rider: Mannequin;
  private readonly lamps: Piece[];
  private readonly rack: Piece | null;
  private readonly books: { piece: Piece; size: Vec; turn: number }[];
  private readonly parcel: { piece: Piece; size: Vec }[];
  private readonly all: Piece[];
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    outfit: Outfit,
    paint: number,
    { books = [], parcel }: Load = {}
  ) {
    this.bike = puppets.piece('bike', paint);
    this.wheels = [0, 1].map(() => puppets.piece('wheel', 0xc4c7cb));
    this.cranks = [0, 1].map(() => puppets.piece('limb', 0x3a3d42));
    this.rider = new Mannequin(puppets, {
      ...outfit,
      hairstyle: 'crop',
      hat: outfit.hat ?? { kind: 'helmet', colour: paint },
      scale: 1,
    });
    this.lamps = [puppets.piece('ball', 0xfff2cc, 'glow'), puppets.piece('ball', 0xff2a1f, 'glow')];
    this.rack = books.length > 0 ? puppets.piece('box', 0x2a2622) : null;
    this.books = books.map((colour, i) => ({
      piece: puppets.piece('box', colour),
      size: [0.3 - (i % 3) * 0.035, 0.055 + (i % 4) * 0.014, 0.23 - (i % 2) * 0.03],
      turn: ((i * 37) % 11) * 0.06 - 0.3,
    }));
    this.parcel =
      parcel === undefined
        ? []
        : [
            { piece: puppets.piece('box', parcel), size: [0.42, 0.44, 0.38] },
            { piece: puppets.piece('box', 0xc9ccd0), size: [0.424, 0.025, 0.384] },
            { piece: puppets.piece('box', 0x17181b), size: [0.43, 0.03, 0.39] },
          ];
    this.all = [
      this.bike,
      ...this.wheels,
      ...this.cranks,
      ...this.lamps,
      ...(this.rack ? [this.rack] : []),
      ...this.books.map(({ piece }) => piece),
      ...this.parcel.map(({ piece }) => piece),
    ];
  }

  pose(m: Moment, t: number, ground: number) {
    const { puppets, rider } = this;
    const { rig } = rider;
    if (m.size < 0.02) {
      if (this.gone) return;
      this.gone = true;
      rider.hide();
      for (const piece of this.all) puppets.hide(piece);
      return;
    }
    this.gone = false;
    rider.stand(m.x, ground, m.z, m.yaw, m.size);
    const roll = m.gone / WHEEL;
    const pedal = roll * -0.42;
    rider.darken(0, 0, 0.3, 0.85);
    puppets.put(this.bike, 0, 0, 0);
    puppets.put(this.wheels[0], 0, WHEEL, 0.52, WHEEL, roll);
    puppets.put(this.wheels[1], 0, WHEEL, -0.52, WHEEL, roll);
    puppets.put(this.lamps[0], 0, 0.95, 0.42, 0.028);
    puppets.put(this.lamps[1], 0, 0.78, -0.24, 0.022);

    const sway = 0.03 * Math.sin(pedal);
    const lean = 0.62;
    const hips: Vec = [0.012 * Math.sin(pedal), 0.985, -0.2];
    const back = bearing(lean, 0, -sway * 0.5);
    rig.trunk(hips, bearing(lean * 0.6, 0, sway * 1.4), back);
    for (const i of [0, 1]) {
      const side = i ? -1 : 1;
      const turn = pedal + (i ? Math.PI : 0);
      const at: Vec = [side * 0.105, CRANK[1] - PEDAL * Math.cos(turn), CRANK[2] + PEDAL * Math.sin(turn)];
      puppets.rod(this.cranks[i], [side * 0.062, CRANK[1], CRANK[2]], [side * 0.075, at[1], at[2]], 0.011);
      const tilt = 0.22 + 0.2 * Math.sin(turn + 2.4);
      rig.leg(i, [at[0], at[1] + 0.03 + 0.13 * Math.sin(tilt) + 0.07, at[2] - 0.115], tilt, 0.06);
      rig.arm(i, [side * 0.262, 1.095, 0.215], 1.7, [side * 0.8, -0.5, -0.4]);
    }
    const glance = 0.25 * Math.max(0, Math.sin(t * 0.8 + m.x)) ** 4;
    rider.face(bearing(0.12, glance));

    this.parcel.forEach(({ piece, size }, i) => {
      puppets.fix(piece, rig.onChest(0, [1.27, 1.16, 1.485][i], -0.33), stretched(back, ...size));
    });
    if (this.rack) puppets.put(this.rack, 0, 0.71, -0.5, [0.14, 0.02, 0.36]);
    let y = 0.72;
    this.books.forEach(({ piece, size, turn }, i) => {
      const wobble = Math.sin(t * 2.3 + i * 0.12) * 0.0028 * i * i;
      puppets.put(piece, wobble + Math.sin(i * 2.1) * 0.02, y + size[1] / 2, -0.5, size, 0, turn, -wobble * 1.6);
      y += size[1] + 0.003;
    });
  }
}
