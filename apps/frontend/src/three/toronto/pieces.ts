import { CONE, DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { SetKit } from '../set-kit';
import type { Painter } from '../street-atlas';
import { BULB, DOME, type Layer, lit, type Point, type Shade, type StreetKit, tinted } from '../street-kit';

export const CAR_RED = 0xb3262a;
export const CREAM = 0xf2e6c8;
export const STEEL = 0x8b98a4;
export const DARK = 0x1c2228;
export const SAFETY = 0xf58220;
export const BIN_GREEN = 0x2f7d46;
export const CONCRETE = 0xc9ccca;
export const BRICK = 0xa2503c;
export const SNOW = 0xf4f8fb;

const GLASS = 0x2b3f4e;
const AMBER = 0xffb81c;
const SIDES = [-1, 1] as const;

type Size2 = readonly [width: number, height: number];

export const FUR = 0x7c7a78;
const MASK = 0x1d1b1d;
const PALE = 0xe7e2da;

/** Rocco's relatives. Faces +z; about 0.75 m tall sitting when `size` is 1. */
export function raccoon(
  kit: StreetKit,
  [x, y, z]: Point,
  {
    size = 1,
    yaw = 0,
    pose = 'sitting',
    fur = FUR as Shade,
    layer = 'solid' as Layer,
    paws = undefined as readonly [Point, Point] | undefined,
  } = {}
) {
  const s = size;
  const dark = fur === FUR ? MASK : fur;
  const pale = fur === FUR ? PALE : fur;
  kit.at(x, y, z, yaw, () => {
    const prowling = pose === 'prowling';
    const [headY, headZ] = prowling ? [0.42 * s, 0.4 * s] : [0.62 * s, 0.05 * s];
    if (prowling) {
      kit.ball(layer, fur, [0, 0.3 * s, 0], [0.18 * s, 0.17 * s, 0.34 * s]);
      for (const side of SIDES)
        for (const fz of [-0.2, 0.22]) kit.post(layer, dark, [side * 0.1 * s, 0, fz * s], 0.045 * s, 0.22 * s);
    } else if (pose === 'sitting') {
      kit.ball(layer, fur, [0, 0.27 * s, 0], [0.22 * s, 0.28 * s, 0.2 * s]);
      kit.ball(layer, pale, [0, 0.26 * s, 0.09 * s], [0.14 * s, 0.2 * s, 0.13 * s]);
      for (const [i, side] of SIDES.entries()) {
        const held: Point = paws?.[i] ?? [side * 0.07 * s, 0.27 * s, 0.24 * s];
        kit.ball(layer, dark, [side * 0.14 * s, 0.05 * s, 0.17 * s], [0.07 * s, 0.05 * s, 0.11 * s]);
        kit.rod(layer, fur, [side * 0.18 * s, 0.42 * s, 0.04 * s], held, 0.045 * s);
        kit.ball(layer, dark, held, [0.04 * s, 0.04 * s, 0.045 * s]);
      }
    }
    kit.ball(layer, fur, [0, headY, headZ], [0.19 * s, 0.16 * s, 0.16 * s]);
    kit.ball(layer, dark, [0, headY + 0.005 * s, headZ + 0.09 * s], [0.165 * s, 0.05 * s, 0.09 * s]);
    kit.ball(layer, pale, [0, headY - 0.05 * s, headZ + 0.15 * s], [0.065 * s, 0.055 * s, 0.08 * s]);
    kit.ball(layer, dark, [0, headY - 0.035 * s, headZ + 0.225 * s], [0.024 * s, 0.02 * s, 0.02 * s]);
    for (const side of SIDES) {
      kit.ball(layer, dark, [side * 0.13 * s, headY + 0.14 * s, headZ - 0.01 * s], [0.055 * s, 0.065 * s, 0.03 * s]);
      kit.ball(
        layer,
        pale,
        [side * 0.075 * s, headY + 0.018 * s, headZ + 0.165 * s],
        [0.022 * s, 0.022 * s, 0.014 * s]
      );
      kit.ball(layer, pale, [side * 0.1 * s, headY + 0.07 * s, headZ + 0.1 * s], [0.07 * s, 0.02 * s, 0.05 * s]);
    }
    if (pose === 'peeking') return;
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const [ty, tz] = prowling ? [0.32 + t * 0.12, -0.38 - t * 0.42] : [0.09 + t * 0.1, -0.2 - t * 0.36];
      const r = (0.085 - t * 0.03) * s;
      kit.ball(layer, i % 2 ? dark : fur, [t * 0.14 * s, ty * s, tz * s], [r, r, 0.075 * s]);
    }
  });
}

/** 1 unit wide is about a metre; `height` is to the tip of the mast. */
export function cnTower(kit: StreetKit, [x, y, z]: Point, height: number, glow: Shade = lit(0xff3b30, 1.6)) {
  const h = height;
  const layer: Layer = 'trim';
  kit.at(x, y, z, 0, () => {
    kit.shape(CONE, layer, CONCRETE, [0, 0, 0], [h * 0.034, h * 1.06, h * 0.034]);
    for (let i = 0; i < 3; i++) {
      const turn = 0.5 + (i / 3) * Math.PI * 2;
      const [foot, top] = [h * 0.075, h * 0.02];
      kit.at(0, 0, 0, turn, () =>
        kit.outline(layer, tinted(CONCRETE, 0.84), [
          [0, 0],
          [foot, 0],
          [top, h * 0.6],
          [0, h * 0.6],
        ])
      );
      kit.at(0, 0, 0, turn + Math.PI, () =>
        kit.outline(layer, tinted(CONCRETE, 1.06), [
          [0, 0],
          [0, h * 0.6],
          [-top, h * 0.6],
          [-foot, 0],
        ])
      );
    }
    kit.shape(DRUM, layer, 0xdfe3e4, [0, h * 0.615, 0], [h * 0.036, h * 0.014, h * 0.036]);
    kit.shape(DRUM, 'glow', glow, [0, h * 0.629, 0], [h * 0.041, h * 0.008, h * 0.041]);
    kit.shape(DRUM, layer, GLASS, [0, h * 0.637, 0], [h * 0.039, h * 0.018, h * 0.039]);
    kit.shape(DRUM, layer, 0xdfe3e4, [0, h * 0.655, 0], [h * 0.03, h * 0.016, h * 0.03]);
    kit.shape(DRUM, layer, CONCRETE, [0, h * 0.671, 0], [h * 0.013, h * 0.135, h * 0.013]);
    kit.shape(DRUM, layer, 0xdfe3e4, [0, h * 0.8, 0], [h * 0.017, h * 0.014, h * 0.017]);
    kit.shape(CONE, layer, 0xe9ecee, [0, h * 0.814, 0], [h * 0.0085, h * 0.186, h * 0.0085]);
    kit.ball('pulse', lit(0xff4a3a, 2), [0, h, 0], [h * 0.006, h * 0.006, h * 0.006]);
  });
}

/** Three storeys of a glass tower, some of them at home. For `condo`. */
export const condoPicture: Painter = (ctx, glow, w, h) => {
  const [columns, rows] = [8, 16];
  ctx.fillStyle = '#5f7f92';
  ctx.fillRect(0, 0, w, h);
  for (let row = 0; row < rows; row++) {
    const y = (row / rows) * h;
    ctx.fillStyle = '#d5dcdf';
    ctx.fillRect(0, y, w, (h / rows) * 0.2);
    for (let column = 0; column < columns; column++) {
      const x = (column / columns) * w;
      const luck = (row * 7 + column * 13 + ((row * column) % 5) * 3) % 11;
      ctx.fillStyle = luck < 3 ? '#ffd9a0' : ['#3f5f75', '#4c6f86', '#6d93a8'][luck % 3];
      ctx.fillRect(x + 1.5, y + (h / rows) * 0.24, w / columns - 3, (h / rows) * 0.72);
      if (luck >= 3) continue;
      glow.fillStyle = luck ? '#f2b877' : '#ffe6bd';
      glow.fillRect(x + 1.5, y + (h / rows) * 0.24, w / columns - 3, (h / rows) * 0.72);
    }
  }
};

/** A glass tower for skylines, standing on `y`. The picture is `condoPicture`'s cell in the atlas at hand. */
export function condo(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h, d]: Point, tone: Shade = 0xffffff) {
  const storeys = Math.max(1, Math.round(h / 34));
  const each = h / storeys;
  for (let i = 0; i < storeys; i++) {
    const at = y + i * each;
    kit.sheet('pane', tone, [x - w / 2, at, z + d / 2], [w, 0, 0], [0, each, 0], tone, picture);
    for (const side of SIDES)
      kit.sheet(
        'pane',
        tone,
        [x + (side * w) / 2, at, z + (side * d) / 2],
        [0, 0, -side * d],
        [0, each, 0],
        tone,
        picture
      );
  }
  kit.box('trim', 0xa9b4ba, [x, y + h, z], [w * 0.7, h * 0.03, d * 0.7]);
}

/** The jib points along +x. */
export function crane(kit: StreetKit, [x, y, z]: Point, height: number, yaw = 0, colour: Shade = 0xe9b23c) {
  const reach = height * 0.55;
  const thick = height * 0.012;
  const block = (paint: Shade, [dx, dy, dz]: Point, size: Point) =>
    kit.slab('trim', paint, [dx, dy + size[1] / 2, dz], size);
  kit.at(x, y, z, yaw, () => {
    block(colour, [0, 0, 0], [thick * 2.4, height, thick * 2.4]);
    kit.slab('trim', colour, [reach * 0.36, height, 0], [reach * 1.28, thick * 1.8, thick * 1.8]);
    block(0xe8e6de, [thick * 2, height - thick * 4, 0], [thick * 4, thick * 4, thick * 4]);
    block(0x6a6f74, [-reach * 0.24, height - thick * 5, 0], [thick * 6, thick * 5, thick * 4]);
    kit.rod('trim', colour, [0, height * 1.12, 0], [reach * 0.8, height, 0], thick * 0.4);
    kit.rod('trim', colour, [0, height * 1.12, 0], [-reach * 0.24, height, 0], thick * 0.4);
    block(colour, [0, height, 0], [thick * 1.6, height * 0.12, thick * 1.6]);
    kit.rod('trim', DARK, [reach * 0.7, height, 0], [reach * 0.7, height * 0.72, 0], thick * 0.25);
    kit.ball('pulse', lit(0xff4a3a, 2), [0, height * 1.13, 0], [thick, thick, thick]);
  });
}

export function cone(kit: StreetKit, [x, y, z]: Point, size = 1) {
  kit.box('solid', DARK, [x, y, z], [0.36 * size, 0.04, 0.36 * size]);
  kit.shape(CONE, 'solid', SAFETY, [x, y + 0.04, z], [0.14 * size, 0.66 * size, 0.14 * size]);
  kit.shape(DRUM, 'solid', 0xfafafa, [x, y + 0.28 * size, z], [0.095 * size, 0.09 * size, 0.095 * size]);
}

/** The orange barrel that has stood there since before you moved in. */
export function barrel(kit: StreetKit, [x, y, z]: Point) {
  kit.post('solid', DARK, [x, y, z], 0.32, 0.07);
  for (let i = 0; i < 4; i++)
    kit.post('solid', i % 2 ? 0xfafafa : SAFETY, [x, y + 0.07 + i * 0.24, z], 0.25 - i * 0.013, 0.24);
  kit.ball('pulse', lit(AMBER, 2), [x, y + 1.13, z], [0.09, 0.09, 0.09]);
}

/** A striped barricade running along x from its middle, with room for a sign over it. */
export function barricade(kit: StreetKit, [x, y, z]: Point, length = 1.8, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const side of SIDES) {
      kit.rod('solid', STEEL, [side * (length / 2 - 0.12), 0, 0.24], [side * (length / 2 - 0.12), 1.05, 0], 0.025);
      kit.rod('solid', STEEL, [side * (length / 2 - 0.12), 0, -0.24], [side * (length / 2 - 0.12), 1.05, 0], 0.025);
    }
    for (const rail of [0.55, 0.92]) {
      const count = Math.round(length / 0.3);
      for (let i = 0; i < count; i++) {
        const w = length / count;
        kit.box('solid', i % 2 ? 0xfafafa : SAFETY, [-length / 2 + w * (i + 0.5), rail, 0.02], [w, 0.2, 0.04]);
      }
    }
    kit.ball('pulse', lit(AMBER, 2), [length / 2 - 0.12, 1.18, 0.02], [0.08, 0.08, 0.08]);
  });
}

/** Hoarding: plywood panels in a row along x, facing +z. */
export function hoarding(
  kit: StreetKit,
  [x, y, z]: Point,
  length: number,
  height = 2.3,
  paint: Shade = 0x3b5f7d,
  yaw = 0
) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', paint, [0, 0, 0], [length, height, 0.08]);
    kit.box('solid', tinted(0xc8a06a, 1), [0, height, 0], [length, 0.08, 0.16]);
    const panels = Math.max(1, Math.round(length / 1.25));
    for (let i = 1; i < panels; i++)
      kit.box('solid', tinted(0x20303c, 1), [-length / 2 + (i / panels) * length, 0, 0.045], [0.03, height, 0.01]);
    for (const rail of [0.5, height - 0.45]) kit.box('solid', 0xb08a58, [0, rail, -0.07], [length, 0.1, 0.06]);
    for (let i = 0; i <= panels; i++) {
      const at = (i / panels - 0.5) * (length - 0.1);
      kit.box('solid', 0xc8a06a, [at, 0, -0.09], [0.08, height - 0.1, 0.09]);
    }
  });
}

/** Poles and planks against a front, standing on y and facing +z. */
export function scaffold(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, yaw = 0) {
  const bays = Math.max(1, Math.round(w / 2.6));
  const lifts = Math.max(1, Math.round(h / 2.2));
  kit.at(x, y, z, yaw, () => {
    for (let i = 0; i <= bays; i++) {
      const px = -w / 2 + (i / bays) * w;
      for (const pz of [0, d]) {
        kit.rod('solid', STEEL, [px, 0, pz], [px, h + 0.6, pz], 0.035);
        kit.box('solid', STEEL, [px, 0, pz], [0.18, 0.03, 0.18]);
      }
    }
    for (let j = 1; j <= lifts; j++) {
      const py = (j / lifts) * h;
      kit.box('solid', 0xc09358, [0, py - 0.06, d / 2], [w, 0.06, d]);
      for (const rail of [0.5, 0.95]) kit.rod('solid', STEEL, [-w / 2, py + rail, d], [w / 2, py + rail, d], 0.022);
    }
    for (let i = 0; i < bays; i += 2) {
      const [a, b] = [-w / 2 + (i / bays) * w, -w / 2 + ((i + 1) / bays) * w];
      kit.rod('solid', STEEL, [a, 0, d], [b, h / lifts, d], 0.02);
    }
  });
}

/** The bin that was meant to be raccoon-proof. */
export function greenBin(kit: StreetKit, [x, y, z]: Point, { yaw = 0, open = false } = {}) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', BIN_GREEN, [0, 0.06, 0], [0.42, 0.74, 0.46], tinted(BIN_GREEN, 0.35));
    if (open) kit.slab('solid', tinted(BIN_GREEN, 1.2), [0, 1, -0.3], [0.46, 0.44, 0.05], [-0.35, 0, 0]);
    else kit.box('solid', tinted(BIN_GREEN, 1.2), [0, 0.8, 0.01], [0.48, 0.08, 0.52]);
    kit.box('solid', 0xe8e4d8, [0, 0.4, 0.235], [0.2, 0.2, 0.01]);
    for (const side of SIDES)
      kit.shape(DRUM, 'solid', DARK, [side * 0.2 - 0.03, 0.09, -0.2], [0.09, 0.06, 0.09], [0, 0, Math.PI / 2]);
  });
}

/** The city's post-and-ring bike stand. */
export function bikeRing(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.post('solid', 0x3b4248, [x, y, z], 0.045, 0.92);
  kit.at(x, y + 0.66, z, yaw, () => kit.shape(RING, 'solid', 0x9aa4ac, [0, 0, 0], [0.24, 0.24, 0.24]));
}

/** Cloth is cut to the shape of its picture, so plain cloth needs a white one. */
export const plainWhite: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
};

/** The first point has to see all the others, because `outline` fans its triangles from it. */
const BUST = [
  [0, 0],
  [0.25, 0],
  [0.22, 0.17],
  [0.09, 0.27],
  [0.13, 0.36],
  [0.13, 0.47],
  [0.06, 0.55],
  [-0.06, 0.55],
  [-0.13, 0.47],
  [-0.13, 0.36],
  [-0.09, 0.27],
  [-0.22, 0.17],
  [-0.25, 0],
] as const;
const RIDERS = [0x6e4a3a, 0x3f5a6b, 0x7a3038, 0x4d5c3c, 0x54466b] as const;

function windows(kit: StreetKit, wide: number, count: number) {
  const each = wide / count;
  kit.sheet('glow', lit(0xffe2ac, 0.85), [-wide / 2, 1.65, 0], [wide, 0, 0], [0, 0.72, 0]);
  for (let i = 0; i <= count; i++) kit.box('solid', DARK, [i * each - wide / 2, 1.62, 0.005], [0.12, 0.78, 0.02]);
  for (let i = 0; i < count; i++) {
    if (i % 4 === 2) continue;
    const x = (i + 0.36 + (i % 3) * 0.13) * each - wide / 2;
    kit.at(x, 1.65, 0.004, 0, () => kit.outline('solid', RIDERS[(i * 3) % RIDERS.length], BUST));
  }
}

interface Pictures {
  blind?: UvRect;
  aboard?: UvRect;
}

export function streetcar(kit: StreetKit, [x, y, z]: Point, yaw = 0, { blind, aboard }: Pictures = {}, length = 12) {
  const [w, half] = [2.4, length / 2];
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', DARK, [0, 0.16, 0], [w - 0.3, 0.34, length - 0.8]);
    kit.box('solid', CAR_RED, [0, 0.45, 0], [w, 1.0, length]);
    kit.box('solid', CREAM, [0, 1.45, 0], [w, 1.1, length - 0.1]);
    kit.box('solid', CAR_RED, [0, 2.55, 0], [w, 0.34, length - 0.1]);
    kit.box('solid', 0x8f8a80, [0, 2.89, 0], [w - 0.7, 0.18, length - 1.4]);
    for (const side of SIDES) {
      const wide = length - 0.5;
      kit.box('solid', DARK, [side * (w / 2), 1.61, 0], [0.03, 0.8, length - 0.4]);
      kit.at(side * (w / 2 + 0.02), 0, 0, (side * Math.PI) / 2, () => {
        if (!aboard) {
          windows(kit, wide, Math.round(length / 1.25));
          return;
        }
        const runs = Math.max(1, Math.round(length / 5.5));
        for (let i = 0; i < runs; i++) kit.pane(aboard, ((i + 0.5) / runs - 0.5) * wide, 1.65, 0, wide / runs, 0.72);
      });
      kit.box('solid', CREAM, [side * (w / 2 + 0.005), 0.9, 0], [0.03, 0.09, length - 0.3]);
    }
    for (const end of SIDES) {
      kit.box('solid', GLASS, [0, 1.6, end * half], [w - 0.4, 0.86, 0.03]);
      kit.ball('glow', lit(0xfff0cc, 2), [0, 1.02, end * (half + 0.02)], [0.15, 0.15, 0.06]);
      if (blind)
        kit.at(0, 2.55, end * (half - 0.02), end > 0 ? 0 : Math.PI, () => kit.pane(blind, 0, 0.02, 0.02, 1.6, 0.3));
    }
    kit.rod('solid', DARK, [0, 3.07, -half * 0.3], [0, 4.7, -half * 0.86], 0.035);
  });
}

/** A pair of rails set in the road along z. */
export function rails(kit: StreetKit, x: number, from: number, to: number, y = 0.034) {
  for (const side of SIDES) {
    const at = x + side * 0.72;
    kit.floor('trim', 0x2a2d31, at - 0.09, from, at + 0.09, to, y);
    kit.floor('trim', 0x7f888f, at - 0.035, from, at + 0.035, to, y + 0.004);
  }
}

const SHELTER = { half: 1.5, deep: 1.25, eaves: 2.42, seat: 0.49 } as const;

export function shelter({ kit, glaze }: Pick<SetKit, 'kit' | 'glaze'>, at: Point, advert: UvRect, yaw = 0) {
  const { half, deep, eaves, seat } = SHELTER;
  const window = (w: number, mullions: number) => {
    const [sill, head] = [0.2, 2.24];
    for (const y of [sill, head]) kit.box('solid', DARK, [0, y, 0], [w, 0.06, 0.05]);
    for (let i = 1; i < mullions; i++)
      kit.box('solid', DARK, [(i / mullions - 0.5) * w, sill + 0.06, 0], [0.035, head - sill - 0.06, 0.04]);
    const marks = Math.round(w / 0.15);
    for (let i = 0; i < marks; i++)
      kit.box('solid', 0xe8f0f2, [((i + 0.5) / marks - 0.5) * w, 1.36, 0], [0.055, 0.055, 0.008]);
    for (const face of [0, Math.PI])
      kit.at(0, 0, 0, face, () => glaze([0, sill + 0.06, 0.006], [w, head - sill - 0.06]));
  };
  kit.at(...at, yaw, () => {
    for (const side of SIDES)
      for (const z of [0, -deep]) kit.box('solid', DARK, [side * half, 0, z], [0.08, eaves, 0.08]);
    kit.box('solid', DARK, [0, eaves, -deep / 2], [half * 2 + 0.3, 0.16, deep + 0.5]);
    kit.box('solid', CAR_RED, [0, eaves + 0.05, -deep / 2], [half * 2 + 0.34, 0.07, deep + 0.54]);
    kit.box('glow', lit(0xffeccb, 1.15), [0, eaves - 0.035, -deep / 2], [2.3, 0.035, 0.1]);
    kit.at(0, 0, -deep, 0, () => window(half * 2 - 0.08, 3));
    kit.at(-half, 0, -deep / 2, Math.PI / 2, () => window(deep - 0.08, 1));
    kit.box('solid', DARK, [half, 0.2, -deep / 2], [0.11, 2.1, deep - 0.08]);
    for (const face of SIDES)
      kit.at(half, 0, -deep / 2, (face * Math.PI) / 2, () => kit.pane(advert, 0, 0.29, 0.058, 1.02, 1.92));
    for (const z of [-0.98, -0.83, -0.68]) kit.box('solid', 0xa8713f, [-0.15, seat - 0.05, z], [2.1, 0.05, 0.12]);
    for (const x of [-1.0, 0.7]) {
      kit.box('solid', DARK, [x, 0, -0.83], [0.07, seat - 0.05, 0.12]);
      kit.box('solid', DARK, [x, seat - 0.1, -0.83], [0.05, 0.05, 0.44]);
    }
  });
}

const FALL = [0xd9482b, 0xe9762b, 0xf0a63a, 0xc7352f];

/** A sugar maple in October, or in whatever colours it is given. */
export function maple(kit: StreetKit, [x, y, z]: Point, size = 1, leaves: readonly number[] = FALL) {
  const s = size;
  kit.rod('solid', 0x5a4636, [x, y, z], [x + 0.06 * s, y + 2.2 * s, z], 0.13 * s);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4;
    const out = (i % 3) * 0.42 * s;
    kit.clump(
      'solid',
      leaves[i % leaves.length],
      [x + Math.cos(turn) * out, y + (2.35 + (i % 4) * 0.42) * s, z + Math.sin(turn) * out],
      [(0.85 - (i % 3) * 0.12) * s, 0.62 * s, (0.8 - (i % 2) * 0.1) * s],
      turn
    );
  }
}

const PLATE = 0xaab3b9;

function backOfSign(kit: StreetKit, [w, h]: Size2, lift: number) {
  kit.at(0, lift, -0.05, Math.PI, () => {
    kit.sheet('solid', tinted(PLATE, 0.86), [-w / 2, 0, -0.027], [w, 0, 0], [0, h, 0], PLATE);
    for (const at of [0.24, 0.76]) {
      kit.relief('solid', STEEL, [0, h * at - 0.03, -0.014], [w * 0.94, 0.06, 0.026]);
      if (!kit.fine) continue;
      kit.shape(DRUM, 'solid', 0x59636b, [0, h * at - 0.045, 0], [0.043, 0.09, 0.043]);
      for (const side of SIDES) {
        kit.relief('solid', 0x59636b, [side * 0.062, h * at - 0.045, 0.004], [0.05, 0.09, 0.012]);
        for (const out of [0.062, w * 0.42])
          kit.shape(BULB, 'solid', 0x3f474d, [side * out, h * at, out < 0.1 ? 0.012 : 0.001], [0.013, 0.013, 0.01]);
      }
    }
    if (!kit.fine) return;
    const [x, y] = [w * 0.3, h * 0.5];
    kit.sheet('solid', 0xf4f1e6, [x - 0.1, y - 0.065, -0.0255], [0.2, 0.012, 0], [-0.008, 0.13, 0]);
    kit.sheet('solid', CAR_RED, [x - 0.1, y + 0.02, -0.0245], [0.2, 0.012, 0], [-0.003, 0.045, 0]);
    for (const [i, wide] of [0.14, 0.09].entries())
      kit.sheet('solid', DARK, [x - 0.075, y - 0.012 - i * 0.026, -0.0245], [wide, 0.008, 0], [0, 0.01, 0]);
  });
}

/** A sign on its own post, its lower edge at `lift`. Faces +z. */
export function postedSign(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: Size2, lift = 1.5, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', STEEL, [0, 0, -0.05], 0.035, lift + h);
    kit.slab('solid', DARK, [0, lift + h / 2, -0.012], [w + 0.05, h + 0.05, 0.02]);
    kit.pane(picture, 0, lift, 0, w, h);
    backOfSign(kit, [w, h], lift);
  });
}

/** A framed screen standing on the middle of its lower edge. Faces +z. */
export function screen(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: Size2, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.slab('solid', DARK, [0, h / 2, -0.1], [w + 0.24, h + 0.24, 0.18]);
    kit.pane(picture, 0, 0, 0, w, h);
  });
}

export function heapOfSnow(kit: StreetKit, [x, y, z]: Point, size = 1) {
  kit.shape(DOME, 'solid', SNOW, [x, y - 0.03, z], [0.9 * size, 0.42 * size, 0.7 * size]);
  kit.shape(
    DOME,
    'solid',
    tinted(SNOW, 0.93),
    [x + 0.6 * size, y - 0.03, z + 0.2 * size],
    [0.55 * size, 0.28 * size, 0.5 * size]
  );
}

/** Balloons on strings, tied at `at`. */
export function balloons(kit: StreetKit, [x, y, z]: Point, tones: readonly number[], height = 2.2) {
  tones.forEach((tone, i) => {
    const turn = i * 2.4;
    const [bx, bz] = [x + Math.cos(turn) * 0.34, z + Math.sin(turn) * 0.34];
    const by = y + height + (i % 3) * 0.26;
    kit.rod('solid', 0xeceae4, [x, y, z], [bx, by - 0.24, bz], 0.006);
    kit.ball('solid', tone, [bx, by, bz], [0.2, 0.25, 0.2]);
  });
}
