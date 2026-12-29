import { CONE } from '../front-shapes';
import { pickFloat, pickFrom } from '../rng';
import type { Point, StreetKit } from '../street-kit';
import { rose } from './blooms';

const ROSES = [0xff5fa8, 0xffa9cf, 0xfff1f6, 0xf0388c, 0xffc9dc];
const LEAF = 0x7cc796;

function bloom(kit: StreetKit, rng: () => number, at: Point, way: Point, size: number) {
  const [colour, spin] = [pickFrom(rng, ROSES), rng() * 6];
  rose(kit, colour, at, way, kit.fine ? size : size * 1.2, { spin });
}

/** Over the gate, from one foot of the arch to the other. */
export function roseArch(kit: StreetKit, rng: () => number, middle: number, reach: number, z: number) {
  for (let i = 0; i <= 26; i++) {
    const angle = Math.PI * (i / 26);
    const [jitter, size] = [pickFloat(rng, -0.12, 0.12), pickFloat(rng, 0.2, 0.31)];
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    bloom(kit, rng, [x * (reach + 0.2 + jitter), middle + y * (reach + jitter), z], [x * 0.5, y * 0.4, 1], size);
    if (i % 2) kit.ball('trim', LEAF, [x * (reach + 0.44), middle + y * (reach + 0.2), z - 0.08], [0.2, 0.2, 0.06]);
  }
}

export function bouquet(kit: StreetKit, rng: () => number, [x, y, z]: Point) {
  for (let i = 0; i < 13; i++) {
    const [turn, up] = [i * 2.4, i / 12];
    const out = Math.cos(up * 1.4);
    const way: Point = [Math.cos(turn) * out, 0.35 + up, Math.sin(turn) * out];
    bloom(kit, rng, [x + way[0] * 0.36, y + 0.12 + up * 0.5, z + way[2] * 0.36], way, pickFloat(rng, 0.17, 0.24));
  }
  for (let i = 0; i < 9; i++) {
    const turn = i * 0.7;
    const [out, aside] = [Math.cos(turn), Math.sin(turn)];
    kit.shape(
      CONE,
      'trim',
      i % 2 ? LEAF : 0x5fb380,
      [x + out * 0.36, y + 0.08, z + aside * 0.36],
      [0.13, 0.36, 0.13],
      [aside * 1.9, 0, out * -1.9]
    );
  }
}
