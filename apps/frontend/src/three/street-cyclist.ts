import type { Outfit } from './street-person';
import { bend, type Piece, type Puppets, type Vec } from './street-puppets';
import type { Moment } from './street-walks';

const WHEEL = 0.33;
const CRANK: Vec = [0, 0.32, -0.02];

export class Cyclist {
  private readonly wheels: Piece[];
  private readonly frame: Piece[];
  private readonly saddle: Piece;
  private readonly basket: Piece;
  private readonly torso: Piece;
  private readonly head: Piece;
  private readonly onHead: Piece[];
  private readonly limbs: Piece[][];
  private readonly hands: Piece[];
  private readonly lamps: Piece[];
  private readonly shade: Piece;
  private readonly books: { piece: Piece; size: Vec; turn: number }[];
  private readonly all: Piece[];
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    outfit: Outfit,
    paint: number,
    books: readonly number[] = []
  ) {
    const { skin, hair, coat, legs, hat } = outfit;
    this.wheels = [0, 1].map(() => puppets.piece('wheel', 0xd9dce0));
    this.frame = [0, 1, 2, 3, 4, 5, 6].map((i) => puppets.piece('limb', i < 5 ? paint : 0x2a2622));
    this.saddle = puppets.piece('ball', 0x5a3a24);
    this.basket = puppets.piece('box', 0xb98a55);
    this.torso = puppets.piece('jacket', coat);
    this.head = puppets.piece('head', skin);
    this.onHead = [puppets.piece('hair', hair), puppets.piece(hat?.kind ?? 'cap', hat?.colour ?? paint)];
    this.limbs = [0, 1].map(() => [
      puppets.piece('limb', legs),
      puppets.piece('shin', legs),
      puppets.piece('limb', coat),
      puppets.piece('limb', coat),
    ]);
    this.hands = [0, 1].map(() => puppets.piece('ball', skin));
    this.lamps = [puppets.piece('ball', 0xfff2cc, 'glow'), puppets.piece('ball', 0xff2a1f, 'glow')];
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.books = books.map((colour, i) => ({
      piece: puppets.piece('box', colour),
      size: [0.3 - (i % 3) * 0.035, 0.055 + (i % 4) * 0.014, 0.23 - (i % 2) * 0.03],
      turn: ((i * 37) % 11) * 0.06 - 0.3,
    }));
    this.all = [
      ...this.wheels,
      ...this.frame,
      this.saddle,
      this.basket,
      this.torso,
      this.head,
      ...this.onHead,
      ...this.limbs.flat(),
      ...this.hands,
      ...this.lamps,
      this.shade,
      ...this.books.map(({ piece }) => piece),
    ];
  }

  pose(m: Moment, t: number, ground: number) {
    const { puppets } = this;
    if (m.size < 0.02) {
      if (!this.gone) for (const piece of this.all) puppets.hide(piece);
      this.gone = true;
      return;
    }
    this.gone = false;
    puppets.frame(m.x, ground, m.z, m.yaw, m.size);
    const roll = m.gone / WHEEL;
    const pedal = roll * 0.42;
    puppets.put(this.shade, 0, 0.012, 0, [0.34, 1, 0.85]);
    puppets.put(this.wheels[0], 0, WHEEL, 0.52, WHEEL, roll);
    puppets.put(this.wheels[1], 0, WHEEL, -0.52, WHEEL, roll);
    const bars: Vec = [0, 0.98, 0.4];
    const seat: Vec = [0, 0.86, -0.2];
    const joints: readonly (readonly [Vec, Vec, number])[] = [
      [[0, WHEEL, 0.52], bars, 0.02],
      [[0, 0.78, 0.43], CRANK, 0.022],
      [[0, 0.8, 0.42], [0, 0.74, -0.16], 0.02],
      [CRANK, seat, 0.02],
      [CRANK, [0, WHEEL, -0.52], 0.016],
      [[-0.26, 1, 0.36], [0.26, 1, 0.36], 0.016],
      [[0, WHEEL, -0.52], [0, 0.7, -0.17], 0.014],
    ];
    joints.forEach(([a, b, r], i) => {
      puppets.rod(this.frame[i], a, b, r);
    });
    puppets.put(this.saddle, 0, 0.88, -0.22, [0.09, 0.035, 0.14]);
    puppets.put(this.basket, 0, 0.86, 0.6, [0.32, 0.2, 0.24]);
    puppets.put(this.lamps[0], 0, 0.7, 0.62, 0.035);
    puppets.put(this.lamps[1], 0, 0.62, -0.66, 0.026);

    const sway = 0.035 * Math.sin(pedal);
    const lean = 0.34;
    const hip = 0.93;
    puppets.put(this.torso, 0, hip - 0.86 * Math.cos(lean), -0.2 - 0.86 * Math.sin(lean), 1, lean, 0, sway);
    const chest = (x: number, y: number, z: number): Vec => [
      x - (y - 0.86) * sway,
      hip + (y - 0.86) * Math.cos(lean) - z * Math.sin(lean),
      -0.2 + (y - 0.86) * Math.sin(lean) + z * Math.cos(lean),
    ];
    this.limbs.forEach(([thigh, shin, upper, fore], i) => {
      const side = i ? -1 : 1;
      const turn = pedal + (i ? Math.PI : 0);
      const root: Vec = [side * 0.09, hip, -0.18];
      const foot: Vec = [side * 0.11, CRANK[1] + 0.05 - 0.16 * Math.cos(turn), CRANK[2] - 0.03 + 0.16 * Math.sin(turn)];
      const knee = bend(root, foot, 0.44, 0.42, [side * 0.12, 0.3, 1]);
      puppets.rod(thigh, root, knee, 0.086);
      puppets.rod(shin, knee, foot, 0.06);
      const shoulder = chest(side * 0.19, 1.345, 0);
      const grip: Vec = [side * 0.24, 1.03, 0.36];
      const elbow = bend(shoulder, grip, 0.31, 0.29, [side, -0.4, -0.2]);
      puppets.rod(upper, shoulder, elbow, 0.064);
      puppets.rod(fore, elbow, grip, 0.05);
      puppets.put(this.hands[i], grip[0], grip[1], grip[2], 0.05);
    });
    const [hx, hy, hz] = chest(0, 1.6, 0.03);
    puppets.put(this.head, hx, hy, hz, 1.06, 0.05);
    for (const piece of this.onHead) puppets.put(piece, hx, hy, hz, 1.06, 0.05);

    let y = 0.76;
    this.books.forEach(({ piece, size, turn }, i) => {
      const wobble = Math.sin(t * 2.3 + i * 0.12) * 0.0028 * i * i;
      puppets.put(piece, wobble + Math.sin(i * 2.1) * 0.02, y + size[1] / 2, -0.5, size, 0, turn, -wobble * 1.6);
      y += size[1] + 0.003;
    });
  }
}
