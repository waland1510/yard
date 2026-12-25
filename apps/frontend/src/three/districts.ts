import { getNode, landmarkScene } from '../core/map-data';
import { streetSky } from './atmospheres';
import { worldSky } from './worlds';

export type District = 'city' | 'soho' | 'kensington' | 'east' | 'southbank' | 'north' | 'bloomsbury';

export const DISTRICTS: readonly District[] = [
  'city',
  'soho',
  'kensington',
  'east',
  'southbank',
  'north',
  'bloomsbury',
];

const HEARTS: readonly (readonly [District, number, number])[] = [
  ['north', 90, 60],
  ['north', 260, 110],
  ['north', 830, 60],
  ['north', 1040, 120],
  ['bloomsbury', 470, 90],
  ['bloomsbury', 620, 160],
  ['bloomsbury', 440, 235],
  ['soho', 640, 330],
  ['soho', 790, 290],
  ['soho', 960, 300],
  ['kensington', 90, 340],
  ['kensington', 230, 390],
  ['kensington', 110, 520],
  ['kensington', 350, 350],
  ['city', 440, 540],
  ['city', 600, 500],
  ['city', 660, 620],
  ['city', 810, 470],
  ['east', 1110, 420],
  ['east', 1000, 590],
  ['east', 1100, 690],
  ['east', 860, 640],
  ['southbank', 120, 720],
  ['southbank', 320, 730],
  ['southbank', 560, 760],
  ['southbank', 800, 790],
  ['southbank', 1010, 810],
];

function districtAt(x: number, y: number): District {
  let nearest: District = 'city';
  let least = Number.POSITIVE_INFINITY;
  for (const [district, hx, hy] of HEARTS) {
    const away = (x - hx) ** 2 + (y - hy) ** 2;
    if (away < least) {
      least = away;
      nearest = district;
    }
  }
  return nearest;
}

export function districtFor(nodeId: number, theme: string): District | null {
  if (theme !== 'classic' || landmarkScene(nodeId)) return null;
  const node = getNode(nodeId);
  return node ? districtAt(node.x, node.y) : null;
}

export function atmosphereFor(nodeId: number, theme: string): string {
  const landmark = landmarkScene(nodeId);
  if (theme === 'classic') return landmark ?? districtFor(nodeId, theme) ?? theme;
  return landmark ? worldSky(landmark, theme) : streetSky(theme);
}
