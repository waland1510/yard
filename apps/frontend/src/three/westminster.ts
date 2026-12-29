import * as THREE from 'three';
import { MIDNIGHT } from '../core/westminster-time';
import { disposeLandmark } from './dispose-landmark';
import { quayLamp, quayRailing, quaySeat } from './embankment';
import { farRow } from './far-roofs';
import type { Dusk, FloodSpec } from './flood-light';
import { atOnce } from './in-turns';
import { laidGround, type Patch } from './laid-ground';
import { type GlowingLamp, lampAuras } from './lamp-auras';
import { raiseMonument } from './monument';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { lit, StreetKit } from './street-kit';
import { westminsterBridge } from './westminster-bridge';
import { elizabethTower } from './westminster-clock';
import { westminsterNight } from './westminster-night';
import { parliament, riverTerrace } from './westminster-palace';

export const WESTMINSTER_YAW = -Math.PI / 2;

const NIGHT: Dusk = { sky: 0x6f8fc4, ground: 0x4a3a32, strength: 1.7 };
const PALACE: FloodSpec = {
  from: [0.35, -1.25, 1],
  colour: 0xffbe72,
  strength: 8.5,
  lampLevel: 1.2,
  halvesAfter: 9.5,
  spacing: 6,
};
const RIVER_GLOW: FloodSpec = {
  from: [-0.4, -0.7, 1],
  colour: 0xe2eccb,
  strength: 2.4,
  lampLevel: 0.3,
  halvesAfter: 4,
  spacing: 11.2,
};
const LONDON = [0x9c8f7c, 0x8d5a48, 0xb0a590, 0x7f6a5c, 0xa3785e];
const BALUSTRADE = 36.2;
const QUAY_LAMPS = [9.1, 17.5, 27.2].flatMap((out) =>
  [-out, out].map((x) => ({ at: [x, 0.075, -13.45] as const, height: 5.05, warmth: 0xffc98c }))
);
const GLOWS: readonly GlowingLamp[] = [
  ...QUAY_LAMPS.map(({ at: [x, y, z], height }): GlowingLamp => [x, y + height, z + 0.3]),
  ...Array.from({ length: 8 }, (_, i): GlowingLamp => [15.2 + i * 11.2, 9.3, -32.2]),
  ...Array.from({ length: 25 }, (_, i): GlowingLamp => [(i - 12) * 5.6, 3.06, -40.9, 0.8]),
];
const PROMENADE: Patch[] = [{ middle: [0, 0.065, -11], width: 150, depth: 6.57 }];

export const buildWestminster = (quality?: QualityTier) => atOnce(raiseWestminster(quality));

export function* raiseWestminster(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'westminster';
  group.rotation.y = WESTMINSTER_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kits = Array.from({ length: 3 }, (_, i) => new StreetKit(quality === 'high', makeRng(1859 + i)));
  const [palace, bridge, town] = kits;

  yield* parliament(palace);
  yield;
  const { clocks, map, setTime } = elizabethTower(palace);
  if (reduced) setTime(MIDNIGHT);
  const time = westminsterNight(group, quality);
  group.add(clocks, laidGround('paving', quality, PROMENADE, 0x8f9cab));
  yield;

  westminsterBridge(bridge, 8);
  riverTerrace(town);
  const rng = makeRng(1862);
  farRow(town, { from: 17, to: 104, z: -52, low: 7, high: 12, walls: LONDON, home: 0.32, foot: 1.5 }, rng);
  farRow(town, { from: 20, to: 96, z: -68, low: 13, high: 19, walls: LONDON, home: 0.2 }, rng);
  farRow(town, { from: -96, to: -46, z: -54, low: 8, high: 14, walls: LONDON, home: 0.3, foot: 1.5 }, rng);
  yield;
  quayRailing(town, [-7.63 - BALUSTRADE, -7.63], -14);
  quayRailing(town, [1.67, 1.67 + BALUSTRADE], -14);
  for (const lamp of QUAY_LAMPS) quayLamp(town, lamp);
  for (const x of [-13.2, 13.2]) quaySeat(town, x, -12.6);
  yield;

  const free = [
    raiseMonument(palace, group, { quality, flood: PALACE, dusk: NIGHT, shine: 3.4 }),
    raiseMonument(bridge, group, { quality, flood: RIVER_GLOW, dusk: NIGHT, shine: 1.1, roof: 'metal' }),
    raiseMonument(town, group, { quality, dusk: NIGHT, shine: 1.1 }),
  ];
  const textures = [map];
  if (quality === 'low') {
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, GLOWS, 7.7, lit(0xffffff, 0.72));
  }
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      time.value = t;
      setTime(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
      for (const release of free) release();
    },
  };
}
