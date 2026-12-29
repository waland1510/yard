import { darker, WHOLE } from './court-kit';
import { BULB, type Layer, lit, type Point, type Shade, type StreetKit, shade } from './street-kit';
import { type Inlay, inlaid } from './wizard-lathe';

const [BRASS, DULL, BRIGHT, WAX] = [0xc99a48, 0x8a6830, 0xecc678, 0xf4e8cc];

const STICK: readonly Inlay[] = [
  [0, 0, DULL],
  [0.07, 0, DULL],
  [0.085, 0.012, BRASS],
  [0.088, 0.02, BRIGHT],
  [0.083, 0.02, BRASS],
  [0.066, 0.008, DULL],
  [0.03, 0.01, BRASS],
  [0.018, 0.026, BRASS],
  [0.026, 0.044, BRIGHT],
  [0.018, 0.062, DULL],
  [0.018, 0.085, BRASS],
  [0.036, 0.1, BRIGHT],
  [0.036, 0.104, BRASS],
  [0.028, 0.105, DULL],
  [0.028, 0.105, 0xe2cfa4],
  [0.032, 0.116, 0xe8d8b0],
  [0.025, 0.128, 0xeadcb8],
  [0.025, 0.25, WAX],
  [0.0285, 0.262, WAX],
  [0.027, 0.288, 0xfff4da],
  [0.02, 0.29, 0xffe9b8],
  [0.012, 0.278, 0xffdf9c],
  [0, 0.276, 0xffdf9c],
];
const [NEAR_STICK, FAR_STICK] = [
  inlaid(STICK, 16),
  inlaid(
    [
      [0.088, 0, DULL],
      [0.088, 0.02, BRASS],
      [0.02, 0.03, BRASS],
      [0.036, 0.104, BRIGHT],
      [0.026, 0.11, WAX],
      [0.027, 0.29, WAX],
      [0, 0.29, WAX],
    ],
    7
  ),
];

export function candlestick(kit: StreetKit, [x, y, z]: Point, size = 1, layer: Layer = 'solid', near = kit.fine) {
  kit.at(x, y, z, 0, () => {
    kit.shape(near ? NEAR_STICK : FAR_STICK, layer, 0xffffff, [0, 0, 0], [size, size, size]);
    if (near) {
      for (const [turn, low, long] of [
        [0.6, 0.2, 0.055],
        [2.5, 0.17, 0.08],
        [4.4, 0.215, 0.04],
      ])
        kit.ball(
          layer,
          0xf0e2c0,
          [Math.sin(turn) * 0.0255 * size, low * size, Math.cos(turn) * 0.0255 * size],
          [0.006 * size, (long / 2) * size, 0.006 * size]
        );
      const ring: Point[] = Array.from({ length: 7 }, (_, i) => {
        const turn = (i / 6) * Math.PI * 1.7 - 0.27;
        return [(0.106 - Math.cos(turn) * 0.022) * size, (0.024 + Math.sin(turn) * 0.022) * size, 0];
      });
      for (let i = 1; i < ring.length; i++) kit.rod(layer, BRASS, ring[i - 1], ring[i], 0.0045 * size);
      kit.rod(layer, 0x1c1614, [0, 0.274 * size, 0], [0.003 * size, 0.3 * size, 0], 0.0025 * size);
    }
    kit.shape(BULB, 'glow', lit(0xffb24a, 1.9), [0, 0.326 * size, 0], [0.013 * size, 0.036 * size, 0.013 * size]);
    if (near)
      kit.shape(BULB, 'glow', lit(0xfff0c0, 2.8), [0, 0.318 * size, 0], [0.0075 * size, 0.02 * size, 0.0135 * size]);
  });
}

const tables = (wood: Shade, sides: number) => {
  const tone = (by: number) => darker(wood, by);
  return inlaid(
    [
      [0, 0, tone(0.5)],
      [0.36, 0, tone(0.5)],
      [0.36, 0, tone(0.85)],
      [0.37, 0.03, tone(1.05)],
      [0.3, 0.055, tone(0.8)],
      [0.12, 0.085, tone(0.8)],
      [0.085, 0.16, tone(0.75)],
      [0.14, 0.32, tone(1.05)],
      [0.12, 0.46, tone(0.95)],
      [0.07, 0.6, tone(0.75)],
      [0.1, 0.68, tone(1.1)],
      [0.1, 0.72, tone(0.8)],
      [0.2, 0.88, tone(0.6)],
      [0.92, 0.93, tone(0.55)],
      [0.92, 0.93, tone(1)],
      [1, 0.95, tone(1.15)],
      [1, 0.985, tone(1.1)],
      [0.97, 1, tone(1.25)],
      [0.97, 1, tone(1)],
      [0.86, 1, tone(1.1)],
      [0.86, 1, tone(0.72)],
      [0.83, 1, tone(0.72)],
      [0.83, 1, tone(1.05)],
      [0, 1, tone(1.1)],
    ],
    sides
  );
};
const kept = new Map<string, ReturnType<typeof tables>>();

export function roundTable(
  kit: StreetKit,
  at: Point,
  [radius, tall]: readonly [radius: number, tall: number],
  wood: Shade,
  layer: Layer = 'solid',
  near = kit.fine
) {
  const name = `${shade(wood).getHexString()} ${near}`;
  const made = kept.get(name) ?? tables(wood, near ? 24 : 9);
  kept.set(name, made);
  kit.shape(made, layer, 0xffffff, at, [radius, tall, radius]);
}

const IRON = 0x24202a;
const CAP: readonly Inlay[] = [
  [0, -0.31, 0x3a2c1c],
  [0.19, -0.3, 0x4a3820],
  [0.205, -0.285, IRON],
  [0.2, -0.262, 0x3a3442],
  [0.15, -0.215, IRON],
  [0.075, -0.15, IRON],
  [0.045, -0.12, DULL],
  [0.05, -0.1, BRIGHT],
  [0.02, -0.075, BRASS],
  [0, -0.07, BRASS],
];
const TRAY: readonly Inlay[] = [
  [0, -0.715, DULL],
  [0.028, -0.7, BRASS],
  [0.05, -0.665, DULL],
  [0.15, -0.635, IRON],
  [0.17, -0.615, 0x3a3442],
  [0.165, -0.59, IRON],
  [0.12, -0.58, 0x4a3820],
  [0, -0.58, 0x4a3820],
];

export function stormLantern(kit: StreetKit, sides = 10) {
  for (const profile of [CAP, TRAY]) {
    const made = inlaid(profile, sides);
    kit.shape(made, 'solid', 0xffffff, [0, 0, 0], WHOLE);
    made.dispose();
  }
  for (let i = 0; i < 4; i++) {
    const [dx, dz] = [Math.sin((i * Math.PI) / 2 + 0.8) * 0.142, Math.cos((i * Math.PI) / 2 + 0.8) * 0.142];
    kit.rod('solid', IRON, [dx, -0.6, dz], [dx, -0.28, dz], 0.011);
  }
  const handle: Point[] = [
    [-0.06, -0.09, 0],
    [-0.045, -0.02, 0],
    [0, 0.005, 0],
    [0.045, -0.02, 0],
    [0.06, -0.09, 0],
  ];
  for (let i = 1; i < handle.length; i++) kit.rod('solid', BRASS, handle[i - 1], handle[i], 0.009);
}
