import * as at from '../../core/landmark-nodes';
import type { Wording } from '../wording';
import { eitherOf, lamps } from './numbers';
import { boardForms, whereOnTheBoard } from './places';
import { setup } from './setup';
import { themes } from './themes';

type Training = Wording['training'];

const briefing: Training['briefing'] = {
  taxi: {
    says: 'Sie sind in der Baker Street. Nein, er ist nicht zu Hause. Mister X steckt irgendwo da draußen. Wo, weiß keiner.',
    task: 'Nehmen Sie ein Taxi zu einer Haltestelle mit grünem Ring. Da hält der Bus.',
  },
  tip: {
    says: 'Seine Tickets lässt er überall liegen, der Schmutzfink. Erst ein Taxi, dann die U-Bahn. Also ist er jetzt an einer U-Bahn-Station.',
    task: 'U-Bahn-Stationen haben einen roten Ring. Welcher Hinweis könnte stimmen?',
  },
  bus: {
    says: 'Trauen Sie nie nur einem Zeugen. Wo eine rote Laterne brennt, könnte Mister X sein.',
    task: 'Nehmen Sie den Bus zu einer Haltestelle mit Laterne.',
  },
  tube: {
    says: 'King’s Cross! Alle paar Runden muss er sein Gesicht zeigen. Hinterher!',
    task: 'Nehmen Sie die U-Bahn zu einer Haltestelle direkt neben ihm.',
  },
  secret: {
    says: 'Ein Geheimticket. Taxi, Bus oder U-Bahn? Das verrät er nicht. Also kriegt jeder Weg ab King’s Cross eine Laterne.',
    task: 'Stellen Sie sich an eine Laterne. Entweder er ist da, oder sie geht aus.',
  },
  arrest: {
    says: 'Die U-Bahn! Nur zwei Laternen hatten eine Station, und beide Linien führen zurück nach King’s Cross. Hat wohl seinen Schirm vergessen.',
    task: 'Nur noch eine Laterne. Holen Sie ihn sich!',
  },
};

const praise: Training['praise'] = {
  taxi: 'Wunderbar. Eine Fahrt, ein Ticket. Und die Quittung aufheben.',
  tip: 'Könnte er sein. Die hier allerdings auch alle.',
  bus: 'Hier ist er nicht, also geht die Laterne aus. Das nennt man Polizeiarbeit.',
  tube: 'Vorsicht, Bahnsteigkante. Und Vorsicht, Tauben.',
  secret: 'Hier auch nicht. Dobbs, Pike, Laternen ausmachen, aber zackig!',
  arrest: 'Hände hoch! Nein, beide!',
};

const tipOffs: Training['tipOffs'] = {
  [at.CAMDEN_MARKET]: {
    report: 'Mann streitet mit Taube',
    nudge: 'Ein grüner Ring, kein roter, also keine U-Bahn. Lassen Sie den Mann und seine Taube in Frieden.',
  },
  [at.PICCADILLY_CIRCUS]: { report: 'Sonnenbrille. Um Mitternacht', nudge: '' },
  [at.BUCKINGHAM_PALACE]: {
    report: 'Eine Wache hat geblinzelt',
    nudge: 'Der Palast hat keinen roten Ring, also keine U-Bahn. Und lassen Sie den armen Kerl blinzeln.',
  },
};

const ONLY_LAMP = 'Falsche Richtung! Zur Laterne! Es brennt nur eine.';

const wrongRide: Training['wrongRide'] = {
  taxi: {
    bus: 'Das ist ein Bus. Zum Bus kommen wir noch. Die dünne gelbe Straße, bitte.',
    underground: 'Das ist die U-Bahn. Erst laufen lernen, dann graben. Die dünne gelbe Straße.',
  },
  bus: {
    taxi: 'Schon wieder ein Taxi? Bin ich Krösus? Diesmal die grüne Straße.',
    underground: 'Hier fährt keine U-Bahn. Die grüne Straße, Grünschnabel.',
  },
  tube: {
    taxi: 'Mit dem Taxi? Bis Sie da sind, ist er in Rente. Die dicke rote Linie.',
    bus: 'Mit dem Bus? Da ist er längst in Brasilien. Die dicke rote Linie.',
  },
  secret: { underground: 'Immer mit der Ruhe, das ist ja meilenweit weg. Taxi oder Bus genügt.' },
  arrest: { taxi: ONLY_LAMP, underground: ONLY_LAMP },
};

const wrongStop: Training['wrongStop'] = {
  taxi: {
    any: 'Kein grüner Ring, kein Bus. Da stehen Sie bis Dienstag.',
    at: {
      [at.CAMDEN_MARKET]:
        'Eine Bushaltestelle, gut erkannt. Aber die Busse da fahren in die falsche Richtung. Nehmen Sie die andere.',
    },
  },
  bus: {
    any: 'Da ist es zappenduster. Nehmen Sie eine Haltestelle mit roter Laterne.',
    at: { [at.BAKER_STREET]: 'Da kommen wir doch gerade her. Nehmen Sie eine Haltestelle mit roter Laterne.' },
  },
  tube: {
    any: 'Das führt von ihm weg. Eine klassische Anfängertechnik.',
    at: {
      [at.BAKER_STREET]: 'Guter Gedanke, aber da ist schon Pike unterwegs. Sie nehmen die andere Seite.',
      [at.MILE_END]: 'Das führt von ihm weg. Er schreibt Ihnen dann eine Postkarte.',
    },
  },
  secret: {
    any: 'Da brennt keine Laterne. Sie würden eine Hecke verhaften.',
    at: { [at.KINGS_CROSS]: 'Da ist er doch gerade weg. King’s Cross ist der einzige Ort, an dem er nicht ist.' },
  },
  arrest: { any: ONLY_LAMP },
};

const hints: Training['hints'] = {
  taxi: 'Ich habe Ihnen Haltestelle 23 eingekreist.',
  bus: 'Ich habe Ihnen den Oxford Circus eingekreist.',
  tube: 'Ich habe Ihnen den Piccadilly Circus eingekreist.',
  secret: 'Ich habe Ihnen Haltestelle 78 eingekreist.',
  arrest: 'Ich habe Ihnen King’s Cross eingekreist.',
};

const ending: Training['ending'] = {
  title: 'Dingfest gemacht!',
  says: 'Festnahme am Bahnhof King’s Cross, Anreise per Bus. Nicht übel, Grünschnabel. Ich habe schon allen erzählt, dass Sie das von mir haben.',
  detective: {
    name: 'Richtig spielen',
    about: 'Als Detektiv, gegen einen gerisseneren Mister X',
    busy: 'Team wird gerufen…',
  },
  fugitive: {
    name: 'Lieber Mister X sein',
    about: 'Fünf Detektive sind hinter dir her',
    busy: 'Verkleidung wird gepackt…',
  },
  refused: setup.challenge.refused,
  again: 'Noch mal spielen',
  toTitle: 'Zur Startseite',
  back: 'Zurück',
};

export const training: Training = {
  title: 'Dein erster Fall',
  home: 'Scotland Yard',
  sound: { on: 'Ton an', off: 'Ton aus' },
  radio: 'Polizeifunk',
  step: (number, of) => `Schritt ${number} von ${of}`,
  start: 'Dienst antreten',
  skip: 'Überspringen',
  chief: 'Chefinspektor Mudge',
  colleagues: { detective2: 'Dobbs', detective3: 'Pike' },
  welcome:
    'Neu hier, was? Großartig. Ihr Vorgänger ist in die Themse gefallen. Mister X ist auf freiem Fuß, und Sie machen ihn dingfest.',
  briefing,
  praise,
  tipOffs,
  wrongRide,
  wrongStop,
  tooFar: [
    'Da kommen Sie nicht in einem Rutsch hin. Nehmen Sie eine Straße, die bei Ihnen losgeht.',
    'Ehrgeizig. Aber immer eine Straße nach der anderen, wie wir alle.',
    'Von hier führt keine Straße dorthin. Glauben Sie mir, ich habe mich schon in allen verlaufen.',
  ],
  alreadyThere: 'Da sind Sie schon. Hervorragende Arbeit.',
  taken: 'Pro Haltestelle nur ein Detektiv. Sonst gibt es Gezänk.',
  hints,
  sighted: 'Mister X gesichtet',
  hisTickets: 'Tickets von Mister X',
  surfaces: 'Zeigt sich',
  yourTickets: 'Deine Tickets',
  stamp: 'Dingfest',
  map: {
    label: (here, lit) => `Karte von London bei Nacht, ${lamps(lit)} an. Du bist ${whereOnTheBoard(here)}`,
    stop: (rides, stop, lit) =>
      `${eitherOf(rides.map((ride) => themes.classic.transportation[ride]))} ${boardForms(stop).zu}${lit ? ', Laterne an' : ''}`,
    you: 'Du',
  },
  ending,
  invitation: {
    newcomer: { name: 'Neu hier? Spiel deinen ersten Fall', about: 'Zwei Minuten, eine Festnahme' },
    again: 'Ersten Fall noch mal spielen',
  },
};
