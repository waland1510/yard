import type { Wording } from '../wording';
import { names } from './names';
import { rounds, roundsGen, roundsShort } from './numbers';
import { casesOf, squadOf } from './people';
import { cityOf } from './places';
import { themes } from './themes';

type Setup = Wording['setup'];

const play: Setup['title']['play'] = { quick: 'Швидка гра', full: 'Повна гра' };

/** The city arrives in English and stays undeclined, so it is always the subject. */
const welcome: Setup['title']['welcome'] = (name, city) => {
  if (name) return city ? `З поверненням, ${name}. Як там ${city}?` : `З поверненням, ${name}`;
  return city ? `Вітаємо, детективе. ${city} на зв’язку!` : 'Вітаємо, детективе';
};

const title: Setup['title'] = {
  name: { first: 'Скотленд-', second: 'Ярд' },
  welcome,
  line: 'Один утікач. П’ятеро детективів. Увесь Лондон.',
  continue: 'Продовжити гру',
  play,
  newGame: 'Нова гра',
  today: 'Справа дня',
  note: (length, about) => `${play[length]}: ${about}. Суперник — ШІ.`,
  otherLength: (length, count) =>
    length === 'full' ? `Маєш більше часу? Зіграй усі ${rounds(count)}` : `Поспішаєш? Зіграй лише ${rounds(count)}`,
  tour: 'Екскурсія грою',
};

const world: Setup['world'] = {
  title: 'Обери свій світ',
  about: 'У кожному світі свої герої, своє місто і свій транспорт.',
  cast: (theme) => `${themes[theme].culprit} проти ${squadOf(theme).gen}`,
};

const name: Setup['name'] = {
  title: 'Як тебе звати?',
  about: 'Ім’я побачать інші гравці. І Містер Ікс теж.',
  label: 'Ім’я гравця',
  example: 'Соломія',
  missing: 'Щоб іти далі, впиши ім’я',
};

const role: Setup['role'] = {
  title: 'Обери роль',
  about: ({ theme, name: culprit }) =>
    `${theme === 'classic' ? culprit : `${culprit} (тутешній Містер Ікс)`} ховається, а п’ятеро детективів шукають.`,
  choices: 'Вибір ролі',
  seat: ({ role: seat, theme }) => (seat === 'culprit' && theme === 'classic' ? 'Ховається' : names.seat(seat)),
  missing: 'Щоб іти далі, обери роль',
};

const squad: Setup['squad'] = {
  title: 'Збери загін',
  about: 'Хто займе решту місць?',
  roster: { allies: 'Твій загін', hunters: 'У тебе на хвості' },
  rosterHint: 'Торкнися портрета й дай нове ім’я. Ми запам’ятаємо.',
  shuffle: 'Кумедні імена',
  usual: 'Справжні імена',
  choices: 'Вибір загону',
  now: {
    name: 'Грати зараз',
    about: 'Решту місць займе ШІ. Друзі зможуть долучитися пізніше, і він поступиться.',
  },
  friends: {
    name: 'Спершу зібрати друзів',
    about: 'Надішли посилання й починай, коли зручно. На вільних місцях пограє ШІ.',
  },
  length: 'Скільки маєш часу?',
  lengths: 'Вибір тривалості гри',
  start: 'Почати гру',
};

const launch: Setup['launch'] = {
  you: (who) => `Ти — ${casesOf(who).nom}`,
  goal: (you, culprit, count) =>
    you.role === 'culprit'
      ? `П’ятеро детективів уже їдуть. Протримайся на волі ${rounds(count)}.`
      : `Маєш ${rounds(count)}, щоб знайти ${casesOf(culprit).acc}.`,
  refused: {
    title: 'Ярд не зміг відкрити твою справу',
    about: 'Сервер озвався, але почати гру не зміг. Нічого не пропало.',
  },
  toMenu: 'Назад до меню',
  retry: 'Спробувати ще раз',
};

const challenge: Setup['challenge'] = {
  wanted: 'Розшук',
  ran: (count, gotAway) =>
    gotAway
      ? { before: 'Досі на волі після ', strong: roundsGen(count), after: '' }
      : { before: 'У бігах ', strong: rounds(count), after: '' },
  dare: { gotAway: 'А в тебе вийде втекти?', caught: 'Протримаєшся довше?' },
  terms: (you, count) =>
    `Ти — ${casesOf(you).nom}. Та сама зупинка на старті, ті самі п’ятеро детективів на хвості. Протримайся ${rounds(count)}, і ${cityOf(you.theme).yours}.`,
  length: (game, about) => `${game}: ${about}.`,
  name: 'Твоє ім’я',
  start: 'Накивати п’ятами',
  opening: 'Відкриваємо твою справу…',
  menu: 'Головне меню',
  back: 'Назад',
  refused: 'Ярд не зміг відкрити твою справу. Спробуй ще раз.',
  broken: {
    title: 'Слід прохолов',
    about: 'Посилання на цей виклик неповне. Попроси надіслати його ще раз або починай власну погоню.',
  },
};

const file: Setup['file'] = {
  title: 'Твоя особова справа',
  close: 'Закрити особову справу',
  wardrobe: { open: 'Відчинити гардероб', about: 'Вбрання для Містера Ікса, фарба для таксі й автобусів' },
  detective: 'За детектива',
  fugitive: 'За втікача',
  stats: {
    games: 'Зіграно ігор',
    captures: 'Арештів',
    escapes: 'Утеч',
    bestStreak: 'Найдовша серія перемог',
    quickestCapture: 'Найшвидший арешт',
    longestRun: 'Найдовша втеча',
  },
  rounds: roundsShort,
  notYet: '–',
  medals: (won, of) => `Медалі: ${won} з ${of}`,
  shelves: { fugitive: 'У бігах', detective: 'У загоні', daily: 'Справа дня' },
};

export const setup: Setup = {
  brand: { name: 'СКОТЛЕНД-ЯРД', about: 'від першої особи' },
  page: 'Підготовка до гри',
  sound: { turnOn: 'Увімкнути звук', turnOff: 'Вимкнути звук' },
  howToPlay: 'Як грати',
  steps: {
    progress: 'Кроки підготовки до гри',
    names: { welcome: 'Зведення', theme: 'Світ', name: 'Ім’я', role: 'Роль', options: 'Загін' },
    done: (step) => `${step}, готово`,
  },
  eyebrow: 'Готуйся до погоні',
  footer: 'Спіймай Містера Ікса · або стань ним',
  back: 'Назад',
  next: 'Далі',
  newPlayer: 'Новачок',
  title,
  world,
  name,
  role,
  squad,
  launch,
  challenge,
  file,
};
