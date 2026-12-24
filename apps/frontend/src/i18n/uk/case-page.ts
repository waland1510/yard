import { capital, uncapital } from '../grammar';
import type { Wording } from '../wording';
import { daily } from './daily';
import { count, form, numeral, stops } from './numbers';
import { afterVowel, nameOf, casesOf as placeCases, whereIs } from './places';
import { themes } from './themes';

type CasePage = Wording['casePage'];

const spots = (amount: number) => count(amount, { one: 'місце', few: 'місця', other: 'місць' });
const raidsShort = (amount: number) => count(amount, { one: 'облаву', few: 'облави', other: 'облав' });
const inRaids = (raids: number) => `за ${raidsShort(raids)}`;
const day = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('uk-UA', { ...options, timeZone: 'UTC' });
const longDate = (date: Date) => day(date, { weekday: 'long', day: 'numeric', month: 'long' });

const narrowed: CasePage['narrowed'] = (before, after) => {
  if (after === 1) return 'Лишився один ліхтар, і Містер Ікс під ним. Уперед!';
  if (before === after) return `Не допомогло. Як було ${spots(after)}, так і є.`;
  return `Викреслюємо ${spots(before - after)}, лишається ${after}.`;
};

const film: CasePage['film'] = {
  band: 'Поліційна хвиля',
  dispatch: (hideout, caught) =>
    caught
      ? ['Увага всім постам.', `Узяли його ${afterVowel(whereIs(hideout))}.`, 'Гарна робота, детективе.']
      : ['Усім постам, відбій.', `Він весь час був ${whereIs(hideout)}.`, 'А тепер шукай вітру в полі.'],
  kicker: { caught: 'Попався, Іксе!', escaped: 'Він утік' },
  near: (landmark) => `Неподалік ${placeCases(landmark).gen}`,
  caught: (raid, of) => `Арешт: облава ${raid} з ${of}`,
  escaped: (raids) => `${count(raids, { one: 'облава', few: 'облави', other: 'облав' })}, арештів нуль`,
};

const verdict: CasePage['verdict'] = {
  title: (raids, caught) => (caught ? daily.evidence.caught(raids) : 'Він утік'),
  hideout: (hideout, landmark) =>
    `Він ховався ${afterVowel(whereIs(hideout))}${landmark ? `, неподалік ${placeCases(landmark).gen}` : ''}.`,
  share: 'Поділитися результатом',
  copied: 'Скопійовано. Встав будь-де.',
  another: 'Ще одна справа',
  watch: { caught: 'Переглянути арешт', escaped: 'Переглянути запис' },
  record: { played: 'Зіграно', caught: 'Спіймано', streak: 'Серія', best: 'Рекорд' },
  percent: (share) => `${share}%`,
  spread: 'Арешти за кількістю облав',
  next: (hours, minutes) => ({
    before: 'Нова справа за ',
    strong: hours > 0 ? `${hours}\u00a0год ${minutes}\u00a0хв` : `${minutes}\u00a0хв`,
    after: '',
  }),
  filed: 'Уже в архіві, точнісінько як було.',
  practice: 'Це тренувальна справа, тож до серії її не зараховано.',
  old: 'Це давня справа, тож до серії її не зараховано.',
  openCasebook: 'Відкрити архів справ',
  fullGame: 'Поганятися за ним у повній грі',
  dayBefore: 'Відкрити попередню справу',
};

const picture: CasePage['picture'] = {
  name: 'Містер Ікс щодня',
  alt: (caseName, outcome, dare) => `Картинка для друзів: ${caseName}. ${outcome}. ${dare}`,
  share: 'Поділитися картинкою',
  save: 'Зберегти картинку',
  saved: 'Картинку збережено. Розгадки на ній немає.',
};

const map: CasePage['map'] = {
  label: (lit) => `Мапа Лондона. Ліхтарів горить: ${lit}`,
  lastSeen: 'Бачили тут',
};

const stamps: CasePage['book']['stamps'] = {
  caught: 'Спіймано',
  escaped: 'Втік',
  unsolved: 'Нерозкрита',
  unfiled: 'Без запису',
  open: 'Відкрита',
};

const book: CasePage['book'] = {
  tab: 'Твій архів справ: Містер Ікс щодня',
  title: 'Архів справ',
  notes: 'Твої здобутки',
  summary: (played, solved) => {
    if (played === 0) return 'Ще нічого не розкрито. Бери теку, будь-яку.';
    if (solved === 0) return 'Поки що веде він. Час щось із цим робити.';
    return solved === played ? 'Повз тебе він іще не проскочив.' : 'Чоловік один, капелюхів безліч.';
  },
  record: { played: 'Зіграно', solved: 'Розкрито', streak: 'Серія', best: 'Рекорд' },
  raids: ['Перша облава', 'Друга облава', 'Третя облава'],
  key: 'Червона нитка зв’язує справи однієї серії. Давніх справ до неї не додають.',
  late: (amount) =>
    amount === 1
      ? 'У підсумках є й давня справа, зіграна не свого дня.'
      : `У підсумках є й ${count(amount, { one: 'давня справа, зіграна', few: 'давні справи, зіграні', other: 'давніх справ, зіграних' })} не свого дня.`,
  unfiled: (amount) =>
    amount === 1
      ? 'У підсумках є й давніший результат, але його дня ніхто не записав.'
      : `У підсумках є й ${count(amount, { one: 'давніший результат', few: 'давніші результати', other: 'давніших результатів' })}, але їхніх днів ніхто не записав.`,
  empty: (first) => `Коли відкриється перша справа: ${longDate(first)}.`,
  stamps,
  inRaids,
  number: (number) => `№\u00a0${number}`,
  today: 'Сьогодні',
  date: (date) => day(date, { weekday: 'short', day: 'numeric', month: 'short' }),
  card: ({ number, date, stamp, raids, playable }) =>
    `Справа ${number}, ${longDate(date)}: ${uncapital(stamps[stamp])}${raids === null ? '' : ` ${inRaids(raids)}`}.${playable ? ' Зіграти' : ''}`,
};

export const casePage: CasePage = {
  home: 'Скотленд-Ярд',
  today: 'Справа дня',
  casebook: 'Архів',
  sound: { on: 'Зі звуком', off: 'Без звуку' },
  file: 'Матеріали справи',
  justForFun: 'Для душі',
  longDate,
  title: 'Де Містер Ікс?',
  brief: (start, tickets) => ({
    before: 'Остання поява: ',
    strong: placeCases(start).nom,
    after: `. Відтоді він витратив ${numeral(tickets)} ${form(tickets, { one: 'квиток', few: 'квитки', other: 'квитків' })}:`,
  }),
  ticket: (number, ticket) =>
    `Квиток ${number}, ${uncapital(themes.classic.transportationShort[ticket])}. Показати, куди з ним можна доїхати`,
  follow: {
    taxi: 'Слідом за таксі',
    bus: 'Слідом за автобусом',
    underground: 'Слідом за метро',
    secret: 'Слідом за таємним квитком',
  },
  pick: 'Обери ліхтар для облави',
  raid: (stop) => `Облава: ${placeCases(stop).nom}`,
  question: { first: 'Опитати свідка', next: 'Опитати ще одного свідка' },
  intro: 'Простеж за його квитками, і засвітяться всі місця, де він може бути.',
  followed: (lit) => `Він може бути в ${count(lit, { one: 'місці', other: 'місцях' })}.`,
  narrowed,
  missed: (before, after) => `Там нікого. ${narrowed(before, after)}`,
  raidsLeft: (left) =>
    left === 1
      ? 'Лишилася одна облава. Схибиш, і шукай вітру в полі.'
      : `Лишилося ${raidsShort(left)}. Змарнуєш усі, і він утече.`,
  list: 'Обрати зупинку зі списку',
  lamps: 'Ліхтарі, що горять',
  spot: (stop, landmark) => (landmark ? `${nameOf(stop)}, неподалік ${placeCases(landmark).gen}` : nameOf(stop)),
  aboutPractice: 'Випадкова справа. До серії її не зарахують.',
  aboutDaily: 'Одна справа на день, для всіх однакова. Опівночі буде нова.',
  random: 'Взяти випадкову справу',
  empty: (stop, away) => `${capital(placeCases(stop).nom)}: нікого. Він за ${stops(away)} звідти.`,
  quote: (words) => `«${words}»`,
  caseName: daily.evidence.caseName,
  film,
  verdict,
  picture,
  map,
  book,
};
