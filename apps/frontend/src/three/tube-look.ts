import * as THREE from 'three';
import type { ThemeName } from '../core/theme-registry';
import { METAL, type Paint } from './saloon-kit';
import type { StillLook } from './still-figure';
import { directionSheet, nameSheet, posterSheet } from './tube-art';
import { muralSheet } from './tube-murals';
import type { TunnelStyle } from './tunnel';
import { cachedTexture, hex } from './vehicle-kit';

export interface StationColours {
  tile: number;
  foot: number;
  line: number;
  dado: number;
  vault: number;
  rib: number;
  metal: number;
  panel: Paint;
  cap: Paint;
}

export interface StationStyle extends Partial<StationColours> {
  theme?: ThemeName;
  people?: readonly StillLook[];
  level?: boolean;
}

export interface StationLook extends StationColours, Pick<StationStyle, 'people' | 'level'> {
  key: string;
  theme: ThemeName;
  london: boolean;
  name: (words: string) => THREE.Texture;
  direction: () => THREE.Texture;
  wayOut: () => THREE.Texture;
  pictures: () => THREE.Texture;
}

const LONDON: StationLook = {
  key: 'london',
  theme: 'classic',
  london: true,
  tile: 0xe9dfc4,
  foot: 0x6e1a17,
  line: 0x15452f,
  dado: 0x2a6a50,
  vault: 0xdacfb4,
  rib: 0xc6bb9d,
  metal: 0xb08f4e,
  panel: { colour: 0x7a4f2a, ground: 'timber', gloss: 0.5 },
  cap: { colour: 0x5a3c22, ground: 'timber', gloss: 0.7 },
  name: (words) => nameSheet(words),
  direction: () => cachedTexture('tube-direction', directionSheet),
  wayOut: () => cachedTexture('tube-way-out', () => nameSheet('Way out')),
  pictures: () => cachedTexture('booking-hall-posters', posterSheet),
};

const mixed = (from: number, to: number, share: number) =>
  new THREE.Color(from).lerp(new THREE.Color(to), share).getHex();

function madeFrom({ wall, stripe }: Pick<TunnelStyle, 'wall' | 'stripe'>): StationColours {
  const tile = mixed(wall, 0xf6f1e6, 0.7);
  const vault = mixed(tile, 0xd6cbb2, 0.45);
  return {
    tile,
    foot: wall,
    line: stripe,
    dado: mixed(wall, 0xffffff, 0.04),
    vault,
    rib: mixed(vault, 0x000000, 0.2),
    metal: 0xa9adb2,
    panel: { colour: 0x8f959b, ...METAL },
    cap: { colour: 0x5c6167, ...METAL },
  };
}

export function lookOf({ carriage, station, wall, stripe }: TunnelStyle): StationLook {
  if (!carriage && !station) return LONDON;
  const { theme = 'classic', ...own } = station ?? {};
  const look = { ...madeFrom({ wall, stripe }), ...own };
  const { tile, foot, line, metal } = look;
  const key = JSON.stringify(look);
  const [dark, pale] = [hex(foot), hex(tile)];
  const paint = { ground: dark, ink: pale, line: hex(line) };
  return {
    ...look,
    key,
    theme,
    london: false,
    name: (words) => nameSheet(words, paint),
    direction: () => cachedTexture(`tube-direction ${key}`, () => directionSheet(dark, pale)),
    wayOut: () => cachedTexture(`tube-way-out ${key}`, () => nameSheet('Way out', paint)),
    pictures: () =>
      cachedTexture(`tube-murals ${key}`, () => muralSheet({ dark, pale, line: hex(line), metal: hex(metal) })),
  };
}
