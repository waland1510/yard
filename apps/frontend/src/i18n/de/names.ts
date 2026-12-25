import type { Wording } from '../wording';
import { themes } from './themes';

type Names = Wording['names'];

export const names: Names = {
  seat: (role) => (role === 'culprit' ? themes.classic.culprit : `Detektiv ${role.slice(-1)}`),
  rename: (who) => `${who.name} umtaufen`,
  renameYourself: 'Deinen Namen ändern',
  suggest: 'Namen auswürfeln',
  save: 'Namen speichern',
  cancel: 'Alten Namen behalten',
  field: (who) => `Neuer Name für ${who.name}`,
  yourField: 'Dein neuer Name',
  leaveEmpty: (usual) => `Lässt du das leer, kommt ${usual.name} zurück`,
  problems: {
    empty: 'Irgendwie musst du ja heißen',
    fugitive: (fugitive) => `${fugitive.name} gibt es zum Glück nur einmal`,
    taken: 'So heißt hier schon jemand',
  },
  /** Nouns only: behind "von" or "mit", "Kalter Kaffee" would have to become "Kaltem Kaffee". */
  silly: [
    'Keks',
    'Zwieback',
    'Käseigel',
    'Rhabarber',
    'Extrawurst',
    'Kaltgetränk',
    'Pustekuchen',
    'Nieselregen',
    'Azorenhoch',
    'Windhose',
    'Fäustling',
    'Einzelsocke',
    'Fundsache',
    'Schlapphut',
    'Klebebart',
    'Beweisstück A',
    'Zufall',
    'Schnapsidee',
    'Dackelblick',
    'Ohrwurm',
    'Tohuwabohu',
    'Drahtesel',
    'Verspätung',
    'Feierabend',
  ],
};
