import type { Paint, Span } from './saloon-kit';
import type { Spot, TubeKit } from './tube-light';

export interface LeafLook {
  inside: Paint;
  outside: Paint;
  frame: Paint;
  light: Span;
}

const THICK = 0.04;

export function doorLeaf(
  kit: TubeKit,
  [x, y, z]: Spot,
  wide: number,
  high: number,
  { inside, outside, frame, light: [low, top] }: LeafLook,
  out: number,
  meets: number
) {
  const stile = 0.085;
  const [long, sill, lintel] = [top - low, low, high - top];
  const skins: readonly (readonly [Paint, number])[] = [
    [inside, -out],
    [outside, out],
  ];
  for (const [{ colour, ...look }, face] of skins) {
    const skin = x + (face * THICK) / 4;
    const panel = (tall: number, deep: number, up: number, along: number) =>
      kit.box([THICK / 2, tall, deep], colour, [skin, y + up, z + along], look);
    panel(sill, wide, sill / 2, 0);
    panel(lintel, wide, high - lintel / 2, 0);
    for (const end of [-1, 1]) panel(long, stile, (low + top) / 2, end * (wide - stile) * 0.5);
    const { colour: metal, ...sheen } = frame;
    const rim = x + face * (THICK / 2 + 0.004);
    const pane = wide - 2 * stile;
    for (const at of [low, top]) kit.box([0.012, 0.022, pane + 0.03], metal, [rim, y + at, z], sheen);
    for (const end of [-1, 1])
      kit.box([0.012, long, 0.022], metal, [rim, y + (low + top) / 2, z + (end * pane) / 2], sheen);
    kit.box([0.008, 0.02, wide - 0.06], metal, [x + face * (THICK / 2 + 0.002), y + sill * 0.4, z], sheen);
  }
  kit.box([THICK * 1.1, high, 0.022], 0x141212, [x, y + high / 2, z + meets * (wide / 2 - 0.008)], { gloss: 0.3 });
}
