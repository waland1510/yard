import { capital } from '../grammar';
import type { Wording } from '../wording';
import { daily } from './daily';
import { count, form, stops } from './numbers';
import { nameOf, placeForms, whereIs } from './places';
import { ticket } from './tickets';

type CasePage = Wording['casePage'];

const spots = (amount: number) => count(amount, { one: 'miejsce', few: 'miejsca', other: 'miejsc' });
const raids = (amount: number) => count(amount, { one: 'nalot', few: 'naloty', other: 'nalotów' });
const inRaids = (amount: number) => (amount === 1 ? 'w jednym nalocie' : `w ${amount} nalotach`);
const day = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('pl-PL', { ...options, timeZone: 'UTC' });
const longDate = (date: Date) => day(date, { weekday: 'long', day: 'numeric', month: 'long' });

const remain = (after: number) => `${form(after, { few: 'zostają', other: 'zostaje' })} ${after}`;

const narrowed: CasePage['narrowed'] = (before, after) => {
  if (after === 1) return 'Świeci się już tylko jedna latarnia. Idź po niego.';
  if (before === after) return `Nic nowego. Wciąż ${remain(after)}.`;
  const gone = before - after;
  return `${form(gone, { few: 'Odpadają', other: 'Odpada' })} ${spots(gone)}, ${remain(after)}.`;
};

const NUMBERS: Readonly<Record<number, string>> = { 3: 'trzy', 4: 'cztery', 5: 'pięć' };
const usedTickets = (amount: number) =>
  `${NUMBERS[amount] ?? amount} ${form(amount, { one: 'bilet', few: 'bilety', other: 'biletów' })}`;

const film: CasePage['film'] = {
  band: 'Kanał policyjny',
  dispatch: (hideout, caught) =>
    caught
      ? ['Do wszystkich patroli, do wszystkich patroli.', `Mamy go ${whereIs(hideout)}.`, 'Dobra robota. Kłaniam się.']
      : ['Do wszystkich patroli, wracać do bazy.', `Cały czas był ${whereIs(hideout)}.`, 'Szukaj wiatru w polu.'],
  kicker: { caught: 'Mamy cię, X!', escaped: 'Tyle go widzieli' },
  near: (landmark) => `Niedaleko ${placeForms(landmark).gen}`,
  caught: (raid, of) => `Ujęty w nalocie ${raid} z ${of}`,
  escaped: (amount) => `${raids(amount)}, zero aresztowań`,
};

const verdict: CasePage['verdict'] = {
  title: (amount, caught) => (caught ? daily.evidence.caught(amount) : daily.evidence.escaped),
  hideout: (hideout, landmark) =>
    `Ukrywał się ${whereIs(hideout)}${landmark ? `, niedaleko ${placeForms(landmark).gen}` : ''}.`,
  share: 'Udostępnij wynik',
  copied: 'Skopiowane. Wklej, gdzie chcesz.',
  another: 'Weź następną sprawę',
  watch: { caught: 'Obejrzyj aresztowanie', escaped: 'Obejrzyj nagranie' },
  record: { played: 'Sprawy', caught: 'Złapany', streak: 'Seria', best: 'Rekord' },
  percent: (share) => `${share}%`,
  spread: 'Aresztowania według liczby nalotów',
  next: (hours, minutes) => ({
    before: 'Następna sprawa za ',
    strong: hours > 0 ? `${hours} godz. ${minutes} min` : `${minutes} min`,
    after: '',
  }),
  filed: 'Wynik leży już w twojej kartotece. Nikt przy nim nie grzebał.',
  practice: 'To sprawa treningowa, więc nie liczy się do serii.',
  old: 'To stara sprawa, więc nie liczy się do serii.',
  openCasebook: 'Otwórz kartotekę',
  fullGame: 'Goń go naprawdę, w dużej grze',
  dayBefore: 'Otwórz sprawę z poprzedniego dnia',
};

const picture: CasePage['picture'] = {
  name: 'Codzienny Mister X',
  alt: (caseName, outcome, dare) => `Do udostępnienia: ${caseName}. ${outcome}. ${dare}`,
  share: 'Udostępnij obrazek',
  save: 'Zapisz obrazek',
  saved: 'Obrazek zapisany. Niczego nie zdradza.',
};

const stamps: CasePage['book']['stamps'] = {
  caught: 'Ujęty',
  escaped: 'Zbiegł',
  unsolved: 'Czeka',
  unfiled: 'Brak akt',
  open: 'Nowa',
};

const late = (amount: number) =>
  form(amount, {
    one: 'jedną starą sprawę rozegraną po terminie',
    few: `${amount} stare sprawy rozegrane po terminie`,
    other: `${amount} starych spraw rozegranych po terminie`,
  });

const unfiled = (amount: number) =>
  form(amount, {
    one: 'Do wyniku liczy się też jedna wcześniejsza sprawa, ale nikt nie zapisał, z którego dnia.',
    few: `Do wyniku liczą się też ${amount} wcześniejsze sprawy, ale nikt nie zapisał, z których dni.`,
    other: `Do wyniku liczy się też ${amount} wcześniejszych spraw, ale nikt nie zapisał, z których dni.`,
  });

const book: CasePage['book'] = {
  tab: 'Twoja kartoteka: Codzienny Mister X',
  title: 'Kartoteka',
  notes: 'Twoje wyniki',
  summary: (played, solved) => {
    if (played === 0) return 'Na razie pusto. Weź teczkę, obojętnie którą.';
    if (solved === 0) return 'Na razie prowadzi on. Zrób coś z tym.';
    return solved === played ? 'Jeszcze ani razu ci nie uciekł.' : 'Jeden człowiek, mnóstwo kapeluszy.';
  },
  record: { played: 'Sprawy', solved: 'Zamknięte', streak: 'Seria', best: 'Rekord' },
  raids: ['Pierwszy nalot', 'Drugi nalot', 'Trzeci nalot'],
  key: 'Czerwona nić łączy serię. Stare sprawy nigdy się do niej nie liczą.',
  late: (amount) => `Wynik obejmuje też ${late(amount)}.`,
  unfiled,
  empty: (first) => `Pierwsza sprawa rusza w dniu: ${longDate(first)}.`,
  stamps,
  inRaids,
  number: (number) => `Nr ${number}`,
  today: 'Dziś',
  date: (date) => day(date, { weekday: 'short', day: 'numeric', month: 'short' }),
  card: ({ number, date, stamp, raids: amount, playable }) => {
    const result = stamps[stamp].toLowerCase() + (amount === null ? '' : ` ${inRaids(amount)}`);
    return `Sprawa nr ${number}, ${longDate(date)}: ${result}.${playable ? ' Zagraj' : ''}`;
  },
};

export const casePage: CasePage = {
  home: 'Scotland Yard',
  today: 'Sprawa dnia',
  casebook: 'Kartoteka',
  sound: { on: 'Dźwięk wł.', off: 'Dźwięk wył.' },
  file: 'Akta sprawy',
  justForFun: 'Dla zabawy',
  longDate: (date) => capital(longDate(date)),
  title: 'Gdzie jest Mister X?',
  brief: (start, tickets) => ({
    before: 'Ostatnio widziany ',
    strong: whereIs(start),
    after: `. Od tamtej pory wykorzystał ${usedTickets(tickets)}:`,
  }),
  ticket: (number, kind) => `Bilet numer ${number}: ${ticket('classic', kind).nom}. Pokaż, dokąd mógł go zawieźć`,
  follow: {
    taxi: 'Śledź taksówkę',
    bus: 'Śledź autobus',
    underground: 'Śledź metro',
    secret: 'Śledź tajny bilet',
  },
  pick: 'Wskaż latarnię do nalotu',
  raid: (stop) => `Nalot: ${nameOf(stop)}`,
  question: { first: 'Przesłuchaj świadka', next: 'Przesłuchaj kolejnego świadka' },
  intro: 'Idź śladem biletów, a zapalą się wszystkie miejsca, w których może być.',
  followed: (lamps) => `Może być w ${lamps === 1 ? 'jednym miejscu' : `${lamps} miejscach`}.`,
  narrowed,
  missed: (before, after) => `Pudło. ${narrowed(before, after)}`,
  raidsLeft: (amount) =>
    amount === 1
      ? 'Został jeden nalot. Jeszcze jedno pudło i po zawodach.'
      : `${form(amount, { few: 'Zostały', other: 'Zostało' })} ${raids(amount)}. Same pudła i już go nie ma.`,
  list: 'Wybierz przystanek z listy',
  lamps: 'Zapalone latarnie',
  spot: (stop, landmark) => (landmark ? `${nameOf(stop)}, niedaleko ${placeForms(landmark).gen}` : nameOf(stop)),
  aboutPractice: 'Losowa sprawa, która nie liczy się do serii.',
  aboutDaily: 'Jedna sprawa dziennie, ta sama dla wszystkich. Nowa o północy.',
  random: 'Wylosuj sprawę',
  empty: (stop, away) => `${capital(whereIs(stop))} pusto. Mister X jest o ${stops(away, 'acc')} stąd.`,
  quote: (words) => `„${words}”`,
  caseName: daily.evidence.caseName,
  film,
  verdict,
  picture,
  map: {
    label: (lamps) => `Mapa Londynu, zapalone latarnie: ${lamps}`,
    lastSeen: 'Ostatni ślad',
  },
  book,
};
