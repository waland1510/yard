import type { Guest } from './room-guests';
import { type StillPose, seated } from './still-figure';
import * as bits from './window-bits';
import { CHINA, CLOTH, IVORY, METAL, print, WALNUT, WOOD } from './window-bits';
import { armchair, cup } from './window-home';
import { dim, type Look, type RoomKit, type Shade, type Spot } from './window-kit';
import { atTheWindow, indoors } from './window-looks';
import { cellOf } from './window-prints';
import type { Stage } from './window-stage';

/** `take` is the index of the painted pose in `GUESTS`, and the real guest must look like it. */
type Visit = (stage: Stage, take: number) => void;

const spare = ({ plan: { across, guest } }: Stage) =>
  guest ? across / 2 - guest.way * guest.x : Number.POSITIVE_INFINITY;

const HIPS = 0.93;
const standing = (hands: StillPose['hands'], changes: Partial<StillPose> = {}): StillPose => ({
  hips: HIPS,
  feet: [
    [0.1, 0.08, 0.03],
    [-0.1, 0.08, -0.03],
  ],
  hands,
  curl: 0.7,
  ...changes,
});

const FURS: readonly { fur: Shade; marks: Shade; bib?: Shade; eyes: Shade }[] = [
  { fur: 0xc9793a, marks: 0x8f4a1c, bib: 0xf0e4d0, eyes: 0xc9a13a },
  { fur: 0x2a2729, marks: 0x1a1819, bib: 0xf1ece2, eyes: 0x9fb84a },
  { fur: 0x8d8a86, marks: 0x54514e, eyes: 0xd0a23e },
];

const cat: Visit = ({ kit }, take) => {
  const { fur, marks, bib, eyes } = FURS[take];
  const coat = (life: number, more: Look = {}): Look => ({ ground: 'wool', gloss: 0.05, life: 1 + life, ...more });
  const bars = (each: number, from: number) => (_: number, y: number, z: number) =>
    z < from && Math.sin(y * each + z * 26) > 0.35 ? marks : undefined;
  kit.loft(
    fur,
    [0, 0, -0.012],
    [
      [0.125, 0.17, 0, -0.02],
      [0.158, 0.2, 0.025, -0.022],
      [0.166, 0.196, 0.06, -0.022],
      [0.156, 0.172, 0.1, -0.014],
      [0.136, 0.144, 0.14, -0.004],
      [0.116, 0.122, 0.18, 0.004],
      [0.098, 0.104, 0.215, 0.012],
      [0.084, 0.088, 0.245, 0.018],
      [0.07, 0.07, 0.27, 0.022],
    ],
    coat(0.03, { marks: bars(95, 0.012) }),
    18
  );
  for (const side of [-1, 1]) {
    kit.soft(fur, [side * 0.062, 0.002, 0], [0.07, 0.115, 0.15], 0.95, coat(0, { marks: bars(110, 0.03) }), 12, 8);
    kit.soft(bib ?? fur, [side * 0.066, 0, 0.066], [0.04, 0.03, 0.066], 0.85, coat(0), 9, 5);
    kit.loft(
      fur,
      [side * 0.026, 0, 0.072],
      [
        [0.028, 0.03, 0.012],
        [0.027, 0.029, 0.06],
        [0.036, 0.04, 0.13, -0.012],
        [0.03, 0.03, 0.17, -0.03],
      ],
      coat(0),
      9
    );
    kit.soft(bib ?? fur, [side * 0.026, 0, 0.082], [0.036, 0.026, 0.05], 0.85, coat(0), 9, 5);
  }
  if (bib) kit.soft(bib, [0, 0.105, 0.042], [0.068, 0.14, 0.05], 0.95, coat(0.03), 10, 7);
  const tail: Spot[] = [
    [0.03, 0.02, -0.11],
    [0.095, 0.018, -0.07],
    [0.118, 0.018, 0],
    [0.106, 0.018, 0.066],
    [0.062, 0.018, 0.108],
    [0.012, 0.022, 0.122],
  ];
  for (let i = 1; i < tail.length; i++) {
    const tint = i % 2 ? fur : marks;
    kit.rod(i === 5 && bib ? marks : tint, tail[i - 1], tail[i], 0.0155 - i * 0.0009, coat(i > 3 ? 0.12 : 0), 8);
    kit.soft(
      tint,
      [tail[i][0], tail[i][1] - 0.0145 + i * 0.0009, tail[i][2]],
      [0.03 - i * 0.0016, 0.03 - i * 0.0016, 0.03 - i * 0.0016],
      1,
      coat(i > 3 ? 0.12 : 0),
      8,
      5
    );
  }
  const [y, z, nods] = [0.262, 0.034, 0.05];
  const brow = (x: number, up: number, at: number) =>
    up > 0.058 && at > -0.02 && Math.abs(Math.sin(x * 190)) > 0.72 ? marks : undefined;
  kit.soft(fur, [0, y, z], [0.112, 0.098, 0.1], 0.96, coat(nods, { marks: brow }), 16, 12);
  for (const side of [-1, 1]) {
    kit.soft(fur, [side * 0.028, y + 0.014, z + 0.02], [0.054, 0.046, 0.052], 1, coat(nods), 10, 7);
    kit.soft(bib ?? dim(fur, 1.3), [side * 0.0125, y + 0.0165, z + 0.043], [0.031, 0.025, 0.026], 1, coat(nods), 9, 6);
    const ear = { turn: [0.06, 0, side * -0.3] as Spot };
    kit.loft(
      fur,
      [side * 0.034, y + 0.078, z - 0.004],
      [
        [0.044, 0.02, 0],
        [0.034, 0.015, 0.02],
        [0.018, 0.009, 0.04],
        [0, 0, 0.054],
      ],
      coat(nods, ear),
      8
    );
    kit.loft(
      0xc98d86,
      [side * 0.0345, y + 0.081, z + 0.0035],
      [
        [0.028, 0.014, 0],
        [0.02, 0.01, 0.016],
        [0.007, 0.004, 0.034],
        [0, 0, 0.038],
      ],
      { ...coat(nods, ear), ground: 'skin' },
      7
    );
    const look: Look = { gloss: 0.95, life: 1 + nods };
    kit.soft(0x17120e, [side * 0.0262, y + 0.0428, z + 0.0355], [0.0275, 0.0245, 0.0155], 1, look, 12, 8);
    kit.soft(eyes, [side * 0.0262, y + 0.0445, z + 0.0378], [0.0235, 0.021, 0.0135], 1, look, 12, 8);
    kit.soft(0x0b0908, [side * 0.0258, y + 0.0465, z + 0.0487], [0.0072, 0.0172, 0.0045], 1, look, 8, 6);
    kit.soft([1.5, 1.5, 1.5], [side * 0.0258 + 0.0032, y + 0.0585, z + 0.0518], [0.0034, 0.0034, 0.002], 1, look, 5, 4);
    for (const tilt of [-0.012, 0, 0.012])
      kit.rod(
        0xf5f0e6,
        [side * 0.02, y + 0.029 + tilt * 0.3, z + 0.063],
        [side * 0.082, y + 0.032 + tilt, z + 0.05],
        0.0006,
        { life: 1 + nods },
        3
      );
  }
  kit.soft(0xb8635e, [0, y + 0.034, z + 0.0615], [0.0135, 0.0085, 0.009], 0.9, { gloss: 0.6, life: 1 + nods }, 8, 5);
  kit.block([0, 0, 0], [0.16, 0.34, 0.2], 7);
};

const sillPlant: Visit = ({ kit, rng }, take) => {
  if (take === 0) {
    bits.plant(kit, rng, 'rubber', [0, 0, 0], 0.46, { pot: 0xb5653f, life: 1.02 });
    bits.plant(kit, rng, 'fern', [0.3, 0, -0.01], 0.2, { pot: 0x3f6c7c, life: 2.02 });
    return;
  }
  if (take === 1) {
    for (const x of [-0.24, 0.02, 0.28]) {
      kit.lathe(
        0xb0613f,
        [x, 0, 0],
        [
          [0.05, 0],
          [0.068, 0.09],
          [0.075, 0.091],
          [0.075, 0.112],
          [0.064, 0.112],
          [0.062, 0.1],
          [0, 0.1],
        ],
        { gloss: 0.12 },
        12
      );
      geranium(kit, rng, [x, 0.1, 0], x === 0.02 ? 0xc4302c : 0xd8486a);
    }
    return;
  }
  bits.plant(kit, rng, 'ivy', [-0.16, 0, 0], 0.32, { pot: IVORY, life: 1.02 });
  bits.plant(kit, rng, 'palm', [0.2, 0, -0.01], 0.4, { pot: 0x5a6a78, life: 2.02 });
};

function geranium(kit: RoomKit, rng: () => number, [x, y, z]: Spot, petal: Shade) {
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4 + rng();
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const reach = 0.035 + rng() * 0.05;
    const up = 0.05 + rng() * 0.09;
    const at: Spot = [x + s * reach, y + up, z + c * reach * 0.8];
    kit.rod(0x5c7a3c, [x + s * 0.01, y, z + c * 0.01], at, 0.0025, { ground: 'leaf' }, 4);
    kit.loft(
      dim(0x4f7a38, 0.8 + rng() * 0.45),
      at,
      [
        [0.012, 0.012, 0],
        [0.05, 0.046, 0.008],
        [0.06, 0.055, 0.014],
        [0, 0, 0.009],
      ],
      { ground: 'leaf', gloss: 0.12, turn: [c * 0.5, 0, -s * 0.5] },
      9
    );
  }
  for (let i = 0; i < 4; i++) {
    const turn = i * 1.7 + rng();
    const at: Spot = [x + Math.sin(turn) * 0.045, y + 0.17 + rng() * 0.06, z + Math.cos(turn) * 0.035];
    kit.rod(0x6a8a44, [x, y + 0.02, z], at, 0.0022, { ground: 'leaf' }, 4);
    for (let k = 0; k < 9; k++) {
      const [lat, lon] = [0.3 + (k % 3) * 0.55, k * 2.4];
      const off: Spot = [
        Math.sin(lon) * Math.sin(lat) * 0.022,
        Math.cos(lat) * 0.018,
        Math.cos(lon) * Math.sin(lat) * 0.022,
      ];
      kit.soft(
        dim(petal, 0.75 + rng() * 0.5),
        [at[0] + off[0], at[1] + off[1] - 0.008, at[2] + off[2]],
        [0.019, 0.016, 0.019],
        0.9,
        { ground: 'cloth' },
        5,
        3
      );
    }
  }
}

const reader: Visit = (stage, take) => {
  const { kit, rng } = stage;
  if (take === 0) {
    const pose = standing(
      [
        [0.29, 1.12, 0.34],
        [-0.29, 1.12, 0.34],
      ],
      { nod: 0.42, curl: 1.5 }
    );
    stage.person(indoors(2), pose, [0, 0, 0], 0.08, { sway: 0.01, rooted: 0.9 });
    const cell = cellOf('newspaper');
    const mid = (cell[0] + cell[2]) / 2;
    const [half, tall, y, z] = [0.33, 0.46, 0.99, 0.4];
    const life = stage.folk.length + 0.2;
    kit.within([0, 0, 0], 0.08, () => {
      kit.sheet(0xffffff, [-half, y, z - 0.05], [half, 0, 0.05], [0, tall, -0.05], { ground: 'print', life }, [
        cell[0],
        cell[1],
        mid,
        cell[3],
      ]);
      kit.sheet(0xffffff, [0, y, z], [half, 0, -0.05], [0, tall, -0.05], { ground: 'print', life }, [
        mid,
        cell[1],
        cell[2],
        cell[3],
      ]);
      kit.sheet(0xcfc8b6, [half, y, z - 0.053], [-half, 0, 0.05], [0, tall, -0.05], { life });
      kit.sheet(0xcfc8b6, [0, y, z - 0.003], [-half, 0, -0.05], [0, tall, -0.05], { life });
    });
    return;
  }
  const shelf = 0.4;
  for (const y of [0.02, 0.42, 0.82]) {
    kit.box(0x5b3a24, [shelf, y, -0.12], [0.5, 0.025, 0.28], WOOD);
    bits.bookRow(kit, rng, [shelf, y + 0.025, 0], 0.44, 0.34, 0.7 + rng() * 0.3);
  }
  for (const side of [-1, 1]) kit.box(0x5b3a24, [shelf + side * 0.25, 0, -0.12], [0.026, 1.2, 0.28], WOOD);
  kit.box(0x6b4730, [shelf, 1.2, -0.12], [0.56, 0.035, 0.32], WOOD);
  kit.block([shelf, 0, -0.12], [0.5, 1.2, 0.28], 5);
  bits.flowers(kit, rng, [shelf, 1.235, -0.1], 0xe0b04a, 0xb56a44, 0.9);
  const pose = standing(
    [
      [0.1, 1.14, 0.3],
      [-0.1, 1.1, 0.27],
    ],
    { nod: 0.42, curl: 1.1 }
  );
  stage.person(indoors(3), pose, [-0.2, 0, -0.05], 0.85, { sway: 0.01, rooted: 0.9 });
  kit.within([-0.2, 0, -0.05], 0.85, () => openBook(kit, [0, 1.16, 0.34], 0x7d2f34, 1 + stage.folk.length));
};

function openBook(kit: RoomKit, [x, y, z]: Spot, cover: Shade, life: number) {
  for (const side of [-1, 1]) {
    const look: Look = { life: life + 0.2, edge: 0, turn: [0.62, 0, side * 0.16] } as Look;
    kit.box(cover, [x + side * 0.068, y, z], [0.135, 0.008, 0.2], look);
    kit.box(0xefe6d2, [x + side * 0.066, y + 0.008, z - 0.002], [0.126, 0.014, 0.188], look);
  }
}

const pianist: Visit = (stage, take) => {
  const { kit, rng, plan } = stage;
  const wood = take ? 0x2a1d17 : 0x5a3322;
  const polish: Look = { ...WOOD, gloss: 0.75 };
  const [long, deep] = [1.42, 0.56];
  kit.within([0.5, 0, -0.45], -Math.PI / 2, () => {
    kit.box(wood, [0, 0.06, -deep / 2 + 0.06], [long, 1.14, deep - 0.24], { ...polish, edge: 0.012 });
    kit.box(dim(wood, 1.25), [0, 1.2, -deep / 2 + 0.06], [long + 0.06, 0.03, deep - 0.18], { ...polish, edge: 0.01 });
    for (const x of [-0.46, 0, 0.46]) kit.panel(dim(wood, 1.2), [x, 0.98, -0.1], [0.42, 0.3], 0.01, 0.02, polish);
    kit.panel(dim(wood, 1.15), [0, 0.36, -0.1], [1.2, 0.42], 0.01, 0.024, polish);
    kit.box(wood, [0, 0.6, 0.05], [long, 0.09, 0.3], { ...polish, edge: 0.01 });
    kit.sheet(
      0xffffff,
      [-0.6, 0.694, 0.17],
      [1.2, 0, 0],
      [0, 0, -0.15],
      { ground: 'print', gloss: 0.6 },
      cellOf('keys')
    );
    for (const side of [-1, 1]) {
      kit.box(wood, [side * (long / 2 - 0.05), 0.6, 0.05], [0.1, 0.15, 0.3], { ...polish, edge: 0.02 });
      kit.lathe(
        wood,
        [side * (long / 2 - 0.05), 0, 0.15],
        [
          [0.04, 0],
          [0.035, 0.05],
          [0.028, 0.3],
          [0.045, 0.6],
        ],
        polish,
        10
      );
      kit.rod(0xb98d3e, [side * 0.42, 1.03, -0.09], [side * 0.42, 1.03, 0.03], 0.008, METAL, 6);
      kit.post(0xf2ead2, [side * 0.42, 1.04, 0.03], 0.01, 0.1, { gloss: 0.3 }, 8);
      if (plan.light > 0)
        kit.loft(
          [1, 0.72, 0.3],
          [side * 0.42, 1.145, 0.03],
          [
            [0.002, 0.002, 0],
            [0.013, 0.013, 0.012],
            [0.008, 0.008, 0.028],
            [0, 0, 0.045],
          ],
          { ground: 'glow', gloss: 3.2, life: -0.12 },
          6
        );
    }
    kit.sheet(0xffffff, [-0.22, 0.79, -0.07], [0.44, 0, 0], [0, 0.3, -0.03], { ground: 'print' }, cellOf('music'));
    kit.box(wood, [0, 0.77, -0.06], [0.6, 0.015, 0.05], polish);
    bits.flowers(kit, rng, [-0.44, 1.23, -0.2], 0xd9743f, 0x3f6c7c, 0.95);
    kit.box(0xb98d3e, [0.3, 1.23, -0.2], [0.16, 0.21, 0.014], { ...METAL, edge: 0.004, turn: [-0.14, 0.2, 0] });
    kit.within([0.3, 1.23, -0.2], 0.2, () =>
      kit.sheet(
        0xffffff,
        [-0.065, 0.02, 0.007],
        [0.13, 0, 0],
        [0, 0.17, -0.024],
        { ground: 'print', gloss: 0.5 },
        cellOf('photoOne')
      )
    );
    bits.bookPile(kit, rng, [0.02, 1.23, -0.22], 2);
    kit.block([0, 0, -0.16], [long, 1.22, 0.38], 7).block([0, 0.58, 0.05], [long, 0.14, 0.3], 7);
  });
  const seat: Spot = [-0.18, 0, -0.45];
  kit.lathe(
    wood,
    seat,
    [
      [0.2, 0],
      [0.18, 0.03],
      [0.05, 0.07],
      [0.035, 0.38],
      [0.19, 0.43],
    ],
    polish,
    14
  );
  kit.soft(take ? 0x7a2a2a : 0x2f5a4a, [seat[0], 0.42, seat[2]], [0.4, 0.085, 0.4], 0.5, CLOTH, 14, 5);
  kit.block(seat, [0.38, 0.5, 0.38], 5);
  const pose = seated(0.49, {
    lean: 0.12,
    nod: 0.22,
    glance: take ? 0.1 : -0.35,
    hands: [
      [0.2, 0.78, 0.44],
      [-0.16, 0.78, 0.46],
    ],
    curl: 0.8,
  });
  stage.person(indoors(take ? 8 : 1), pose, seat, Math.PI / 2, { sway: 0.03, rooted: 0.6 });
};

const dancers: Visit = (stage, take) => {
  const [lead, partner] = take ? [6, 11] : [0, 4];
  const apart = 0.185;
  const second = {
    ...indoors(partner),
    ...(take ? { cut: 'dress' as const, coat: 0x2f6b5e, scarf: undefined } : {}),
  };
  stage.person(
    indoors(lead),
    standing(
      [
        [0.42, 1.42, 0.3],
        [-0.04, 1.16, 0.4],
      ],
      { glance: 0.35, nod: 0.12 }
    ),
    [-apart, 0, 0],
    Math.PI / 2,
    { sway: 0.004, rooted: 0, phase: 1 }
  );
  stage.person(
    second,
    standing(
      [
        [0.14, 1.42, 0.36],
        [-0.42, 1.42, 0.12],
      ],
      { glance: 0.5, nod: 0.1 }
    ),
    [apart, 0, 0],
    -Math.PI / 2,
    { sway: 0.004, rooted: 0, phase: 1 }
  );
  stage.pivot = stage.kit.whereIs([0, 0, 0]);
  gramophone(stage, [Math.min(0.95, spare(stage) - 0.36), 0, -0.55]);
};

function gramophone({ kit }: Stage, at: Spot) {
  kit.within(at, -0.5, () => {
    kit.box(WALNUT, [0, 0, 0], [0.46, 0.72, 0.42], { ...WOOD, edge: 0.014 });
    for (const x of [-0.11, 0.11]) kit.panel(dim(WALNUT, 1.3), [x, 0.36, 0.21], [0.19, 0.56], 0.01, 0.02, WOOD);
    kit.box(0x7a4a2a, [0, 0.72, 0], [0.38, 0.13, 0.36], { ...WOOD, edge: 0.016 });
    kit.lathe(
      0x17181b,
      [0, 0.852, 0.02],
      [
        [0.148, 0],
        [0.15, 0.004],
        [0.148, 0.008],
        [0.05, 0.008],
        [0, 0.008],
      ],
      { gloss: 0.8 },
      20
    );
    kit.disc(0xb5483c, [0, 0.862, 0.02], 0.045, { gloss: 0.4, turn: [-Math.PI / 2, 0, 0] }, undefined, 12);
    kit.rod(0xb98d3e, [0, 0.86, -0.15], [0, 1.02, -0.13], 0.014, METAL, 8);
    kit.lathe(
      0xc9a14c,
      [0, 1, -0.13],
      [
        [0.016, 0],
        [0.03, 0.12],
        [0.06, 0.22],
        [0.12, 0.31],
        [0.21, 0.37],
        [0.225, 0.375],
      ],
      { ...METAL, turn: [0.85, 0, 0] },
      14
    );
    kit.within([0, 0, 0], 0, () =>
      kit.lathe(
        0x8a5a2a,
        [0, 1, -0.13],
        [
          [0.21, 0.366],
          [0.118, 0.306],
          [0.058, 0.216],
          [0.02, 0.1],
        ],
        { ...METAL, turn: [0.85, 0, 0] },
        14
      )
    );
    kit.block([0, 0, 0], [0.46, 0.86, 0.42], 6);
  });
}

const telly: Visit = (stage, take) => {
  const { kit, rng, plan } = stage;
  const turn = 0.45;
  const pose = seated(0.44, {
    lean: -0.16,
    nod: 0.05,
    glance: 0.45,
    hands: take
      ? [
          [0.2, 0.86, 0.3],
          [-0.27, 0.66, 0.26],
        ]
      : [
          [0.12, 0.7, 0.28],
          [-0.04, 0.82, 0.27],
        ],
    curl: 1.2,
  });
  kit.within([-0.12, 0, -0.14], turn, () => {
    const cloth = take ? 0x4b5b4a : 0x6e4a3a;
    armchair(kit, [0, 0, 0.02], 0, cloth);
    kit.block([0, 0.1, -0.02], [0.84, 0.44, 0.78], 6, cloth).block([0, 0.5, -0.28], [0.74, 0.56, 0.2], 6, cloth);
    if (take) bits.mug(kit, 0xc9863a, [0.2, 0.84, 0.36], 1.2);
    else popcorn(kit, rng, [0.02, 0.6, 0.24]);
  });
  stage.person(indoors(take ? 3 : 6), pose, [-0.12, 0, -0.14], turn, { sway: 0.008, rooted: 0.6 });
  televisionSet(kit, [Math.min(1.02, spare(stage) - 0.34), 0, 0.12], -1.32, plan.light > 0);
};

function popcorn(kit: RoomKit, rng: () => number, [x, y, z]: Spot) {
  const stripes = (sx: number, _: number, sz: number) => (Math.sin(Math.atan2(sx, sz) * 9) > 0 ? IVORY : undefined);
  kit.lathe(
    0xb5483c,
    [x, y, z],
    [
      [0.06, 0],
      [0.1, 0.13],
      [0.094, 0.13],
      [0, 0.11],
    ],
    { marks: stripes },
    18
  );
  for (let i = 0; i < 12; i++) {
    const at: Spot = [x + (rng() - 0.5) * 0.14, y + 0.1 + rng() * 0.03, z + (rng() - 0.5) * 0.14];
    kit.soft(0xf0dfa8, at, [0.034, 0.028, 0.032], 0.9, {}, 5, 4);
  }
}

function televisionSet(kit: RoomKit, at: Spot, turn: number, lit: boolean) {
  kit.within(at, turn, () => {
    kit.box(WALNUT, [0, 0, -0.05], [0.72, 0.42, 0.42], { ...WOOD, edge: 0.012 });
    for (const x of [-0.17, 0.17]) kit.panel(dim(WALNUT, 1.3), [x, 0.21, 0.16], [0.3, 0.3], 0.01, 0.02, WOOD);
    kit.box(0x5a3a28, [0, 0.42, -0.06], [0.66, 0.5, 0.4], { ...WOOD, edge: 0.03 });
    kit.border(0x2a1a12, [-0.07, 0.68, 0.138], [0.48, 0.42], 0.035, 0.016, { gloss: 0.5 });
    const glass: Look = lit ? { ground: 'screen', gloss: 1.7 } : { gloss: 0.8 };
    kit.sheet(
      lit ? [0.62, 0.85, 1.25] : 0x20262a,
      [-0.285, 0.49, 0.143],
      [0.43, 0, 0],
      [0, 0.38, 0],
      glass,
      cellOf('thames')
    );
    for (const y of [0.78, 0.68])
      kit.post(0xb98d3e, [0.24, y, 0.135], 0.024, 0.02, { ...METAL, turn: [Math.PI / 2, 0, 0] }, 10);
    for (const x of [-1, 1]) kit.rod(0xb9bdbf, [0, 0.92, -0.06], [x * 0.24, 1.26, -0.1], 0.004, METAL, 5);
    kit.block([0, 0, -0.05], [0.72, 0.9, 0.42], 6);
    if (lit) kit.lamp([-0.07, 0.68, 0.36], [0.36, 0.56, 1], 1.35, 0.7, 'telly');
  });
}

const lookout: Visit = (stage, take) => {
  const { kit } = stage;
  const look = atTheWindow(take ? 10 : 7);
  if (take === 0) {
    stage.person(
      look,
      standing(
        [
          [0.075, 1.6, 0.21],
          [-0.075, 1.6, 0.21],
        ],
        { curl: 1.3, nod: 0.04 }
      ),
      [0, 0, 0],
      -0.12,
      { sway: 0.012, rooted: 0.9 }
    );
    kit.within([0, 0, 0], -0.12, () => {
      const life = stage.folk.length + 0.24;
      for (const side of [-1, 1]) {
        const x = side * 0.036;
        kit.rod(0x1c1d20, [x, 1.655, 0.135], [x, 1.65, 0.215], 0.021, { gloss: 0.5, life }, 9);
        kit.rod(0x1c1d20, [x * 1.2, 1.65, 0.215], [x * 1.25, 1.645, 0.28], 0.031, { gloss: 0.5, life }, 10);
        kit.disc(0x4a6a8a, [x * 1.25, 1.645, 0.283], 0.027, { gloss: 1, life }, undefined, 10);
      }
      kit.box(0x1c1d20, [0, 1.635, 0.2], [0.05, 0.03, 0.05], { gloss: 0.5, life });
    });
    return;
  }
  stage.person(
    look,
    standing(
      [
        [0.05, 1.43, 0.36],
        [-0.075, 1.5, 0.16],
      ],
      { lean: 0.12, nod: 0.06, curl: 1.3 }
    ),
    [0.02, 0, -0.12],
    0.18,
    { sway: 0.006, rooted: 0.9 }
  );
  const hub: Spot = [-0.03, 1.42, 0.28];
  for (const [x, z] of [
    [-0.3, 0.2],
    [0.24, 0.16],
    [-0.02, 0.56],
  ])
    kit.rod(0x7a5232, hub, [hub[0] + x, 0, z], 0.015, WOOD, 6);
  kit.soft(0xb98d3e, [hub[0], hub[1] - 0.02, hub[2]], [0.07, 0.07, 0.07], 1, METAL, 10, 6);
  const tube: readonly (readonly [Spot, Spot, number, Shade])[] = [
    [[-0.005, 1.56, 0.02], [-0.02, 1.53, 0.16], 0.02, 0xb98d3e],
    [[-0.02, 1.53, 0.16], [-0.04, 1.5, 0.4], 0.029, 0x5a2f22],
    [[-0.04, 1.5, 0.4], [-0.055, 1.475, 0.47], 0.037, 0xb98d3e],
  ];
  for (const [from, to, radius, shade] of tube) kit.rod(shade, from, to, radius, { ...METAL, gloss: 0.6 }, 12);
  kit.disc(0x4a6a8a, [-0.0555, 1.4745, 0.472], 0.033, { gloss: 1, turn: [0.3, -0.15, 0] }, undefined, 12);
};

type Glass = 'pint' | 'wine' | 'cup';

export function tumbler(kit: RoomKit, glass: Glass, at: Spot, share = 0.75) {
  const [x, y, z] = at;
  if (glass === 'cup') {
    cup(kit, at, IVORY);
    return;
  }
  if (glass === 'pint') {
    const ale: Shade = [0.55, 0.22, 0.04];
    kit.lathe(
      ale,
      at,
      [
        [0.03, 0.006],
        [0.036, 0.07],
        [0.041 - (1 - share) * 0.01, 0.148 * share],
      ],
      { gloss: 0.95 },
      12
    );
    kit.lathe(
      0xf4ead0,
      [x, y + 0.148 * share, z],
      [
        [0.041, 0],
        [0.042, 0.014],
        [0.03, 0.019],
        [0, 0.018],
      ],
      { ground: 'wool', gloss: 0.1 },
      12
    );
    kit.lathe(
      0xb8c4c6,
      [x, y + 0.148 * share + 0.014, z],
      [
        [0.0425, 0],
        [0.0445, 0.165 - 0.148 * share - 0.014],
        [0.0425, 0.165 - 0.148 * share - 0.014],
      ],
      { gloss: 1 },
      12
    );
    return;
  }
  kit.lathe(
    0xb8c4c6,
    at,
    [
      [0.034, 0],
      [0.032, 0.003],
      [0.005, 0.008],
      [0.004, 0.085],
      [0.012, 0.09],
    ],
    { gloss: 1 },
    12
  );
  kit.lathe(
    [0.24, 0.012, 0.03],
    [x, y + 0.088, z],
    [
      [0.008, 0],
      [0.032, 0.02],
      [0.038, 0.045],
      [0, 0.046],
    ],
    { gloss: 1 },
    12
  );
  kit.lathe(
    0xb8c4c6,
    [x, y + 0.133, z],
    [
      [0.0385, 0],
      [0.034, 0.045],
      [0.0325, 0.045],
    ],
    { gloss: 1 },
    12
  );
}

const forTwo =
  (pairs: readonly (readonly [left: number, right: number, glass: Glass])[]): Visit =>
  (stage, take) => {
    const { kit, rng } = stage;
    const [left, right, glass] = pairs[take];
    const top = 1.03;
    kit.lathe(
      0x24211f,
      [0, 0, 0],
      [
        [0.23, 0],
        [0.22, 0.02],
        [0.04, 0.05],
        [0.028, 0.5],
        [0.03, 0.97],
        [0.12, 1],
      ],
      METAL,
      14
    );
    kit.lathe(
      0x7a5232,
      [0, 0, 0],
      [
        [0.31, 0.992],
        [0.33, 1],
        [0.332, 1.018],
        [0.325, top],
        [0, top],
      ],
      { ...WOOD, gloss: 0.6 },
      24
    );
    kit.block([0, 0.98, 0], [0.6, 0.05, 0.6], 7);
    tumbler(kit, glass, [-0.13, top, 0.05], 0.94);
    tumbler(kit, glass, [0.13, top, -0.03], 0.8);
    if (glass === 'cup') {
      kit.lathe(
        IVORY,
        [0.01, top, -0.17],
        [
          [0.05, 0],
          [0.075, 0.012],
          [0.05, 0.006],
          [0, 0.005],
        ],
        CHINA,
        12
      );
      kit.soft(0x5a3422, [0.01, top + 0.008, -0.17], [0.075, 0.03, 0.05], 0.5, {}, 8, 4);
    } else if (stage.plan.kind === 'shop') print(kit, 'specials', [0, top, -0.24], [0.13, 0.17], 0.1);
    const [phase, seed] = [stage.folk.length + 1, rng() - 0.5];
    for (const [who, side] of [
      [left, -1],
      [right, 1],
    ] as const) {
      const near = side < 0;
      const pose = standing(
        near
          ? [
              [0.17, 1.1, 0.28],
              [-0.03, top + 0.09, 0.3],
            ]
          : [
              [0.05, top + 0.09, 0.3],
              [-0.26, 1.02, 0.16],
            ],
        { glance: seed * 0.3, nod: 0.08, lean: 0.05, curl: 1.3 }
      );
      stage.person(indoors(who), pose, [side * 0.47, 0, 0.02], side < 0 ? 1.25 : -1.25, {
        sway: 0.012,
        rooted: 0.9,
        phase: phase + (near ? 0 : 2),
      });
    }
  };

export const VISITS: Record<Guest, Visit> = {
  cat,
  plant: sillPlant,
  reader,
  pianist,
  dancers,
  telly,
  lookout,
  drinkers: forTwo([
    [5, 6, 'pint'],
    [9, 8, 'wine'],
  ]),
  coffee: forTwo([
    [0, 1, 'cup'],
    [2, 3, 'cup'],
  ]),
};
