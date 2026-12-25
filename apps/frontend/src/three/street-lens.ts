import { mix, Sculpt, smooth } from './figure-sculpt';
import { aim, newAxis, newHeading, reach } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { tint } from './street-tint';

const [BRASS, PLUM, INK, CREAM] = [0xd9a441, 0x4a2350, 0x15161b, 0xf6ead0].map((hex) => tint(hex));

const SHELL: Prop = {
  name: 'lens-drone',
  model: (grain) => {
    const near = grain === 'near';
    const [columns, rows] = near ? [16, 11] : [8, 6];
    const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
      const k = r / (rows - 1);
      const angle = (c / columns) * Math.PI * 2;
      const wide = Math.sin(Math.PI * mix(0.02, 0.86, k)) ** 0.8;
      return {
        x: Math.sin(angle) * 0.15 * wide,
        y: Math.cos(angle) * 0.125 * wide,
        z: mix(-0.2, 0.15, k),
        tone: r < 2 ? BRASS : Math.cos(angle) < -0.45 ? CREAM : PLUM,
      };
    });
    const barrel = [
      [0.1, 0.09, BRASS],
      [0.13, 0.108, BRASS],
      [0.2, 0.108, BRASS],
      [0.21, 0.094, BRASS],
      [0.2, 0.086, INK],
      [0.17, 0.06, INK],
      [0.17, 0, INK],
    ] as const;
    sculpt.tube(
      barrel.map(([z, wide, tone]) => ({ at: [0, 0, z] as const, rx: wide, ry: wide, tone })),
      near ? 18 : 9,
      'z'
    );
    for (const [x, z] of [
      [0.22, 0.06],
      [-0.22, 0.06],
      [0, -0.27],
    ]) {
      sculpt.bar([x * 0.4, 0.05, z * 0.4], [x * 0.72, 0.128, z * 0.72], 0.012, 0.008, near ? 6 : 4, BRASS);
      sculpt.sheet(5, near ? 18 : 8, (r, c) => {
        const angle = (c / (near ? 18 : 8)) * Math.PI * 2;
        const turn = (r / 4) * Math.PI * 2;
        const out = 0.098 + Math.sin(turn) * 0.006;
        return {
          x: x + Math.sin(angle) * out,
          y: 0.13 + Math.cos(turn) * 0.009,
          z: z + Math.cos(angle) * out,
          tone: BRASS,
        };
      });
    }
    return sculpt.bar([0, 0.1, -0.05], [0, 0.27, -0.12], 0.005, 0.004, 4, BRASS).finish();
  },
};

const BLADES: Prop = {
  name: 'lens-blades',
  model: () => {
    const sculpt = new Sculpt();
    for (const turn of [0, Math.PI / 2])
      sculpt.sheet(
        2,
        3,
        (r, c) => {
          const [along, across] = [(c - 1) * 0.088, (r - 0.5) * 0.024];
          return {
            x: Math.cos(turn) * along - Math.sin(turn) * across,
            y: 0.004 * (r ? 1 : -1),
            z: Math.sin(turn) * along + Math.cos(turn) * across,
            tone: 1,
          };
        },
        false
      );
    return sculpt.finish();
  },
};

const EYE: Prop = {
  name: 'lens-eye',
  model: (grain) => new Sculpt().ball(0, 0, 0, 1, 1, 0.4, grain === 'near' ? 14 : 8, grain === 'near' ? 6 : 4).finish(),
};

const ROTORS = [
  [0.22, 0.06],
  [-0.22, 0.06],
  [0, -0.27],
] as const;

const way = newHeading();
const spin = newHeading();
const at = newAxis();
const HERE = newAxis();
const DISC: [number, number, number] = [0.07, 0.07, 0.07];

/** A flying camera. It only ever looks at the street's own people, never at the game. */
export class LensDrone {
  private readonly shell: Piece;
  private readonly blades: Piece[];
  private readonly eye: Piece;
  private readonly lamp: Piece;

  constructor(
    private readonly puppets: Puppets,
    private readonly quirk: number,
    fine = true
  ) {
    this.shell = puppets.piece(SHELL, 0xffffff, fine ? 'gloss' : 'cloth');
    this.blades = ROTORS.map(() => puppets.piece(BLADES, 0xe9dcc0, 'thin'));
    this.eye = puppets.piece(EYE, 0xffb457, 'glow');
    this.lamp = puppets.piece('ball', 0xff4a3a, 'glow');
  }

  /** `flash` lights the lens up; `lean` tips the drone the way it is going. */
  pose(t: number, x: number, y: number, z: number, yaw: number, pitch: number, lean: number, flash: number) {
    const { puppets, quirk } = this;
    const bob = 0.03 * Math.sin(t * 2.1 + quirk) + 0.012 * Math.sin(t * 5.3 + quirk);
    puppets.frame(x, y + bob, z, yaw, 1.15);
    aim(way, pitch + 0.02 * Math.sin(t * 1.7), 0, lean + 0.03 * Math.sin(t * 1.9 + quirk));
    puppets.fix(this.shell, HERE, way);
    for (let i = 0; i < ROTORS.length; i++) {
      const [rx, rz] = ROTORS[i];
      reach(at, way, HERE, rx, 0.13, rz);
      puppets.fix(this.blades[i], at, aim(spin, pitch, (i % 2 ? 1 : -1) * (t * 31 + i), lean));
    }
    reach(at, way, HERE, 0, 0, 0.176);
    const size = 0.05 + 0.045 * flash;
    DISC[0] = size;
    DISC[1] = size;
    DISC[2] = size * 0.6;
    puppets.fix(this.eye, at, way, DISC);
    reach(at, way, HERE, 0, 0.272, -0.12);
    puppets.fix(this.lamp, at, way, 0.017 * (0.7 + 0.6 * smooth(0.2, 0.5, Math.sin(t * 4 + quirk))));
  }
}
