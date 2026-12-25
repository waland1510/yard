import type { GameLength } from '@yard/shared-utils';
import type { Wording } from '../wording';
import { names } from './names';
import { allOf, rounds } from './numbers';
import { declined } from './people';
import { themes } from './themes';

type Setup = Wording['setup'];

const play: Record<GameLength, string> = { quick: 'Szybka gra', full: 'Pełna gra' };

/** "Miasto" takes the grammar, so the name of the city can stay as it is. */
const praise = (city: string | null) => (city ? ` Miasto ${city} bardzo cię chwali.` : '');

const title: Setup['title'] = {
  name: { first: 'Scotland', second: 'Yard' },
  welcome: (name, city) => (name ? `Witaj znowu, ${name}.` : 'Witaj na służbie.') + praise(city),
  line: 'Jeden zbieg. Pięciu detektywów. Cały Londyn.',
  continue: 'Kontynuuj grę',
  play,
  newGame: 'Nowa gra',
  today: 'Sprawa dnia',
  note: (length, about) => `${play[length]}: ${about}, przeciwko AI.`,
  otherLength: (length, count) =>
    length === 'full'
      ? `Masz więcej czasu? Pełna gra to ${rounds(count)}`
      : `Spieszysz się? Szybka gra to ${rounds(count)}`,
  tour: 'Zobacz, co jest w grze',
};

const world: Setup['world'] = {
  title: 'Wybierz swój świat',
  about: 'Każdy ma własną obsadę, własne miasto i własny sposób na korki.',
  cast: (theme) => `${themes[theme].culprit} kontra ${allOf(themes[theme].detectives)}`,
};

const name: Setup['name'] = {
  title: 'Jak masz na imię?',
  about: 'Zobaczą to inni gracze. Mister X też.',
  label: 'Imię gracza',
  example: 'Alicja',
  missing: 'Wpisz imię, żeby przejść dalej',
};

const role: Setup['role'] = {
  title: 'Kim chcesz być?',
  about: (culprit) =>
    `${culprit.name}${culprit.theme === 'classic' ? '' : ' (tutejszy Mister X)'} ucieka, a pięciu detektywów rusza w pościg.`,
  choices: 'Wybierz rolę',
  seat: ({ role: seat, theme }) => (seat === 'culprit' && theme === 'classic' ? 'Ucieka' : names.seat(seat)),
  missing: 'Wybierz rolę, żeby przejść dalej',
};

const squad: Setup['squad'] = {
  title: 'Zbierz ekipę',
  about: 'Kto zajmie pozostałe miejsca?',
  roster: { allies: 'Twoja ekipa', hunters: 'Depczą ci po piętach' },
  rosterHint: 'Dotknij portretu, żeby zmienić imię. Zostanie na następny raz.',
  shuffle: 'Śmieszne ksywki',
  usual: 'Zwykłe imiona',
  choices: 'Wybierz ekipę',
  now: {
    name: 'Gram od razu',
    about: 'Na pozostałych miejscach gra AI. Znajomi mogą dołączyć później i przejąć któreś z nich.',
  },
  friends: {
    name: 'Najpierw znajomi',
    about: 'Wyślij link i zacznij, kiedy chcesz. Na wolnych miejscach zagra AI.',
  },
  length: 'Ile masz czasu?',
  lengths: 'Wybierz długość gry',
  start: 'Zacznij grę',
};

const launch: Setup['launch'] = {
  you: (who) => `Grasz jako ${who.name}`,
  goal: (you, culprit, count) =>
    you.role === 'culprit'
      ? `Pięciu detektywów już po ciebie jedzie. Wytrzymaj ${rounds(count, 'acc')}.`
      : `Znajdź ${declined(culprit).acc}. Masz na to ${rounds(count, 'acc')}.`,
  refused: {
    title: 'Yard nie może otworzyć twojej sprawy',
    about: 'Serwer odpowiada, ale nie umie zacząć gry. Nic nie przepadło.',
  },
  toMenu: 'Wróć do menu',
  retry: 'Spróbuj ponownie',
};

const challenge: Setup['challenge'] = {
  wanted: 'List gończy',
  ran: (count, gotAway) =>
    gotAway
      ? { before: 'Po ', strong: rounds(count, 'loc'), after: ' nadal na wolności' }
      : { before: 'Na wolności przez ', strong: rounds(count, 'acc'), after: '' },
  dare: { gotAway: 'Też umiesz tak zniknąć?', caught: 'Wytrzymasz dłużej?' },
  terms: (you, count) =>
    `Grasz jako ${you.name}. Ten sam start, tych samych pięciu detektywów na karku. Wytrzymaj ${rounds(count, 'acc')}, a ${you.theme === 'toronto' ? 'Toronto jest twoje' : 'Londyn jest twój'}.`,
  length: (game, about) => `${game}: ${about}.`,
  name: 'Twoje imię',
  start: 'Uciekaj',
  opening: 'Otwieramy twoją sprawę…',
  menu: 'Menu główne',
  back: 'Wstecz',
  refused: 'Yard nie może otworzyć twojej sprawy. Spróbuj ponownie.',
  broken: {
    title: 'Trop się urwał',
    about: 'W tym linku brakuje kawałka wyzwania. Poproś o nowy albo zacznij własny pościg.',
  },
};

const file: Setup['file'] = {
  title: 'Twoje akta',
  close: 'Zamknij akta',
  wardrobe: { open: 'Otwórz garderobę', about: 'Przebrania dla Mistera X i lakier na taksówki i autobusy' },
  detective: 'Jako detektyw',
  fugitive: 'Jako uciekinier',
  stats: {
    games: 'Rozegrane gry',
    captures: 'Aresztowania',
    escapes: 'Ucieczki',
    bestStreak: 'Najlepsza seria wygranych',
    quickestCapture: 'Najszybsze aresztowanie',
    longestRun: 'Najdłuższa ucieczka',
  },
  rounds: (count) => rounds(count),
  notYet: '–',
  medals: (won, of) => `Medale: ${won} z ${of}`,
  shelves: { fugitive: 'Na gigancie', detective: 'W ekipie', daily: 'Sprawa dnia' },
};

export const setup: Setup = {
  brand: { name: 'SCOTLAND YARD', about: 'twoimi oczami' },
  page: 'Przygotowanie gry',
  sound: { turnOn: 'Włącz dźwięk', turnOff: 'Wyłącz dźwięk' },
  howToPlay: 'Jak grać',
  steps: {
    progress: 'Postęp przygotowań',
    names: { welcome: 'Odprawa', theme: 'Świat', name: 'Tożsamość', role: 'Rola', options: 'Ekipa' },
    done: (step) => `${step}: gotowe`,
  },
  eyebrow: 'Szykuj się do pościgu',
  footer: 'Złap Mistera X · albo nim bądź',
  back: 'Wstecz',
  next: 'Dalej',
  newPlayer: 'Żółtodziób',
  title,
  world,
  name,
  role,
  squad,
  launch,
  challenge,
  file,
};
