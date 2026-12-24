import { capital } from '../grammar';
import type { Wording } from '../wording';
import { definite, type Genus } from './cases';
import { stops, times } from './numbers';

const TEMPERS = {
  caught: ['Ertappte', 'Schläfrige', 'Verhedderte', 'Zerknirschte', 'Verschämte', 'Verdatterte', 'Erschrockene'],
  free: ['Verschwindende', 'Gemächliche', 'Kichernde', 'Glitschige', 'Mondbeschienene', 'Schleichende', 'Streunende'],
};

const FIGURES: readonly (readonly [Genus, string])[] = [
  ['m', 'Reiher'],
  ['f', 'Teekanne'],
  ['n', 'Wiesel'],
  ['m', 'Regenschirm'],
  ['f', 'Motte'],
  ['f', 'Elster'],
  ['m', 'Wasserkessel'],
  ['m', 'Hase'],
  ['m', 'Laternenanzünder'],
  ['m', 'Aal'],
  ['m', 'Dachs'],
];

export const keepsake: Wording['keepsake'] = {
  constellation: (ending, temper, figure) => {
    const [genus, name] = FIGURES[figure];
    return capital(definite(genus, `${TEMPERS[ending][temper]} ${name}`).der);
  },
  stickers: {
    missing: 'Diesmal nicht',
    times: (count) => capital(times(count)),
    seen: (round) => `Gesehen in Runde ${round}`,
    closeCall: 'Um Haaresbreite',
    gap: (hunter, away) => `${hunter.name}, ${stops(away)}`,
    cornered: 'Umzingelt!',
    caught: 'Geschnappt!',
    escaped: 'Entwischt!',
  },
};
