import { mix, Sculpt, type Tone } from './figure-sculpt';
import type { Prop } from './street-puppets';
import { tint } from './street-tint';

const [CORAL, CREAM, GOLD, WICKER, DARK, CRUST, FLOUR] = [
  0xf2694a, 0xfdf1d8, 0xe0a63c, 0xb9854a, 0x7a5230, 0xc9833c, 0xf3dcb0,
].map((hex) => tint(hex));

const GORES = 10;
/** Where the cords meet the rim of the hamper; everything hangs from the hamper's floor. */
const RIM = 0.3;
const MOUTH = 0.92;

export const ENVELOPE: Prop = {
  name: 'gift-balloon',
  model: (grain) => {
    const near = grain === 'near';
    const rows = near ? 13 : 7;
    const split = near ? 2 : 1;
    const each = split + 1;
    const sculpt = new Sculpt().sheet(rows, GORES * each, (r, c) => {
      const k = r / (rows - 1);
      const gore = Math.floor(c / each);
      const share = (c % each) / split;
      const angle = ((gore + share) / GORES) * Math.PI * 2;
      const full = k < 0.45 ? mix(0.13, 0.46, Math.sin((k / 0.45) * (Math.PI / 2))) : 0.46;
      const wide = k < 0.45 ? full : 0.46 * Math.sqrt(Math.max(0, 1 - ((k - 0.45) / 0.55) ** 2));
      const puffed = wide * (1 + 0.05 * Math.sin(Math.PI * share));
      const tone: Tone = r === 0 ? GOLD : gore % 2 ? CREAM : CORAL;
      return { x: Math.sin(angle) * puffed, y: MOUTH + k * 1.02, z: Math.cos(angle) * puffed, tone };
    });
    sculpt.ball(0, MOUTH + 1.05, 0, 0.045, 0.045, 0.045, near ? 9 : 6, near ? 6 : 4, GOLD);
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      sculpt.bar([x * 0.17, RIM, z * 0.12], [x * 0.092, MOUTH + 0.01, z * 0.092], 0.007, 0.007, near ? 5 : 3, DARK);
    return sculpt.finish();
  },
};

export const BASKET: Prop = {
  name: 'gift-hamper',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [9, 28] : [4, 12];
    const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
      const up = r / (rows - 1);
      const angle = ((c + 0.5) / columns) * Math.PI * 2;
      const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5;
      const out = mix(0.86, 1, up);
      const weave = (r + c) % 2 ? 1.1 : 0.72;
      const tone: Tone = r === rows - 1 ? DARK : [WICKER[0] * weave, WICKER[1] * weave, WICKER[2] * weave];
      return { x: square(Math.sin(angle)) * 0.2 * out, y: up * RIM, z: square(Math.cos(angle)) * 0.145 * out, tone };
    });
    return sculpt
      .block([0, 0.1, 0], [0.32, 0.17, 0.22], { belly: 0, tone: CREAM })
      .block([0, 0.17, 0.145], [0.075, 0.09, 0.02], { belly: 0, tone: GOLD })
      .finish();
  },
};

/** Its hinge is the origin, along the back of the hamper. */
export const LID: Prop = {
  name: 'gift-lid',
  model: (grain) => {
    const sculpt = new Sculpt().block([0, 0, 0.145], [0.42, 0.035, 0.31], { belly: 0.03, tone: WICKER });
    if (grain === 'near')
      sculpt
        .block([0, 0.004, 0.145], [0.06, 0.036, 0.315], { belly: 0.02, tone: CORAL })
        .block([0, 0.004, 0.145], [0.425, 0.036, 0.05], { belly: 0.02, tone: CORAL })
        .ball(-0.035, 0.052, 0.145, 0.04, 0.02, 0.024, 7, 4, CORAL)
        .ball(0.035, 0.052, 0.145, 0.04, 0.02, 0.024, 7, 4, CORAL);
    return sculpt.finish();
  },
};

export const LOAF: Prop = {
  name: 'gift-loaf',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [13, 12] : [6, 7];
    return new Sculpt()
      .sheet(rows, columns, (r, c) => {
        const k = r / (rows - 1);
        const angle = (c / columns) * Math.PI * 2;
        const fat = Math.sin(Math.PI * mix(0.02, 0.98, k)) ** 0.5;
        const slash = Math.cos(angle) > 0.4 && r % 3 === 1;
        return {
          x: mix(-0.17, 0.17, k),
          y: Math.cos(angle) * 0.07 * fat * (slash ? 0.9 : 1),
          z: Math.sin(angle) * 0.078 * fat,
          tone: slash ? FLOUR : CRUST,
        };
      })
      .finish();
  },
};
