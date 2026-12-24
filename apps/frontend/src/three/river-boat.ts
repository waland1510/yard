import * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { made, type Quad, RING } from './front-shapes';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import type { Guest } from './room-guests';
import { lit, type Point, StreetKit, tinted } from './street-kit';

type Rng = () => number;

const SCALE = new THREE.Matrix4().makeScale(0.25, 0.25, 0.25);
const KEEL = -1;
const DECK = 1.7;
const ROOF = 4.6;
const STERN = -15.4;

type Line = readonly [along: number, halfBeam: number, rail: number];
const LINES: readonly Line[] = [
  [STERN, 2.6, 1.7],
  [-9, 3, 1.7],
  [4, 3, 1.75],
  [8.5, 2.5, 2],
  [12.5, 1.4, 2.4],
  [15, 0.45, 2.8],
  [15.9, 0.03, 3],
];

const onHull = ([along, half, rail]: Line, share: number, side: number, out = 0): Point => [
  along - (1 - share) * Math.max(0, along - 8) * 0.3,
  KEEL + (rail - KEEL) * share,
  side * (half * (0.78 + 0.22 * share) + out),
];

function belt(low: number, high: number, out: number): THREE.BufferGeometry {
  const quads = LINES.slice(1).flatMap((ahead, i): Quad[] =>
    [1, -1].map((side) => {
      const [a, b] = side > 0 ? [LINES[i], ahead] : [ahead, LINES[i]];
      return [
        onHull(a, low, side, out),
        onHull(b, low, side, out),
        onHull(b, high, side, out),
        onHull(a, high, side, out),
      ];
    })
  );
  return made(quads, () => [0, 0]);
}

const SIDES = belt(0, 1, 0);
const BOOT_TOP = belt(0, 0.44, 0.03);
const STRAKE = belt(0.82, 0.93, 0.06);
const DECKING = made(
  [
    ...LINES.slice(1).map(
      (ahead, i): Quad => [onHull(LINES[i], 1, 1), onHull(ahead, 1, 1), onHull(ahead, 1, -1), onHull(LINES[i], 1, -1)]
    ),
    [onHull(LINES[0], 0, -1), onHull(LINES[0], 0, 1), onHull(LINES[0], 1, 1), onHull(LINES[0], 1, -1)],
  ],
  () => [0, 0]
);

const AMBER = 0xffc48a;
const ABOARD: readonly (Guest | undefined)[] = ['lookout', undefined, 'drinkers', undefined, 'reader'];
const COATS = [0x1d232c, 0x3a2a24, 0x46505c, 0x5b2f2b, 0x27343a, 0x6a6257];

function windows(kit: StreetKit, x: number, width: number, luck: Rng) {
  const [sill, height, panes] = [2.5, 1.55, Math.round(width / 1.5)];
  const guest = ABOARD[Math.floor(luck() * ABOARD.length)];
  if (kit.fine) {
    const room = [width + 0.3, 2.7, 5, sill - DECK] as const;
    const outlook = { kind: 'office', room, panes: [panes, 1], light: 2, warmth: 1, drapes: 0, guest } as const;
    kit.room(outlook, [x, sill, 0.01], [width, height], luck());
  } else {
    const glow = 0.62 + luck() * 0.3;
    kit.sheet(
      'glow',
      lit(AMBER, glow * 0.55),
      [x - width / 2, sill, 0.01],
      [width, 0, 0],
      [0, height, 0],
      lit(AMBER, glow)
    );
  }
  for (let i = 0; i <= panes; i++)
    kit.slab('solid', 0xb9b6ae, [x + (i / panes - 0.5) * width, sill + height / 2, 0.03], [0.16, height, 0.12]);
}

function passenger(kit: StreetKit, [x, y, z]: Point, luck: Rng) {
  const [tall, coat] = [1.55 + luck() * 0.25, COATS[Math.floor(luck() * COATS.length)]];
  kit.post('solid', tinted(coat, 0.7), [x, y, z], 0.17, tall * 0.5);
  kit.ball('solid', coat, [x, y + tall * 0.64, z], [0.25, tall * 0.24, 0.2]);
  kit.ball('solid', 0xa9826a, [x, y + tall * 0.93, z], [0.12, 0.15, 0.13]);
}

function saloon(kit: StreetKit, white: number, luck: Rng) {
  const [aft, fore, half] = [-11.5, 8, 2.55];
  const [middle, long] = [(aft + fore) / 2, fore - aft];
  kit.slab('solid', white, [middle, 2.1, 0], [long, 0.8, half * 2]);
  kit.slab('solid', white, [middle, 4.24, 0], [long, 0.38, half * 2]);
  kit.slab('solid', tinted(white, 1.05), [middle - 0.2, ROOF - 0.1, 0], [long + 1.2, 0.2, half * 2 + 0.5]);
  for (const side of [0, 1]) {
    const face = side ? -1 : 1;
    kit.at(0, 0, face * half, side * Math.PI, () => {
      for (const x of [-7.6, -1.3, 5]) windows(kit, face * (x - 0.35), 6.1, luck);
    });
    kit.at(side ? fore : aft, 0, 0, side ? Math.PI / 2 : -Math.PI / 2, () => windows(kit, 0, half * 2 - 0.2, luck));
  }
}

function wheelhouse(kit: StreetKit, white: number) {
  kit.slab('solid', white, [5.6, 4.95, 0], [4, 0.75, 3.8]);
  kit.slab('solid', 0x0b1016, [5.75, 5.85, 0], [3.7, 1.1, 3.6], [0, 0, 0.09]);
  for (const x of [3.95, 5.7, 7.5])
    for (const side of [-1, 1])
      kit.slab('solid', white, [x, 5.85, side * 1.82], [0.14, 1.15, 0.1], [0, 0, x > 7 ? 0.09 : 0]);
  kit.slab('solid', tinted(white, 1.05), [5.6, 6.5, 0], [4.7, 0.2, 4.2]);
  kit.post('solid', 0x2b3036, [6.2, 6.6, 0], 0.12, 0.55);
  kit.slab('solid', white, [6.2, 7.2, 0], [0.24, 0.18, 1.9]);
  kit.post('solid', white, [3.1, ROOF, 0], 0.1, 4.2);
  kit.slab('solid', white, [3.1, 7.7, 0], [0.12, 0.12, 1.7]);
  kit.ball('glow', lit(0xfff1da, 1.7), [3.1, 8.9, 0], [0.15, 0.17, 0.15]);
  kit.ball('glow', lit(0x35d98a, 1.3), [6.4, 5.1, 2], [0.14, 0.14, 0.14]);
  kit.ball('glow', lit(0xff4034, 1.3), [6.4, 5.1, -2], [0.14, 0.14, 0.14]);
}

function rail(kit: StreetKit, paint: number, posts: readonly Point[], height: number) {
  posts.forEach(([x, y, z], i) => {
    kit.rod('solid', paint, [x, y, z], [x, y + height, z], 0.05);
    const next = posts[i + 1];
    if (!next) return;
    for (const share of [0.5, 1])
      kit.rod('solid', paint, [x, y + height * share, z], [next[0], next[1] + height * share, next[2]], 0.055);
  });
}

function fittings(kit: StreetKit, white: number, luck: Rng) {
  for (const side of [-1, 1]) {
    rail(
      kit,
      white,
      Array.from({ length: 9 }, (_, i) => [-11.6 + i * 1.7, ROOF, side * 2.6] as const),
      1.1
    );
    rail(
      kit,
      white,
      LINES.slice(3).map((line) => onHull(line, 1, side)),
      0.9
    );
    for (const x of [-10, -2, 5]) kit.post('solid', 0x14171b, [x, 0.5, side * 3.12], 0.2, 1);
    kit.shape(RING, 'solid', 0xd8542e, [-12.4, 2.6, side * 2.62], [0.42, 0.42, 0.9]);
  }
  kit.rod('solid', white, [STERN + 0.3, DECK, 0], [STERN - 0.6, 5, 0], 0.06);
  kit.slab('solid', 0x8e1a22, [STERN - 1, 4.35, 0.06], [1.6, 0.9, 0.05], [0, 0.35, -0.1]);
  kit.slab('solid', 0x1a2550, [STERN - 0.6, 4.6, 0.02], [0.7, 0.46, 0.09], [0, 0.35, -0.1]);
  kit.ball('glow', lit(0xfff1da, 1.3), [STERN + 0.2, 2.2, 0], [0.13, 0.13, 0.13]);
  if (!kit.fine) return;
  for (let i = 0; i < 9; i++) passenger(kit, [-10.8 + i * 1.45 + luck(), ROOF, (luck() - 0.5) * 4], luck);
  for (let i = 0; i < 3; i++) passenger(kit, [-14.4 + i * 0.8, DECK, (luck() - 0.5) * 3.4], luck);
}

const LIVERY = {
  ferry: { hull: 0x16305c, white: 0xd9d6cc, seed: 38 },
  launch: { hull: 0x7c1a26, white: 0xd6c8a8, seed: 19 },
};

export function riverBoat(kind: keyof typeof LIVERY, quality: QualityTier): THREE.Group {
  const { hull, white, seed } = LIVERY[kind];
  const boat = new THREE.Group();
  const luck = makeRng(seed);
  const kit = new StreetKit(quality === 'high');
  kit.within(SCALE, () => {
    kit.shape(SIDES, 'solid', hull, [0, 0, 0], [1, 1, 1]);
    kit.shape(BOOT_TOP, 'solid', 0x2a1311, [0, 0, 0], [1, 1, 1]);
    kit.shape(STRAKE, 'solid', white, [0, 0, 0], [1, 1, 1]);
    kit.shape(DECKING, 'solid', 0x6d5a48, [0, 0, 0], [1, 1, 1]);
    saloon(kit, white, luck);
    wheelhouse(kit, white);
    fittings(kit, white, luck);
  });
  if (kit.fine) raiseFronts(kit, { recipe: { kind: 'stone', seed, wear: 0 }, shine: 1 }, boat);
  else
    for (const [layer, batch] of kit.layers) {
      const finish = layer === 'glow' ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
      boat.add(new THREE.Mesh(batch.geometry(), new finish({ vertexColors: true })));
    }
  return boat;
}
