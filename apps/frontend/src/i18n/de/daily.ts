import type { Wording } from '../wording';
import { placeForms } from './places';

type Daily = Wording['daily'];

const witness: Daily['witness'] = {
  north: (of) => `Der ist nördlich ${placeForms(of).von}. Das schwör ich.`,
  south: (of) => `Der ist südlich ${placeForms(of).von}. Das schwör ich.`,
  east: (of) => `Am Ende war er östlich ${placeForms(of).von}.`,
  west: (of) => `Am Ende war er westlich ${placeForms(of).von}.`,
  nearRiver: 'Von da konnte man den Fluss riechen.',
  farFromRiver: 'Der Fluss? Der ist von da ganz weit weg.',
  station: 'Unterm Gehweg hat ein Zug gerumpelt. Da ist eine U-Bahn-Station.',
  busStop: 'Er stand direkt an einer Bushaltestelle.',
  taxisOnly: 'In der Straße fährt kein Bus. Nur Taxis.',
  nearest: (landmark) => `Das Nächste, was man da kennt, ist ${placeForms(landmark).der}.`,
};

const verdicts: Daily['verdicts'] = {
  caught: [
    [
      'Sherlock wäre neidisch.',
      'Eine Tür, ein Mister X. Angeberei.',
      'Er hatte noch nicht mal den Hut abgenommen.',
      'Der Chef will wissen, wie du das gemacht hast.',
    ],
    [
      'Watson würde das glatt aufschreiben.',
      'Falsche Tür, richtiger Riecher.',
      'Er war schon halb aus dem Fenster.',
      'Saubere Arbeit. Der Tee geht aufs Haus.',
    ],
    [
      'Lestrade würde das einen Triumph nennen.',
      'Auf den letzten Drücker. Aber gedrückt.',
      'Aller guten Dinge sind drei. Dem Chef sagen wir nichts.',
      'Im Bericht steht, das war alles so geplant.',
    ],
  ],
  escaped: [
    'Er hat dir aus dem Bus zugewinkt.',
    'Er lässt grüßen. Postkarte folgt.',
    'Der Chef will dich sprechen. Bring deine Marke mit.',
    'Du warst sehr gründlich. An den falschen Stellen.',
  ],
};

const days = (count: number) => `${count} Tage in Folge`;

export const daily: Daily = {
  witness,
  verdicts,
  share: {
    title: (number) => (number === null ? 'Mister X, Übungsfall' : `Mister X des Tages Nr. ${number}`),
    caught: (raids, of) => `geschnappt in ${raids}/${of}`,
    escaped: 'er ist entwischt',
    streak: days,
  },
  evidence: {
    caseName: (number) => (number === null ? 'Übungsfall' : `Fall Nr. ${number}`),
    caught: (raids) => `Geschnappt mit ${raids === 1 ? 'einer Razzia' : `${raids} Razzien`}`,
    escaped: 'Er ist entwischt',
    streak: (count) => (count === 1 ? 'Tag eins einer neuen Serie' : days(count)),
    dare: 'Kriegst du ihn?',
    stamp: { caught: 'Gefasst', escaped: 'Entwischt' },
  },
  month: (date) => date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
};
