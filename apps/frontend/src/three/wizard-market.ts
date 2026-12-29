import { darker, peg, shutSides, WHOLE } from './court-kit';
import type { Reach } from './district-look';
import { TRIANGLE } from './front-shapes';
import { BALL, BOTTLE, FLOWER, PEA } from './goods-shapes';
import type { House } from './house-plan';
import { spread, tilted } from './market-trades';
import type { UvRect } from './mesh-batch';
import { pickInt } from './rng';
import { limb } from './stagecraft/bank-limb';
import type { StreetAtlas } from './street-atlas';
import { bevelled } from './street-furniture';
import { BULB, type Point, type Shade, type StreetKit } from './street-kit';
import { bench, tree } from './street-props';
import { houseRow } from './theme-houses';
import { type Keeper, tradingStall } from './trading-stall';
import { shopBoard } from './wizard-art';
import { lanternRope } from './wizard-court';
import { candle, potions, spells } from './wizard-goods';
import type { WizardArt } from './wizard-houses';
import { perchedOwl } from './wizard-owls';
import { birdCage, broom, cask, crate, glassLantern, IRON, streetLantern } from './wizard-props';

type Rng = () => number;

const GILT = '#e8c274';

export const marketSigns = (atlas: StreetAtlas) => ({
  potions: atlas.cell('stall-potions', 440, 78, shopBoard('Potions, Mostly Tested', '#24382c', GILT)),
  spells: atlas.cell('stall-spells', 440, 78, shopBoard('Spells, Slightly Singed', '#3a2034', GILT)),
  post: atlas.cell('owl-post', 360, 64, shopBoard('Owl Post', '#2a1f1a', GILT)),
  flight: atlas.cell('owl-flight', 190, 78, shopBoard('Next flight: maybe', '#e8d8b0', '#3a2618')),
  brooms: atlas.cell('broom-note', 190, 78, shopBoard('One careful witch', '#e8d8b0', '#3a2618')),
});

type Signs = ReturnType<typeof marketSigns>;

const [STONE, OAK, BRASS] = [0x8c848c, 0x4a362c, 0xb88a3c];
const TINTS = [0xffb659, 0x9ad6ff, 0xc79bff, 0xffd98a, 0x8fe0b4];
const SIDES = 8;
const TURN = (Math.PI * 2) / SIDES;
const TIERS = [
  [3, 0.05],
  [2.6, 0.2],
  [2.2, 0.35],
] as const;
const RISER = 0.15;
const FLOOR = 0.5;
const [EAVES, APEX, OUT] = [2.85, 5.85, 2.55];
const POSTS = 1.95;

const sideOf = (apothem: number) => 2 * apothem * Math.tan(TURN / 2);
const spoke = (i: number, r: number, y: number): Point => {
  const angle = (i + 0.5) * TURN;
  return [Math.sin(angle) * r, y, Math.cos(angle) * r];
};
const everySide = (kit: StreetKit, draw: (i: number) => void) => {
  for (let i = 0; i < SIDES; i++) kit.at(0, 0, 0, i * TURN, () => draw(i));
};

function pavilion(kit: StreetKit, art: WizardArt) {
  for (const [r, y] of TIERS) {
    const reach = r / Math.cos(TURN / 2);
    const top = Array.from({ length: SIDES }, (_, i) => spoke(i, reach, y + RISER + 0.002));
    kit.ground('paving', 0xc4bcc2, top);
    everySide(kit, () =>
      kit.sheet('solid', STONE, [-sideOf(r) / 2, y - 0.05, r - 0.012], [sideOf(r), 0, 0], [0, RISER + 0.05, 0])
    );
  }
  for (let i = 0; i < SIDES; i++) {
    const [x, , z] = spoke(i, POSTS, 0);
    if (kit.fine) kit.at(x, 0, z, (i + 0.5) * TURN, () => post(kit));
    else kit.rod('solid', OAK, [x, FLOOR, z], [x, 3, z], 0.12);
  }
  const wide = sideOf(OUT);
  const slope = Math.hypot(OUT, APEX - EAVES);
  const lean = Math.atan2(OUT, APEX - EAVES);
  everySide(kit, () => {
    kit.shape(TRIANGLE, 'cutout', 0x625e78, [0, EAVES, OUT], [wide, slope, 1], [-lean, 0, 0], art.slate);
    kit.at(0, 0, 0, Math.PI, () =>
      kit.shape(
        TRIANGLE,
        'cutout',
        0x7a5c44,
        [0, EAVES - 0.05, -OUT + 0.06],
        [wide, slope, 1],
        [lean, 0, 0],
        art.boards
      )
    );
    kit.slab('solid', OAK, [0, EAVES - 0.04, OUT - 0.1], [sideOf(OUT - 0.04), 0.18, 0.1]);
    kit.slab('solid', darker(OAK, 0.85), [0, 2.76, POSTS * Math.cos(TURN / 2)], [sideOf(POSTS * 0.96), 0.2, 0.16]);
  });
  kit.rod('iron', IRON, [0, APEX - 0.1, 0], [0, APEX + 1.25, 0], 0.025);
  kit.shape(kit.fine ? BALL : BULB, 'iron', BRASS, [0, APEX + 0.12, 0], [0.13, 0.13, 0.13]);
  if (!kit.fine) return;
  for (let i = 0; i < SIDES; i++) {
    const eave = spoke(i, OUT / Math.cos(TURN / 2), EAVES + 0.02);
    kit.rod('solid', 0x4a465c, eave, [0, APEX + 0.03, 0], 0.055);
    kit.rod('solid', darker(OAK, 0.8), spoke(i, OUT * 0.98, EAVES - 0.08), [0, APEX - 0.16, 0], 0.05);
  }
  vane(kit);
}

function post(kit: StreetKit) {
  kit.shape(bevelled(0.34, 0.16, 0.34, 0.025), 'solid', STONE, [0, FLOOR + 0.08, 0], WHOLE);
  kit.shape(bevelled(0.2, 2.1, 0.2, 0.035), 'solid', OAK, [0, FLOOR + 1.21, 0], WHOLE);
  for (const side of [-1, 1])
    kit.shape(BRACE, 'solid', OAK, [side * 0.06, 2.08, 0], [side, 1, 1], [0, side * -TURN * 0.5, 0]);
}

const BRACE = limb(
  [
    [0, 0, 0, 0.055],
    [0.1, 0.26, 0, 0.06],
    [0.3, 0.48, 0, 0.06],
    [0.56, 0.6, 0, 0.055],
  ],
  { sides: 6, steps: 9 }
);
const MOON = limb(
  Array.from({ length: 9 }, (_, i) => {
    const angle = -1.9 + i * 0.475;
    return [Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, 0, 0.006 + 0.062 * Math.sin((i / 8) * Math.PI)] as const;
  }),
  { sides: 8, steps: 24 }
);

function vane(kit: StreetKit) {
  kit.at(0, APEX + 0.62, 0, 0.5, () => {
    kit.rod('iron', BRASS, [-0.62, 0, 0], [0.62, 0, 0], 0.017);
    kit.shape(FLOWER, 'iron', BRASS, [-0.64, 0, 0], [0.12, 0.12, 0.12], [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) kit.rod('iron', BRASS, [0.62, 0, 0], [0.48, side * 0.1, 0], 0.016);
    kit.shape(MOON, 'iron', BRASS, [0, 0.36, 0], [1, 1, 0.4]);
    kit.shape(FLOWER, 'iron', BRASS, [-0.08, 0.4, 0], [0.11, 0.11, 0.11], [Math.PI / 2, 0, 0]);
  });
}

function kerbs(kit: StreetKit) {
  for (const [tier, [r, y]] of TIERS.entries()) {
    const run = sideOf(r);
    const blocks = 3;
    everySide(kit, (i) => {
      for (let k = 0; k < blocks; k++) {
        const tone = darker(STONE, 0.9 + (((i + tier) * 5 + k * 3) % 7) * 0.035);
        const wide = run / blocks;
        kit.shape(
          bevelled(wide - 0.012, RISER, 0.2, 0.018),
          'solid',
          tone,
          [(k + 0.5) * wide - run / 2, y + RISER / 2 - 0.003, r - 0.09],
          WHOLE
        );
      }
    });
  }
}

const LETTER = [0xf2e8d0, 0xe6d3a8, 0xdfe4e0, 0xf0d9c4];

function letters(kit: StreetKit, [x, y, z]: Point, i: number) {
  if (i % 5 === 3) return;
  if (i % 5 === 1) {
    for (const [dx, dy] of [
      [-0.04, 0.025],
      [0.03, 0.025],
      [-0.005, 0.07],
    ]) {
      peg(kit, 'ware', LETTER[(i + 1) % 4], [x + dx, y + dy, z - 0.2], [x + dx, y + dy, z - 0.01], 0.024);
      peg(kit, 'ware', 0x8c2430, [x + dx, y + dy, z - 0.06], [x + dx, y + dy, z - 0.04], 0.0265);
      peg(kit, 'ware', 0x8a7650, [x + dx, y + dy, z - 0.012], [x + dx, y + dy, z - 0.0085], 0.009);
    }
    return;
  }
  for (let k = 0; k < 2 + (i % 3); k++) {
    kit.slab(
      'ware',
      LETTER[(i + k) % 4],
      [x - 0.05 + k * 0.028, y + 0.066, z - 0.09],
      [0.008, 0.12, 0.16],
      [0, 0, -0.18 - k * 0.05]
    );
  }
  if (i % 2) kit.shape(PEA, 'ware', 0xa3222c, [x + 0.045, y + 0.05, z - 0.012], [0.012, 0.012, 0.005]);
}

function owlPost(kit: StreetKit, signs: Signs) {
  const [w, deep, top] = [1.7, 0.42, 0.84];
  const wood = 0x7a5236;
  const plank = (at: Point, size: Point, colour: Shade = wood) =>
    kit.shape(bevelled(...size, 0.01), 'solid', colour, at, WHOLE);
  plank([0, top / 2, -0.02], [w, top, deep], darker(wood, 0.8));
  for (const x of [-0.56, 0, 0.56]) {
    plank([x, 0.45, deep / 2 - 0.012], [0.5, 0.6, 0.03], wood);
    kit.shape(PEA, 'iron', BRASS, [x + 0.18, 0.5, deep / 2 + 0.014], [0.018, 0.018, 0.018]);
  }
  plank([0, top + 0.02, 0.06], [w + 0.1, 0.045, deep + 0.24], darker(wood, 1.3));
  const [cols, rows, cell, foot] = [8, 4, 0.2, top + 0.09];
  plank([0, foot + 0.42, -0.22], [w, 0.94, 0.03], darker(wood, 0.45));
  for (let i = 0; i <= cols; i++) plank([(i - cols / 2) * cell, foot + 0.4, -0.1], [0.018, 0.82, 0.24]);
  for (let j = 0; j <= rows; j++) plank([0, foot + j * cell, -0.1], [w - 0.06, 0.018, 0.25]);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      letters(kit, [(i + 0.5 - cols / 2) * cell, foot + 0.01 + j * cell, 0.01], i * 3 + j * 7);
  const head = foot + rows * cell;
  plank([0, head + 0.15, -0.04], [w + 0.06, 0.28, 0.1], darker(wood, 0.8));
  kit.pane(signs.post, 0, head + 0.03, 0.018, 1.32, 0.235);

  const perch = head + 0.36;
  kit.rod('ware', darker(wood, 1.2), [-w / 2 - 0.1, perch, -0.04], [w / 2 + 0.1, perch, -0.04], 0.02);
  for (const x of [-0.7, 0, 0.7]) kit.rod('iron', IRON, [x, head + 0.28, -0.04], [x, perch, -0.04], 0.012);
  perchedOwl(kit, [-0.6, perch + 0.008, -0.07], 0.1, { feathers: 0xb08a60, asleep: true, tall: 0.39 });
  perchedOwl(kit, [-0.14, perch + 0.008, -0.075], -0.2, { feathers: 0xd9d2c6, tufts: true, look: -0.5, tall: 0.45 });
  perchedOwl(kit, [0.56, perch + 0.008, -0.065], 0.15, { feathers: 0x77604e, look: 2.7, tall: 0.35 });

  const desk = top + 0.044;
  kit.within(tilted([-0.52, desk, 0.22], [-0.3, 0.12, 0]), () => {
    kit.shape(bevelled(0.36, 0.15, 0.012, 0.004), 'ware', 0x3a2618, [0, 0.076, -0.008], WHOLE);
    kit.pane(signs.flight, 0, 0.006, 0, 0.34, 0.14);
  });
  candle(kit, [-0.8, desk, 0.16], 0.8);
  parcel(kit, [0.44, desk, 0.16], 0.2, [0.3, 0.15, 0.22]);
  parcel(kit, [0.47, desk + 0.15, 0.15], -0.3, [0.19, 0.1, 0.15]);
  kit.shape(BOTTLE, 'ware', 0x1c2440, [0.12, desk, 0.24], [0.03, 0.07, 0.03]);
  kit.shape(QUILL, 'ware', 0xf6f0e2, [0.12, desk + 0.05, 0.24], WHOLE, [0, 0.5, -0.34]);
  for (let i = 0; i < 4; i++)
    kit.slab(
      'ware',
      LETTER[i],
      [-0.1 + i * 0.02, desk + 0.004 + i * 0.006, 0.22],
      [0.17, 0.005, 0.11],
      [0, i * 0.4, 0]
    );
}

const QUILL = limb(
  [
    [0, 0, 0, 0.002],
    [0, 0.05, 0, 0.004],
    [0, 0.1, 0, 0.018],
    [0.012, 0.18, 0, 0.022],
    [0.04, 0.26, 0, 0.003],
  ],
  { sides: 6, steps: 12 }
).scale(1, 1, 0.3);

function parcel(kit: StreetKit, at: Point, yaw: number, [w, h, d]: Point) {
  kit.at(...at, yaw, () => {
    kit.shape(bevelled(w, h, d, 0.008), 'ware', 0xb98f5c, [0, h / 2, 0], WHOLE);
    for (const size of [
      [0.012, h + 0.004, d + 0.004],
      [w + 0.004, h + 0.004, 0.012],
    ] as const)
      kit.slab('ware', 0xe6dcc6, [0, h / 2, 0], size);
    for (const side of [-1, 1])
      kit.shape(BALL, 'ware', 0xe6dcc6, [side * 0.022, h + 0.008, 0], [0.024, 0.008, 0.012], [0, 0, side * 0.3]);
  });
}

function broomRack(kit: StreetKit, note: UvRect) {
  for (const y of [0.34, 1.02]) kit.shape(bevelled(1, 0.06, 0.05, 0.01), 'solid', 0x7a5236, [0, y, 0.02], WHOLE);
  for (const x of [-0.47, 0.47]) {
    kit.shape(bevelled(0.06, 1.16, 0.06, 0.01), 'solid', 0x6a4630, [x, 0.58, 0], WHOLE);
    kit.shape(bevelled(0.06, 0.05, 0.42, 0.01), 'solid', 0x6a4630, [x, 0.03, 0.02], WHOLE);
  }
  for (const [x, i] of spread(5, 0.84))
    broom(kit, x, 0.09, (i % 2) * 0.05 - 0.03, [0x8a5c38, 0x5a3a24, 0x9a6c42][i % 3]);
  kit.shape(bevelled(0.38, 0.16, 0.014, 0.004), 'solid', 0x3a2618, [0.02, 1.13, 0.06], WHOLE);
  kit.pane(note, 0.02, 1.056, 0.068, 0.36, 0.148);
}

function marketCross(kit: StreetKit, art: WizardArt, signs: Signs, z: number) {
  kit.at(0, 0, z, 0, () => {
    pavilion(kit, art);
    if (kit.fine) kit.stall((near) => near.fine && kerbs(near), { plain: true });
    kit.stall((near) => glassLantern(near, [0, 3.2, -0.3], 0xffb659, 1.6));
    kit.light({ colour: 0xffb566, intensity: 0.26, reach: 6 }, [0, 2.4, -0.9]);
    kit.at(0, FLOOR, 0.82, Math.PI, () =>
      kit.stall(
        (near) => {
          if (near.fine) owlPost(near, signs);
          else {
            near.box('solid', 0x6a4630, [0, 0, 0], [1.7, 1.95, 0.42]);
            near.pane(signs.post, 0, 1.7, 0.215, 1.32, 0.235);
          }
        },
        { plain: true }
      )
    );
    kit.at(-1.05, FLOOR, -0.75, Math.PI + 0.2, () =>
      kit.stall(
        (near) => {
          cask(near, [0, 0, 0], 0.88, 0x7a5236);
          birdCage(near, [0, 0.79, 0], 0.62, 0xd8c4a0);
        },
        { plain: true }
      )
    );
    kit.at(1.2, FLOOR, -0.4, Math.PI + 0.75, () =>
      kit.stall(
        (near) => (near.fine ? broomRack(near, signs.brooms) : crate(near, art.boards, [0, 0, 0], 0.7, 0, 0x9a6c42)),
        {
          plain: true,
        }
      )
    );
  });
}

const KEEPERS: Record<'potions' | 'spells', Keeper> = {
  potions: {
    look: {
      skin: 0xc98f6b,
      hair: 0x9a3f24,
      hairstyle: 'long',
      hat: { kind: 'wizard', colour: 0x2a4a3a },
      cut: 'coat',
      coat: 0x2a4a3a,
      legs: 0x1f2a24,
      shoes: 0x17110f,
      shirt: 0xd8c9a4,
      scarf: 0xb8862c,
    },
    pose: {
      hips: 0.92,
      lean: 0.1,
      nod: 0.1,
      feet: [
        [0.1, 0.08, 0.04],
        [-0.1, 0.08, -0.03],
      ],
      hands: [
        [0.3, 1.2, 0.34],
        [-0.24, 1.42, 0.36],
      ],
    },
  },
  spells: {
    look: {
      skin: 0xe2ad8c,
      hair: 0xd9d2c6,
      hairstyle: 'bob',
      hat: { kind: 'wizard', colour: 0x43306a },
      beard: true,
      cut: 'coat',
      coat: 0x352a56,
      legs: 0x201c30,
      shoes: 0x17110f,
      shirt: 0xc9b48a,
    },
    pose: {
      hips: 0.93,
      lean: 0.05,
      glance: 0.2,
      feet: [
        [0.11, 0.08, 0.02],
        [-0.1, 0.08, -0.02],
      ],
      hands: [
        [0.16, 1.16, 0.3],
        [-0.13, 1.19, 0.32],
      ],
    },
  },
};

const stallLamps = (first: number) => (kit: StreetKit, width: number) => {
  for (const [x, i] of spread(kit.fine ? 3 : 2, width * 1.06))
    glassLantern(kit, [x, 2.3, 1.02], TINTS[(first + i) % TINTS.length], 0.72);
};

export function market(
  kit: StreetKit,
  rng: Rng,
  art: WizardArt,
  signs: Signs,
  house: (rng: Rng) => House,
  reach?: Reach
) {
  marketCross(kit, art, signs, 13.6);
  for (const side of [-1, 1] as const) {
    const trade = side < 0 ? 'potions' : 'spells';
    kit.at(side * 5.5, 0.05, 11.2, Math.PI + side * 0.42, () => {
      tradingStall(kit, {
        canvas: side < 0 ? [0x5a2a4a, 0xc9a76a] : [0x2e4a5a, 0xd8c9a4],
        skirt: side < 0 ? 0x2c4436 : 0x432a3e,
        goods: side < 0 ? potions : spells,
        heaps: side < 0 ? [0x3fae62, 0x2f2c36, 0x8d55c9, 0xb8232b] : [0x5a2430, 0xe8d8b0, 0x24424a, 0x8a6428],
        sign: signs[trade],
        keeper: KEEPERS[trade],
        keepsAt: side * 0.4,
        lamps: stallLamps(side < 0 ? 0 : 2),
      });
      kit.light({ colour: 0xffb566, intensity: 0.34, reach: 5 }, [0, 1.9, 0.6]);
    });
    kit.at(side * 3.4, 0, 9, Math.PI, () => streetLantern(kit, true));
  }
  const at = rng() < 0.5 ? -7 : 7;
  tree(kit, rng, art.ivy, at, 17.3, 1.1, [0x7a4a8c, 0x5a3f7c, 0x8c5a86], 0x5a4a46, 'lime');
  kit.at(at, 0, 17.3, 0, () =>
    kit.stall((near) => {
      for (let i = 0; i < 6; i++) {
        const [turn, r] = [i * 1.05 + 0.3, 1 + (i % 3) * 0.28];
        const [x, y, z] = [Math.cos(turn) * r, 3.1 + (i % 2) * 0.5, Math.sin(turn) * r];
        near.rod('iron', IRON, [x * 0.8, y + 1.1, z * 0.8], [x, y, z], 0.006);
        glassLantern(near, [x, y, z], TINTS[i % TINTS.length], 1);
      }
    })
  );
  kit.at(rng() < 0.5 ? -3.6 : 3.6, 0, 17.4, Math.PI, () => bench(kit, 0, 0, 0x5a4030));
  lanternRope(kit, 8, 6.4, 9.4, pickInt(rng, 0, 4));
  houseRow(kit, rng, house);
  shutSides(
    kit,
    rng,
    22.35,
    {
      wall: 0x9a8c90,
      coping: 0xa89c94,
      door: 0x4a2420,
      climber: [0x5a6a44, 0x7a4a8c, 0x4a5a3a],
    },
    reach
  );
}
