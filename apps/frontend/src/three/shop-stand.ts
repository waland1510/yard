import { DISC, DRUM } from './front-shapes';
import { HOOP } from './goods-shapes';
import { bevelled } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

/** A display stands on y = 0 between the back of the window at z = 0 and the glass. */
export interface Stand {
  kit: StreetKit;
  rng: () => number;
  width: number;
  height: number;
  depth: number;
}

export const CLOTH = [0xa8473d, 0x355f6b, 0xc79a4a, 0x424d78, 0x6f8052, 0x7a3f58, 0xd8ccb0, 0x2e2c33];
export const [WOOD, PALE, BRASS, DARK] = [0x5d3e29, 0xe9e3d5, 0xa98948, 0x1c191b];
export { HOOP };

export function disc(kit: StreetKit, colour: Shade, [x, y, z]: Point, radius: number, tall: number): void {
  kit.shape(DRUM, 'ware', colour, [x, y, z], [radius, tall, radius]);
  kit.shape(DISC, 'ware', colour, [x, y + tall, z], [radius, radius, 1], [-Math.PI / 2, 0, 0]);
}

export function* along({ width, rng }: Stand, every: number, margin = 0.2): Generator<readonly [number, number]> {
  const room = width - margin * 2;
  const count = Math.max(1, Math.round(room / every));
  for (let i = 0; i < count; i++) yield [((i + 0.5) / count - 0.5) * room + (rng() - 0.5) * every * 0.12, i];
}

const toned = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

export function shelf({ kit, width }: Stand, y: number, z: number, deep = 0.24, colour: Shade = WOOD): void {
  kit.box('ware', colour, [0, y - 0.03, z], [width - 0.04, 0.03, deep]);
  kit.box('ware', toned(colour, 1.3), [0, y - 0.034, z + deep / 2], [width - 0.04, 0.036, 0.01]);
  const count = Math.max(2, Math.round(width / 0.9));
  for (let i = 0; i <= count; i++) {
    const x = (i / count - 0.5) * (width - 0.16);
    kit.rod('ware', BRASS, [x, y - 0.03, z + deep / 2 - 0.02], [x, y - 0.14, z - deep / 2 + 0.02], 0.006);
    kit.rod('ware', BRASS, [x, y - 0.03, z - deep / 2 + 0.02], [x, y - 0.14, z - deep / 2 + 0.02], 0.006);
  }
}

export function tag(kit: StreetKit, [x, y, z]: Point, turn = 0): void {
  kit.at(x, y, z, turn, () => {
    kit.slab('ware', 0xf4eedd, [0, 0.026, 0], [0.075, 0.046, 0.003], [-0.3, 0, 0]);
    kit.slab('ware', 0x8d2320, [0, 0.031, 0.0022], [0.05, 0.012, 0.002], [-0.3, 0, 0]);
    kit.slab('ware', 0x4a443c, [0, 0.015, 0.0058], [0.056, 0.004, 0.002], [-0.3, 0, 0]);
  });
}

export function boxOfGoods(kit: StreetKit, colour: Shade, [x, y, z]: Point, [w, h, d]: Point, turn = 0): void {
  kit.at(x, y, z, turn, () => {
    const lid = Math.min(0.035, h * 0.34);
    kit.shape(bevelled(w - 0.008, h, d - 0.008, 0.003), 'ware', colour, [0, h / 2, 0], [1, 1, 1]);
    kit.shape(bevelled(w, lid, d, 0.004), 'ware', toned(colour, 1.18), [0, h - lid / 2 + 0.001, 0], [1, 1, 1]);
    const [lw, lh] = [Math.min(0.09, w * 0.4), (h - lid) * 0.62];
    kit.slab('ware', 0xf1ead9, [-w * 0.2, (h - lid) / 2, d / 2 - 0.003], [lw, lh, 0.002]);
    kit.slab('ware', 0x3a332c, [-w * 0.2, (h - lid) / 2 + lh * 0.18, d / 2 - 0.0018], [lw * 0.7, lh * 0.18, 0.002]);
    kit.slab('ware', 0x8d2320, [-w * 0.2, (h - lid) / 2 - lh * 0.18, d / 2 - 0.0018], [lw * 0.5, lh * 0.12, 0.002]);
  });
}

export function steppedStand({ kit, width, depth }: Stand, colour: Shade): void {
  kit.box('ware', colour, [0, 0, depth * 0.3], [width - 0.1, 0.34, depth * 0.5]);
  const front = depth * 0.55;
  kit.box('ware', toned(colour, 1.2), [0, 0.315, front], [width - 0.09, 0.028, 0.018]);
  kit.box('ware', toned(colour, 0.7), [0, 0, front], [width - 0.09, 0.05, 0.014]);
  const panels = Math.max(2, Math.round(width / 0.75));
  for (let i = 0; i < panels; i++) {
    const [each, x] = [(width - 0.14) / panels, ((i + 0.5) / panels - 0.5) * (width - 0.14)];
    kit.sheet(
      'ware',
      toned(colour, 0.78),
      [x - each / 2 + 0.05, 0.085, front + 0.002],
      [each - 0.1, 0, 0],
      [0, 0.195, 0]
    );
    kit.box('ware', toned(colour, 1.12), [x, 0.085, front + 0.002], [each - 0.1, 0.008, 0.008]);
    kit.box('ware', toned(colour, 1.12), [x, 0.275, front + 0.002], [each - 0.1, 0.008, 0.008]);
  }
}
