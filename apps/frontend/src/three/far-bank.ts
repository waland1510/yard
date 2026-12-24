import * as THREE from 'three';
import { carvedFront } from './carved-front';
import type { Grove } from './foliage';
import { flatUv, made, type Quad } from './front-shapes';
import { pickFloat, pickFrom } from './rng';
import { BULB, type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { BANK_DEPTH, QUAY } from './thames';

type Rng = () => number;

const GRANITE = 0x8d877e;
const PORTLAND = 0xc2b7a2;
const DRESSED = 0xd0c6b3;
const SASH = 0xd8d4c8;
const ROOF_TILE = 0x6a3f35;
const LEAD = 0x4b5058;
const IRON = 0x1a1d24;
export const TERRACE = 1.24;
const BESIDE_HALL = -17;

const PYRAMID = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const CUPOLA = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);

function hipped(kit: StreetKit, tone: Shade, w: number, d: number, y: number, rise: number) {
  const [l, r] = [-w / 2, w / 2];
  const [left, right]: Point[] = [l + d * 0.3, r - d * 0.3].map((x) => [x, rise, -d / 2]);
  const slopes: Quad[] = [
    [[l, 0, 0], [r, 0, 0], right, left],
    [[r, 0, 0], [r, 0, -d], right, right],
    [[l, 0, -d], [l, 0, 0], left, left],
  ];
  kit.shape(made(slopes, flatUv), 'solid', tone, [0, y, 0], [1, 1, 1]);
}

function crescentHall(kit: StreetKit, rng: Rng) {
  const storey = (height: number, head: 'keystone' | 'hood' | 'lintel', kind: 'office' | 'home' = 'office') => ({
    height,
    opening: { width: 0.95, height: height * 0.62, sill: height * 0.2, panes: [2, 3] as const, head, kind },
  });
  const front = (width: number, columns: number) =>
    carvedFront(
      kit,
      {
        width,
        storeys: [
          { ...storey(3.1, 'keystone'), columns },
          { ...storey(3, 'hood'), columns, course: true },
          { ...storey(2.7, 'lintel'), columns },
          { ...storey(2.3, 'lintel', 'home'), columns, course: true },
        ],
        wall: tinted(PORTLAND, 0.86),
        wallTop: PORTLAND,
        trim: DRESSED,
        frame: SASH,
        reveal: 0.2,
        home: 0.34,
        drapes: 0.2,
        cornice: 'plain',
        near: false,
      },
      rng
    );
  const eaves = 11.1;
  for (const side of [-1, 1]) {
    kit.at(side * 7.7, 0, 0, 0, () => {
      front(6.8, 5);
      hipped(kit, ROOF_TILE, 7, 6, eaves, 3.6);
      for (const x of [-1.7, 0, 1.7]) {
        kit.box('solid', DRESSED, [x, eaves + 0.5, -0.7], [1.1, 1.2, 1.2]);
        kit.room(
          { kind: 'home', room: [2, 2.4, 3, 0.5], panes: [2, 2], light: rng() < 0.3 ? 1 : 0, warmth: 0.9, drapes: 0.3 },
          [x, eaves + 0.7, -0.08],
          [0.66, 0.8],
          rng()
        );
        kit.shape(PYRAMID, 'solid', LEAD, [x, eaves + 1.7, -0.7], [1.4, 0.6, 1.4]);
      }
      for (const x of [-1.1, 1.1]) {
        kit.box('solid', tinted(PORTLAND, 0.8), [x, eaves + 1.4, -3], [1.1, 3.4, 0.8]);
        for (const dx of [-0.3, 0, 0.3]) kit.post('solid', 0x8a4a34, [x + dx, eaves + 4.8, -3], 0.09, 0.35);
      }
    });
    kit.at(side * 4.3, 0, -2, side * -1.57, () => front(4, 2));
  }
  const facets = 5;
  for (let i = 0; i < facets; i++) {
    const angle = ((i - (facets - 1) / 2) / facets) * 1.5;
    kit.at(Math.sin(angle) * 5.6, 0, -4.2 - Math.cos(angle) * 1.4 + 1.4, -angle * 0.8, () => front(1.95, 1));
  }
  kit.box('solid', tinted(PORTLAND, 0.86), [0, 0, -5], [10, eaves, 0.8]);
  kit.box('solid', tinted(DRESSED, 0.9), [0, 0, -1.9], [8.3, 2.9, 3]);
  for (let i = 0; i < 9; i++) {
    const angle = ((i - 4) / 9) * 1.72;
    const [x, z] = [Math.sin(angle) * 5.1, -2.9 + (1 - Math.cos(angle)) * 1.6];
    kit.box('solid', DRESSED, [x, 2.9, z], [0.62, 0.2, 0.62]);
    kit.post('solid', tinted(DRESSED, 1.02), [x, 3.1, z], 0.23, 5.3);
    kit.box('solid', DRESSED, [x, 8.4, z], [0.62, 0.3, 0.62]);
  }
  kit.box('solid', DRESSED, [0, 8.7, -2.4], [8.5, 0.9, 1.5]);
  kit.slab('solid', DRESSED, [0, eaves - 0.05, -3.6], [8.6, 0.4, 1.2]);
  kit.sheet('solid', ROOF_TILE, [-7.7, eaves + 0.1, -3.1], [15.4, 0, 0], [0, 4, -3.5]);
  kit.box('solid', DRESSED, [0, eaves + 2.6, -6.6], [1.6, 2.6, 1.6]);
  kit.shape(CUPOLA, 'solid', LEAD, [0, eaves + 5.2, -6.6], [0.8, 0.9, 0.8]);
  kit.post('solid', LEAD, [0, eaves + 6, -6.6], 0.06, 1.6);
}

type Roof = 'flat' | 'chateau' | 'dome' | 'stepped';

interface Block {
  w: number;
  h: number;
  tone: number;
  roof: Roof;
  lit: number;
}

function distantBlock(kit: StreetKit, { w, h, tone, roof, lit }: Block, rng: Rng) {
  const deep = 4;
  kit.box('solid', tinted(tone, 0.82), [0, 0, -deep / 2], [w, h, deep], tone);
  kit.box('solid', tinted(tone, 1.12), [0, h - 0.32, -deep / 2 + 0.12], [w + 0.24, 0.24, deep]);
  const columns = Math.max(2, Math.round(w / 1.15));
  const rows = Math.max(1, Math.floor((h - 1.1) / 1.5));
  for (let row = 0; row < rows; row++) {
    if (row === 1) kit.box('solid', tinted(tone, 1.08), [0, 0.62 + row * 1.5 - 0.22, 0.04], [w, 0.1, 0.1]);
    for (let column = 0; column < columns; column++) {
      const x = ((column + 0.5) / columns - 0.5) * w;
      const y = 0.62 + row * 1.5;
      const outlook = { kind: 'office', room: [1.2, 1.5, 2.6, 0.3], panes: [2, 2], warmth: 0.9, drapes: 0 } as const;
      kit.room({ ...outlook, light: rng() < lit ? 1 : 0 }, [x, y, 0.02], [0.56, 0.86], rng());
    }
  }
  if (roof === 'chateau') {
    hipped(kit, LEAD, w, deep, h, 2.4);
    for (const side of [-1, 1]) {
      kit.post('solid', tone, [side * (w / 2 - 0.4), h - 1.6, -0.3], 0.62, 2.5);
      kit.shape(PYRAMID, 'solid', tinted(LEAD, 0.85), [side * (w / 2 - 0.4), h + 0.9, -0.3], [1.7, 2.9, 1.7]);
    }
  } else if (roof === 'dome') {
    kit.post('solid', tone, [0, h, -2], w * 0.26, 1.7);
    kit.shape(CUPOLA, 'solid', LEAD, [0, h + 1.7, -2], [w * 0.28, w * 0.34, w * 0.28]);
    kit.post('solid', tone, [0, h + 1.7 + w * 0.33, -2], 0.22, 1.3);
  } else if (roof === 'stepped') {
    kit.box('solid', tone, [w * 0.08, h, -2], [w * 0.62, 1.5, 2.6]);
    kit.post('solid', IRON, [w * 0.2, h + 1.5, -2], 0.04, 1.7);
  } else {
    kit.box('solid', tinted(tone, 0.8), [w * 0.2, h, -2.2], [w * 0.3, 0.7, 1.5]);
    if (rng() < 0.4) kit.post('solid', IRON, [-w * 0.25, h, -2.2], 0.035, 1.9);
  }
}

function rooftops(kit: StreetKit, rng: Rng) {
  const rows = [
    {
      depth: 57,
      from: BESIDE_HALL,
      to: 42,
      height: [5.4, 8.6],
      tones: [0x8f8371, 0x9a8a76, 0x7d6b60],
      roofs: ['chateau', 'flat', 'chateau', 'dome'],
      lit: 0.3,
    },
    {
      depth: 68,
      from: -52,
      to: 52,
      height: [6.5, 10.5],
      tones: [0x7a7480, 0x88796f, 0x6c6a78],
      roofs: ['flat', 'stepped', 'chateau'],
      lit: 0.34,
    },
    {
      depth: 80,
      from: -62,
      to: 62,
      height: [8, 15.5],
      tones: [0x5f6076, 0x6a647a, 0x595f78],
      roofs: ['stepped', 'flat', 'stepped'],
      lit: 0.42,
    },
  ] as const;
  for (const { depth, from, to, height, tones, roofs, lit } of rows) {
    for (let x: number = from; x < to; ) {
      const w = pickFloat(rng, 4.2, 8.4);
      const h = pickFloat(rng, height[0], height[1]);
      const block = { w, h, tone: pickFrom<number>(rng, tones), roof: pickFrom<Roof>(rng, roofs), lit };
      kit.at(x + w / 2, TERRACE, -depth, 0, () => distantBlock(kit, block, rng));
      x += w + pickFloat(rng, 0.1, 0.7);
    }
  }
}

function embankment(kit: StreetKit, grove: Grove, rng: Rng) {
  const [near, far] = [BANK_DEPTH - QUAY, BANK_DEPTH - QUAY + 42];
  kit.ground('solid', 0x4a4642, [
    [-near, TERRACE - 0.02, -BANK_DEPTH],
    [near, TERRACE - 0.02, -BANK_DEPTH],
    [far, TERRACE - 0.02, -BANK_DEPTH - 42],
    [-far, TERRACE - 0.02, -BANK_DEPTH - 42],
  ]);
  for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 2.42;
    for (let row = 0; row < 2; row++) {
      const tone = tinted(GRANITE, 0.62 + rng() * 0.2 + row * 0.12);
      kit.box('solid', tone, [x + row * 0.6, row * 0.58, -BANK_DEPTH - 0.2], [2.38, 0.55, 0.44]);
    }
  }
  kit.box('solid', tinted(GRANITE, 1.1), [0, TERRACE - 0.08, -BANK_DEPTH - 0.22], [62.9, 0.14, 0.64]);
  kit.box('solid', tinted(GRANITE, 0.9), [0, TERRACE + 0.06, -BANK_DEPTH - 0.3], [62.9, 0.62, 0.3]);
  for (let i = -10; i <= 10; i++) {
    const x = i * 3;
    kit.box('solid', GRANITE, [x, 0, -BANK_DEPTH + 0.02], [0.5, TERRACE + 0.86, 0.5]);
    kit.post('iron', IRON, [x, TERRACE + 0.86, -BANK_DEPTH - 0.1], 0.045, 1.05);
    const globe = i % 3 === 0 ? tinted(0xbfe0ff, 1.15) : tinted(0xffc67c, 1.35);
    kit.ball('glow', globe, [x, TERRACE + 2.04, -BANK_DEPTH - 0.1], [0.15, 0.17, 0.15]);
    if (i === 10) continue;
    for (let j = 1; j < 9; j++) {
      const u = j / 9;
      const y = TERRACE + 1.84 - 0.42 * Math.sin(Math.PI * u);
      kit.shape(BULB, 'glow', tinted(0xffd9a0, 1.2), [x + u * 3, y, -BANK_DEPTH - 0.12], [0.034, 0.034, 0.034]);
    }
    if (Math.abs(i) > 1 && i % 3 !== 1) {
      const green = pickFrom(rng, [0x4d5a34, 0x5c6638, 0x46522f]);
      grove.tree(
        'plane',
        [x + pickFloat(rng, -0.5, 0.5), TERRACE, -BANK_DEPTH - 3.4],
        pickFloat(rng, 5.6, 7.6),
        green,
        0.4
      );
    }
  }
}

function pier(kit: StreetKit) {
  kit.box('iron', IRON, [-1.45, TERRACE, -44.9], [13.4, 0.34, 3.4], 0x3b3d42);
  for (const x of [-7.6, -4.5, 1.6, 4.7]) kit.box('solid', 0xb9bcc2, [x, TERRACE, -43.5], [0.18, 2.1, 0.18]);
  for (const x of [-6, 3.2]) {
    kit.box('solid', 0xc9ccd2, [x, TERRACE + 2.1, -44.2], [3.8, 0.13, 2.4]);
    kit.box('glow', tinted(0xffe2b4, 1.1), [x, TERRACE + 2.05, -43.4], [3.4, 0.04, 0.06]);
  }
  kit.box('glow', tinted(0x8fd0ff, 0.9), [-1.45, TERRACE + 0.24, -43.18], [13.4, 0.05, 0.04]);
}

export function farBank(kit: StreetKit, grove: Grove, rng: Rng): void {
  embankment(kit, grove, rng);
  pier(kit);
  kit.at(-29.2, TERRACE, -54.2, 0.3, () => crescentHall(kit, rng));
  rooftops(kit, rng);
}
