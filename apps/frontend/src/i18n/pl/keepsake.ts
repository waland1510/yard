import type { Gender } from '../facts';
import type { Wording } from '../wording';
import { stops } from './numbers';

type Temper = readonly [he: string, she: string];

const TEMPERS: Record<'caught' | 'free', readonly Temper[]> = {
  caught: [
    ['Usidlony', 'Usidlona'],
    ['Zaspany', 'Zaspana'],
    ['Zaplątany', 'Zaplątana'],
    ['Skruszony', 'Skruszona'],
    ['Zawstydzony', 'Zawstydzona'],
    ['Speszony', 'Speszona'],
    ['Zaskoczony', 'Zaskoczona'],
  ],
  free: [
    ['Znikający', 'Znikająca'],
    ['Niespieszny', 'Niespieszna'],
    ['Roześmiany', 'Roześmiana'],
    ['Śliski', 'Śliska'],
    ['Księżycowy', 'Księżycowa'],
    ['Skradający się', 'Skradająca się'],
    ['Wędrowny', 'Wędrowna'],
  ],
};
const FIGURES: readonly (readonly [name: string, gender: Gender])[] = [
  ['Czapla', 'f'],
  ['Imbryk', 'm'],
  ['Łasica', 'f'],
  ['Parasol', 'm'],
  ['Ćma', 'f'],
  ['Sroka', 'f'],
  ['Czajnik', 'm'],
  ['Zając', 'm'],
  ['Latarnik', 'm'],
  ['Węgorz', 'm'],
  ['Borsuk', 'm'],
];

const constellation: Wording['keepsake']['constellation'] = (ending, temper, figure) => {
  const [name, gender] = FIGURES[figure];
  const [he, she] = TEMPERS[ending][temper];
  return `${gender === 'f' ? she : he} ${name}`;
};

const stickers: Wording['keepsake']['stickers'] = {
  missing: 'Nie tym razem',
  times: (count) => (count === 1 ? 'Jeden raz' : `${count} razy`),
  seen: (round) => `Ujawnienie, runda ${round}`,
  closeCall: 'Najbliżej wpadki',
  gap: (hunter, away) => `${hunter.name}, ${stops(away)}`,
  cornered: 'W potrzasku!',
  caught: 'Wpadka!',
  escaped: 'Udało się!',
};

export const keepsake: Wording['keepsake'] = { constellation, stickers };
