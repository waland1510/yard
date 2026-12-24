import { capital, uncapital } from '../grammar';
import type { Wording } from '../wording';
import { daily } from './daily';
import { burningLamps, stopsDative, stopsInWords } from './numbers';
import { nameOf, placeForms, whereIs } from './places';
import { themes } from './themes';

type CasePage = Wording['casePage'];

const HOW_MANY = ['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf'];

const inRaids: CasePage['book']['inRaids'] = (raids) => (raids === 1 ? 'mit 1 Razzia' : `mit ${raids} Razzien`);

const day = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('de-DE', { ...options, timeZone: 'UTC' });
const longDate: CasePage['longDate'] = (date) => day(date, { weekday: 'long', day: 'numeric', month: 'long' });

const narrowed: CasePage['narrowed'] = (before, after) => {
  if (after === 1) return 'Jetzt brennt nur noch eine Laterne. Hol ihn dir!';
  if (before === after) return `Nichts Neues. Es bleiben ${after}.`;
  const gone = before - after;
  return `${gone === 1 ? 'Ein Versteck fällt' : `${gone} Verstecke fallen`} weg. Es bleiben ${after}.`;
};

const film: CasePage['film'] = {
  band: 'Polizeifunk',
  dispatch: (hideout, caught) =>
    caught
      ? ['An alle Einheiten, an alle Einheiten.', `Wir haben ihn, ${whereIs(hideout)}.`, 'Saubere Arbeit. Ende.']
      : [
          'An alle Einheiten: Einsatz beendet.',
          `Er war die ganze Zeit ${whereIs(hideout)}.`,
          'Jetzt ist er über alle Berge.',
        ],
  kicker: { caught: 'Geschnappt!', escaped: 'Er ist entwischt' },
  near: (landmark) => `Nahe ${placeForms(landmark).dem}`,
  caught: (raid, of) => `Gefasst bei Razzia ${raid} von ${of}`,
  escaped: (raids) => `${raids} Razzien, keine Festnahme`,
};

const verdict: CasePage['verdict'] = {
  title: (raids, caught) => (caught ? daily.evidence.caught(raids) : daily.evidence.escaped),
  hideout: (hideout, landmark) =>
    `Er steckte ${whereIs(hideout)}${landmark ? `, nahe ${placeForms(landmark).dem}` : ''}.`,
  share: 'Ergebnis teilen',
  copied: 'Kopiert. Füg es ein, wo du willst.',
  another: 'Noch einen Fall spielen',
  watch: { caught: 'Festnahme ansehen', escaped: 'Aufnahme ansehen' },
  record: { played: 'Gespielt', caught: 'Gefasst', streak: 'Serie', best: 'Rekord' },
  percent: (share) => `${share}\u00a0%`,
  spread: 'Festnahmen nach Zahl der Razzien',
  next: (hours, minutes) => ({
    before: 'Nächster Fall in ',
    strong: hours > 0 ? `${hours} Std. ${minutes} Min.` : `${minutes} Min.`,
    after: '',
  }),
  filed: 'Liegt schon im Fallbuch, genau so, wie du ihn verlassen hast.',
  practice: 'Ein Übungsfall. Für deine Serie zählt er nicht.',
  old: 'Ein alter Fall. Für deine Serie zählt er nicht.',
  openCasebook: 'Fallbuch öffnen',
  fullGame: 'Jag ihn richtig, im großen Spiel',
  dayBefore: 'Den Fall davor öffnen',
};

const stamps: CasePage['book']['stamps'] = {
  caught: 'Gefasst',
  escaped: 'Entwischt',
  unsolved: 'Ungelöst',
  unfiled: 'Ohne Akte',
  open: 'Offen',
};

const book: CasePage['book'] = {
  tab: 'Dein Fallbuch: Mister X des Tages',
  title: 'Fallbuch',
  notes: 'Deine Bilanz',
  summary: (played, solved) => {
    if (played === 0) return 'Noch nichts gelöst. Nimm eine Akte, irgendeine.';
    if (solved === 0) return 'Er liegt in Führung. Unternimm was.';
    return solved === played ? 'An dir ist er noch nie vorbeigekommen.' : 'Ein Mann, sehr viele Hüte.';
  },
  record: { played: 'Gespielt', solved: 'Gelöst', streak: 'Serie', best: 'Rekord' },
  raids: ['Erste Razzia', 'Zweite Razzia', 'Dritte Razzia'],
  key: 'Der rote Faden hält eine Serie zusammen. Ein alter Fall verlängert sie nie.',
  late: (count) =>
    count === 1
      ? 'Mitgezählt ist 1 alter Fall, den du später nachgeholt hast.'
      : `Mitgezählt sind ${count} alte Fälle, die du später nachgeholt hast.`,
  unfiled: (count) =>
    count === 1
      ? '1 früheres Ergebnis zählt mit, nur den Tag hat niemand notiert.'
      : `${count} frühere Ergebnisse zählen mit, nur die Tage hat niemand notiert.`,
  empty: (first) => `Der erste Fall kommt am ${longDate(first)}.`,
  stamps,
  inRaids,
  number: (number) => `Nr. ${number}`,
  today: 'Heute',
  date: (date) => day(date, { weekday: 'short', day: 'numeric', month: 'short' }),
  card: ({ number, date, stamp, raids, playable }) => {
    const result = uncapital(stamps[stamp]) + (raids === null ? '' : ` ${inRaids(raids)}`);
    return `Fall ${number}, ${longDate(date)}: ${result}.${playable ? ' Spielen' : ''}`;
  },
};

export const casePage: CasePage = {
  home: 'Scotland Yard',
  today: 'Fall des Tages',
  casebook: 'Fallbuch',
  sound: { on: 'Ton an', off: 'Ton aus' },
  file: 'Fallakte',
  justForFun: 'Nur zum Spaß',
  longDate,
  title: 'Wo ist Mister X?',
  brief: (start, tickets) => ({
    before: 'Zuletzt gesehen ',
    strong: whereIs(start),
    after: `. Seitdem hat er ${HOW_MANY[tickets] ?? tickets} ${tickets === 1 ? 'Ticket' : 'Tickets'} benutzt:`,
  }),
  ticket: (number, ticket) =>
    `Ticket ${number}, ${themes.classic.transportationShort[ticket]}. Zeigen, wohin er damit gekommen sein könnte`,
  follow: {
    taxi: 'Folge dem Taxi',
    bus: 'Folge dem Bus',
    underground: 'Folge der U-Bahn',
    secret: 'Folge dem Geheimticket',
  },
  pick: 'Razzia: Laterne antippen',
  raid: (stop) => `Razzia ${whereIs(stop)}`,
  question: { first: 'Zeugen befragen', next: 'Nächsten Zeugen befragen' },
  intro: 'Folge seinen Tickets. Wo er sein könnte, geht eine Laterne an.',
  followed: (lamps) =>
    lamps === 1 ? 'Er kann nur an einer Haltestelle sein.' : `Er könnte an ${stopsDative(lamps)} sein.`,
  narrowed,
  missed: (before, after) => `Da ist er nicht. ${narrowed(before, after)}`,
  raidsLeft: (count) =>
    count === 1
      ? 'Noch eine Razzia. Geht sie schief, ist er weg.'
      : `Noch ${count} Razzien. Gehen alle schief, ist er weg.`,
  list: 'Haltestelle aus Liste wählen',
  lamps: 'Laternen an',
  spot: (stop, landmark) => (landmark ? `${nameOf(stop)}, nahe ${placeForms(landmark).dem}` : nameOf(stop)),
  aboutPractice: 'Ein zufälliger Fall, der nicht für deine Serie zählt.',
  aboutDaily: 'Ein Fall am Tag, für alle derselbe. Um Mitternacht kommt der nächste.',
  random: 'Zufälligen Fall spielen',
  empty: (stop, stops) => `${capital(whereIs(stop))} war niemand. Er ist ${stopsInWords(stops)} entfernt.`,
  quote: (words) => `„${words}“`,
  caseName: daily.evidence.caseName,
  film,
  verdict,
  picture: {
    name: 'Mister X des Tages',
    alt: (caseName, outcome, dare) => `Zum Teilen: ${caseName}. ${outcome}. ${dare}`,
    share: 'Bild teilen',
    save: 'Bild speichern',
    saved: 'Bild gespeichert. Es verrät nichts.',
  },
  map: {
    label: (lamps) => `Karte von London mit ${burningLamps(lamps)}`,
    lastSeen: 'Zuletzt hier',
  },
  book,
};
