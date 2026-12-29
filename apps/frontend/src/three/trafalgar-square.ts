import * as THREE from 'three';
import { pigeons } from './cathedral-sky';
import { disposeLandmark } from './dispose-landmark';
import { tripleLamp } from './embankment';
import type { Dusk, FloodSpec } from './flood-light';
import { Grove } from './foliage';
import { atOnce } from './in-turns';
import { laidGround, type Patch } from './laid-ground';
import { type GlowingLamp, lampAuras, tripleGlobes } from './lamp-auras';
import { lowMoon } from './low-moon';
import { type MonumentLook, raiseMonument } from './monument';
import { northSide, terrace } from './national-gallery';
import { columnBase, lions, nelsonColumn, statuesAhead } from './nelson-column';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';
import { castLantern } from './street-furniture';
import { lit, StreetKit } from './street-kit';
import { trafalgarFountains } from './trafalgar-fountains';

const TWILIGHT: Dusk = { sky: 0x8c8ec4, ground: 0x7d6a72, strength: 2 };
const LAMPLIT: Dusk = { sky: 0xb3a2a4, ground: 0x97765e, strength: 4 };
const GALLERY_FLOOD: FloodSpec = {
  from: [0.32, -1.05, 1],
  colour: 0xffc68c,
  strength: 7,
  lampLevel: 2.9,
  halvesAfter: 6.5,
  spacing: 3.76,
};
const COLUMN_FLOOD: FloodSpec = {
  from: [0.4, -1.3, 1],
  colour: 0xffd6a4,
  strength: 6.5,
  lampLevel: 4.9,
  halvesAfter: 8.5,
};
const LAMPS = [
  { x: 9.025, z: -10.53, height: 5.3 },
  { x: 20.36, z: -28.75, height: 5.6 },
  { x: 24.94, z: -28.75, height: 5.6 },
  { x: 3.16, z: -39.46, height: 5.2 },
  { x: 6.92, z: -39.46, height: 5.2 },
];
const GLOWS = [-1, 1].flatMap((side): GlowingLamp[] => [
  ...LAMPS.flatMap(({ x, z, height }) => tripleGlobes({ at: [side * x, 0.06, z], height })),
  [side * 34.4, 4.62, -16.7],
  [side * 34.4, 4.62, -29.7],
]);
const SQUARE: Patch[] = [{ middle: [0, 0.066, -35.85], width: 128, depth: 61 }];
const ROAD = { inner: 35.5, outer: 42.6, from: -6.2, to: -42 };
const ROADS = [-1, 1].map(
  (side): Patch => ({
    middle: [(side * (ROAD.inner + ROAD.outer)) / 2, 0.075, (ROAD.from + ROAD.to) / 2],
    width: ROAD.outer - ROAD.inner,
    depth: ROAD.from - ROAD.to,
  })
);

function kerbs(kit: StreetKit) {
  const { inner, outer, from, to } = ROAD;
  for (const side of [-1, 1]) {
    for (const x of [inner - 0.15, outer + 0.15])
      kit.box('trim', 0x8d8780, [side * x, 0, (from + to) / 2], [0.3, 0.19, from - to]);
    for (const z of [-17, -30])
      kit.at(side * (inner - 1.1), 0.06, z, 0, () => castLantern(kit, 0x1d2226, lit(0xffc98c, 1.9), 4.3));
    for (let x = 9; x < inner - 1; x += 3.1) {
      kit.at(side * x, 0.06, -6.7, 0, () => {
        kit.post('trim', 0x55504b, [0, 0, 0], 0.14, 0.86);
        kit.ball('trim', 0x5f5a54, [0, 0.9, 0], [0.16, 0.14, 0.16]);
      });
    }
  }
}

export const buildTrafalgarSquare = (quality?: QualityTier) => atOnce(raiseTrafalgarSquare(quality));

export function* raiseTrafalgarSquare(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'trafalgar-square';
  group.rotation.y = Math.PI;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  yield* statuesAhead(fine);
  const water = trafalgarFountains(group, quality);

  const [square, north, column] = [1845, 1838, 1843].map((seed) => new StreetKit(fine, makeRng(seed)));
  columnBase(square);
  yield;
  terrace(square);
  yield;
  northSide(north, makeRng(87));
  yield;
  nelsonColumn(column);
  for (const side of [-1, 1]) {
    for (const { x, z, height } of LAMPS) tripleLamp(square, { at: [side * x, 0.06, z], height, warmth: 0xffc98c }, 12);
    square.light({ colour: 0xffd2a0, intensity: 1.5, reach: 13, size: 0.8 }, [side * 3.4, 1.1, -12.6]);
  }
  if (fine) square.light({ colour: 0xffd2a0, intensity: 0.9, reach: 9, size: 0.6 }, [0, 1.5, -20.2]);
  kerbs(square);
  const look: MonumentLook = { quality, dusk: TWILIGHT, shine: 3, wall: { kind: 'stone', seed: 1838 }, roof: 'metal' };
  const free = [
    raiseMonument(square, group, { ...look, dusk: LAMPLIT }),
    raiseMonument(north, group, { ...look, flood: GALLERY_FLOOD }),
    raiseMonument(column, group, { ...look, flood: COLUMN_FLOOD }),
  ];
  group.add(...lions(quality), laidGround('paving', quality, SQUARE, 0xb9b2ac), laidGround('asphalt', quality, ROADS));
  yield;

  const { moon, map } = lowMoon();
  moon.position.set(-46, 46, -92);
  moon.lookAt(0, 0, 0);
  group.add(moon);
  const textures = [map];

  if (fine) {
    const grove = new Grove(makeRng(1842));
    for (const [x, z, height] of [
      [-38.5, -39.6, 10.5],
      [-30.6, -40.2, 9.4],
      [41, -39, 10],
    ])
      grove.tree('plane', [x, 0, z], height, 0x6a5a34, 0.6);
    grove.addTo(group);
  } else {
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, GLOWS, 6.7, lit(0xffffff, 0.67));
  }

  const fly = pigeons(group, [
    [-2.68, 11.86],
    [-2.02, 12.33],
    [-1.61, 11.07],
    [1.88, 12.83],
    [2.451, 12.51],
    [3.03, 10.61],
  ]);
  const walk = streetCrowd(group, {
    quality,
    seed: 87,
    count: 39,
    path: (_, lane) => 35.31 + lane * 1.11,
  });
  water.tick(0);
  fly(0);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      water.tick(t);
      walk(t);
      fly(t);
    },
    dispose() {
      water.dispose();
      disposeLandmark(group, textures);
      for (const release of free) release();
    },
  };
}
