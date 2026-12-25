import type { Wording } from '../wording';
import { agree, declined } from './people';
import { themes } from './themes';

type Names = Wording['names'];

export const names: Names = {
  seat: (role) => (role === 'culprit' ? themes.classic.culprit : `Detektyw ${role.slice(-1)}`),
  rename: (who) => `Zmień imię ${declined(who).gen}`,
  renameYourself: 'Zmień swoje imię',
  suggest: 'Wylosuj ksywkę',
  save: 'Zapisz imię',
  cancel: 'Zostaw stare imię',
  field: (who) => `Nowe imię dla ${declined(who).gen}`,
  yourField: 'Twoje nowe imię',
  leaveEmpty: (usual) => `Zostaw puste, a wróci ${usual.name}`,
  problems: {
    empty: 'Yard nie przyjmuje anonimów, wpisz imię',
    fugitive: (fugitive) => `Na szczęście ${fugitive.name} jest tylko ${agree(fugitive, 'jeden', 'jedna')}`,
    taken: 'Ktoś już się tak nazywa',
  },
  silly: [
    'Fałszywy Trop',
    'Śledź',
    'Urwany Guzik',
    'Lewe Alibi',
    'Zwrot Akcji',
    'Dziura w Całym',
    'Kot w Worku',
    'Czeski Film',
    'Karp w Wannie',
    'Ostatni Pieróg',
    'Dyżurny Pączek',
    'Zakalec',
    'Suchar',
    'Pomidor',
    'Herbatnik',
    'Kapuśniak',
    'Przelotny Opad',
    'Przeciąg',
    'Cudzy Parasol',
    'Mokry Kalosz',
    'Poniedziałek',
    'Święty Spokój',
    'Paragon Grozy',
    'Fajrant',
  ],
};
