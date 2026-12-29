import { shuffledLine } from './dialogue';
import { type Kit, thunk } from './journey-kit';
import type { TransportKind } from './map-data';
import type { ThemeName } from './theme-registry';

/** Something met on the way, over within a second. Never loud: a hidden ticket has it too. */
type Passing = (kit: Pick<Kit, 'tone' | 'hiss'>, at: number) => void;

const puddle: Passing = ({ hiss }, at) => {
  hiss(at, { peak: 0.2, attack: 0.04, decay: 0.3, cutoff: 2600 });
  hiss(at + 0.05, { peak: 0.13, attack: 0.06, decay: 0.45, cutoff: 850 });
};
const oncoming: Passing = ({ tone, hiss }, at) => {
  hiss(at, { peak: 0.16, attack: 0.3, decay: 0.4, cutoff: 680 });
  tone('sawtooth', 98, at, { peak: 0.06, attack: 0.3, decay: 0.4, cutoff: 300, slideTo: 78 });
};
const pothole: Passing = (kit, at) => {
  thunk(kit, at, 0.3);
  thunk(kit, at + 0.16, 0.2);
};
const rattle: Passing = ({ hiss }, at) => {
  for (const [i, late] of [0, 0.06, 0.1, 0.19, 0.24, 0.35].entries())
    hiss(at + late, { peak: 0.13 - i * 0.015, decay: 0.02, cutoff: i % 2 ? 2900 : 2100 });
};
const creak: Passing = ({ tone }, at) => {
  tone('sawtooth', 205, at, { peak: 0.035, attack: 0.22, decay: 0.2, cutoff: 900, slideTo: 262 });
  tone('sawtooth', 247, at + 0.4, { peak: 0.025, attack: 0.16, decay: 0.2, cutoff: 900, slideTo: 196 });
};
const gust: Passing = ({ hiss }, at) => {
  hiss(at, { peak: 0.17, attack: 0.4, decay: 0.45, cutoff: 520 });
  hiss(at + 0.12, { peak: 0.06, attack: 0.3, decay: 0.4, cutoff: 1400 });
};
const slap: Passing = ({ tone, hiss }, at) => {
  tone('sine', 170, at, { peak: 0.2, decay: 0.14, slideTo: 70 });
  hiss(at + 0.02, { peak: 0.17, attack: 0.03, decay: 0.4, cutoff: 1050 });
};

const ROAD = [puddle, oncoming, pothole, rattle];
const DRY_ROAD = [oncoming, pothole, rattle, gust];
const RAILS = [oncoming, rattle, creak, gust];
const WATER = [slap, creak, gust];
const AIR = [gust, creak, rattle];

const ON_THE_WAY: Record<ThemeName, Record<TransportKind, readonly Passing[]>> = {
  classic: { taxi: ROAD, bus: ROAD, underground: RAILS, river: WATER },
  'harry-potter': { taxi: AIR, bus: ROAD, underground: AIR, river: AIR },
  barbie: { taxi: DRY_ROAD, bus: DRY_ROAD, underground: AIR, river: WATER },
  'hunger-games': { taxi: DRY_ROAD, bus: AIR, underground: RAILS, river: WATER },
  toronto: { taxi: ROAD, bus: ROAD, underground: RAILS, river: WATER },
};

export const passingBy = (theme: ThemeName, ride: TransportKind, trip: number): Passing =>
  shuffledLine(ON_THE_WAY[theme][ride], trip, `${theme}:${ride}`);
