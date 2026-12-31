import type { Wording } from '../wording';
import { placeForms, places } from './places';

type Tour = Wording['tour'];

const scenes: Tour['scenes'] = {
  city: {
    title: 'London bei Nacht',
    says: `${Object.keys(places.landmarks).length} Schauplätze für die Jagd, von Big Ben um Mitternacht bis zum Blauwal im Museum.`,
  },
  walk: {
    title: 'Geh selbst auf Streife',
    says: 'Lauf durch die Straßen, steig in den Bus und spazier darin umher, oder nimm die U-Bahn.',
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

const walk: Tour['walk'] = {
  kicker: 'Stadtführung',
  title: 'Komm, wir gehen spazieren',
  about: 'Drei Fahrten, vier berühmte Orte und ein Flüchtiger. Dauert etwa zwei Minuten.',
  begin: 'Los geht’s',
  pictures: 'Nur die Bilder, bitte',
  guide: 'Deine Stadtführung',
  touch: {
    look: 'Wische, um dich umzusehen. Siehst du Big Ben?',
    walk: 'Schieb den Stick nach oben zum Gehen, noch weiter zum Rennen.',
    taxi: 'Folge der goldenen Markierung oder tippe auf die Taxi-Taste.',
    bus: 'Folge der Markierung oder tippe auf die Bus-Taste.',
    underground: 'Folge der Markierung oder tippe auf die U-Bahn-Taste.',
    map: 'Öffne die Karte und nimm die Spur von Mister X auf.',
    out: 'Geh mit dem Stick durch die markierte Tür nach draußen.',
  },
  steps: {
    look: {
      title: 'Willkommen in Westminster',
      says: 'Beweg die Maus und sieh dich um. Big Ben lässt sich gern bewundern.',
    },
    walk: {
      title: 'Vertritt dir die Beine',
      says: 'Lauf mit den Pfeiltasten oder W A S D. Halte Umschalt gedrückt, um zu rennen.',
    },
    taxi: { title: 'Nimm das Taxi', says: 'Folge der goldenen Markierung zu deinem Taxi. Sieh es an und drück E.' },
    bus: {
      title: 'Jetzt der Bus',
      says: 'Folge der Markierung, steig hinten ein und drück E. Heute kontrolliert keiner.',
    },
    underground: {
      title: 'Ab in den Untergrund',
      says: 'Folge der Markierung in die Station und drück E. Rechts stehen, links gehen.',
    },
    map: { title: 'Zeit zum Nachdenken', says: 'Jede Fahrt bringt dich näher an Mister X. Drück Tab für die Karte.' },
    lamps: { title: 'Und wo steckt er?', says: 'Drück auf den leuchtenden Knopf „Wo ist Mister X?“.' },
    end: {
      title: 'Unter einer davon steckt er',
      says: 'Jede Laterne ist eine Haltestelle, an der er sein könnte. Jetzt weißt du so viel wie der Yard.',
    },
  },
  riding: {
    taxi: { title: 'Lehn dich zurück', says: 'Sieh aus dem Fenster. Eilig? Die Leertaste überspringt jede Fahrt.' },
    bus: {
      title: 'Spazier ruhig umher',
      says: 'Das geht auch während der Fahrt. Mit C duckst du dich, mit Y siehst du genauer hin.',
    },
    underground: {
      title: 'Zurückbleiben, bitte',
      says: 'Steig in die Bahn und lauf im Wagen umher. F macht deine Taschenlampe an.',
    },
  },
  out: { title: 'Da sind wir', says: 'Die Tür ist offen. Steig aus, die Markierung zeigt dir den Weg.' },
  early: { title: 'Das ist die Karte', says: 'Dazu kommen wir noch. Deine Führung wartet auf der Straße.' },
  skip: 'Überspringen',
  leave: 'Führung beenden',
  wander: 'Weiter spazieren',
  wrongRide: (to) => `Falsche Richtung. Deine Fahrt geht ${placeForms(to).zu}.`,
  away: (metres) => `${metres} m`,
};

export const tour: Tour = {
  tab: 'Rundgang durch Scotland Yard',
  label: 'Rundgang durchs Spiel',
  scenes,
  walk,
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
  onFoot: 'Zu Fuß losziehen',
};
