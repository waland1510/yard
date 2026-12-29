import * as THREE from 'three';
import { SWEETS } from './confections';
import {
  foreverWorks,
  hazardStripes,
  keepBack,
  lamplightersNotice,
  policePlate,
  poolParty,
  roadClosed,
  sectorSealed,
} from './cordon-signs';
import { bow } from './dream/ribbon-bow';
import { CONE } from './front-shapes';
import type { Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { stencil } from './painted-letters';
import { peacekeeper } from './panem-regalia';
import type { StreetAtlas } from './street-atlas';
import { bevelled, turned } from './street-furniture';
import { BULB, DOME, type Layer, lit, type Point, type Shade, type StreetKit } from './street-kit';

export const PANEL = 1.6;

export type Post = 'middle' | 'kerb' | 'wall';

export interface CordonArt {
  board: UvRect;
  panel: UvRect | null;
}

export interface CordonStyle {
  paint: (atlas: StreetAtlas) => CordonArt;
  panel: (kit: StreetKit, art: CordonArt) => void;
  post: (kit: StreetKit, which: Post) => void;
  board: (kit: StreetKit) => void;
  notice: readonly (readonly [share: number, colour: Shade])[];
  extras?: (kit: StreetKit, side: 1 | -1) => void;
  hedge: number;
}

const WHOLE: Point = [1, 1, 1];
const FOOT: Point = [0, 0, 0];
const RUBBER = 0x1b1c1f;
const WHITE = 0xf2f3f4;

const BOARD = [512, 640] as const;
export const NOTICE = { y: 0.485, z: 0.023, w: 1, h: 1.25 } as const;

function plated(kit: StreetKit, rect: UvRect, [x, y]: readonly [number, number], w: number, h: number, thick: number) {
  for (const turn of [0, Math.PI]) kit.at(x, 0, 0, turn, () => kit.pane(rect, 0, y - h / 2, thick / 2 + 0.003, w, h));
}

interface Back {
  layer: Layer;
  batten: Shade;
  bolt: Shade;
  ink: Shade;
  words: readonly [string, string];
}

const BATTENS = [0.62, 1.6] as const;

function back(kit: StreetKit, half: number, { layer, batten, bolt, ink, words }: Back) {
  if (!kit.fine) return;
  kit.at(0, 0, 0, Math.PI, () => {
    for (const y of BATTENS) {
      kit.shape(bevelled(0.96, 0.075, 0.03, 0.009), layer, batten, [0, y, half + 0.014], WHOLE);
      for (const x of [-0.44, -0.15, 0.15, 0.44])
        kit.shape(BULB, 'iron', bolt, [x, y, half + 0.031], [0.016, 0.016, 0.01], [0, 0, x]);
    }
    for (const [i, line] of words.entries())
      kit.shape(stencil(line, 0.125), 'solid', ink, [0, 1.19 - i * 0.15, half + 0.002], WHOLE);
    kit.shape(bevelled(0.2, 0.13, 0.004, 0.0015), 'solid', WHITE, [0.27, 0.79, half + 0.002], WHOLE, [0, 0, 0.06]);
    for (const [i, wide] of [0.15, 0.11, 0.13].entries())
      kit.slab('solid', 0x3a4048, [0.268, 0.825 - i * 0.032, half + 0.0052], [wide, 0.011, 0.001], [0, 0, 0.06]);
  });
}

function stand(kit: StreetKit, frame: Shade, legs: Shade, weight: Shade, reverse: Omit<Back, 'layer' | 'bolt'>) {
  for (const x of [-0.4, 0.4]) {
    kit.rod('iron', legs, [x, 0, 0.02], [x, 0.5, 0], 0.022);
    kit.rod('iron', legs, [x, 0, -0.5], [x, 1.3, -0.03], 0.018);
    kit.rod('iron', legs, [x, 0.03, 0.12], [x, 0.03, -0.56], 0.018);
    if (kit.fine) kit.shape(bevelled(0.3, 0.12, 0.22, 0.045), 'solid', weight, [x, 0.09, -0.34], WHOLE, [0, x, 0]);
  }
  kit.shape(bevelled(1.05, 1.3, 0.035, 0.012), 'iron', frame, [0, 1.11, 0], WHOLE);
  back(kit, 0.0175, { layer: 'iron', bolt: 0x6d7479, ...reverse });
}

function banded(
  kit: StreetKit,
  layer: Layer,
  colours: readonly Shade[],
  radius: number,
  height: number,
  bands: number
) {
  for (let i = 0; i < bands; i++)
    kit.post(layer, colours[i % colours.length], [0, (i / bands) * height, 0], radius, height / bands);
}

const BLUE = 0x143a94;
const STEEL = 0xa3acb4;
const FLASH = lit(0x2f66ff, 2.6);

function cone(kit: StreetKit, x: number, z: number) {
  const sides = kit.fine ? 16 : 6;
  const piece = (name: string, colour: Shade, profile: Parameters<typeof turned>[1]) =>
    kit.shape(turned(`cone ${name}`, profile, sides), 'iron', colour, [x, 0, z], WHOLE);
  kit.shape(bevelled(0.36, 0.035, 0.36, 0.012), 'iron', RUBBER, [x, 0.018, z], WHOLE);
  piece('foot', 0xf0501e, [
    [0.15, 0.03],
    [0.112, 0.24],
  ]);
  piece('sleeve', WHITE, [
    [0.114, 0.24],
    [0.078, 0.44],
  ]);
  piece('tip', 0xf0501e, [
    [0.076, 0.44],
    [0.034, 0.7],
    [0.026, 0.715],
    [0, 0.715],
  ]);
}

const POLICE: CordonStyle = {
  hedge: 0x3b5a30,
  paint: (atlas) => ({
    board: atlas.cell('cordon police board', ...BOARD, roadClosed),
    panel: atlas.cell('cordon police plate', 512, 112, policePlate),
  }),
  panel(kit, { panel }) {
    const [from, to] = [0.05, PANEL - 0.05];
    for (const x of [from, to]) kit.rod('iron', STEEL, [x, 0.03, 0], [x, 1.08, 0], 0.021);
    for (const y of [0.16, 0.7, 1.08]) kit.rod('iron', STEEL, [from - 0.02, y, 0], [to + 0.02, y, 0], 0.019);
    const bars = kit.fine ? 11 : 4;
    for (let i = 1; i <= bars; i++) {
      const x = from + ((to - from) * i) / (bars + 1);
      kit.rod('iron', STEEL, [x, 0.16, 0], [x, 0.7, 0], 0.0085);
    }
    kit.slab('iron', BLUE, [PANEL / 2, 0.89, 0], [1.43, 0.318, 0.018]);
    if (panel) plated(kit, panel, [PANEL / 2, 0.89], 1.41, 0.308, 0.018);
    for (const x of [0.22, PANEL - 0.22]) {
      kit.slab('iron', 0x767f87, [x, 0.018, 0], [0.05, 0.022, 0.6]);
      if (kit.fine) for (const z of [-0.2, 0.2]) kit.rod('iron', STEEL, [x, 0.03, z], [x, 0.16, 0], 0.01);
    }
  },
  post(kit, which) {
    const tall = which === 'middle' ? 1.36 : 1.16;
    kit.shape(
      turned(
        'cordon foot',
        [
          [0.19, 0],
          [0.185, 0.05],
          [0.12, 0.08],
          [0.05, 0.1],
        ],
        kit.fine ? 14 : 6
      ),
      'iron',
      RUBBER,
      FOOT,
      WHOLE
    );
    banded(kit, 'iron', [BLUE, WHITE], 0.031, tall, 7);
    kit.post('iron', RUBBER, [0, tall, 0], 0.05, 0.045);
    kit.shape(DOME, which === 'middle' ? 'offbeat' : 'beat', FLASH, [0, tall + 0.045, 0], [0.047, 0.1, 0.047]);
  },
  board: (kit) =>
    stand(kit, 0xd9dcdf, 0x4a4f55, 0x3f5a3c, { batten: 0xb4babf, ink: 0x39424b, words: ['OTHER SIDE,', 'PLEASE'] }),
  notice: [
    [0.28, BLUE],
    [0.4, 0xb81d2f],
    [0.32, WHITE],
  ],
  extras(kit, side) {
    for (const [x, z] of [
      [1.25, 0.15],
      [2.55, 0.32],
      [3.9, 0.22],
    ])
      cone(kit, side * x, z);
  },
};

const BRASS = 0xb08a3e;
const PLUM = [0x5d1d4a, 0x74285e];
const WARD = lit(0x9b88ff, 1.7);
const FLAME = lit(0xffb659, 2.1);
const WROUGHT = 0x201e27;

function hanging(from: Point, to: Point, sag: number, parts: number): Point[] {
  return Array.from({ length: parts + 1 }, (_, i) => {
    const t = i / parts;
    const along = (k: 0 | 1 | 2) => from[k] + (to[k] - from[k]) * t;
    return [along(0), along(1) - 4 * sag * t * (1 - t), along(2)] as const;
  });
}

const LAMPLIGHTERS: CordonStyle = {
  hedge: 0x2f4a2c,
  paint: (atlas) => ({ board: atlas.cell('cordon lamplighters', ...BOARD, lamplightersNotice), panel: null }),
  panel(kit) {
    const end = PANEL - 0.03;
    const stand: Profile = [
      [0.15, 0],
      [0.15, 0.022],
      [0.07, 0.045],
      [0.024, 0.09],
      [0.018, 0.42],
      [0.036, 0.47],
      [0.018, 0.52],
      [0.017, 0.9],
      [0.036, 0.94],
      [0.02, 0.98],
      [0.046, 1.03],
      [0.03, 1.08],
      [0, 1.09],
    ];
    const rough: Profile = [
      [0.15, 0],
      [0.022, 0.07],
      [0.018, 0.96],
      [0.046, 1.03],
      [0, 1.09],
    ];
    kit.shape(
      kit.fine ? turned('brass stand', stand, 12) : turned('brass stand from afar', rough, 5),
      'iron',
      BRASS,
      [end, 0, 0],
      WHOLE
    );
    const parts = kit.fine ? 12 : 4;
    for (const [y, sag] of [
      [0.94, 0.15],
      [0.5, 0.12],
    ]) {
      const line = hanging([0.02, y, 0], [end, y, 0], sag, parts);
      for (let i = 0; i < parts; i++) kit.rod('solid', PLUM[i % 2], line[i], line[i + 1], 0.021);
      if (kit.fine) for (const x of [0.03, end - 0.03]) kit.post('iron', BRASS, [x, y - 0.045, 0], 0.028, 0.06);
    }
    const ward = hanging([0.02, 1.02, 0], [end, 1.02, 0], 0.09, parts);
    for (let i = 0; i < parts; i++) kit.rod('pulse', WARD, ward[i], ward[i + 1], 0.0055);
  },
  post(kit) {
    kit.shape(
      turned(
        'brass bollard',
        [
          [0.2, 0],
          [0.2, 0.09],
          [0.13, 0.15],
          [0.1, 0.2],
          [0.082, 0.88],
          [0.12, 0.95],
          [0.12, 1.02],
          [0, 1.03],
        ],
        8
      ),
      'iron',
      WROUGHT,
      FOOT,
      WHOLE
    );
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      kit.rod('iron', WROUGHT, [x * 0.075, 1.02, z * 0.075], [x * 0.105, 1.36, z * 0.105], 0.009);
    kit.slab('glow', FLAME, [0, 1.18, 0], [0.13, 0.26, 0.13]);
    kit.shape(CONE, 'iron', WROUGHT, [0, 1.35, 0], [0.17, 0.17, 0.17]);
    kit.shape(BULB, 'iron', BRASS, [0, 1.56, 0], [0.03, 0.06, 0.03]);
  },
  board(kit) {
    for (const x of [-0.56, 0.56]) {
      kit.box('solid', 0x3d2615, [x, 0, 0], [0.1, 1.9, 0.1]);
      kit.shape(CONE, 'solid', 0x2c1a0e, [x, 1.9, 0], [0.085, 0.13, 0.085]);
      kit.rod('solid', 0x3d2615, [x, 0.02, -0.5], [x, 0.9, -0.04], 0.035);
    }
    kit.slab('solid', 0x54361f, [0, 1.11, 0], [1.1, 1.36, 0.04]);
    kit.slab('solid', 0x3d2615, [0, 1.83, 0], [1.24, 0.09, 0.12]);
    if (!kit.fine) return;
    for (const x of [-0.275, 0, 0.275]) kit.slab('solid', 0x2c1a0e, [x, 1.11, -0.0205], [0.012, 1.35, 0.002]);
    back(kit, 0.022, {
      layer: 'solid',
      batten: 0x3d2615,
      bolt: BRASS,
      ink: 0xc9ab74,
      words: ['KINDLY READ', 'THE FRONT'],
    });
    for (const [x, y] of [
      [-0.46, 0.52],
      [0.46, 0.52],
      [-0.46, 1.7],
      [0.46, 1.7],
    ])
      kit.shape(BULB, 'iron', BRASS, [x, y, NOTICE.z + 0.004], [0.017, 0.017, 0.012]);
  },
  notice: [[1, 0xd8bd85]],
};

const CANDY = 0xff6fae;
const CREAM = 0xfffaf4;
const BUBBLEGUM = 0xffa9cf;

let picket: THREE.BufferGeometry | null = null;
function picketShape() {
  if (picket) return picket;
  const [half, neck] = [0.066, 0.934];
  const outline = new THREE.Shape();
  outline.moveTo(-half, 0);
  outline.lineTo(half, 0);
  outline.lineTo(half, neck);
  outline.absarc(0, neck, half, 0, Math.PI, false);
  picket = new THREE.ExtrudeGeometry(outline, { depth: 0.026, bevelEnabled: false, curveSegments: 6 });
  return picket.translate(0, 0, -0.013);
}

let charm: THREE.BufferGeometry | null = null;
function heartShape() {
  if (charm) return charm;
  const outline = new THREE.Shape();
  outline.moveTo(0, -0.5);
  outline.bezierCurveTo(-0.75, 0, -0.5, 0.55, 0, 0.18);
  outline.bezierCurveTo(0.5, 0.55, 0.75, 0, 0, -0.5);
  charm = new THREE.ExtrudeGeometry(outline, {
    depth: 0.2,
    curveSegments: 6,
    bevelSegments: 1,
    bevelSize: 0.05,
    bevelThickness: 0.06,
  });
  return charm.translate(0, 0, -0.1);
}

const VELVET: CordonStyle = {
  hedge: 0xf08cb6,
  paint: (atlas) => ({ board: atlas.cell('cordon pool party', ...BOARD, poolParty), panel: null }),
  panel(kit) {
    const boards = 7;
    for (let i = 0; i < boards; i++) {
      const x = 0.13 + (i / (boards - 1)) * (PANEL - 0.26);
      const tall = 0.86 + 0.16 * Math.sin((Math.PI * i) / (boards - 1));
      if (kit.fine) kit.shape(picketShape(), 'trim', CREAM, [x, 0.05, 0], [1, tall, 1]);
      else kit.slab('trim', CREAM, [x, 0.05 + tall / 2, 0], [0.13, tall, 0.026]);
    }
    for (const y of [0.27, 0.7]) kit.slab('trim', CANDY, [PANEL / 2, y, 0], [PANEL - 0.03, 0.075, 0.07]);
    kit.shape(heartShape(), 'trim', 0xff3f94, [PANEL / 2, 0.52, 0], [0.27, 0.27, 0.27]);
    if (kit.fine)
      for (const x of [0.32, PANEL - 0.32]) kit.shape(heartShape(), 'trim', BUBBLEGUM, [x, 0.5, 0], [0.15, 0.15, 0.24]);
  },
  post(kit, which) {
    banded(kit, 'trim', [CANDY, CREAM], 0.06, 1.12, 8);
    kit.ball('trim', which === 'middle' ? 0xffd36e : 0xff3f94, [0, 1.2, 0], [0.095, 0.095, 0.095]);
    if (kit.fine && which === 'kerb')
      for (const turn of [0, Math.PI]) kit.at(0, 0, 0, turn, () => bow(kit, [0, 0.98, 0.075], 0.3, 0xff5fa8));
  },
  board(kit) {
    for (const x of [-0.5, 0.5]) {
      kit.post('trim', CREAM, [x, 0, -0.03], 0.035, 1.92);
      kit.ball('trim', 0xffd36e, [x, 1.96, -0.03], [0.055, 0.055, 0.055]);
      kit.rod('trim', CREAM, [x, 0.02, -0.5], [x, 1, -0.05], 0.022);
    }
    kit.shape(bevelled(1.08, 1.33, 0.04, 0.015), 'trim', CANDY, [0, 1.11, 0], WHOLE);
    if (!kit.fine) return;
    back(kit, 0.02, {
      layer: 'trim',
      batten: CREAM,
      bolt: 0xffd36e,
      ink: CREAM,
      words: ['FUN IS ON THE', 'OTHER SIDE'],
    });
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const [x, y, z] = [side * (0.52 + i * 0.13), 2.42 + ((i * 2) % 3) * 0.17, -0.05 + (i - 1) * 0.12];
        kit.rod('trim', CREAM, [side * 0.5, 1.95, -0.03], [x, y - 0.17, z], 0.003);
        kit.ball('trim', SWEETS[(i + (side > 0 ? 3 : 0)) % SWEETS.length], [x, y, z], [0.145, 0.175, 0.145]);
      }
  },
  notice: [[1, 0xff9cc9]],
};

const ARMOUR = 0xf1f2f3;
const GILT = 0xc79a45;
const COAL = 0x202228;
const ALARM = lit(0xff3524, 1.9);

const CAPITOL: CordonStyle = {
  hedge: 0x2f5a3c,
  paint: (atlas) => ({
    board: atlas.cell('cordon sector', ...BOARD, sectorSealed),
    panel: atlas.cell('cordon keep back', 512, 128, keepBack),
  }),
  panel(kit, { panel }) {
    const x = PANEL / 2;
    kit.shape(bevelled(PANEL - 0.05, 0.13, 0.4, 0.03), 'iron', COAL, [x, 0.065, 0], WHOLE);
    kit.shape(bevelled(PANEL - 0.05, 0.8, 0.09, 0.022), 'iron', ARMOUR, [x, 0.53, 0], WHOLE);
    kit.shape(bevelled(PANEL - 0.03, 0.055, 0.12, 0.014), 'iron', GILT, [x, 0.95, 0], WHOLE);
    kit.slab('glow', ALARM, [x, 0.985, 0], [PANEL - 0.2, 0.018, 0.022]);
    if (panel) plated(kit, panel, [x, 0.58], 1.34, 0.335, 0.09);
    if (!kit.fine) return;
    for (const side of [-1, 1])
      for (const at of [0.2, PANEL - 0.2])
        kit.shape(bevelled(0.09, 0.42, 0.13, 0.03), 'iron', 0xc9ccd0, [at, 0.3, side * 0.09], WHOLE);
  },
  post(kit, which) {
    const tall = which === 'middle' ? 1.56 : 1.36;
    kit.shape(bevelled(0.34, 0.14, 0.34, 0.03), 'iron', COAL, [0, 0.07, 0], WHOLE);
    kit.shape(bevelled(0.25, tall, 0.25, 0.03), 'iron', ARMOUR, [0, tall / 2 + 0.1, 0], WHOLE);
    kit.shape(bevelled(0.29, 0.06, 0.29, 0.015), 'iron', GILT, [0, tall + 0.12, 0], WHOLE);
    kit.shape(BULB, 'iron', GILT, [0, tall + 0.24, 0], [0.07, 0.11, 0.07]);
    for (const turn of [0, Math.PI])
      kit.at(0, 0, 0, turn, () => kit.slab('beat', ALARM, [0, tall * 0.6, 0.127], [0.045, tall * 0.55, 0.008]));
  },
  board: (kit) => stand(kit, GILT, COAL, 0x55585f, { batten: 0x8a6a2c, ink: COAL, words: ['THIS SIDE', 'TOO'] }),
  notice: [
    [0.32, 0x8c1622],
    [0.68, ARMOUR],
  ],
  extras(kit, side) {
    if (side === 1 && kit.fine) peacekeeper(kit, [1.55, 0, 0.35], 0.14, { nod: 0.05, glance: -0.2 });
  },
};

const SAFETY = 0xf47414;
const AMBER = lit(0xffa21f, 2.3);

const LAMP_CASE = [
  [0.086, -0.036],
  [0.102, -0.03],
  [0.104, 0],
  [0.102, 0.03],
  [0.086, 0.036],
] as const;
const LAMP_LENS = [
  [0.09, 0],
  [0.078, 0.013],
  [0.05, 0.022],
  [0, 0.026],
] as const;
const LAMP_BULL = [
  [0.034, 0],
  [0.024, 0.01],
  [0, 0.014],
] as const;

const WORKS: CordonStyle = {
  hedge: 0x3b5a30,
  paint: (atlas) => ({
    board: atlas.cell('cordon works', ...BOARD, foreverWorks),
    panel: atlas.cell('cordon stripes', 512, 72, hazardStripes),
  }),
  panel(kit, { panel }) {
    for (const x of [0.2, PANEL - 0.2]) {
      kit.slab('iron', 0x8d9398, [x, 0.54, 0], [0.045, 1.04, 0.03]);
      kit.slab('iron', 0x8d9398, [x, 0.025, 0], [0.05, 0.035, 0.66]);
      if (kit.fine) for (const z of [-0.24, 0.24]) kit.rod('iron', 0x8d9398, [x, 0.04, z], [x, 0.3, 0], 0.012);
    }
    for (const y of [0.42, 0.88]) {
      kit.slab('iron', WHITE, [PANEL / 2, y, 0.026], [PANEL - 0.06, 0.225, 0.02]);
      if (panel) kit.at(0, 0, 0.026, 0, () => plated(kit, panel, [PANEL / 2, y], PANEL - 0.07, 0.216, 0.02));
    }
  },
  post(kit, which) {
    const sides = kit.fine ? 18 : 7;
    kit.shape(
      turned(
        'barrel foot',
        [
          [0.36, 0],
          [0.36, 0.045],
          [0.3, 0.07],
        ],
        sides
      ),
      'iron',
      RUBBER,
      FOOT,
      WHOLE
    );
    const rings = [0.05, 0.28, 0.42, 0.56, 0.7, 0.84, 1];
    const girth = (y: number) => 0.292 - y * 0.05;
    for (let i = 0; i < rings.length - 1; i++) {
      const [y0, y1] = [rings[i], rings[i + 1]];
      const profile = [
        [girth(y0), y0],
        [girth(y0) + 0.012, y0 + 0.02],
        [girth(y1) + 0.012, y1 - 0.02],
        [girth(y1), y1],
      ] as const;
      kit.shape(turned(`barrel ${i}`, profile, sides), 'iron', i % 2 ? WHITE : SAFETY, FOOT, WHOLE);
    }
    kit.shape(
      turned(
        'barrel lid',
        [
          [0.242, 1],
          [0.2, 1.03],
          [0, 1.035],
        ],
        sides
      ),
      'iron',
      SAFETY,
      FOOT,
      WHOLE
    );
    if (which === 'wall') return;
    const flash = which === 'middle' ? 'offbeat' : 'beat';
    if (!kit.fine) {
      kit.slab('iron', RUBBER, [0, 1.09, 0], [0.13, 0.12, 0.08]);
      kit.ball(flash, AMBER, [0, 1.24, 0], [0.085, 0.085, 0.05]);
      return;
    }
    kit.shape(bevelled(0.17, 0.12, 0.1, 0.014), 'iron', 0xd9a320, [0, 1.095, 0], WHOLE);
    kit.shape(bevelled(0.05, 0.05, 0.07, 0.01), 'iron', RUBBER, [0, 1.17, 0], WHOLE);
    const face: Point = [Math.PI / 2, 0, 0];
    kit.shape(turned('works lamp', LAMP_CASE, 20), 'iron', RUBBER, [0, 1.275, 0], WHOLE, face);
    for (const side of [1, -1]) {
      const turn: Point = [(side * Math.PI) / 2, 0, 0];
      kit.shape(turned('works lens', LAMP_LENS, 20), flash, AMBER, [0, 1.275, side * 0.03], WHOLE, turn);
      kit.shape(turned('works bull', LAMP_BULL, 10), flash, lit(0xffd98a, 2.8), [0, 1.275, side * 0.05], WHOLE, turn);
      kit.shape(BULB, 'iron', 0x3a3f45, [side * 0.055, 1.12, 0.052], [0.009, 0.009, 0.005]);
    }
  },
  board: (kit) =>
    stand(kit, 0x2a2520, 0x6f757a, 0xb8a271, { batten: 0xb58a55, ink: SAFETY, words: ['STILL', 'NOT DONE'] }),
  notice: [[1, SAFETY]],
  extras(kit, side) {
    for (const [x, z] of [
      [1.35, 0.2],
      [2.9, 0.4],
    ])
      cone(kit, side * x, z);
  },
};

const WORLDS: Partial<Record<string, CordonStyle>> = {
  'harry-potter': LAMPLIGHTERS,
  barbie: VELVET,
  'hunger-games': CAPITOL,
  toronto: WORKS,
};

export const cordonStyle = (theme: string): CordonStyle => WORLDS[theme] ?? POLICE;
