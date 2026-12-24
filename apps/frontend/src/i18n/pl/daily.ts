import type { Wording } from '../wording';
import { nameOf, placeForms } from './places';

const witness: Wording['daily']['witness'] = {
  north: (of) => `Jest na północ od ${placeForms(of).gen}. Głowę daję.`,
  south: (of) => `Jest na południe od ${placeForms(of).gen}. Dam sobie rękę uciąć.`,
  east: (of) => `Zatrzymał się na wschód od ${placeForms(of).gen}.`,
  west: (of) => `Zatrzymał się na zachód od ${placeForms(of).gen}.`,
  nearRiver: 'Tam już było czuć rzekę.',
  farFromRiver: 'Do rzeki to stamtąd kawał drogi.',
  station: 'Pod chodnikiem dudnił pociąg. Tam jest stacja metra.',
  busStop: 'Stał pod samym przystankiem autobusowym.',
  taxisOnly: 'Autobusy tam nie jeżdżą. Same taksówki.',
  nearest: (landmark) => `Z miejsc, które każdy zna, najbliżej jest tam ${nameOf(landmark)}.`,
};

const verdicts: Wording['daily']['verdicts'] = {
  caught: [
    [
      'Sherlock pęka z zazdrości.',
      'Jedne drzwi i Mister X. Nie ma się co popisywać.',
      'Nie zdążył nawet zdjąć kapelusza.',
      'Szef pyta, jak to się robi.',
    ],
    [
      'Watson już ostrzy pióro.',
      'Drzwi nie te, detektyw ten.',
      'Był już jedną nogą za oknem.',
      'Czysta robota. Herbata na koszt Yardu.',
    ],
    [
      'Lestrade nazwałby to triumfem.',
      'Na styk, ale się liczy.',
      'Do trzech razy sztuka. Szefowi nie powiemy.',
      'W raporcie napiszemy, że taki był plan.',
    ],
  ],
  escaped: [
    'Pomachał ci z autobusu.',
    'Przesyła pozdrowienia. I pocztówkę.',
    'Szef prosi na dywanik. Weź odznakę.',
    'Bardzo dokładna robota. Tylko nie tam.',
  ],
};

const days = (amount: number) => `${amount} dni z rzędu`;

const share: Wording['daily']['share'] = {
  title: (number) => (number === null ? 'Mister X, sprawa treningowa' : `Mister X, sprawa dnia nr ${number}`),
  caught: (raids, of) => `mam go! ${raids}/${of}`,
  escaped: 'uciekł mi',
  streak: days,
};

const evidence: Wording['daily']['evidence'] = {
  caseName: (number) => (number === null ? 'Sprawa treningowa' : `Sprawa nr ${number}`),
  caught: (raids) => (raids === 1 ? 'Ujęty w jednym nalocie' : `Ujęty w ${raids} nalotach`),
  escaped: 'Uciekł',
  streak: (amount) => (amount === 1 ? 'Pierwszy dzień nowej serii' : days(amount)),
  dare: 'A ty go złapiesz?',
  stamp: { caught: 'Ujęty', escaped: 'Zbiegł' },
};

const month: Wording['daily']['month'] = (date) =>
  date.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const daily: Wording['daily'] = { witness, verdicts, share, evidence, month };
