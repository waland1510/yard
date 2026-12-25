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
  judges: {
    seneca: {
      name: 'Seneca',
      remarks: [
        'Kühne Nutzung der Kulisse. Er hat meinen Lieblingsbaum versetzt.',
        'Einfallsreich. Wir erhöhen die Zäune.',
        'Ein Extrapunkt für den Bart. Seinen, nicht meinen.',
        'Ich habe eine Sekunde lang zum Buffet geschaut.',
      ],
    },
    effie: {
      name: 'Effie',
      remarks: [
        'Manieren! Aber was für ein herrlicher Gang.',
        'Wortlos an mir vorbeigerauscht. Und das in Weiß!',
        'Pünktlich wie immer. In die falsche Richtung, aber pünktlich.',
        'Das ist Mahagoni, worauf er da getreten ist!',
      ],
    },
    claudius: {
      name: 'Claudius',
      remarks: [
        'Hm.',
        'Es entspricht den Regeln. Die Regeln sind von ihm.',
        'Ich wurde gebeten aufzurunden. Ich habe aufgerundet.',
        'Wer hat ihm einen Zug gegeben?',
      ],
    },
  },
};
