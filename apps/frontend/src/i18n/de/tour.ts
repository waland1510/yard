import type { Wording } from '../wording';
import { places } from './places';

type Tour = Wording['tour'];

const scenes: Tour['scenes'] = {
  city: {
    title: 'London bei Nacht',
    says: `${Object.keys(places.landmarks).length} Schauplätze für die Jagd, von Big Ben um Mitternacht bis zum Blauwal im Museum.`,
  },
  lamps: {
    title: 'Zieh das Netz zu',
    says: 'Frag „Wo ist Mister X?“, und jedes mögliche Versteck leuchtet. Dann geht Laterne für Laterne aus.',
  },
  reveal: {
    title: 'Von der Kamera erwischt',
    says: 'Fünfmal pro Spiel muss er sich zeigen. Die Straße verstummt, der Funk knistert, und da ist er.',
  },
  squad: {
    title: 'Vertrau deinem Riecher',
    says: 'Steck eine Nadel dorthin, wo du ihn vermutest. Dein Team sieht sie, und Theorien hat die KI auch.',
  },
  hunted: {
    title: 'Oder lass dich jagen',
    says: 'Spiel Mister X. Dein Herz pocht, wenn sie näher kommen, und Blaulicht fegt durch die Straße.',
  },
  ahead: {
    title: 'Bleib einen Schritt voraus',
    says: 'Sieh, was die Detektive schon über dich wissen. Dann schau, wohin jeder Weg weiterführt.',
  },
  card: {
    title: 'Lass einen Gruß da',
    says: 'Hinterlass eine Grußkarte, wo du gerade noch warst. Mit etwas Glück findet sie ein Detektiv.',
  },
  friends: {
    title: 'Freunde, KI oder beides',
    says: 'Bring einen Freund mit oder gleich fünf. Freie Plätze spielt die KI, bis jemand kommt.',
  },
  paper: {
    title: 'Rein in die Schlagzeilen',
    says: 'Jede Jagd läuft noch einmal als Film. Danach steht sie in der Zeitung, mit deinem Namen.',
  },
  daily: {
    title: 'Jeden Tag ein neuer Fall',
    says: 'Eine Spur, drei Razzien, für alle dieselben. Danach wird unter Freunden verglichen.',
  },
  career: {
    title: 'Mach dir einen Namen',
    says: 'Steig auf vom Constable zum Polizeipräsidenten, oder vom Taschendieb zum Phantom von London.',
  },
};

export const tour: Tour = {
  tab: 'Rundgang durch Scotland Yard',
  label: 'Rundgang durchs Spiel',
  scenes,
  waking: 'Scotland Yard wird geweckt. Dein Spiel kommt gleich…',
  ready: 'Dein Spiel ist bereit',
  over: 'Die Stadt wartet',
  previous: 'Zurück',
  next: 'Weiter',
  pause: 'Pause',
  carryOn: 'Weiterlaufen lassen',
  playNow: 'Jetzt spielen',
  close: 'Schließen',
  toMenu: 'Zurück zum Menü',
  startPlaying: 'Los geht’s',
  firstCase: 'Ersten Fall spielen',
  today: 'Fall des Tages',
};
