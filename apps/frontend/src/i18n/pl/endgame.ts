import type { ThemeName } from '../../core/theme-registry';
import type { Ending } from '../en/endgame';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf, count, kilometres, rounds } from './numbers';
import { agree, declined } from './people';
import { labelOf, nameOf, whereIs } from './places';
import { ticket, ticketName } from './tickets';

const overCity = (theme: ThemeName) => (theme === 'toronto' ? 'Toronto' : 'Londynem');

type Endgame = Wording['endgame'];

const distance = (miles: number) => `${kilometres(miles)} km`;
const points = (amount: number) => count(amount, { one: 'punkt', few: 'punkty', other: 'punktów' });
const sightings = (amount: number) => count(amount, { one: 'ujawnienie', few: 'ujawnienia', other: 'ujawnień' });
const onDay = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });

const page: Endgame['page'] = {
  cornered: 'W potrzasku!',
  victory: 'Zwycięstwo',
  wins: (winner) => `${winner.name} wygrywa`,
  share: 'Udostępnij pierwszą stronę',
  challenge: 'Rzuć komuś wyzwanie',
  watch: 'Obejrzyj ucieczkę',
  next: 'Kolejna gra z SI',
  play: 'Zagraj ponownie',
  switchSides: 'Zmień stronę',
  raise: 'Podnieś stawkę',
  highest: 'Najwyższy poziom',
  rookie: 'Nowicjusz',
  again: 'Nowa gra',
  medals: 'Zdobyte medale',
  saved: 'Pierwsza strona zapisana',
  notPrinted: 'Maszyny drukarskie się zacięły. Pierwszej strony tym razem nie będzie.',
  challengeCopied: 'Wyzwanie skopiowane. Wklej je komuś, komu się należy.',
  challengeFailed: 'Nie udało się wysłać wyzwania',
};

const verdict: Endgame['verdict'] = {
  won: 'Wygrana',
  lost: 'Przegrana',
  title: ({ kind }, fugitive) => {
    if (kind === 'cornered') return 'W potrzasku!';
    return kind === 'caught' ? agree(fugitive, 'Złapany!', 'Złapana!') : 'Na wolności!';
  },
  story: ({ ending, fugitive, at, round, by }) => {
    const who = declined(fugitive);
    if (ending.kind === 'escaped')
      return `Po ${rounds(round, 'loc')} ${who.nom} nadal na wolności. Ostatni przystanek: ${labelOf(at)}.`;
    if (ending.kind === 'cornered')
      return `Runda ${round}. ${who.nom} w potrzasku ${whereIs(at)}: wszystkie wyjścia ${ending.wall.length === 1 ? 'blokuje' : 'blokują'} ${allOf(ending.wall.map(({ name }) => name))}.`;
    const ride = by ? ` ${ticket(fugitive.theme, by).ins}` : '';
    return `Runda ${round}. ${ending.captor.name} przybywa${ride} i łapie ${who.acc} ${whereIs(at)}.`;
  },
  film: 'Krótki film z całego pościgu, razem z tajnymi ruchami.',
};

const film: Endgame['film'] = {
  label: 'Film z ucieczki',
  skip: 'Przejdź do pierwszej strony',
  suspect: 'Cel',
  opening: {
    kicker: (ending, fugitive) => `${verdict.title(ending, fugitive)} A było to tak.`,
    title: 'Ucieczka',
    route: (fugitive) => `Prawdziwa trasa ${declined(fugitive).gen}, nigdy dotąd niepokazywana`,
  },
  finale: {
    facts: ({ rounds: lasted, miles, ending }) => {
      const how: Record<Ending['kind'], string> = {
        cornered: ending.kind === 'cornered' ? `drogi odcięte: ${allOf(ending.wall.map(({ name }) => name))}` : '',
        caught: ending.kind === 'caught' ? `kajdanki zakłada ${ending.captor.name}` : '',
        escaped: 'nadal na wolności',
      };
      return `${rounds(lasted)} · ${distance(miles)} · ${how[ending.kind]}`;
    },
  },
  recording: 'Rec',
  camera: (number, at) => `Kam. ${number} · ${nameOf(at)}`,
  round: (round) => `Runda ${round}`,
  ride: (theme, by, secretly) =>
    secretly
      ? `${ticketName(theme, 'secret')} · a tak naprawdę ${ticket(theme, by).nom}`
      : capital(ticket(theme, by).ins),
  close: (gap) => (gap === 1 ? 'O przystanek' : 'O dwa przystanki'),
  unaware: (hunter) => `${hunter.name} niczego nie zauważa`,
};

const ENDED: Record<Ending['kind'], string> = { cornered: 'W potrzasku', caught: 'Wpadka', escaped: 'Zniknięcie' };

const keepsake: Endgame['keepsake'] = {
  chart: { open: 'Zobacz swoją mapę nieba', title: 'Mapa nieba' },
  album: { open: 'Otwórz album z naklejkami', title: 'Album z naklejkami' },
  score: { open: 'Zobacz kartę ocen organizatorów', title: 'Karta ocen organizatorów' },
  save: 'Zapisz obrazek',
  saved: 'Obrazek zapisany',
  failed: 'Nie udało się zapisać obrazka',
  close: 'Zamknij',
  stars: {
    kicker: 'NOWY GWIAZDOZBIÓR',
    drawnBy: (fugitive) => `Nad ${overCity(fugitive.theme)} rysuje ${fugitive.name}`,
    star: (seen, ended) =>
      [
        ...(seen.length ? [`${seen.length === 1 ? 'runda' : 'rundy'} ${seen.join(', ')}`] : []),
        ...(ended ? [ENDED[ended]] : []),
      ].join(' · '),
    facts: ({ rounds: lasted, miles, sightings: seen, ending }, date) => {
      const how: Record<Ending['kind'], string> = {
        cornered: ending.kind === 'cornered' ? `drogę odcina ${ending.wall[0].name}` : '',
        caught: ending.kind === 'caught' ? `kajdanki zakłada ${ending.captor.name}` : '',
        escaped: 'nadal na wolności',
      };
      return [rounds(lasted), distance(miles), sightings(seen), how[ending.kind], onDay.format(date)].join('  ·  ');
    },
    label: (name, fugitive, facts) =>
      `${name}: gwiazdozbiór, który nad ${overCity(fugitive.theme)} rysuje ${fugitive.name}. ${facts}.`,
  },
  stickers: {
    title: (fugitive) => `Wielka ucieczka: ${fugitive.name}`,
    tally: (earned, of, lasted, date) => `Naklejki: ${earned} z ${of}  ·  ${rounds(lasted)}  ·  ${onDay.format(date)}`,
    label: (fugitive, of, earned) =>
      `Album z naklejkami ${declined(fugitive).gen}, ${earned.length} z ${of}: ${earned.map(({ title, note }) => `${title}, ${note}`).join('; ')}.`,
  },
  scorecard: {
    kicker: 'KARTA OCEN ORGANIZATORÓW',
    title: 'Prezydent Panem, na wolności',
    outOf: (top) => `na ${top}`,
    spot: (seen, ended) =>
      [
        ...(seen.length ? [`${seen.length === 1 ? 'runda' : 'rundy'} ${seen.join(', ')}`] : []),
        ...(ended ? [ENDED[ended]] : []),
      ].join(' · '),
    judge: (name) => `${name}:`,
    facts: ({ rounds: lasted, miles, ending }, date) => {
      const how: Record<Ending['kind'], string> = {
        cornered: 'w potrzasku',
        caught: 'w kajdankach',
        escaped: 'nadal na wolności',
      };
      return [rounds(lasted), distance(miles), how[ending.kind], onDay.format(date)].join('  ·  ');
    },
    label: (fugitive, score, top, facts) =>
      `Organizatorzy przyznają ${declined(fugitive).dat} ${score} na ${top}. ${facts}.`,
  },
};

const medal: Endgame['medal'] = {
  fresh: 'Nowy',
  label: (name, how, fresh) => `${name}, ${fresh ? 'nowy medal' : 'medal zdobyty'}. ${how}`,
  locked: 'Jeszcze niezdobyty:',
  how: 'Za co ten medal',
  close: 'Zamknij medal',
};

const career: Endgame['career'] = {
  label: 'Twoja kariera',
  promotion: 'Awans',
  points,
  gained: (gained) => `+${points(gained)}`,
  top: 'Wyżej już się nie da',
  toNext: (needed, title) => `${title} za ${points(needed)}`,
  warrantCard: 'Legitymacja służbowa',
  promoted: 'Awans',
  wanted: 'Szukamy',
  alias: (fugitive) => `${fugitive.name}, alias`,
  reward: 'Nagroda',
};

const orders: Endgame['orders'] = {
  label: 'Zalakowane rozkazy',
  done: 'Wykonano',
  allDone: 'Komplet!',
  tally: (done, of) => `Wykonane rozkazy: ${done} z ${of}`,
  earned: (seal) => `Nowa pieczęć: ${seal}. Leży już w twoich aktach.`,
  share: 'Pochwal się pieczęcią',
  copied: 'Skopiowane. Wklej, gdzie chcesz.',
};

const wardrobe: Endgame['wardrobe'] = {
  label: 'Nowość w garderobie',
  newOutfit: 'Nowe przebranie',
  newVehicle: 'Nowy pojazd',
  wear: 'Załóż',
  use: 'Użyj',
  worn: 'W użyciu',
  outfitOn: 'A teraz obejrzyj ucieczkę jeszcze raz.',
  vehicleOn: 'Czeka, aż znowu zagrasz Misterem X.',
};

const reviewMap: Endgame['reviewMap'] = {
  motto: 'po pościgu',
  piece: (who, at) => `${who.name}, ${labelOf(at)}`,
  setOut: (who, from) => `${who.name}, start: ${labelOf(from)}`,
};

export const endgame: Endgame = { page, verdict, film, keepsake, medal, career, orders, wardrobe, reviewMap };
