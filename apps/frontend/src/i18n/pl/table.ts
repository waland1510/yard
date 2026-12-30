import type { Ride } from '../en/table';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { form, rounds, stops } from './numbers';
import { declined } from './people';
import { labelOf, placeForms } from './places';
import { fare, missing, stock, ticket, ticketName } from './tickets';

type Table = Wording['table'];

const ago = (count: number) => (count === 1 ? 'rundę temu' : `${rounds(count, 'acc')} temu`);

const wait: Table['briefing']['wait'] = ({ rounds: away, nextMove }) => {
  if (away === 0) return 'w tej rundzie';
  if (nextMove) return 'za jeden ruch';
  return away === 1 ? 'za rundę' : `za ${rounds(away, 'acc')}`;
};

const LENGTHS: Table['length']['names'] = { quick: 'Szybka gra', full: 'Pełna gra' };
const lasts = (total: number, minutes: number) => `${rounds(total)}, około ${minutes} minut`;

const length: Table['length'] = {
  names: LENGTHS,
  lasts,
  line: (game, total, minutes) => `${LENGTHS[game]}: ${lasts(total, minutes)}`,
};

const leftAfter = ({ left }: Ride) =>
  `${form(left - 1, { one: 'zostanie', few: 'zostaną', other: 'zostanie' })} ${left - 1}`;
const way = ({ by, to }: Ride) => `${ticketName(to.theme, by)} ${placeForms(to).to}, przystanek ${to.node}`;
const lacking = ({ paying, to }: Ride) => capital(missing(to.theme, paying));

const rides: Table['rides'] = {
  row: (ride) => {
    if (ride.guard) return `${way(ride)}. Zajęte: stoi tam ${ride.guard.name}`;
    return `${way(ride)}. ${ride.left > 0 ? stock(ride.to.theme, ride.paying, ride.left) : lacking(ride)}`;
  },
  refusal: (ride) => (ride.guard ? `Stoi tam ${ride.guard.name}` : lacking(ride)),
  cost: ({ paying, to }) => `${ticketName(to.theme, paying)} ×1`,
  leftAfter,
  setOff: { click: 'lub kliknij, by ruszyć', tap: 'Dotknij, by ruszyć' },
  walkOut: 'Wyjdź i się rozejrzyj',
  sign: (ride) => {
    if (ride.guard) return `${way(ride)}. Stoi tam ${ride.guard.name}`;
    if (ride.left <= 0) return `${way(ride)}. ${lacking(ride)}`;
    return `${way(ride)}. Koszt: ${fare(ride.to.theme, ride.paying)}, ${leftAfter(ride)}`;
  },
  tooltip: (to, ways) => {
    const guard = ways.find((ride) => ride.guard)?.guard;
    if (guard) return `${labelOf(to)}\nStoi tam ${guard.name}`;
    const lines = ways.map((ride) => {
      const name = ticketName(to.theme, ride.by);
      if (ride.left <= 0) return `${name}, ${ride.paying === ride.by ? 'brak biletu' : missing(to.theme, ride.paying)}`;
      const paidWith = ride.paying === ride.by ? '' : `${ticket(to.theme, ride.paying).nom}, `;
      return `${name}, ${paidWith}${leftAfter(ride)}`;
    });
    return [labelOf(to), ...lines].join('\n');
  },
};

const moves: Table['moves'] = {
  label: 'Możliwe ruchy',
  title: 'Ruchy',
  count: (count) => `Ruchy: ${count}`,
  notYet: 'Jeszcze nie twoja kolej. Gdy przyjdzie, znajdziesz tu swoje ruchy.',
  guarded: (guard) => `Stoi tam ${guard.name}`,
  noTicket: 'brak biletu',
  left: (count) => `×${count}`,
};

const dock: Table['dock'] = {
  label: 'Panel gry',
  collapse: 'Zwiń panel',
  expand: 'Rozwiń panel',
  caseName: (code) => `Sprawa ${code}`,
  title: (name, round, of) => `${name} · Runda ${round} z ${of}`,
  squad: 'Ekipa',
  trail: 'Trop',
  trailRound: (round) => `R${round}`,
  rail: (round, of) => `R ${round} / ${of}`,
  waiting: 'Czekamy na grę…',
};

const briefing: Table['briefing'] = {
  label: 'Odprawa przed ruchem',
  nextReveal: 'Ujawnienie',
  wait,
  noneLeft: 'już nie będzie',
  lastSeen: 'Ostatni ślad',
  round: (round) => `runda ${round}`,
  notYet: 'na razie żaden',
  since: 'Od tamtej pory',
  soFar: 'Dotychczas',
  none: 'nic',
  tickets: 'Twoje bilety',
};

const paid: Table['trail']['paid'] = (theme, by, double) =>
  `${ticketName(theme, by)}${double ? `, ${ticket(theme, 'double').nom}` : ''}`;

const seats: Table['seats'] = {
  ai: 'AI',
  you: 'TY',
  turn: 'RUCH',
  backToYours: 'Wróć na swoje miejsce',
  viewAs: (who) => `Zobacz planszę oczami ${declined(who).gen}`,
  lastTicket: 'Ostatni bilet',
  tickets: (theme, kind, count) => `${ticketName(theme, kind)}: ${count}`,
};

const trail: Table['trail'] = {
  title: (fugitive) => `Trop ${declined(fugitive).gen}`,
  reveals: (on) => `Widać: ${on.join(' · ')}`,
  paid,
  paidIn: (round, theme, by, double) => `Runda ${round}: ${paid(theme, by, double)}`,
  paidAt: (at, by, double) => `${paid(at.theme, by, double)}, ${labelOf(at)}`,
  played: 'ruch',
  reveal: 'ujawnienie',
  current: 'teraz',
};

const turn: Table['turn'] = {
  yours: 'Twój ruch',
  of: (who) => `Ruch: ${who.name}`,
};

const pills: Table['pills'] = {
  round: 'Runda',
  roundOf: (round, of) => `Runda ${round} z ${of}`,
  over: 'Koniec gry',
  map: 'Mapa',
  street: 'Ulica',
  toMap: 'Otwórz mapę',
  toStreet: 'Przejdź na widok ulicy',
  tabKey: 'Tab',
  spaceKey: 'Spacja',
  skip: 'Pomiń',
  skipRide: 'Pomiń przejazd',
  seenNow: (fugitive, round) => `${fugitive.name} na widoku · runda ${round}`,
  seenNext: (fugitive, when) => `${fugitive.name} pokaże się ${wait(when)}`,
  demo: 'Demo',
  demoHint: 'Tu nie ma ani serwera, ani graczy AI',
};

const specials: Table['specials'] = {
  secretHint: 'Ukryj, czym jedziesz w tym ruchu',
  doubleHint: 'Zrób dwa ruchy w jednej turze',
  secondMove: 'Zrób drugi ruch',
  gifts: {
    classic: [
      { note: 'Zapasowe wąsy. Nie nosić obu par naraz.', from: 'Twój krawiec' },
      { note: 'Kanapki. Te z serem są dla zmyłki.', from: 'Mama' },
      { note: 'Po przeczytaniu spalić. Uwaga na firanki.', from: 'Przyjaciel z Yardu' },
      { note: 'Parasol, nieodebrany od 1887 roku. Do twarzy ci z nim.', from: 'Biuro Rzeczy Znalezionych' },
      { note: 'Czynsz w piątek. Proszę do tego czasu pozostać na wolności.', from: 'Twoja gospodyni' },
    ],
    'harry-potter': [
      { note: 'Włóż pelerynę, Bella. Śmiech zostaw w domu.', from: 'Narcyza' },
      { note: 'Niewidzialna nie znaczy cicha.', from: 'Lucjusz' },
      { note: 'Peleryna z wypożyczalni. Za przypalenia doliczamy.', from: 'Borgin i Burkes' },
      { note: 'Widać ci buty. Bardzo w twoim stylu.', from: 'Narcyza' },
      { note: 'Nie rzucaj uroków na sowę. Ona tylko nosi pocztę.', from: 'Sowia Poczta' },
    ],
    barbie: [
      { note: 'Ciemne okulary pod dachem. Nikt nie zapyta.', from: 'Twoja stylistka' },
      { note: 'Wąsy nosimy pod nosem, skarbie.', from: 'Perukarnia' },
      { note: 'Nowe włosy, nowe imię, ten sam błysk.', from: 'Twoja stylistka' },
      { note: 'Jakby ktoś pytał, jesteś lampą.', from: 'Twoja psiapsiółka' },
      { note: 'Brokat to nie przebranie. Włóż go mimo wszystko.', from: 'Twoja psiapsiółka' },
    ],
    'hunger-games': [
      { note: 'Świeża róża. Poprzednia wyglądała na zdenerwowaną.', from: 'Pański ogrodnik' },
      { note: 'Proszę zniknąć z klasą, panie prezydencie. Broda do góry!', from: 'Effie' },
      { note: 'To zupa. Została skosztowana. Dwukrotnie.', from: 'Kuchnia' },
      { note: 'Białe rękawiczki. Proszę nie dotykać Kapitolu.', from: 'Pański krawiec' },
      { note: 'Uśmiech, proszę. Jest pan na żywo w dwunastu dystryktach.', from: 'Caesar' },
    ],
    toronto: [
      { note: 'W tym płaszczu zmieści się was trzech. Mierzyłem.', from: 'Twój krawiec' },
      { note: 'Jedź zastępczym. Jeszcze nikt go nie znalazł.', from: 'Stały pasażer' },
      { note: 'Pół pączka. Za drugie pół przepraszam.', from: 'Twój kuzyn' },
      { note: 'Bilet przesiadkowy z 1987 roku. A nuż się uda.', from: 'Gord' },
      { note: 'Nowa pokrywa na zielonym kuble. Powodzenia.', from: 'Urząd Miasta' },
    ],
  },
};

const cards: Table['cards'] = {
  button: 'Wizytówka',
  ready: 'Gotowa',
  hint: 'Zostaw tu detektywom kilka ciepłych słów',
  leaving: (taunt) => `Zostawiasz: „${taunt}” Kliknij, żeby zabrać.`,
  label: 'Zostaw wizytówkę',
  title: 'Zostaw wizytówkę na tym przystanku',
  about: 'Kto ją znajdzie, dowie się też, w której rundzie tu jesteś.',
  own: 'Napisz własną',
  ownLabel: 'Napisz własną wizytówkę',
  use: 'Użyj',
  putAway: 'Schowaj wizytówkę',
  postmark: 'Runda',
  postmarkAtStart: 'Start',
};

const lastSeen: Table['map']['lastSeen'] = (roundsAgo) =>
  roundsAgo === 0 ? 'Widziano tu przed chwilą' : `Widziano tu ${ago(roundsAgo)}`;

const map: Table['map'] = {
  city: (theme) => (theme === 'toronto' ? 'Toronto' : 'Londyn'),
  mottoes: {
    classic: 'nocą',
    'harry-potter': 'nie dla mugoli',
    barbie: 'w blasku marzeń',
    'hunger-games': 'z rozkazu Kapitolu',
    toronto: 'możliwe opóźnienia',
  },
  river: (theme) => (theme === 'toronto' ? 'Potężny Don' : 'Tamiza'),
  label: (theme) => `Mapa nocnego ${theme === 'toronto' ? 'Toronto' : 'Londynu'}`,
  piece: (who, at) => `${who.name}, ${labelOf(at)}`,
  youAreHere: (at) => `Tu jesteś: ${labelOf(at)}`,
  tag: (round) => `runda ${round}`,
  lastSeen,
  lastSeenAt: (roundsAgo, at) => `${lastSeen(roundsAgo)}: ${labelOf(at)}`,
  whereIs: (fugitive, reader) => (reader === 'fugitive' ? 'Co wiedzą' : `Gdzie jest ${fugitive.name}?`),
  whereIsHint: (fugitive, reader) =>
    reader === 'fugitive'
      ? 'Zapal wszystkie przystanki, na których mogą cię szukać detektywi'
      : `Zapal wszystkie przystanki, na których może być ${fugitive.name}`,
  dispatch: {
    closing: 'Krąg się zacieśnia!',
    lock: 'Tylko jeden możliwy przystanek!',
    near: 'O przystanek od miejsca obserwacji!',
  },
  couldBeAt: (count) => stops(count),
  afterMove: 'Po twoim ruchu',
  afterMoveHint: 'Ile przystanków będą mieć do przeszukania, zależnie od biletu',
  afterRide: (theme, paying, count) => `${ticketName(theme, paying)}: ${stops(count)}`,
  pin: 'Wbij pinezkę',
  pinning: 'Wybierz przystanek',
  pinHint: 'Pokaż ekipie swój typ. Dotknij własnej pinezki, żeby ją zdjąć.',
  key: 'Legenda',
  roadsOn: 'Wskaż przystanek, żeby zobaczyć, dokąd można z niego pojechać dalej',
  roadsOnTouch: 'Przytrzymaj przystanek, żeby zobaczyć, dokąd można z niego pojechać dalej',
  googleFailed: 'Mapy Google się nie ładują, więc zostaje mapa nocna',
  lookAround: 'Rozejrzyj się',
  lookAroundHint: 'Kliknij przystanek prawym przyciskiem, żeby się tam rozejrzeć',
  streetViewHint: 'Kliknij przystanek prawym przyciskiem, żeby otworzyć Street View',
  streetView: 'Widok ulicy',
  close: 'Zamknij',
  tours: {
    stops: 'Przystanki',
    stopsHint: (count) => `Odwiedź każdy przystanek, zdjęcie po zdjęciu. Wszystkich jest ${count}.`,
    pubs: 'Puby',
    pubsHint: 'Odwiedź 815 londyńskich pubów. Wyłącznie służbowo.',
    place: (name, number, of) => `${name} (${number}/${of})`,
    previous: 'Wstecz',
    next: 'Dalej',
  },
  coin: (detective) => (detective === null ? 'X' : `D${detective}`),
};

const street: Table['street'] = {
  preparing: (theme) => (theme === 'toronto' ? 'Następna ulica przyjedzie za dwie minuty…' : 'Mgła się podnosi…'),
  preparingLong: 'Za pierwszym razem to chwilę trwa. Potem ulice pojawiają się od razu.',
  here: 'Tu jesteś',
  tickets: 'Twoje bilety',
  lookHint: 'Kliknij ulicę, żeby się rozejrzeć',
  thumb: { walk: 'Idź', jump: 'Skocz', crouch: 'Kucnij', torch: 'Latarka' },
};

const intro: Table['intro'] = {
  kicker: 'Scotland Yard · Twoimi oczami',
  title: 'Ruszaj w pościg',
  text: (theme) =>
    theme === 'toronto'
      ? 'Toronto czeka. Jest do tego przyzwyczajone.'
      : 'Londyn czeka. Rozejrzyj się, zanim on zauważy ciebie.',
  controls: 'Sterowanie w widoku ulicy',
  mouse: [
    ['Mysz', 'Rozglądasz się'],
    ['↑ ← ↓ →', 'Idziesz i skręcasz, a z Shiftem biegniesz. W A S D też działają'],
    ['E', 'Wsiadasz do tego, na co patrzysz. Klik też działa'],
    ['H', 'Wszystkie klawisze'],
    ['Esc', 'Mysz odzyskuje wolność'],
  ],
  touch: [
    ['Palec', 'Przesuń, żeby się rozejrzeć'],
    ['Gałka', 'Idziesz, a na skraju biegniesz'],
    ['Dotknij', 'Wybierasz pojazd'],
  ],
  enter: 'Wyjdź na ulicę',
  outside: 'Albo kliknij poza tą kartą, żeby zacząć',
};

const sighting: Table['sighting'] = {
  label: 'Ujawnienie',
  band: 'Kanał policyjny',
  bandForFugitive: 'Kanał policyjny, podsłuch',
  corner: (round) => `Runda ${round}`,
  kicker: (fugitive) => `Widziano ${declined(fugitive).acc}`,
  kickerForFugitive: 'Widać cię',
  at: (stop, near) => `Przystanek ${stop.node}, niedaleko ${placeForms(near).gen}`,
  arrived: (theme, by) => (by ? `Przyjazd: ${ticket(theme, by).nom}` : 'Przyjazd: nie wiadomo czym'),
  nearest: (hunter, away) => `${hunter.name}: ${stops(Math.max(1, away))} stąd`,
  next: (away) => `Następne ujawnienie za ${rounds(away, 'acc')}`,
  suspect: 'Cel',
  live: 'Na żywo',
  still: 'Kadr',
  camera: (number) => `Kam. ${number}`,
  searching: 'Szukam…',
  skip: 'Pomiń',
  portrait: {
    classic: 'Poszukiwany przez Yard',
    'harry-potter': 'List gończy Ministerstwa',
    barbie: 'Przyłapana!',
    'hunger-games': 'Prezydent Panem',
    toronto: 'Prosimy nie dokarmiać',
  },
};

const toasts: Table['toasts'] = {
  dismiss: 'Zamknij',
  confirmed: 'Centrala · Ujawnienie potwierdzone',
  escaped: (fugitive) => `${fugitive.name} ucieka z miasta`,
  captured: (fugitive) => `${fugitive.name} w kajdankach!`,
  over: 'Koniec gry',
  connection: (theme) =>
    theme === 'toronto' ? 'Stoimy z powodu awarii sygnalizacji…' : 'Trzaski na linii z Yardem. Chwileczkę…',
  notYourTurn: (who) => `Spokojnie, nie pali się. Teraz ruch ma ${who.name}.`,
};

const refusals: Table['refusals'] = {
  'no-ticket': 'Nie masz już biletu na ten przejazd',
  'detective-collision': 'Stoi tam już detektyw',
  'node-occupied': 'Stoi tam już detektyw',
  'invalid-connection': 'Stąd nic tam nie jeździ',
  'not-your-turn': 'Jeszcze nie twoja kolej',
  'no-secret-tickets': 'Nie masz już tajnych biletów',
  'no-double-tickets': 'Nie masz już podwójnych ruchów',
  'no-second-half': 'Stamtąd nie byłoby drugiego ruchu. Zachowaj podwójny na później.',
  'river-not-allowed': 'Detektywom nie wolno korzystać z rzeki',
  'secret-not-allowed': 'Detektywi nie mają tajnych biletów. Oficjalnie.',
  'double-not-allowed': 'Detektywi nie ruszają się dwa razy z rzędu',
  'no-such-node': 'Takiego przystanku nie ma na żadnej naszej mapie',
};

const phone: Table['phone'] = {
  lost: 'Drugi ekran zamilkł. Możesz grać dalej tutaj.',
  moveThere: 'Zrób ruch na telefonie',
  connecting: 'Łączę z komputerem…',
  pairAgain: 'Na komputerze wybierz „Rozłącz”, jeśli widać ten przycisk, a potem „Połącz telefon” w ustawieniach.',
};

const lobby: Table['lobby'] = {
  title: 'Kto przyjdzie?',
  about: 'Wyślij znajomym link. Na wolnych miejscach gra AI, a spóźnialskim grzecznie ustępuje.',
  you: 'Ty',
  ready: 'W gotowości',
  ai: 'AI',
  empty: 'Wolne miejsce',
  invite: 'Zaproś znajomych',
  copied: 'Link skopiowany',
  start: 'Zacznij teraz',
  starting: 'Zaczynamy…',
  aiPlays: (empty) => (empty === 1 ? 'AI gra na wolnym miejscu' : `AI gra na ${empty} wolnych miejscach`),
};

const join: Table['join'] = {
  invited: 'Zaproszenie do gry',
  pick: 'Wybierz wolne miejsce. Jeśli gra na nim AI, ustąpi ci od ręki.',
  full: 'Wszystkie miejsca są zajęte. Gdy ktoś wyjdzie, jedno się zwolni.',
  aiPlays: 'Gra tu AI',
  takenBy: (player) => `Zajęte: ${player ?? 'inny gracz'}`,
  taken: (player) => (player ? `zajęte · ${player}` : 'zajęte'),
  name: 'Twoje imię',
  enter: 'Dołącz do gry',
};

const invite: Table['invite'] = {
  message: 'Pomóż mi złapać Mistera X. Twoje miejsce czeka:',
  label: 'Zaproś kogoś',
  hint: 'Zaproś kogoś do tej gry',
  copied: 'Link z zaproszeniem skopiowany',
  failed: 'Nie udało się skopiować linku',
};

const call: Table['call'] = {
  label: 'Uczestnicy rozmowy',
  join: 'Dołącz',
  joining: 'Łączę…',
  others: (count) => `${count} na linii`,
  you: 'Ty',
  mute: 'Wycisz mikrofon',
  unmute: 'Włącz mikrofon',
  muted: 'Mikrofon wyciszony',
  cameraOn: 'Włącz kamerę',
  cameraOff: 'Wyłącz kamerę',
  show: 'Pokaż rozmowę',
  collapse: 'Zwiń rozmowę',
  leave: 'Rozłącz się',
  connecting: 'łączenie…',
  errors: {
    audioOnly: 'Nie ma kamery. Słychać cię, ale nie widać.',
    insecure: 'Kamera i mikrofon wymagają HTTPS albo localhost',
    neither: 'Nie ma kamery ani mikrofonu, ale możesz patrzeć i słuchać',
    camera: 'Kamera niedostępna',
    microphone: 'Mikrofon niedostępny',
  },
};

const impersonation: Table['impersonation'] = {
  kicker: 'GRASZ JAKO',
  back: 'Wróć na swoje miejsce',
};

const serverWait: Table['serverWait'] = {
  title: 'Budzimy Scotland Yard…',
  slow: 'Nocna zmiana przysypia, kiedy nic się nie dzieje. To może potrwać do minuty.',
  verySlow: 'Dyżurny ma dziś wyjątkowo mocny sen. Gra ruszy, gdy tylko ktoś odbierze.',
  cancel: 'Wróć do menu',
};

const cabin: Table['cabin'] = {
  licence: 'Licencja na przewóz czterech osób i jednej tajemnicy',
  hired: 'ZAJĘTA',
  offDuty: 'ZJAZD',
  notInService: 'Zjazd do zajezdni',
  stopping: 'NA ŻĄDANIE',
  brace: 'ŁAP SIĘ',
  doors: 'Nie opierać kapeluszy o drzwi',
  boat: 'CICHA FALA',
  pinkBoat: 'PERŁA RÓŻU',
  capitolBoat: 'NAGIETEK',
  headline: 'ŚLAD ZAGINĄŁ',
  story: 'Policja bezradna. Winne kapelusze.',
};

const system: Table['system'] = {
  soundOn: 'Włącz dźwięk (S)',
  soundOff: 'Wyłącz dźwięk (S)',
  mute: 'Wycisz wszystko',
  settings: 'Ustawienia',
  settingsHint: 'Ustawienia (O)',
};

const crash: Table['crash'] = {
  title: 'Trop się urwał',
  text: 'Coś się zepsuło i to nie twoja wina. Wczytaj grę ponownie, a pościg powinien ruszyć tam, gdzie stanął.',
  reload: 'Wczytaj grę ponownie',
  leave: 'Wróć na stronę startową',
};

export const table: Table = {
  anonymous: 'Gracz',
  length,
  rides,
  moves,
  dock,
  briefing,
  seats,
  trail,
  turn,
  pills,
  specials,
  cards,
  map,
  street,
  intro,
  sighting,
  toasts,
  refusals,
  phone,
  lobby,
  join,
  invite,
  call,
  impersonation,
  serverWait,
  cabin,
  system,
  crash,
};
