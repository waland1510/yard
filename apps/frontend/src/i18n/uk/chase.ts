import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Person, Stop } from '../facts';
import type { Wording } from '../wording';
import { count, nth, rounds, stops } from './numbers';
import { byFugitive, casesOf, fugitiveOf } from './people';
import { afterVowel, labelledCases, casesOf as placeCases, together, whereIs, whereOnTheBoard } from './places';
import { rideOf } from './rides';

const orders = ['Вперед!', 'Стежте за виходами.', 'Пильнуйте натовп.', 'Стискайте кільце.', 'Не втрачайте слід.'];

const hails: Record<ThemeName, readonly string[]> = {
  classic: [
    'Увага всім постам, увага всім постам.',
    'Центр викликає всі екіпажі.',
    'Бачимо ціль.',
    'Звільніть частоту.',
    'Лондоне, пильнуй.',
  ],
  'harry-potter': [
    'Увага всім аврорам, увага всім аврорам.',
    'Повідомлення з Міністерства.',
    'Палички напоготові.',
    'Аврори, кінець радіотиші.',
    'Слід знову видно.',
  ],
  barbie: [
    'Увага, увага, збираємося всім загоном!',
    'Командо, ваш вихід!',
    'Рожева тривога!',
    'Окуляри вниз!',
    'Камери готові?',
  ],
  'hunger-games': [
    'Увага всім округам, увага всім округам.',
    'Перериваємо парад.',
    'Панеме, придивись.',
    'Повертаємось у прямий ефір.',
    'Зведення Капітолія.',
  ],
  toronto: [
    'Увага, шановні пасажири.',
    'На зв’язку диспетчерська.',
    'Новини руху.',
    'До працівників усіх станцій.',
    'Торонто, обережно на виході.',
  ],
};

const feed: Wording['chase']['feed'] = {
  moved: (who, by, to) => `${casesOf(who).nom} ${rideOf(who.theme, by).by} дістається ${labelledCases(to).gen}`,
  spottedAtKingsCross: (who, round) =>
    `${casesOf(who).acc} помічено ${afterVowel(whereIs({ node: KINGS_CROSS, theme: who.theme }))} · Раунд ${round}`,
  surfaced: (who, at, round) => `${casesOf(who).nom} виринає ${afterVowel(whereOnTheBoard(at))} (раунд ${round})`,
  used: (who, by, double) =>
    `${casesOf(who).nom} використовує ${rideOf(who.theme, by).acc}${double ? ` і вдається до ${rideOf(who.theme, 'double').gen}` : ''}`,
  joined: (character, player) =>
    player ? `${player} вступає в гру за ${casesOf(character).acc}` : `${casesOf(character).nom} вступає в гру`,
  covered: (character, player) => `${player} виходить, тож за ${casesOf(character).acc} тепер грає ШІ`,
  renamed: (who, name) => `${casesOf(who).nom} тепер відгукується на ім’я ${name}`,
  pinned: (who, fugitive, at) =>
    `${casesOf(who).nom} гадає, що ${together(casesOf(fugitive).nom, whereOnTheBoard(at))}`,
};

const callingCard: Wording['chase']['callingCard'] = {
  kicker: (finder, suspect, reader) => {
    if (reader === 'fugitive') return `${casesOf(finder).nom} знаходить твою візитку`;
    if (reader === 'squad') return `${casesOf(finder).nom} знаходить візитку`;
    return `${casesOf(suspect).nom} ${byFugitive(suspect.theme, 'залишив', 'залишила')} тобі візитку`;
  },
  clue: (suspect, round, reader) => {
    if (reader === 'fugitive')
      return round === 0
        ? 'Тепер вони знають, звідки все почалося.'
        : `Тепер вони знають, де тебе носило в ${nth(round).loc} раунді.`;
    const { nom } = casesOf(suspect);
    const { theme } = suspect;
    return round === 0
      ? `${nom} ${byFugitive(theme, 'стартував', 'стартувала')} звідси.`
      : `${nom} ${byFugitive(theme, 'був', 'була')} тут у ${nth(round).loc} раунді.`;
  },
};

const sightings: Wording['chase']['sightings'] = (suspect, at, near) => {
  const location = `${whereIs(at)}${near ? `, неподалік ${placeCases(near).gen}` : ''}`;
  const name = casesOf(suspect);
  return [
    `${name.acc} помічено ${afterVowel(location)}.`,
    `Бачимо ${name.acc} ${location}.`,
    `Ось і ${name.nom}, ${location}.`,
    `${name.nom} знову в кадрі ${afterVowel(location)}.`,
    `Підтверджую. ${name.nom} зараз ${location}.`,
  ];
};

const distances: Wording['chase']['distances'] = (stopsAway) => {
  const gap = stopsAway === 1 ? 'одну зупинку' : stops(stopsAway);
  return [
    `Найближчий патруль за ${gap}.`,
    `Наша група за ${gap} звідти.`,
    `Патруль усього за ${gap} від цілі.`,
    `Перший екіпаж, ви за ${gap} від цілі.`,
    `Маємо патруль за ${gap} звідти.`,
  ];
};

const closeCall = {
  narrow: (hunter: Person) => ({
    kicker: 'Майже впіймали',
    headline: `Тебе й ${casesOf(hunter).acc} розділяла одна зупинка`,
    line: 'Саме вчасно тебе звідти здуло.',
  }),
  behind: (hunter: Person, at: Stop) => ({
    kicker: 'Дихає в спину',
    headline: together(casesOf(hunter).nom, whereIs(at)),
    line: 'Хід тому там іще була твоя схованка.',
  }),
};

const net: Wording['chase']['net'] = {
  cornered: (suspect, at, reader) => ({
    title: 'Ховатися вже ніде',
    detail:
      reader === 'fugitive'
        ? `Вони знають, що ти ${afterVowel(whereOnTheBoard(at))}`
        : `${casesOf(suspect).nom} може бути лише ${afterVowel(whereOnTheBoard(at))}`,
  }),
  tight: (from, to) => ({
    title: `Лишилося ${count(to, { one: 'схованка', few: 'схованки', other: 'схованок' })}`,
    detail: `Сітка стискається: з ${from} до ${to}`,
  }),
  closing: (from, to) => `Сітка стискається: з ${from} до ${to}`,
};

const lasted = (name: string, at: number, free: boolean) =>
  free ? `${name} досі на волі` : `${name}: арешт у ${nth(at).loc} раунді`;

const duel: Wording['chase']['duel'] = {
  dare: (lastedFor, theme, free) => {
    const { nom } = fugitiveOf(theme);
    return free
      ? `${byFugitive(theme, 'Мій', 'Моя')} ${nom} гуляє на волі. А ${byFugitive(theme, 'твій', 'твоя')} так зможе?`
      : `${byFugitive(theme, 'Мій', 'Моя')} ${nom} ${byFugitive(theme, 'протримався', 'протрималася')} ${rounds(lastedFor)}. Вийде в тебе довше?`;
  },
  won: (rival, by) => `${rival} відстає від тебе на ${rounds(by)}`,
  lost: (rival, by) => `${rival} випереджає тебе на ${rounds(by)}`,
  bothFree: (rival) => `Ти й ${rival}: обоє на волі`,
  level: (rival) => `Ти й ${rival}: бойова нічия`,
  headline: (rival, player) => {
    const other = rival.name === player.name ? `Тезка ${rival.name}` : rival.name;
    return `${lasted(other, rival.rounds, rival.free)}. ${lasted(player.name, player.rounds, player.free)}.`;
  },
};

export const chase: Wording['chase'] = { feed, callingCard, hails, orders, sightings, distances, closeCall, net, duel };
