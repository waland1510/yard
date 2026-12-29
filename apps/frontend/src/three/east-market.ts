import type { Bystander } from './bystanders';
import { cord } from './cord';
import { pigeon, sittingCat } from './court-finds';
import { bulb, darker, shutSides, WHOLE } from './court-kit';
import type { Reach, Rng } from './district-look';
import { BALL } from './goods-shapes';
import type { House } from './house-plan';
import { downpipe } from './ironwork';
import type { Profile } from './lathe';
import { COUNTER, crate } from './market-stall';
import { HEAPS, TRADES, type Trade } from './market-trades';
import type { UvRect } from './mesh-batch';
import { mural } from './murals';
import type { StillPose } from './still-figure';
import type { Painter, StreetAtlas } from './street-atlas';
import { bevelled, turned } from './street-furniture';
import { lit, type Point, type Shade, StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { festoon, ledge, tree } from './street-props';
import { board, lettering } from './street-shops';
import { BULB_GLOW, type Keeper, tradingStall } from './trading-stall';
import { paintedFrame, paintingUpClose } from './wall-painting';

export interface MarketStall {
  trade: Trade;
  name: string;
  paint: string;
  letters: string;
  canvas: readonly [Shade, Shade];
  skirt: number;
}

const IRON = 0x24282b;

type Ctx = Parameters<Painter>[0];

function bill(ctx: Ctx, [x, y, w, h]: readonly number[], tilt: number, paper: string, draw: () => void) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + 3);
  ctx.lineTo(w / 2 - 14, -h / 2);
  ctx.lineTo(w / 2, -h / 2 + 12);
  ctx.lineTo(w / 2 - 2, h / 2);
  ctx.lineTo(-w / 2 + 10, h / 2 - 2);
  ctx.lineTo(-w / 2, h / 2 - 16);
  ctx.fill();
  draw();
  ctx.strokeStyle = 'rgba(60, 40, 30, 0.16)';
  ctx.lineWidth = 2;
  for (const at of [-0.22, 0.1, 0.34]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, h * at);
    ctx.lineTo(w / 2, h * (at + 0.02));
    ctx.stroke();
  }
  ctx.restore();
}

const bills: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  bill(ctx, [w * 0.02, h * 0.08, w * 0.3, h * 0.5], -0.02, '#e9b23c', () => {
    ctx.fillStyle = '#2a2024';
    lettering(ctx, 'TONIGHT', 0, -h * 0.15, w * 0.25, 34);
    lettering(ctx, 'THE', 0, -h * 0.06, w * 0.2, 18);
    lettering(ctx, 'VANISHING', 0, h * 0.02, w * 0.26, 32);
    lettering(ctx, 'ACT', 0, h * 0.1, w * 0.25, 36);
    lettering(ctx, '(he did not turn up)', 0, h * 0.19, w * 0.25, 16);
  });
  bill(ctx, [w * 0.36, h * 0.03, w * 0.28, h * 0.62], 0.015, '#f1e8d2', () => {
    ctx.fillStyle = '#8c2430';
    lettering(ctx, 'MISSING', 0, -h * 0.24, w * 0.24, 34);
    ctx.fillStyle = '#c8402f';
    ctx.beginPath();
    ctx.ellipse(-8, -h * 0.06, 50, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, -h * 0.06);
    ctx.lineTo(66, -h * 0.06 - 20);
    ctx.lineTo(66, -h * 0.06 + 20);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-36, -h * 0.075, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2024';
    lettering(ctx, 'ONE HERRING', 0, h * 0.06, w * 0.24, 25);
    lettering(ctx, 'red, misleading', 0, h * 0.135, w * 0.23, 18);
    lettering(ctx, 'last seen everywhere', 0, h * 0.2, w * 0.23, 18);
  });
  bill(ctx, [w * 0.68, h * 0.1, w * 0.3, h * 0.46], -0.03, '#2f6b72', () => {
    ctx.fillStyle = '#fdf0d4';
    lettering(ctx, 'EVERY', 0, -h * 0.14, w * 0.25, 26);
    lettering(ctx, 'SATURDAY', 0, -h * 0.06, w * 0.26, 32);
    ctx.fillStyle = '#ffcf5c';
    lettering(ctx, 'IDENTITY PARADE', 0, h * 0.04, w * 0.27, 25);
    lettering(ctx, 'bring the children', 0, h * 0.13, w * 0.25, 18);
  });
  bill(ctx, [w * 0.05, h * 0.62, w * 0.26, h * 0.34], 0.03, '#d98a9a', () => {
    ctx.fillStyle = '#2a2024';
    lettering(ctx, 'ALIBIS', 0, -h * 0.07, w * 0.22, 32);
    lettering(ctx, 'typed while', 0, h * 0.02, w * 0.21, 18);
    lettering(ctx, 'you wait', 0, h * 0.09, w * 0.21, 18);
  });
  bill(ctx, [w * 0.7, h * 0.6, w * 0.26, h * 0.36], 0.02, '#f1e8d2', () => {
    ctx.fillStyle = '#2a2024';
    lettering(ctx, 'STICK', 0, -h * 0.08, w * 0.2, 30);
    lettering(ctx, 'NO BILLS', 0, h * 0.03, w * 0.22, 30);
    lettering(ctx, 'signed, Bill', 0, h * 0.12, w * 0.2, 17);
  });
};

const stageDoor: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f1e8d2';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#8c2430';
  lettering(ctx, 'NOT AN EXIT', w / 2, h * 0.32, w * 0.88, 34);
  ctx.fillStyle = '#2a2024';
  lettering(ctx, 'We checked. Twice.', w / 2, h * 0.7, w * 0.84, 22);
};

export const marketSigns = (atlas: StreetAtlas, stalls: readonly MarketStall[]) => ({
  bills: atlas.cell('market-bills', 620, 300, bills),
  door: atlas.cell('market-door', 270, 110, stageDoor),
  names: stalls.map(({ name, paint, letters }, i) =>
    atlas.cell(`stall-${i}`, 440, 78, board(name, paint, letters, true))
  ),
});

const FEET: StillPose['feet'] = [
  [0.11, 0.08, 0.04],
  [-0.11, 0.08, -0.03],
];
const KEEPERS: readonly Keeper[] = [
  {
    look: {
      skin: 0xc98f6b,
      hair: 0x4a3a30,
      hairstyle: 'crop',
      hat: { kind: 'cap', colour: 0x4a4438 },
      beard: true,
      cut: 'jacket',
      coat: 0x3f5a48,
      legs: 0x2c2f36,
      shoes: 0x1c1b1e,
      shirt: 0xe6dcc6,
      scarf: 0xb8382e,
    },
    pose: {
      hips: 0.94,
      lean: 0.1,
      glance: 0.25,
      feet: FEET,
      hands: [
        [0.34, COUNTER + 0.34, 0.3],
        [-0.2, 1.36, 0.42],
      ],
    },
  },
  {
    look: {
      skin: 0x8a5a3c,
      hair: 0x1f1714,
      hairstyle: 'bun',
      cut: 'jacket',
      coat: 0xc79a3a,
      legs: 0x33456a,
      shoes: 0x3a2618,
      shirt: 0xf4efe4,
    },
    pose: {
      hips: 0.92,
      lean: 0.04,
      glance: -0.3,
      feet: FEET,
      hands: [
        [0.13, 1.14, 0.3],
        [-0.13, 1.14, 0.3],
      ],
    },
  },
  {
    look: {
      skin: 0xe2ad8c,
      hair: 0xd9d2c6,
      hairstyle: 'curls',
      cut: 'coat',
      coat: 0x7a3f58,
      legs: 0x3a3440,
      shoes: 0x2a1c1a,
      shirt: 0xe6dcc6,
      scarf: 0x2f8f8a,
    },
    pose: {
      hips: 0.9,
      nod: 0.12,
      glance: 0.15,
      feet: FEET,
      hands: [
        [0.3, COUNTER + 0.33, 0.28],
        [-0.3, COUNTER + 0.33, 0.28],
      ],
    },
  },
  {
    look: {
      skin: 0x6e452e,
      hair: 0x17120f,
      hairstyle: 'crop',
      hat: { kind: 'beanie', colour: 0xe0761f },
      cut: 'jacket',
      coat: 0x34508a,
      legs: 0x2a2c33,
      shoes: 0xe6e1d6,
      shirt: 0xe9e2cd,
    },
    pose: {
      hips: 0.95,
      lean: -0.03,
      turn: 0.2,
      glance: -0.15,
      feet: FEET,
      hands: [
        [0.3, 1.02, 0.1],
        [-0.36, 1.52, 0.3],
      ],
    },
  },
];

const TIN: Profile = [
  [0.088, 0],
  [0.092, 0.01],
  [0.088, 0.018],
  [0.088, 0.17],
  [0.094, 0.18],
  [0.088, 0.19],
  [0.08, 0.188],
  [0.08, 0.16],
  [0.001, 0.158],
];
const CAN: Profile = [
  [0.031, 0],
  [0.033, 0.006],
  [0.033, 0.15],
  [0.028, 0.168],
  [0.015, 0.176],
  [0.015, 0.2],
  [0.001, 0.202],
];

function unfinished(kit: StreetKit) {
  if (!kit.fine) {
    for (const x of [-0.2, 0.2]) kit.rod('solid', 0xb98a4c, [x, 0, 0.72], [x, 3.3, 0.07], 0.035);
    return;
  }
  const wood = 0xb98a4c;
  for (const x of [-0.21, 0.21])
    kit.shape(bevelled(0.045, 3.38, 0.07, 0.01), 'solid', wood, [x, 1.66, 0.42], WHOLE, [-0.2, 0, 0]);
  for (let i = 0; i < 11; i++) {
    const y = 0.26 + i * 0.29;
    kit.rod('solid', darker(wood, 0.9), [-0.21, y, 0.705 - y * 0.2], [0.21, y, 0.705 - y * 0.2], 0.017);
  }
  const paints = [0xe05038, 0x2f8f8a, 0xf0ae34, 0xf6efe0];
  for (const [i, [x, z]] of [
    [0.55, 0.55],
    [0.78, 0.4],
    [0.72, 0.72],
    [1.02, 0.5],
  ].entries()) {
    kit.shape(turned('paint tin', TIN, 20), 'iron', 0xa9afb2, [x, 0, z], WHOLE);
    kit.shape(BALL, 'solid', paints[i], [x, 0.163, z], [0.079, 0.004, 0.079]);
    kit.slab('solid', paints[i], [x + 0.05, 0.12, z + 0.074], [0.022, 0.12, 0.004], [0, 0.6, 0]);
  }
  kit.slab('solid', 0x8a6a48, [0.55, 0.2, 0.55], [0.03, 0.014, 0.26], [0, 0.7, 0]);
  kit.slab('iron', 0xb9bec0, [0.63, 0.2, 0.65], [0.05, 0.02, 0.06], [0, 0.7, 0]);
  for (const [i, [x, z, down]] of [
    [-0.6, 0.35, 0],
    [-0.69, 0.42, 0],
    [-0.55, 0.62, 1],
    [-0.78, 0.3, 0],
  ].entries())
    kit.shape(
      turned('spray can', CAN, 14),
      'iron',
      paints[(i + 1) % 4],
      [x, down ? 0.033 : 0, z],
      WHOLE,
      down ? [0, 0.7, Math.PI / 2] : [0, 0, 0]
    );
  pigeon(kit, [0, 3.02, 0.12], 0.5);
}

const SHADE: Profile = [
  [0.17, 0],
  [0.175, 0.01],
  [0.15, 0.06],
  [0.07, 0.12],
  [0.04, 0.17],
  [0.001, 0.18],
];

function wallLamp(kit: StreetKit, y: number) {
  kit.rod('iron', IRON, [0, y + 0.34, 0], [0, y + 0.36, 0.36], 0.016);
  kit.rod('iron', IRON, [0, y + 0.36, 0.36], [0, y + 0.16, 0.42], 0.016);
  kit.shape(turned('yard lamp', SHADE, kit.fine ? 20 : 8), 'iron', 0x2f5a52, [0, y, 0.42], WHOLE);
  kit.bud('glow', lit(0xffd9a0, 2.4), [0, y + 0.015, 0.42], 0.06, 0);
  kit.light({ colour: 0xffc27a, intensity: 0.24, reach: 6 }, [0, y - 0.3, 1.1]);
}

function yardDoor(kit: StreetKit, notice: UvRect) {
  const paint = 0x7d2f28;
  if (!kit.fine) {
    kit.box('solid', 0x2c2a2c, [0, 0, 0.01], [1.2, 2.2, 0.06]);
    kit.box('solid', paint, [0, 0.05, 0.03], [1, 2.05, 0.06]);
    return;
  }
  const bar = (size: Point, at: Point, colour: Shade) => kit.shape(bevelled(...size, 0.01), 'solid', colour, at, WHOLE);
  for (const side of [-1, 1]) bar([0.1, 2.24, 0.12], [side * 0.58, 1.12, 0.05], 0x3a3634);
  bar([1.26, 0.12, 0.14], [0, 2.24, 0.05], 0x3a3634);
  bar([1.4, 0.13, 0.34], [0, 0.065, 0.16], 0x9a9088);
  bar([1.06, 2.05, 0.05], [0, 1.16, 0.035], paint);
  for (const [y, h] of [
    [0.55, 0.62],
    [1.72, 0.66],
  ]) {
    bar([0.84, h, 0.02], [0, y + 0.05, 0.066], darker(paint, 0.8));
    bar([0.76, h - 0.08, 0.02], [0, y + 0.05, 0.074], paint);
  }
  for (const y of [0.4, 1.98]) kit.shape(bevelled(0.5, 0.05, 0.016, 0.005), 'iron', IRON, [-0.28, y, 0.09], WHOLE);
  kit.shape(bevelled(0.05, 0.22, 0.02, 0.006), 'iron', 0xb0b4b6, [0.42, 1.1, 0.075], WHOLE);
  kit.rod('iron', 0xb0b4b6, [0.42, 1.12, 0.1], [0.31, 1.12, 0.115], 0.011);
  kit.pane(notice, 0, 1.6, 0.086, 0.56, 0.23);
  sittingCat(kit, [-0.86, 0.32, 0.36], 0.4, 0xc87a34);
  kit.shape(bevelled(0.42, 0.32, 0.36, 0.01), 'solid', 0xa9804c, [-0.86, 0.16, 0.36], WHOLE);
}

const SPILL = [
  { fill: [0xe08a2c, 0xd9741f], radius: 0.044 },
  { fill: [0x93b04a, 0x7fa33c], radius: 0.043 },
  { fill: [0xc4433a, 0xb3252b], radius: 0.042 },
  { fill: [0xe9e2cd, 0xd9ccb0], radius: 0.05 },
] as const;

export function crateStack(kit: StreetKit, first: number) {
  const spots: readonly Point[] = [
    [-0.32, 0, 0.02],
    [0.3, 0, -0.03],
    [-0.02, 0.17, 0],
  ];
  if (!kit.fine) {
    for (const [i, [x, y, z]] of spots.entries()) {
      kit.box('solid', 0xb98550, [x, y, z], [0.56, 0.17, 0.4]);
      kit.clump('solid', SPILL[(first + i) % 4].fill[0], [x, y + 0.16, z], [0.25, 0.09, 0.17], i);
    }
    return;
  }
  for (const [i, at] of spots.entries())
    kit.at(0, 0, 0, (i - 1) * 0.07, () => crate(kit, { at, tilt: 0, ...SPILL[(first + i) % 4] }));
  if (kit.seenFrom() > 0) return;
  const { fill, radius } = SPILL[first % 4];
  for (const [x, z] of [
    [0.42, 0.42],
    [-0.12, 0.5],
  ])
    kit.shape(BALL, 'solid', fill[0], [x, radius, z], [radius, radius * 0.95, radius]);
}

interface Market {
  reach?: Reach;
  stalls: readonly MarketStall[];
  signs: ReturnType<typeof marketSigns>;
  painting: { far: UvRect; painter: Painter };
  leaf: UvRect;
  house: (rng: Rng) => House;
}

export const SHOPPERS: readonly Bystander[] = [
  { at: [3.45, 11.2], yaw: 0.95, woman: true },
  { at: [-3.75, 11.6], yaw: -1 },
  { at: [2.15, 16.2], yaw: 1.45 },
  { at: [-1.35, 18.3], yaw: 0.9, act: 'chat', woman: true },
  { at: [-0.65, 18.75], yaw: -2.2, act: 'chat' },
];

const MURAL_AT = 20.5;
const MURAL_WALL = { side: 9.8, foot: 0.76, colour: 0xc07a58 };
const PLACES = [
  { x: 5.02, z: 12.5, turn: -0.95 },
  { x: 4.05, z: 16.6, turn: -1.4 },
  { x: -4.05, z: 16.6, turn: 1.4 },
  { x: -5.02, z: 12.5, turn: 0.95 },
] as const;

export function eastMarket(kit: StreetKit, rng: Rng, { stalls, signs, painting, leaf, house, reach }: Market) {
  const shift = Math.floor(rng() * 4);
  for (const [i, { x, z, turn }] of PLACES.entries()) {
    const which = (i + shift) % 4;
    kit.at(x, 0.05, z, Math.PI - turn, () => {
      const { trade, canvas, skirt } = stalls[which];
      tradingStall(kit, {
        canvas,
        skirt,
        goods: TRADES[trade],
        heaps: HEAPS[trade],
        sign: signs.names[which],
        keeper: KEEPERS[i],
        keepsAt: i % 2 ? 0.55 : -0.5,
      });
      kit.light({ colour: 0xffc27a, intensity: 0.34, reach: 5 }, [0, 1.9, 0.5]);
    });
  }

  kit.at(0, 0, MURAL_AT, Math.PI, () => {
    kit.box('wall', MURAL_WALL.colour, [0, 0, -4], [11.4, 11, 8]);
    mural(kit, painting.far, [0, MURAL_WALL.foot, 0.02], [MURAL_WALL.side, MURAL_WALL.side]);
    kit.at(0, 0, 0.02, 0, () => paintedFrame(kit, MURAL_WALL));
    kit.at(0, 0, 0.024, 0, () => {
      const near = (own: StreetKit) => own.seenFrom() === 0 && paintingUpClose(own, painting.painter, MURAL_WALL);
      kit.stall(near, { plain: true, afar: kit.fine ? undefined : new StreetKit() });
    });
    ledge(kit, 0xe0b68a, [0, 10.9, 0], [11.4, 0.3, 0.4]);
    kit.at(-4.2, 0.05, 0.05, 0, () => kit.stall((near) => unfinished(near), { plain: true }));
  });
  const wings = [house(rng), house(rng)];
  for (const [i, side] of [-1, 1].entries()) {
    const { wall } = wings[i];
    kit.at(side * 10, 0, MURAL_AT, Math.PI, () => kit.box('wall', wall, [0, 0, -4], [8.6, 8.4, 8]));
    kit.at(side * 6.96, 0.05, MURAL_AT, Math.PI, () => {
      wallLamp(kit, 2.75);
      if (side > 0) kit.stall((near) => yardDoor(near, signs.door), { plain: true });
      else kit.sheet('cutout', 0xffffff, [-1.12, 0.62, 0.025], [2.24, 0, 0], [0, 1.09, 0], 0xffffff, signs.bills);
      if (kit.fine) downpipe(kit, side * -1.14, 8.3, 0);
    });
    tree(kit, rng, leaf, side * 7.05, 18.1, 1.1, [0xa9b94a, 0xc7b545, 0x8aa648]);
  }
  shutSides(
    kit,
    rng,
    MURAL_AT,
    {
      wall: darker(wings[0].wall, 0.92),
      coping: 0xb9a48c,
      door: 0x2f5a52,
      climber: [0x5a7a3a, 0x6f8f45, 0x4a6a34],
    },
    reach
  );

  for (const z of [11.8, 17]) {
    festoon(
      FRONTAGE + 0.4,
      5.4,
      0.9,
      20,
      (x, y, i) => bulb(kit, i % 2 ? 'pulse' : 'glow', BULB_GLOW, [x, y - 0.1, z], 0.058, 0.12),
      (a, b) => cord(kit, 0x2a2628, a, b, 0.013),
      z
    );
  }
}
