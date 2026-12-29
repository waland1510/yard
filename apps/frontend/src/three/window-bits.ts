import { dim, type Look, type RoomKit, type Shade, type Spot } from './window-kit';
import { cellOf, type PrintName, sizeOf } from './window-prints';

type Rng = () => number;
type Size = readonly [w: number, h: number];

export const [OAK, WALNUT, STEEL, IVORY, INK, GILT]: Shade[] = [
  0x80583a, 0x4a2e1e, 0x8a9096, 0xe9e1cf, 0x23211f, 0xc9a14c,
];
export const WOOD: Look = { ground: 'wood', gloss: 0.42 };
export const METAL: Look = { ground: 'metal', gloss: 0.65 };
export const CHINA: Look = { gloss: 0.6 };
export const CLOTH: Look = { ground: 'cloth', gloss: 0.03 };
export const HIDE: Look = { ground: 'leather', gloss: 0.45 };
const SPINES: readonly Shade[] = [
  0xa8473d, 0x2f6170, 0xc79a4a, 0x424d78, 0x6f8052, 0x7a3f58, 0xd8ccb0, 0x33303a, 0xb8693a, 0x54683f,
];

export const spine = (rng: Rng): Shade => SPINES[Math.floor(rng() * SPINES.length)];

export function print(kit: RoomKit, name: PrintName, [x, y, z]: Spot, [w, h]: Size = sizeOf(name), gloss = 0.08) {
  kit.sheet(0xffffff, [x - w / 2, y, z], [w, 0, 0], [0, h, 0], { ground: 'print', gloss }, cellOf(name));
}

export function lying(kit: RoomKit, name: PrintName, [x, y, z]: Spot, turn = 0, size = 1) {
  const [w, h] = sizeOf(name).map((side) => side * size);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [across, up]: Spot[] = [
    [w * c, 0, -w * s],
    [-h * s, 0, -h * c],
  ];
  const corner: Spot = [x - (across[0] + up[0]) / 2, y, z - (across[2] + up[2]) / 2];
  kit.sheet(0xffffff, corner, across, up, { ground: 'print', gloss: 0.08 }, cellOf(name));
}

export function framed(
  kit: RoomKit,
  name: PrintName,
  [x, y]: Size,
  shade: Shade,
  { wide = 0.05, mount = 0, scale = 1 } = {}
) {
  const [w, h] = [sizeOf(name)[0] * scale, sizeOf(name)[1] * scale];
  const reach = mount * 2 + wide * 1.5;
  const middle: Spot = [x, y + h / 2, 0];
  if (mount > 0)
    kit.sheet(0xefe8d8, [x - w / 2 - mount, y - mount, 0.012], [w + mount * 2, 0, 0], [0, h + mount * 2, 0], {
      gloss: 0.05,
    });
  print(kit, name, [x, y, mount > 0 ? 0.015 : 0.012], [w, h], 0.12);
  kit.border(shade, middle, [w + reach, h + reach], wide, 0.034, {
    ground: shade === GILT ? 'metal' : 'wood',
    gloss: 0.5,
  });
}

export function mug(kit: RoomKit, shade: Shade, [x, y, z]: Spot, turn = 0.6, size = 1) {
  const [r, h] = [0.04 * size, 0.092 * size];
  kit.lathe(
    shade,
    [x, y, z],
    [
      [r * 0.9, 0],
      [r, 0.006],
      [r, h],
      [r * 0.88, h],
      [r * 0.86, h * 0.84],
      [0, h * 0.84],
    ],
    CHINA,
    10
  );
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (out: number, up: number): Spot => [x + c * out, y + up * h, z + s * out];
  const grip = [at(r, 0.84), at(r * 1.75, 0.76), at(r * 1.75, 0.34), at(r, 0.22)];
  for (let i = 1; i < grip.length; i++) kit.rod(shade, grip[i - 1], grip[i], 0.0065 * size, CHINA, 5);
}

export function bookRow(kit: RoomKit, rng: Rng, [x, y, z]: Spot, long: number, tall: number, full = 1) {
  let at = x - long / 2;
  const end = at + long * full;
  while (at < end - 0.02) {
    const wide = Math.min(0.018 + rng() * 0.032, end - at);
    const high = tall * (0.68 + rng() * 0.3);
    const deep = 0.13 + rng() * 0.05;
    const shade = spine(rng);
    kit.box(shade, [at + wide / 2, y, z - deep / 2 + rng() * 0.012], [wide - 0.0015, high, deep], {
      open: true,
      ground: 'cloth',
      gloss: 0.2,
    });
    if (wide > 0.028) {
      const band = high * (0.62 + rng() * 0.2);
      kit.box(rng() < 0.6 ? GILT : IVORY, [at + wide / 2, y + band, z - 0.02], [wide - 0.004, high * 0.07, 0.036], {
        open: true,
        gloss: 0.4,
      });
    }
    at += wide;
  }
}

export function bookPile(kit: RoomKit, rng: Rng, [x, y, z]: Spot, count: number) {
  let up = y;
  for (let i = 0; i < count; i++) {
    const [w, h, d] = [0.17 + rng() * 0.07, 0.02 + rng() * 0.026, 0.12 + rng() * 0.05];
    const turn: Spot = [0, (rng() - 0.5) * 0.7, 0];
    kit.box(0xe9dfc8, [x, up + 0.003, z], [w - 0.008, h - 0.006, d - 0.004], { edge: 0, turn });
    const cover = spine(rng);
    kit.box(cover, [x, up, z], [w, 0.0035, d], { edge: 0, turn, ground: 'cloth', gloss: 0.2 });
    kit.box(cover, [x, up + h - 0.0035, z], [w, 0.0035, d], { edge: 0, turn, ground: 'cloth', gloss: 0.2 });
    up += h;
  }
  return up;
}

export function paperPile(kit: RoomKit, rng: Rng, [x, y, z]: Spot, name: PrintName, high = 0.03, turn = 0) {
  kit.box(0xe4ddcb, [x, y, z], [0.212, high, 0.299], { edge: 0, turn: [0, turn, 0], gloss: 0.02 });
  lying(kit, name, [x + (rng() - 0.5) * 0.02, y + high + 0.003, z], turn + (rng() - 0.5) * 0.24);
}

export function folder(kit: RoomKit, shade: Shade, [x, y, z]: Spot, turn: number, thick = 0.014) {
  const look: Look = { edge: 0, turn: [0, turn, 0], gloss: 0.06 } as Look;
  kit.box(0xe9e2d2, [x, y + 0.002, z], [0.21, thick, 0.29], look);
  kit.box(shade, [x, y, z], [0.23, 0.002, 0.315], look);
  kit.box(shade, [x, y + thick + 0.001, z], [0.23, 0.002, 0.315], look);
}

type Plant = 'palm' | 'fern' | 'rubber' | 'ivy';
const GREENS: Record<Plant, Shade> = { palm: 0x4f7a3c, fern: 0x5f8f45, rubber: 0x2f5a3a, ivy: 0x4d7443 };

export function plant(
  kit: RoomKit,
  rng: Rng,
  kind: Plant,
  at: Spot,
  tall: number,
  { pot = 0xa85f3f as Shade, life = 0 } = {}
) {
  const [x, y, z] = at;
  const wide = Math.min(0.17, 0.06 + tall * 0.11);
  const high = wide * 1.55;
  kit.lathe(
    pot,
    at,
    [
      [wide * 0.7, 0],
      [wide * 0.94, high * 0.82],
      [wide * 1.06, high * 0.83],
      [wide * 1.06, high],
      [wide * 0.92, high],
      [wide * 0.88, high * 0.88],
      [0, high * 0.88],
    ],
    { gloss: 0.3 },
    12
  );
  const [from, green] = [y + high * 0.88, GREENS[kind]];
  const stems = { palm: 11, fern: 17, rubber: 9, ivy: 14 }[kind];
  for (let i = 0; i < stems; i++) {
    const turn = i * 2.4 + rng() * 0.5;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const tint = dim(green, 0.75 + rng() * 0.55);
    const share = (i + 0.5) / stems;
    if (kind === 'rubber') {
      const up = from + tall * (0.16 + 0.8 * share);
      const reach = tall * (0.3 - 0.14 * share);
      kit.leaf(
        tint,
        [x + s * 0.01, up, z + c * 0.01],
        [x + s * reach, up + tall * 0.09, z + c * reach],
        tall * 0.17,
        0.16,
        life
      );
      continue;
    }
    if (kind === 'ivy') {
      const [reach, drop] = [wide * (1 + rng() * 0.7), tall * (0.25 + rng() * 0.75)];
      const knee: Spot = [x + s * reach, y + high * 1.05, z + c * reach];
      kit.leaf(tint, [x + s * wide * 0.4, from, z + c * wide * 0.4], knee, 0.05, 0.3, life);
      const vine = Math.ceil(drop / 0.07);
      for (let k = 0; k < vine; k++) {
        const down: Spot = [knee[0] + s * 0.012 * k, knee[1] - k * 0.062, knee[2] + c * 0.012 * k];
        const side = k % 2 ? 1 : -1;
        kit.leaf(
          tint,
          down,
          [down[0] + c * side * 0.05 + s * 0.02, down[1] - 0.045, down[2] - s * side * 0.05 + c * 0.02],
          0.042,
          0.1,
          life
        );
      }
      continue;
    }
    const lift = kind === 'palm' ? 0.5 + 0.5 * share : 0.35 + 0.65 * share;
    const reach = tall * (kind === 'palm' ? 0.52 : 0.6) * (1.15 - share);
    const tip: Spot = [x + s * reach, from + tall * lift, z + c * reach];
    const knee: Spot = [x + s * reach * 0.42, from + tall * lift * 0.86, z + c * reach * 0.42];
    if (kind === 'fern') {
      kit.leaf(tint, [x, from, z], [x + s * reach, from + tall * lift * 0.62, z + c * reach], tall * 0.09, 0.42, life);
      continue;
    }
    kit.rod(dim(green, 0.6), [x, from, z], knee, 0.0045, { ground: 'leaf' }, 4);
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      const root: Spot = [
        knee[0] + (tip[0] - knee[0]) * t * 0.7,
        knee[1] + (tip[1] - knee[1]) * t * 0.7,
        knee[2] + (tip[2] - knee[2]) * t * 0.7,
      ];
      const side = k === 4 ? 0 : k % 2 ? 1 : -1;
      const long = tall * 0.24;
      kit.leaf(
        tint,
        root,
        [
          root[0] + (s * 0.6 + c * side * 0.7) * long,
          root[1] + long * (k === 4 ? 0.1 : -0.12),
          root[2] + (c * 0.6 - s * side * 0.7) * long,
        ],
        tall * 0.035,
        0.2,
        life
      );
    }
  }
}

export function shadedLamp(
  kit: RoomKit,
  at: Spot,
  tall: number,
  glow: Shade | undefined,
  { radius = 0.17, metal = 0xb98d3e as Shade } = {}
) {
  const [x, y, z] = at;
  const drop = radius * 1.35;
  kit.lathe(
    metal,
    at,
    [
      [radius * 0.62, 0],
      [radius * 0.6, 0.012],
      [radius * 0.2, 0.03],
      [0.011, 0.06],
      [0.011, tall - drop * 0.4],
    ],
    METAL,
    12
  );
  const under = y + tall - drop;
  const look: Look = glow ? { ground: 'glow', gloss: 1.5 } : { ground: 'cloth', gloss: 0.04 };
  kit.lathe(
    glow ?? 0xcdbf9f,
    [x, under, z],
    [
      [radius, 0],
      [radius * 0.62, drop],
    ],
    look,
    16
  );
  kit.lathe(
    glow ?? 0x9c8f76,
    [x, under + drop, z],
    [
      [radius * 0.62, 0],
      [radius, drop],
    ],
    { ...look, gloss: glow ? 2.4 : 0.04, turn: [Math.PI, 0, 0] },
    16
  );
}

export function bankerLamp(kit: RoomKit, [x, y, z]: Spot, lit: boolean, shade: Shade = 0x1c5a3a) {
  kit.lathe(
    0xb98d3e,
    [x, y, z],
    [
      [0.085, 0],
      [0.082, 0.012],
      [0.03, 0.03],
      [0.012, 0.05],
      [0.01, 0.29],
      [0.018, 0.3],
      [0, 0.31],
    ],
    METAL,
    12
  );
  const glass: Look = lit ? { ground: 'glow', gloss: 0.62 } : { gloss: 0.8 };
  const [half, low, high] = [0.15, y + 0.27, y + 0.36];
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [(i / steps) * Math.PI, ((i + 1) / steps) * Math.PI];
    const point = (turn: number): Spot => [x - half, low + Math.sin(turn) * (high - low), z + Math.cos(turn) * 0.085];
    const [p, q] = [point(a), point(b)];
    kit.sheet(shade, p, [half * 2, 0, 0], [0, q[1] - p[1], q[2] - p[2]], glass);
  }
  for (const side of [-1, 1]) kit.soft(shade, [x + side * half, low, z], [0.02, high - low, 0.16], 0.9, glass, 8, 4);
  kit.sheet(
    lit ? [1, 0.82, 0.55] : 0xd8d2c0,
    [x - half, low + 0.004, z + 0.08],
    [0, 0, -0.16],
    [half * 2, 0, 0],
    lit ? { ground: 'glow', gloss: 3 } : {}
  );
}

export function telephone(kit: RoomKit, [x, y, z]: Spot, turn: number, shade: Shade = 0x17181b) {
  kit.within([x, y, z], turn, () => {
    const look: Look = { gloss: 0.75 };
    kit.box(shade, [0, 0, 0], [0.19, 0.045, 0.16], { ...look, edge: 0.016 });
    kit.box(shade, [0, 0.04, -0.01], [0.12, 0.05, 0.1], { ...look, edge: 0.022 });
    kit.disc(0xd9d3c4, [0, 0.062, 0.055], 0.042, { gloss: 0.6, turn: [-0.75, 0, 0] }, undefined, 12);
    kit.disc(0x1c1d20, [0, 0.0655, 0.0583], 0.02, { gloss: 0.6, turn: [-0.75, 0, 0] }, undefined, 10);
    for (const side of [-1, 1]) {
      kit.rod(shade, [side * 0.045, 0.085, -0.012], [side * 0.05, 0.108, -0.012], 0.01, look, 5);
      kit.soft(shade, [side * 0.1, 0.088, -0.012], [0.055, 0.045, 0.055], 0.7, look, 8, 4);
    }
    kit.rod(shade, [-0.09, 0.122, -0.012], [0.09, 0.122, -0.012], 0.0135, look, 7);
  });
}

export function monitor(kit: RoomKit, [x, y, z]: Spot, turn: number, name: PrintName, lit = true) {
  kit.within([x, y, z], turn, () => {
    kit.box(0x2a2c31, [0, 0, -0.04], [0.24, 0.012, 0.18], { edge: 0.005, gloss: 0.4 });
    kit.box(0x2a2c31, [0, 0.01, -0.075], [0.05, 0.2, 0.03], { edge: 0.006, gloss: 0.4 });
    kit.box(0x1b1d22, [0, 0.1, -0.02], [0.54, 0.34, 0.03], { edge: 0.007, gloss: 0.4 });
    const look: Look = lit ? { ground: 'screen', gloss: 1.1 } : { ground: 'print', gloss: 0.5 };
    kit.sheet(lit ? 0xffffff : 0x1c222a, [-0.255, 0.118, -0.003], [0.51, 0, 0], [0, 0.306, 0], look, cellOf(name));
  });
}

export function penPot(kit: RoomKit, rng: Rng, [x, y, z]: Spot, shade: Shade = 0x3b4650) {
  kit.post(shade, [x, y, z], 0.036, 0.095, { gloss: 0.4 }, 10);
  for (let i = 0; i < 5; i++) {
    const [turn, lean] = [i * 1.3, 0.015 + rng() * 0.016];
    const tip: Spot = [x + Math.sin(turn) * lean * 2.1, y + 0.15 + rng() * 0.04, z + Math.cos(turn) * lean * 2.1];
    kit.rod(
      spine(rng),
      [x + Math.sin(turn) * lean * 0.6, y + 0.07, z + Math.cos(turn) * lean * 0.6],
      tip,
      0.004,
      { gloss: 0.3 },
      4
    );
  }
}

export function deskChair(kit: RoomKit, at: Spot, turn: number, shade: Shade, tall = 0.98) {
  kit.within(at, turn, () => {
    for (let i = 0; i < 5; i++) {
      const [s, c] = [Math.sin(i * 1.2566), Math.cos(i * 1.2566)];
      kit.rod(0x24262a, [0, 0.09, 0], [s * 0.27, 0.065, c * 0.27], 0.017, METAL, 5);
      kit.soft(0x17181b, [s * 0.27, 0, c * 0.27], [0.055, 0.055, 0.055], 1, { gloss: 0.4 }, 7, 5);
    }
    kit.post(0x8a9096, [0, 0.08, 0], 0.026, 0.34, METAL, 8);
    kit.soft(shade, [0, 0.4, 0], [0.5, 0.11, 0.48], 0.4, HIDE, 14, 6);
    kit.rod(0x24262a, [0, 0.42, -0.2], [0, 0.66, -0.25], 0.02, METAL, 5);
    kit.soft(shade, [0, 0.54, -0.26], [0.47, tall - 0.54, 0.1], 0.42, { ...HIDE, turn: [-0.08, 0, 0] }, 14, 7);
    for (const side of [-1, 1]) {
      kit.rod(0x24262a, [side * 0.27, 0.44, -0.08], [side * 0.28, 0.64, -0.06], 0.012, METAL, 5);
      kit.soft(0x24262a, [side * 0.28, 0.63, 0], [0.055, 0.035, 0.26], 0.5, { gloss: 0.3 }, 8, 4);
    }
    kit.block([0, 0.4, -0.05], [0.5, tall - 0.4, 0.42], 4);
  });
}

export function chair(
  kit: RoomKit,
  at: Spot,
  turn: number,
  wood: Shade,
  seat: Shade,
  { cushion = true, tall = 0.96 } = {}
) {
  kit.within(at, turn, () => {
    for (const [sx, sz] of [
      [-1, 1],
      [1, 1],
    ])
      kit.rod(wood, [sx * 0.185, 0, sz * 0.19], [sx * 0.17, 0.44, sz * 0.165], 0.017, WOOD, 6);
    for (const sx of [-1, 1]) {
      kit.rod(wood, [sx * 0.17, 0, -0.215], [sx * 0.175, 0.45, -0.18], 0.018, WOOD, 6);
      kit.rod(wood, [sx * 0.175, 0.45, -0.18], [sx * 0.19, tall, -0.245], 0.017, WOOD, 6);
      kit.rod(wood, [sx * 0.178, 0.2, 0.175], [sx * 0.172, 0.22, -0.198], 0.01, WOOD, 5);
    }
    kit.box(wood, [0, 0.43, 0], [0.42, 0.03, 0.42], { ...WOOD, edge: 0.012 });
    if (cushion) kit.soft(seat, [0, 0.452, 0], [0.4, 0.055, 0.39], 0.4, CLOTH, 12, 5);
    kit.box(wood, [0, tall - 0.1, -0.243], [0.4, 0.1, 0.022], { ...WOOD, edge: 0.009, turn: [-0.13, 0, 0] });
    kit.box(wood, [0, tall - 0.29, -0.219], [0.36, 0.045, 0.018], { ...WOOD, edge: 0.007, turn: [-0.13, 0, 0] });
    kit.block([0, 0.42, 0], [0.42, 0.05, 0.42], 5).block([0, 0.5, -0.22], [0.4, tall - 0.5, 0.05], 5);
  });
}

export function bin(kit: RoomKit, rng: Rng, at: Spot, shade: Shade = 0x4a5a52) {
  const [x, y, z] = at;
  kit.lathe(
    shade,
    at,
    [
      [0.1, 0],
      [0.13, 0.28],
      [0.12, 0.28],
      [0.112, 0.2],
      [0, 0.2],
    ],
    METAL,
    12
  );
  for (let i = 0; i < 4; i++)
    kit.soft(
      0xeae4d4,
      [x + (rng() - 0.5) * 0.12, y + 0.18 + rng() * 0.06, z + (rng() - 0.5) * 0.12],
      [0.08, 0.07, 0.075],
      0.6,
      { turn: [rng() * 3, rng() * 3, 0] },
      6,
      4
    );
}

export function radiator(kit: RoomKit, [x, y, z]: Spot, wide: number, tall: number, shade: Shade = 0xd8d2c2) {
  const count = Math.round(wide / 0.075);
  const each = wide / count;
  for (let i = 0; i < count; i++)
    kit.soft(
      shade,
      [x - wide / 2 + (i + 0.5) * each, y + 0.08, z + 0.09],
      [each * 0.86, tall - 0.08, 0.14],
      0.5,
      { gloss: 0.4 },
      8,
      6
    );
  for (const up of [0.13, tall - 0.06])
    kit.rod(shade, [x - wide / 2, y + up, z + 0.09], [x + wide / 2, y + up, z + 0.09], 0.02, { gloss: 0.4 }, 6);
  kit.rod(shade, [x + wide / 2, y, z + 0.09], [x + wide / 2, y + 0.14, z + 0.09], 0.012, { gloss: 0.4 }, 6);
  kit.block([x, y, z + 0.09], [wide, tall, 0.16], 5);
}

function hungCoat(kit: RoomKit, at: Spot, turn: number, shade: Shade, long = 1.05) {
  kit.within(at, turn, () => {
    const seam = dim(shade, 0.45);
    kit.loft(
      shade,
      [0, 0, 0],
      [
        [0.4, 0.2, -long],
        [0.41, 0.21, -long * 0.96],
        [0.33, 0.17, -long * 0.55],
        [0.32, 0.15, -long * 0.42],
        [0.37, 0.15, -0.2],
        [0.35, 0.12, -0.09],
        [0.15, 0.09, -0.02],
        [0.1, 0.06, 0.015],
      ],
      CLOTH,
      14
    );
    for (const side of [-1, 1]) {
      const elbow: Spot = [side * 0.215, -long * 0.38, 0.02];
      kit.soft(shade, [side * 0.165, -0.2, 0], [0.13, 0.17, 0.13], 0.9, CLOTH, 8, 5);
      kit.rod(shade, [side * 0.17, -0.12, 0], elbow, 0.052, CLOTH, 8);
      kit.rod(shade, elbow, [side * 0.21, -long * 0.66, 0.045], 0.047, CLOTH, 8);
      kit.sheet(
        dim(shade, 1.25),
        [side * 0.012, -0.36, 0.083],
        [side * 0.075, 0.2, -0.008],
        [side * -0.03, 0.16, -0.014],
        CLOTH
      );
      kit.sheet(dim(shade, 0.8), [side * 0.11 - 0.05, -long * 0.6, 0.088], [0.1, 0, 0], [0, 0.03, 0], CLOTH);
    }
    kit.sheet(seam, [-0.004, -long * 0.98, 0.109], [0.008, 0, 0], [0, long * 0.44, -0.028], CLOTH);
    for (const y of [0.42, 0.52, 0.62])
      kit.disc(dim(shade, 0.3), [0.025, -long * y, 0.092], 0.011, { gloss: 0.5 }, undefined, 6);
  });
}

export function coatStand(kit: RoomKit, at: Spot, turn: number, coat: Shade, hat: Shade) {
  kit.within(at, turn, () => {
    kit.post(WALNUT, [0, 0.03, 0], 0.022, 1.76, WOOD, 8, 0.016);
    kit.soft(WALNUT, [0, 1.76, 0], [0.05, 0.06, 0.05], 1, WOOD, 8, 5);
    for (let i = 0; i < 4; i++) {
      const [s, c] = [Math.sin(i * 1.5708), Math.cos(i * 1.5708)];
      kit.rod(WALNUT, [s * 0.02, 0.16, c * 0.02], [s * 0.24, 0, c * 0.24], 0.014, WOOD, 6);
      kit.rod(WALNUT, [s * 0.015, 1.62, c * 0.015], [s * 0.15, 1.72, c * 0.15], 0.01, WOOD, 6);
    }
    hungCoat(kit, [0.05, 1.64, 0.1], -0.2, coat);
    kit.lathe(
      hat,
      [-0.14, 1.7, 0],
      [
        [0.15, 0],
        [0.152, 0.008],
        [0.09, 0.014],
        [0.084, 0.09],
        [0.06, 0.115],
        [0, 0.105],
      ],
      CLOTH,
      14
    );
    kit.block([0.05, 0.55, 0.08], [0.36, 1.1, 0.24], 4);
  });
}

export function clock(kit: RoomKit, [x, y]: Size, radius = 0.17) {
  kit.lathe(
    0x2a2c31,
    [x, y, 0],
    [
      [radius * 1.1, 0],
      [radius * 1.12, 0.03],
      [radius, 0.045],
      [radius * 0.94, 0.03],
    ],
    { gloss: 0.5, turn: [Math.PI / 2, 0, 0] },
    20
  );
  kit.disc(0xffffff, [x, y, 0.028], radius * 0.97, { ground: 'print', gloss: 0.4 }, cellOf('clock'), 20);
}

export function flowers(kit: RoomKit, rng: Rng, [x, y, z]: Spot, petal: Shade, vase: Shade, size = 1) {
  kit.lathe(
    vase,
    [x, y, z],
    [
      [0.04 * size, 0],
      [0.066 * size, 0.07 * size],
      [0.05 * size, 0.15 * size],
      [0.03 * size, 0.18 * size],
      [0.042 * size, 0.21 * size],
    ],
    CHINA,
    12
  );
  for (let i = 0; i < 9; i++) {
    const [turn, lean] = [i * 2.4, (0.03 + rng() * 0.09) * size];
    const tip: Spot = [x + Math.sin(turn) * lean, y + (0.3 + rng() * 0.1) * size, z + Math.cos(turn) * lean];
    kit.rod(0x4f7238, [x, y + 0.19 * size, z], tip, 0.0032, { ground: 'leaf' }, 4);
    kit.soft(
      dim(petal, 0.8 + rng() * 0.45),
      [tip[0], tip[1] - 0.02 * size, tip[2]],
      [0.06 * size, 0.045 * size, 0.06 * size],
      1,
      { ground: 'cloth' },
      7,
      4
    );
    if (i % 2)
      kit.leaf(
        0x5a8040,
        [x, y + 0.2 * size, z],
        [x + Math.cos(turn) * 0.1 * size, y + 0.25 * size, z + Math.sin(turn) * 0.1 * size],
        0.035 * size,
        0.2
      );
  }
}
