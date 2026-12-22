export type Emblem = 'umbrella' | 'bowler' | 'whistle' | 'magnifier' | 'teapot' | 'pigeon' | 'key' | 'helmet';

export interface Seal {
  emblem: Emblem;
  name: string;
  /** Lit, main and shaded wax. */
  wax: readonly [string, string, string];
}

const EMBLEMS: readonly (readonly [Emblem, string])[] = [
  ['umbrella', 'The Umbrella'],
  ['bowler', 'The Bowler Hat'],
  ['teapot', 'The Teapot'],
  ['magnifier', 'The Magnifying Glass'],
  ['pigeon', 'The Pigeon'],
  ['whistle', 'The Whistle'],
  ['key', 'The Skeleton Key'],
  ['helmet', 'The Custodian Helmet'],
];

const WAXES: readonly Seal['wax'][] = [
  ['#e8604c', '#b3231b', '#6d0f10'],
  ['#5b8fd0', '#28528f', '#132d56'],
  ['#5cab7c', '#23704a', '#0e3d27'],
  ['#edc05e', '#b67c1c', '#6c430b'],
  ['#a87bc4', '#6b3c8b', '#3a1c50'],
];

/** The figure comes round every eight weeks and the wax every five, so no two seals match for most of a year. */
export function sealFor(week: number): Seal {
  const [emblem, name] = EMBLEMS[(week - 1) % EMBLEMS.length];
  return { emblem, name, wax: WAXES[(week - 1) % WAXES.length] };
}
