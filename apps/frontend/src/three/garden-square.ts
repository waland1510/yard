import {
  barrow,
  feltHat,
  lostMitten,
  magnifier,
  newspaper,
  robin,
  sittingCat,
  snowman,
  spade,
  wateringCan,
} from './court-finds';
import { darker, gateLeaf, hedge, metal, pier, shutSides, WHOLE } from './court-kit';
import type { Reach, Rng } from './district-look';
import { bushColours, seasonNow } from './foliage-season';
import { CONE, DISC, FINE_RING } from './front-shapes';
import { HOOP } from './goods-shapes';
import type { House } from './house-plan';
import { railing } from './ironwork';
import type { Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { stillFigure } from './still-figure';
import type { Painter, StreetAtlas } from './street-atlas';
import { bevelled, turned } from './street-furniture';
import { buildHouse } from './street-houses';
import type { Point, StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bench, tree } from './street-props';
import { lettering } from './street-shops';

const STONE = 0xe6dcc6;
const VERDIGRIS = 0x5f7f6e;
const OAK = 0x6d4a2c;
const BOX_LEAVES = [0x4f7f3c, 0x5f9147, 0x467335];
const IVY = [0x3f6b35, 0x4f7d3d, 0x35592f];
const HAND = 'italic Georgia, serif';

const rules: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#17352c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9b252';
  ctx.lineWidth = 5;
  ctx.strokeRect(13, 13, w - 26, h - 26);
  ctx.fillStyle = '#f6e7c0';
  lettering(ctx, 'CULPRIT GARDENS', w / 2, h * 0.22, w * 0.84, 48);
  lettering(ctx, 'KEY HOLDERS ONLY', w / 2, h * 0.4, w * 0.7, 28);
  ctx.fillRect(w * 0.3, h * 0.49, w * 0.4, 3);
  for (const [i, line] of ['No ball games.', 'No disguises.', 'No burying of evidence.'].entries())
    lettering(ctx, line, w / 2, h * (0.6 + i * 0.125), w * 0.82, 27, 'Georgia, serif');
};

type Ctx = Parameters<Painter>[0];

function pinned(ctx: Ctx, [x, y, w, h]: readonly number[], tilt: number, paper: string, write: () => void) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
  ctx.fillStyle = paper;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#c23a2c';
  ctx.beginPath();
  ctx.arc(0, -h / 2 + 11, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2521';
  write();
  ctx.restore();
}

const notices: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#2c5441';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect((i * 167) % w, (i * 101) % h, 5, 2);
  }
  pinned(ctx, [22, 24, 270, 372], -0.012, '#fbf5e6', () => {
    lettering(ctx, 'GARDEN COMMITTEE', 0, -142, 240, 23);
    const lines = [
      '1. The gate is locked at dusk.',
      '2. The gate is not a disguise.',
      '3. Nobody may be arrested',
      'on a Sunday before tea.',
      '4. The fountain is not for feet.',
      '5. Whoever moved the bench,',
      'we have your footprints.',
    ];
    for (const [i, line] of lines.entries()) lettering(ctx, line, 0, -100 + i * 32, 244, 18, 'Georgia, serif');
    lettering(ctx, 'Mrs. Pym, Chair', 40, 152, 160, 20, HAND);
  });
  pinned(ctx, [316, 30, 168, 226], 0.03, '#fff0c4', () => {
    lettering(ctx, 'LOST', 0, -74, 130, 36);
    for (const [i, line] of [
      'one culprit,',
      'brown coat, polite.',
      'Answers to "Mr. X".',
      'Reward: a scone.',
    ].entries())
      lettering(ctx, line, 0, -32 + i * 29, 150, 18, 'Georgia, serif');
  });
  pinned(ctx, [500, 22, 122, 160], -0.04, '#dfeaf2', () => {
    lettering(ctx, 'FOUND', 0, -46, 100, 25);
    for (const [i, line] of ['one mitten,', 'red, left.', 'See railings.'].entries())
      lettering(ctx, line, 0, -12 + i * 26, 106, 17, 'Georgia, serif');
  });
  pinned(ctx, [334, 276, 150, 118], -0.025, '#f8d7d9', () => {
    lettering(ctx, 'TEA AT FOUR', 0, -26, 130, 21);
    lettering(ctx, 'Bring a cup', 0, 4, 130, 17, 'Georgia, serif');
    lettering(ctx, 'and an alibi.', 0, 28, 130, 17, 'Georgia, serif');
  });
  pinned(ctx, [504, 204, 116, 190], 0.035, '#fbf5e6', () => {
    ctx.fillStyle = '#54402f';
    ctx.beginPath();
    ctx.ellipse(0, -28, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-20, -62, 40, 32);
    ctx.fillStyle = '#e7c3a2';
    ctx.fillRect(-18, -24, 36, 34);
    ctx.fillStyle = '#2a2521';
    ctx.fillRect(-18, -16, 36, 8);
    lettering(ctx, 'SEEN HIM?', 0, 36, 104, 19);
    lettering(ctx, 'So have we.', 0, 62, 104, 16, HAND);
  });
};

export const gardenSigns = (atlas: StreetAtlas) => ({
  rules: atlas.cell('garden-rules', 420, 310, rules),
  notices: atlas.cell('garden-notices', 644, 420, notices),
});

const BASIN: Profile = [
  [1.98, 0],
  [1.98, 0.09],
  [1.95, 0.12],
  [1.66, 0.12],
  [1.62, 0.15],
  [1.6, 0.24],
  [1.5, 0.29],
  [1.47, 0.33],
  [1.47, 0.5],
  [1.52, 0.55],
  [1.61, 0.58],
  [1.63, 0.62],
  [1.61, 0.67],
  [1.36, 0.67],
  [1.33, 0.64],
  [1.33, 0.4],
];
const STEM: Profile = [
  [0.36, 0.4],
  [0.36, 0.62],
  [0.31, 0.67],
  [0.19, 0.71],
  [0.15, 0.8],
  [0.18, 0.94],
  [0.235, 1.05],
  [0.23, 1.14],
  [0.16, 1.26],
  [0.12, 1.34],
  [0.16, 1.4],
  [0.24, 1.44],
];
const BOWL: Profile = [
  [0.2, 1.42],
  [0.38, 1.45],
  [0.56, 1.53],
  [0.68, 1.63],
  [0.74, 1.68],
  [0.74, 1.72],
  [0.7, 1.73],
  [0.6, 1.66],
  [0.4, 1.58],
  [0.2, 1.56],
  [0.2, 1.8],
  [0.25, 1.83],
  [0.25, 1.87],
  [0.001, 1.875],
];
const VEIL: Profile = [
  [0.735, 1.7],
  [0.79, 1.64],
  [0.85, 1.42],
  [0.89, 1.1],
  [0.91, 0.8],
  [0.92, 0.57],
];

const disc = (radius: number, y: number, z: number, sides: number) =>
  Array.from({ length: sides }, (_, i): Point => {
    const angle = (i / sides) * Math.PI * 2;
    return [Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
  });

function smallDetective(kit: StreetKit) {
  const all = {
    skin: VERDIGRIS,
    hair: VERDIGRIS,
    coat: VERDIGRIS,
    legs: VERDIGRIS,
    shoes: VERDIGRIS,
    shirt: VERDIGRIS,
  };
  const { body, head } = stillFigure(
    {
      ...all,
      hairstyle: 'bob',
      cut: 'coat',
      hat: { kind: 'cap', colour: VERDIGRIS },
      physique: { girth: 0.98, shoulders: 0.92, hips: 0.95, legs: 0.9, head: 1.3 },
    },
    {
      hips: 0.82,
      lean: 0.3,
      nod: 0.34,
      feet: [
        [0.12, 0.08, 0.14],
        [-0.1, 0.08, -0.12],
      ],
      hands: [
        [0.2, 0.84, 0.02],
        [-0.16, 1.13, 0.52],
      ],
    },
    'far'
  );
  for (const piece of [body, ...head]) {
    kit.shape(piece, metal(kit), 0xffffff, [0, 0, 0], [0.62, 0.62, 0.62]);
    piece.dispose();
  }
  if (kit.fine) magnifier(kit, [-0.1, 0.71, 0.36], [0.5, 0, 0.1], 0.95);
}

function fountain(kit: StreetKit, winter: boolean) {
  const [round, slim] = kit.fine ? [40, 24] : [14, 10];
  kit.shape(turned('garden basin', BASIN, round), 'solid', STONE, [0, 0, 0], WHOLE);
  kit.shape(turned('garden stem', STEM, slim), 'solid', darker(STONE, 0.94), [0, 0, 0], WHOLE);
  kit.shape(turned('garden bowl', BOWL, slim), 'solid', STONE, [0, 0, 0], WHOLE);
  const water = winter ? 0xb7d2de : 0x2c5d69;
  for (const [radius, y, sides] of [
    [1.345, 0.55, round],
    [0.63, 1.68, slim],
  ]) {
    kit.ground('trim', water, disc(radius, y, 0, sides));
    if (kit.fine) kit.ground('glass', 0xffffff, disc(radius, y + 0.012, 0, sides));
  }
  if (!winter && kit.fine) kit.shape(turned('garden veil', VEIL, slim), 'glass', 0xdff2ff, [0, 0, 0], WHOLE);
  else if (!winter)
    for (let i = 0; i < 9; i++) {
      const [x, z] = [Math.cos((i / 9) * Math.PI * 2), Math.sin((i / 9) * Math.PI * 2)];
      kit.rod('trim', 0xcfe2ea, [x * 0.72, 1.68, z * 0.72], [x * 0.86, 0.55, z * 0.86], 0.011);
    }
  kit.stall((near) => {
    near.at(0, 1.87, 0, Math.PI - 0.5, () => smallDetective(near));
    if (near.seenFrom() > 0 || !near.fine) return;
    if (winter)
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * Math.PI * 2;
        const long = 0.07 + near.extra() * 0.2;
        near.shape(
          CONE,
          'solid',
          0xdcecf4,
          [Math.cos(angle) * 0.727, 1.69, Math.sin(angle) * 0.727],
          [0.012 + long * 0.05, long, 0.012 + long * 0.05],
          [Math.PI, 0, 0]
        );
      }
    else
      for (const [radius, y] of [
        [0.93, 0.566],
        [1.1, 0.564],
      ])
        near.shape(FINE_RING, 'glass', 0xffffff, [0, y, 0], [radius, radius, 0.12], [Math.PI / 2, 0, 0]);
    for (const [i, [x, z]] of [
      [1.02, 0.5],
      [-0.6, 0.94],
      [0.3, -1.14],
      [-1.12, -0.26],
      [0.72, -0.86],
    ].entries())
      near.shape(DISC, 'trim', i % 2 ? 0xc98a3c : 0xb9bec2, [x, 0.569, z], [0.02, 0.02, 1], [-Math.PI / 2, 0, i]);
  });
}

function noticeBoard(kit: StreetKit, picture: UvRect) {
  const [w, h, y] = [1.06, 0.69, 0.82];
  for (const side of [-1, 1]) {
    if (kit.fine) kit.shape(bevelled(0.09, 1.72, 0.09, 0.012), 'solid', OAK, [side * (w / 2 + 0.05), 0.86, 0], WHOLE);
    else kit.box('solid', OAK, [side * (w / 2 + 0.05), 0, 0], [0.09, 1.72, 0.09]);
  }
  kit.slab('solid', darker(OAK, 0.8), [0, y + h / 2, -0.015], [w + 0.02, h + 0.1, 0.04]);
  kit.pane(picture, 0, y, 0.008, w - 0.04, h);
  for (const tilt of [-1, 1])
    kit.slab('solid', darker(OAK, 0.72), [tilt * 0.33, 1.75, 0], [0.72, 0.035, 0.3], [0, 0, tilt * -0.27]);
  if (!kit.fine) return;
  for (const at of [y - 0.02, y + h + 0.02])
    kit.shape(bevelled(w + 0.02, 0.055, 0.075, 0.01), 'solid', darker(OAK, 1.1), [0, at, 0.012], WHOLE);
  for (const side of [-1, 1])
    kit.shape(
      bevelled(0.05, h + 0.08, 0.075, 0.01),
      'solid',
      darker(OAK, 1.1),
      [side * (w / 2 - 0.02), y + h / 2, 0.012],
      WHOLE
    );
  kit.sheet('glass', 0xffffff, [-w / 2, y, 0.03], [w, 0, 0], [0, h, 0]);
  robin(kit, [0.22, 1.815, 0.02], 0.5);
}

export interface Garden {
  reach?: Reach;
  signs: ReturnType<typeof gardenSigns>;
  rail: UvRect;
  leaf: UvRect;
  trees: readonly number[];
  blooms: readonly number[];
  wall: number;
  door: number;
  house: (rng: Rng) => House;
}

const PATH = 1;
const HEART = 15.5;
const CIRCLE = 2.75;
const GATE = { x: 1.32, z: 9 };

function gate(kit: StreetKit, plate: UvRect) {
  for (const side of [-1, 1]) {
    pier(kit, side * GATE.x, 0, STONE);
    kit.at(side * 1.0, 0.04, 0.06, -Math.PI / 2 - side * 0.2, () => gateLeaf(kit));
  }
  kit.at(-2.12, 0.62, -0.05, Math.PI, () => {
    if (kit.fine) kit.shape(bevelled(0.68, 0.51, 0.022, 0.008), 'iron', 0x101513, [0, 0.25, -0.013], WHOLE);
    kit.pane(plate, 0, 0, 0, 0.66, 0.49);
  });
  if (kit.fine && kit.seenFrom() === 0) lostMitten(kit, [2.602, 1.34, 0], Math.PI + 0.3, 0xb8232b);
}

export function gardenSquare(kit: StreetKit, rng: Rng, garden: Garden) {
  const { signs, rail, leaf, trees, blooms } = garden;
  const half = FRONTAGE + 1.8;
  const winter = seasonNow()?.season === 'winter';
  const greens = bushColours(BOX_LEAVES);
  kit.floor('grass', 0xf4ffe0, -half, 9.2, half, 21.4, 0.07);
  kit.floor('paving', 0xf6ead2, -PATH, 9, PATH, 21.4, 0.08);
  kit.ground('paving', 0xf6ead2, disc(CIRCLE, 0.084, HEART, kit.fine ? 40 : 14));

  kit.at(0, 0, GATE.z, Math.PI, () => {
    for (const side of [-1, 1]) {
      railing(kit, rail, side * FRONTAGE, side * (GATE.x + 0.24), 0, 1.3);
      kit.box('solid', darker(STONE, 0.9), [side * 4.9, 0, 0], [6.6, 0.13, 0.26], STONE);
    }
  });
  kit.at(0, 0, GATE.z, 0, () => kit.stall((near) => gate(near, signs.rules), { plain: true }));
  for (const side of [-1, 1]) {
    hedge(kit, rng, [side * 5.05, 0.05, 9.75], [6.3, 0.95, 0.6], BOX_LEAVES);
    hedge(kit, rng, [side * 4.75, 0.05, 21.1], [7.1, 0.62, 0.55], BOX_LEAVES);
  }

  kit.at(0, 0, HEART, 0, () => fountain(kit, winter));
  for (const [x, z] of [
    [-6.2, 13.1],
    [-4.4, 19],
    [4.5, 19.2],
    [6.4, 12.9],
  ])
    tree(kit, rng, leaf, x, z, 1.3 + rng() * 0.4, trees);

  kit.at(3.62, 0.03, HEART, -Math.PI / 2, () =>
    kit.stall(
      (near) => {
        bench(near, 0, 0);
        if (near.fine) sittingCat(near, [0.5, 0.46, 0.05], 0.15, 0x33302e);
      },
      { plain: true }
    )
  );
  kit.at(-3.62, 0.03, HEART, Math.PI / 2, () =>
    kit.stall(
      (near) => {
        bench(near, 0, 0);
        if (!near.fine) return;
        if (!winter) newspaper(near, [-0.42, 0.462, 0.02], 0.35);
        feltHat(near, [0.38, 0.462, 0.02], 0.7, 0x54402f, 0x1c1a19);
      },
      { plain: true }
    )
  );
  kit.at(-1.95, 0, 11.4, 2.55, () => kit.stall((near) => noticeBoard(near, signs.notices), { plain: true }));

  if (winter) kit.at(2.35, 0.07, 12.2, -2.5, () => kit.stall((near) => snowman(near), { plain: true }));
  else
    kit.at(2.6, 0.07, 12.1, 0.5, () =>
      kit.stall(
        (near) => {
          barrow(near, near.extra, greens, blooms);
          if (!near.fine) return;
          near.at(-0.3, 0, 0.75, 0.4, () => wateringCan(near));
          near.at(0.95, 0, 0.62, 0.3, () => spade(near));
        },
        { plain: true }
      )
    );

  for (const [from, to] of [
    [9.75, 12.7],
    [18.4, 21],
  ])
    kit.at(0, 0, (from + to) / 2, 0, () =>
      kit.stall((near) => {
        if (near.seenFrom() > 0 || !near.fine) return;
        const count = Math.round((to - from) / 0.3);
        for (let i = 0; i <= count; i++)
          for (const side of [-1, 1])
            near.shape(
              HOOP,
              'iron',
              0x1b2420,
              [side * (PATH + 0.04), 0.07, (i / count - 0.5) * (to - from)],
              [0.2, 0.24, 0.17],
              [0, Math.PI / 2, 0]
            );
      })
    );

  shutSides(kit, rng, 22.95, { wall: garden.wall, coping: STONE, door: garden.door, climber: IVY }, garden.reach);
  let x = -13;
  while (x < 13) {
    const next = garden.house(rng);
    kit.at(x + next.width / 2, 0, 24.4, Math.PI, () => buildHouse(kit, next, rng, true));
    x += next.width;
  }
}
