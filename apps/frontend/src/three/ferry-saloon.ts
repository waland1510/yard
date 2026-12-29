import * as THREE from 'three';
import {
  AFT_DOOR,
  BRIDGE,
  BULKHEAD,
  CEILING,
  DEEP,
  doorway,
  FLOOR,
  flank,
  SALOON,
  SIDES,
  SILL,
  STAIRS,
  saloonPanes,
  WALL,
} from './ferry-plan';
import type { FerryPrint } from './ferry-prints';
import type { Grain } from './figure-sculpt';
import { lathe } from './kept-faces';
import { neighbour } from './neighbour';
import { rider } from './room-people';
import { ceilingLamp, METAL, type Paint, type Span, strip, WOOD } from './saloon-kit';
import { holdingAPaper, type StillLook, seated } from './still-figure';
import type { Spot, TubeKit } from './tube-light';
import { chunk, framed, look, walled } from './upholstery';
import { every } from './vehicle-shell';

export type Hang = (name: FerryPrint, at: Spot, turn?: Spot, size?: number) => void;

const HERE: Spot = [0, 0, 0];
const BACK = SALOON.spec.rear + DEEP;
export const CREAM: Paint = { colour: 0xe4dabd, gloss: 0.24 };
export const VARNISH = 0xa2632f;
export const BRASS = 0xd0a24a;
const DARK = 0x5a3118;
export const VARNISHED: Paint = { colour: VARNISH, ...WOOD };
export const STAINED: Paint = { colour: DARK, ...WOOD };
const NAVY: Paint = { colour: 0x2b4668, ground: 'cloth', gloss: 0.1 };
const PIPING = 0xd9c79a;
export const FRAME = { deep: DEEP, cheek: STAINED, bead: VARNISHED, thick: 0.02, sides: 4 };

const EAVES = [2, 2.6, CEILING + 0.02] as const;

export const BEAMS = [-2.39, -1.64, -0.9, -0.16, 0.56] as const;
export const LAMPS = { first: -1.27, gap: 1.48 };

export function planked(kit: TubeKit, side: number, x: number, [low, high]: Span, along: Span, pitch = 0.105) {
  const groove = 0.007;
  for (const y of every(low, high - pitch, pitch)) {
    const [from, to] = [y + groove, Math.min(high, y + pitch) - groove];
    const face = [
      [x, from],
      [x, to],
    ] as const;
    strip(kit, side, face, along, VARNISHED);
    strip(
      kit,
      side,
      [
        [x, to],
        [x + groove, to + groove],
      ],
      along,
      { colour: DARK, gloss: 0.2 }
    );
    strip(
      kit,
      side,
      [
        [x + groove, to + groove],
        [x, to + groove * 2],
      ],
      along,
      { colour: DARK, gloss: 0.2 }
    );
  }
}

function shell(kit: TubeKit, fine: boolean) {
  const [cream, sheen] = look(CREAM);
  const panes = saloonPanes(fine);
  const openings = saloonPanes(false);
  const holes = (face: string) => openings.filter((pane) => pane.face === face).map(({ outline }) => outline);
  for (const side of SIDES) {
    const face = flank(side);
    const wall = { across: [-2.55, -2.48, -2.39, BULKHEAD + 0.02], up: [SILL - 0.02, ...EAVES] };
    kit.shape(walled(SALOON, { face, ...wall, holes: holes(face), beyond: 0.9 }, DEEP), cream, HERE, sheen);
    planked(kit, side, WALL, [FLOOR, SILL], [BACK, BULKHEAD]);
    chunk(kit, fine, [0.07, 0.035, BULKHEAD - BACK], VARNISHED, [side * (WALL - 0.005), SILL, (BULKHEAD + BACK) / 2]);
    kit.box([0.012, 0.06, BULKHEAD - BACK], DARK, [side * (WALL - 0.006), FLOOR + 0.03, (BULKHEAD + BACK) / 2], WOOD);
    chunk(kit, fine, [0.05, 0.06, BULKHEAD - BACK], VARNISHED, [side * 1.065, CEILING - 0.02, (BULKHEAD + BACK) / 2]);
  }
  const aft = {
    face: 'rear',
    across: [-1.175, -1.12, -1.055, 1.055, 1.12, 1.175],
    up: [FLOOR - 0.02, 1, SILL - 0.02, ...EAVES],
  } as const;
  const open = [...holes('rear'), doorway(AFT_DOOR)];
  kit.shape(walled(SALOON, { ...aft, holes: open, beyond: 2.3 }, DEEP), cream, HERE, sheen);
  for (const { face, outline } of panes) framed(kit, SALOON, face, outline, FRAME);

  const long = BULKHEAD - BACK;
  const middle = (BULKHEAD + BACK) / 2;
  kit.box([WALL * 2, 0.012, long], 0x9d7a4c, [0, FLOOR - 0.006, middle], { ground: 'slats', gloss: 0.3 });
  kit.box([0.62, 0.008, 2.06], 0x7a2027, [0, FLOOR + 0.003, -1.06], { ground: 'cloth', gloss: 0.05 });
  for (const x of [-0.27, 0.27])
    kit.box([0.022, 0.009, 2.0], PIPING, [x, FLOOR + 0.0035, -1.06], { ground: 'cloth', gloss: 0.05 });

  const roof = { from: BACK + 0.03, to: BULKHEAD + 0.03 };
  kit.box([2.13, 0.012, roof.to - roof.from], CREAM.colour, [0, CEILING + 0.006, (roof.from + roof.to) / 2], {
    ground: 'slats',
    gloss: 0.18,
  });
  for (const z of BEAMS) chunk(kit, fine, [2.2, 0.085, 0.065], VARNISHED, [0, CEILING - 0.036, z], { edge: 0.012 });
  for (const i of [0, 1]) lantern(kit, LAMPS.first + i * LAMPS.gap);
  ventilator(kit, -0.6);
}

/** Must hide the cupola of `royalBarge` in vehicle-styles.ts, which comes through the ceiling. */
function ventilator(kit: TubeKit, z: number) {
  const rim = [
    [0.25, 0],
    [0.245, -0.03],
    [0.215, -0.07],
    [0.2, -0.066],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.shape(new THREE.LatheGeometry(rim, 16), BRASS, [0, CEILING, z], METAL);
  const grille = new THREE.CircleGeometry(0.202, 16).rotateX(Math.PI / 2);
  kit.shape(grille, 0x6d6350, [0, CEILING - 0.066, z], { ground: 'slats', gloss: 0.3 });
}

function lantern(kit: TubeKit, z: number) {
  ceilingLamp(kit, [0, CEILING - 0.045, z], 0.085, BRASS, 0xffe2b0, 1.7);
  kit.shape(new THREE.CylinderGeometry(0.055, 0.11, 0.05, 12, 1, true), BRASS, [0, CEILING - 0.022, z], METAL);
}

function companionway(kit: TubeKit, fine: boolean) {
  const { from, to, low, high } = AFT_DOOR;
  const [middle, wide] = [(from + to) / 2, to - from];
  const step = (y: number, z0: number, z1: number) => {
    kit.box([wide + 0.14, y - FLOOR, z1 - z0], VARNISH, [middle, (y + FLOOR) / 2, (z0 + z1) / 2], WOOD);
    kit.box([wide + 0.1, 0.006, z1 - z0 - 0.05], 0x3c3a36, [middle, y + 0.003, (z0 + z1) / 2], {
      ground: 'tread',
      gloss: 0.3,
    });
    kit.box([wide + 0.15, 0.026, 0.02], BRASS, [middle, y - 0.008, z1], METAL);
  };
  step(low, BACK - 0.06, BACK + 0.05);
  step((low + FLOOR) / 2, BACK + 0.05, BACK + 0.32);
  for (const x of [from - 0.03, to + 0.03])
    chunk(kit, fine, [0.07, high - low + 0.06, 0.09], VARNISHED, [x, (high + low) / 2 + 0.03, BACK - 0.02]);
  chunk(kit, fine, [wide + 0.2, 0.08, 0.09], VARNISHED, [middle, high + 0.04, BACK - 0.02]);

  const leaf: Spot = [0.71, 1.77, BACK + 0.03];
  const face = leaf[2] + 0.016;
  chunk(kit, fine, [0.61, 1.62, 0.032], VARNISHED, leaf, { edge: 0.008 });
  for (const y of [1.02, 1.62, 2.52]) kit.box([0.57, 0.07, 0.012], DARK, [leaf[0], y, face], WOOD);
  for (const x of [-0.27, 0.27]) kit.box([0.06, 1.56, 0.012], DARK, [leaf[0] + x, leaf[1], face], WOOD);
  const eye: Spot = [leaf[0], 2.14, face + 0.004];
  kit.shape(new THREE.TorusGeometry(0.155, 0.02, 4, fine ? 18 : 12), BRASS, eye, METAL);
  kit.shape(new THREE.CircleGeometry(0.15, 18), 0x182233, eye, { gloss: 0.95 });
  for (const y of [1.2, 2.3]) kit.box([0.05, 0.1, 0.03], BRASS, [0.41, y, face], METAL);
  kit.pipe(
    [
      [0.99, 1.86, face],
      [0.99, 1.86, face + 0.05],
      [0.9, 1.87, face + 0.055],
    ],
    0.009,
    BRASS,
    METAL,
    5,
    2
  );

  const chest: Spot = [-0.72, FLOOR + 0.24, BACK + 0.15];
  chunk(kit, fine, [0.72, 0.46, 0.27], { colour: 0xe9e2cd, gloss: 0.3 }, chest, { edge: 0.012 });
  chunk(kit, fine, [0.75, 0.035, 0.3], VARNISHED, [chest[0], FLOOR + 0.485, chest[2]], { edge: 0.012 });
  for (const x of [-0.26, 0.26])
    kit.box([0.03, 0.07, 0.012], BRASS, [chest[0] + x, FLOOR + 0.45, chest[2] + 0.143], METAL);

  if (!fine) return;
  const hoop: Spot = [-0.72, 1.31, BACK + 0.05];
  const belt = (tube: number, along: number, arc?: number) => new THREE.TorusGeometry(0.17, tube, 5, along, arc);
  kit.shape(belt(0.045, 16), 0xe0581c, hoop, { gloss: 0.3 });
  for (let i = 0; i < 4; i++)
    kit.shape(belt(0.0475, 2, 0.34).rotateZ((i / 4) * Math.PI * 2 + 0.6), 0xefe9d8, hoop, { gloss: 0.3 });
  umbrellas(kit, [0.76, FLOOR, BACK + 0.17]);
}

function umbrellas(kit: TubeKit, [x, y, z]: Spot) {
  kit.shape(new THREE.CylinderGeometry(0.1, 0.085, 0.4, 14, 1, true), BRASS, [x, y + 0.2, z], METAL);
  kit.shape(new THREE.TorusGeometry(0.1, 0.008, 4, 14).rotateX(Math.PI / 2), BRASS, [x, y + 0.4, z], METAL);
  for (const [dx, dz, lean, colour, hook] of [
    [0.04, 0.02, 0.16, 0x1c1c22, 0x8a5426],
    [-0.04, 0.03, -0.12, 0x7a2027, 0xd8c48c],
    [0.0, -0.04, 0.05, 0x2c4a3a, 0x3a2114],
  ]) {
    const top: Spot = [x + dx + lean * 0.62, y + 0.68, z + dz];
    kit.pipe([[x + dx * 0.4, y + 0.04, z + dz * 0.4], top], 0.019, colour, { ground: 'cloth', gloss: 0.1 }, 7);
    kit.pipe(
      [
        top,
        [top[0] + lean * 0.1, top[1] + 0.1, top[2]],
        [top[0] + lean * 0.1 + 0.03, top[1] + 0.14, top[2]],
        [top[0] + lean * 0.1 + 0.07, top[1] + 0.12, top[2]],
      ],
      0.01,
      hook,
      WOOD,
      5,
      2
    );
  }
}

export const BENCH = { front: 0.66, middle: 0.9, from: -2.0, to: -0.13, high: 0.42 };
export const RIDERS = [
  { side: 1, z: -1.68, who: 1 },
  { side: 1, z: -0.44, who: 3 },
  { side: -1, z: -1.66, who: 4 },
] as const;

function sleeper(kit: TubeKit, [x, y, z]: Spot) {
  const wool = { ground: 'cloth', gloss: 0.04 } as const;
  const under = [
    [0, 0],
    [0.09, 0.02],
    [0.13, 0.16],
    [0.125, 0.6],
    [0.16, 0.8],
    [0.21, 1.12],
    [0.185, 1.3],
    [0.075, 1.4],
    [0, 1.42],
  ] as const;
  const blanket = lathe(under, 10)
    .rotateX(-Math.PI / 2)
    .scale(0.95, 1.05, 1);
  kit.shape(blanket, 0xa8503a, [x, y + 0.02, z + 1.52], wool);
  for (const side of [-1, 1]) {
    const boot: Spot = [x + side * 0.058, y + 0.105, z + 1.56];
    kit.box([0.085, 0.21, 0.07], 0x7a4a26, boot, { gloss: 0.4 }, [0.2, 0, side * -0.3]);
    kit.box([0.075, 0.2, 0.012], 0xd9c08c, [boot[0], boot[1] - 0.006, boot[2] + 0.041], {}, [0.2, 0, side * -0.3]);
  }
  kit.shape(new THREE.SphereGeometry(0.085, 10, 7), 0xd9a27e, [x, y + 0.11, z + 0.03], wool, HERE, [0.92, 1, 1.2]);
  const hat = [
    [0.15, 0],
    [0.15, 0.012],
    [0.095, 0.014],
    [0.09, 0.075],
    [0.05, 0.1],
    [0, 0.104],
  ] as const;
  kit.shape(lathe(hat, 12), 0x2d2a2a, [x + 0.01, y + 0.165, z + 0.02], wool, [0.22, 0, 0.1]);
}

function benches(kit: TubeKit, fine: boolean) {
  const { front, from, to, high } = BENCH;
  const [long, middle, deep] = [to - from, (from + to) / 2, WALL - front];
  const [navy, weave] = look(NAVY);
  const wood = (size: Spot, at: Spot, edge?: number) => chunk(kit, fine, size, VARNISHED, at, { edge });
  for (const side of SIDES) {
    const x = (away: number) => side * away;
    wood([deep, 0.04, long], [x(WALL - deep / 2), FLOOR + high - 0.12, middle], 0.012);
    wood([0.03, 0.075, long], [x(front + 0.012), FLOOR + high - 0.14, middle]);
    if (side > 0) {
      kit.box([0.02, high - 0.14, long], VARNISH, [x(front + 0.05), FLOOR + (high - 0.14) / 2, middle], WOOD);
      if (fine)
        for (const z of every(from + 0.16, to - 0.16, 0.31))
          kit.box([0.012, high - 0.2, 0.22], DARK, [x(front + 0.043), FLOOR + (high - 0.12) / 2, z], WOOD);
    }
    for (const z of [from, middle, to]) {
      if (side > 0 && z === middle) continue;
      const end = z === middle ? 0.035 : 0.045;
      wood([deep - 0.06, high - 0.14, end], [x(WALL - deep / 2 + 0.02), FLOOR + (high - 0.14) / 2, z]);
      if (z !== middle) wood([deep, 0.05, end], [x(WALL - deep / 2), FLOOR + high + 0.17, z], 0.015);
    }
    const pads = 3;
    for (let i = 0; i < pads; i++) {
      const wide = long / pads - 0.02;
      const z = from + ((i + 0.5) / pads) * long;
      const seat: Spot = [x(WALL - deep / 2 - 0.004), FLOOR + high - 0.05, z];
      kit.block([deep - 0.02, 0.1, wide], navy, seat, weave, undefined, 0.04);
      kit.block([0.08, 0.4, wide], navy, [x(WALL - 0.05), FLOOR + high + 0.24, z], weave, [0, 0, side * -0.1], 0.036);
      if (!fine) continue;
      for (const [dx, dy] of [
        [WALL - 0.094, 0.31],
        [WALL - 0.104, 0.16],
      ])
        for (const dz of [-0.17, 0.17])
          kit.shape(new THREE.TetrahedronGeometry(0.014), PIPING, [x(dx), FLOOR + high + dy, z + dz], { gloss: 0.3 });
    }
  }
  for (const { side, z, who } of RIDERS) {
    if (z === READING[2]) continue;
    rider(kit, who, high, [side * (WALL - 0.2), FLOOR, z], (-side * Math.PI) / 2, undefined, fine ? 'near' : 'far');
  }
  reader(kit, fine ? 'near' : 'far');
  if (!fine) return;
  sleeper(kit, [-0.89, FLOOR, from + 0.13]);
}

const READER: StillLook = {
  skin: 0xcf9a78,
  hair: 0x2a211c,
  hairstyle: 'crop',
  cut: 'coat',
  coat: 0x51402f,
  legs: 0x2b2826,
  shoes: 0x17120f,
  shirt: 0xe9e2d2,
  hat: { kind: 'bowler', colour: 0x1b1a1c },
};
const READING: Spot = [-WALL + 0.2, FLOOR, RIDERS[2].z];
const PAPER = { wide: 0.47, tall: 0.33, high: BENCH.high + 0.72, out: 0.37, lean: 0.1 };

function reader(kit: TubeKit, grain: Grain) {
  const { wide, tall, high, out, lean } = PAPER;
  const pose = holdingAPaper(seated(BENCH.high, { nod: -0.05 }), PAPER);
  const place = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(...READING);
  for (const part of neighbour(READER, pose, grain))
    kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });
  const sheet = new THREE.BoxGeometry(wide, tall, 0.004).rotateX(lean).translate(0, high, out).applyMatrix4(place);
  kit.shape(sheet, 0xcfc6ae, [0, 0, 0], { gloss: 0.05 });
}

const COUNTER = { from: -0.02, to: WALL, front: 0.14, high: 1.51 };

function urn(kit: TubeKit, [x, y, z]: Spot, fine: boolean) {
  const profile = [
    [0.105, 0],
    [0.105, 0.02],
    [0.07, 0.045],
    [0.115, 0.085],
    [0.128, 0.2],
    [0.122, 0.31],
    [0.1, 0.345],
    [0.045, 0.385],
    [0.016, 0.4],
    [0.026, 0.42],
    [0, 0.44],
  ] as const;
  kit.shape(lathe(profile, fine ? 14 : 8), 0xb9683a, [x, y, z], METAL);
  for (const lift of [0.115, 0.3])
    kit.shape(
      new THREE.TorusGeometry(0.124, 0.007, 3, fine ? 14 : 8).rotateX(Math.PI / 2),
      BRASS,
      [x, y + lift, z],
      METAL
    );
  kit.pipe(
    [
      [x, y + 0.115, z - 0.115],
      [x, y + 0.115, z - 0.175],
      [x, y + 0.085, z - 0.185],
    ],
    0.011,
    BRASS,
    METAL,
    5,
    2
  );
  kit.box([0.05, 0.008, 0.012], DARK, [x, y + 0.137, z - 0.155], WOOD);
  if (!fine) return;
  kit.glow(new THREE.PlaneGeometry(0.012, 0.13), 0xffb45a, 0.8, [x + 0.05, y + 0.21, z - 0.122], [0, Math.PI, 0]);
  for (const side of [-1, 1])
    kit.pipe(
      [
        [x + side * 0.122, y + 0.27, z],
        [x + side * 0.165, y + 0.25, z],
        [x + side * 0.165, y + 0.19, z],
        [x + side * 0.124, y + 0.17, z],
      ],
      0.008,
      DARK,
      WOOD,
      4,
      2
    );
}

function cup(kit: TubeKit, [x, y, z]: Spot, colour: number, full: boolean) {
  const china = { gloss: 0.6 };
  kit.shape(new THREE.CylinderGeometry(0.036, 0.025, 0.055, 11, 1, true), colour, [x, y + 0.034, z], china);
  kit.shape(
    new THREE.TorusGeometry(0.016, 0.0045, 3, 5).rotateY(0.6),
    colour,
    [x + 0.034, y + 0.036, z - 0.022],
    china
  );
  if (!full) return;
  kit.shape(new THREE.CylinderGeometry(0.056, 0.036, 0.008, 12), 0xefe9d8, [x, y + 0.004, z], china);
  kit.shape(new THREE.CircleGeometry(0.034, 11).rotateX(-Math.PI / 2), 0x5d3216, [x, y + 0.057, z], { gloss: 0.8 });
}

function tea(kit: TubeKit, fine: boolean) {
  const { from, to, front, high } = COUNTER;
  const [middle, wide, deep] = [(from + to) / 2, to - from, BULKHEAD - front];
  const behind = (BULKHEAD + front) / 2;
  kit.box([wide, high - FLOOR - 0.02, deep], VARNISH, [middle, (high + FLOOR) / 2, behind], WOOD);
  chunk(kit, fine, [wide + 0.05, 0.04, deep + 0.06], STAINED, [middle - 0.01, high, behind - 0.03], { edge: 0.016 });
  kit.box([wide, 0.07, 0.014], DARK, [middle, FLOOR + 0.035, front - 0.006], WOOD);
  for (let i = 0; i < 3; i++) {
    const x = from + ((i + 0.5) / 3) * wide;
    const door: Spot = [wide / 3 - 0.07, high - FLOOR - 0.24, 0.02];
    chunk(kit, fine, door, VARNISHED, [x, (high + FLOOR) / 2 + 0.02, front - 0.006], { edge: 0.009 });
    if (fine) kit.shape(new THREE.SphereGeometry(0.014, 7, 4), BRASS, [x + 0.1, FLOOR + 0.5, front - 0.026], METAL);
  }
  const top = high + 0.02;
  urn(kit, [0.48, top, 0.42], fine);
  chunk(kit, fine, [0.2, 0.12, 0.13], { colour: 0x7a4a24, ...WOOD }, [0.14, top + 0.06, 0.29]);
  kit.box([0.055, 0.006, 0.01], 0x15110c, [0.14, top + 0.121, 0.29]);
  if (!fine) return;
  cup(kit, [0.48, top, 0.235], 0xe9e2d0, true);
  cup(kit, [0.68, top, 0.24], 0x35506e, true);
  for (let i = 0; i < 4; i++) cup(kit, [0.98, top + i * 0.034, 0.27], i % 2 ? 0x35506e : 0xe9e2d0, false);
  kit.shape(new THREE.CylinderGeometry(0.13, 0.1, 0.014, 14), 0xe6dfcc, [0.82, top + 0.007, 0.43], { gloss: 0.6 });
  for (let i = 0; i < 6; i++) {
    const turn = (i / 5) * Math.PI * 2;
    const [r, up] = i < 5 ? [0.068, 0.034] : [0, 0.07];
    kit.shape(
      new THREE.SphereGeometry(0.041, 7, 4).scale(1, 0.72, 1),
      [0xb8743a, 0xa9642c, 0xc08347][i % 3],
      [0.82 + Math.cos(turn) * r, top + up, 0.43 + Math.sin(turn) * r],
      { gloss: 0.32 }
    );
  }
}

function stairs(kit: TubeKit, fine: boolean) {
  const { from, to, foot, rise } = STAIRS;
  const [middle, wide, deep] = [(from + to) / 2, to - from, (BULKHEAD - foot) / 2];
  for (const i of [0, 1]) {
    const [y, z] = [FLOOR + rise * (i + 1), foot + deep * i];
    kit.box([wide, rise * (i + 1), deep], VARNISH, [middle, FLOOR + (rise * (i + 1)) / 2, z + deep / 2], WOOD);
    kit.box([wide - 0.06, 0.006, deep - 0.05], 0x3c3a36, [middle, y + 0.002, z + deep / 2], {
      ground: 'tread',
      gloss: 0.3,
    });
    kit.box([wide, 0.026, 0.022], BRASS, [middle, y - 0.01, z], METAL);
  }
  kit.box([wide, rise, 0.02], VARNISH, [middle, BRIDGE - rise / 2, BULKHEAD], WOOD);

  const [shelf, nook, across] = [SILL + 0.01, (BULKHEAD + foot) / 2, (from - WALL) / 2];
  kit.box([WALL + from, shelf - FLOOR, BULKHEAD - foot], VARNISH, [across, (shelf + FLOOR) / 2, nook], WOOD);
  const door: Spot = [0.18, shelf - FLOOR - 0.2, 0.018];
  chunk(kit, fine, door, VARNISHED, [across, (shelf + FLOOR) / 2, foot - 0.005], { edge: 0.008 });
  chunk(kit, fine, [WALL + from + 0.03, 0.035, BULKHEAD - foot + 0.03], STAINED, [across, shelf, nook]);

  for (const x of [from - 0.02, to + 0.02])
    chunk(kit, fine, [0.075, CEILING - FLOOR, 0.075], VARNISHED, [x, (CEILING + FLOOR) / 2, BULKHEAD]);
  chunk(kit, fine, [wide + 0.1, 0.09, 0.09], VARNISHED, [middle, CEILING - 0.035, BULKHEAD]);

  const [low, high] = [SILL + 0.04, SILL + 0.62];
  chunk(kit, fine, [0.06, low - FLOOR + 0.06, 0.06], VARNISHED, [to + 0.02, (low + FLOOR) / 2 + 0.03, foot - 0.03]);
  kit.shape(new THREE.SphereGeometry(0.042, 10, 6), BRASS, [to + 0.02, low + 0.1, foot - 0.03], METAL);
  for (const x of [from + 0.03, to - 0.035])
    kit.pipe(
      [
        [x, low, foot - 0.03],
        [x, low + 0.07, foot + 0.03],
        [x, high - 0.06, BULKHEAD - 0.1],
        [x, high, BULKHEAD - 0.02],
      ],
      0.016,
      BRASS,
      METAL,
      6,
      3
    );
  if (!fine) return;
  const lamp: Spot = [-0.95, shelf + 0.02, 0.4];
  const [red, sheen] = [0x9c2a22, { gloss: 0.5 }];
  kit.shape(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 12), red, [lamp[0], lamp[1] + 0.025, lamp[2]], sheen);
  kit.glow(new THREE.CylinderGeometry(0.042, 0.048, 0.11, 10, 1, true), 0xffb765, 1.15, [
    lamp[0],
    lamp[1] + 0.105,
    lamp[2],
  ]);
  kit.shape(new THREE.CylinderGeometry(0.03, 0.062, 0.05, 12), red, [lamp[0], lamp[1] + 0.185, lamp[2]], sheen);
  const handle = new THREE.TorusGeometry(0.062, 0.005, 3, 10, Math.PI);
  kit.shape(handle, 0x3a3a3a, [lamp[0], lamp[1] + 0.19, lamp[2]], METAL);
}

function bulkhead(kit: TubeKit) {
  const [from, to] = [STAIRS.to + 0.02, WALL + 0.02];
  const [cream, sheen] = look(CREAM);
  kit.box(
    [to - from, CEILING - SILL + 0.02, 0.02],
    cream,
    [(from + to) / 2, (CEILING + SILL) / 2, BULKHEAD + 0.008],
    sheen
  );
  kit.box(
    [WALL + STAIRS.from, CEILING - SILL, 0.02],
    cream,
    [(STAIRS.from - WALL) / 2, (CEILING + SILL) / 2, BULKHEAD + 0.008],
    sheen
  );
}

export function saloon(kit: TubeKit, fine: boolean) {
  shell(kit, fine);
  companionway(kit, fine);
  benches(kit, fine);
  bulkhead(kit);
  tea(kit, fine);
  stairs(kit, fine);
}

export function saloonPrints(hang: Hang) {
  const aftwards: Spot = [0, Math.PI, 0];
  const wall = BULKHEAD - 0.004;
  hang('river', [0.31, 2.19, wall], aftwards, 0.95);
  hang('teas', [0.86, 2.16, wall], aftwards);
  hang('honesty', [0.14, COUNTER.high + 0.075, 0.224], aftwards);
  hang('helm', [(STAIRS.from + STAIRS.to) / 2, CEILING - 0.036, BULKHEAD - 0.047], aftwards);
  hang('wanted', [0.71, 1.33, BACK + 0.053]);
  hang('jackets', [-0.72, FLOOR + 0.25, BACK + 0.288]);
  hang('overboard', [-0.965, 2.13, wall], aftwards, 0.84);
  for (const [name, side] of [
    ['rock', 1],
    ['swim', -1],
  ] as const)
    hang(name, [side * 1.058, 2.5, -1.27], [0, (-side * Math.PI) / 2, 0]);
  const { high, out, lean } = PAPER;
  const [x, y, z] = READING;
  const facing = new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(lean));
  const tilt = new THREE.Euler().setFromRotationMatrix(facing);
  hang('paper', [x + out + 0.0025, y + high, z], [tilt.x, tilt.y, tilt.z]);
}
