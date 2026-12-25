import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Person, Stop } from '../facts';
import type { Wording } from '../wording';
import { count, nth, rounds, stops } from './numbers';
import { byFugitive, casesOf, fugitiveOf } from './people';
import { afterVowel, labelledCases, casesOf as placeCases, together, whereIs, whereOnTheBoard } from './places';
import { rideOf } from './rides';

const HAILS: Record<ThemeName, string> = {
  classic: 'Увага всім постам, увага всім постам.',
  'harry-potter': 'Увага всім аврорам, увага всім аврорам.',
  barbie: 'Увага, увага, збираємося всім загоном!',
  'hunger-games': 'Увага всім округам, увага всім округам.',
  toronto: 'Увага, шановні пасажири.',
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

const dispatch: Wording['chase']['dispatch'] = (suspect, at, near, stopsAway) => [
  HAILS[suspect.theme],
  `${casesOf(suspect).acc} помічено ${afterVowel(whereIs(at))}${near ? `, неподалік ${placeCases(near).gen}` : ''}.`,
  ...(stopsAway === null
    ? []
    : [
        stopsAway <= 1
          ? 'Найближчий патруль за одну зупинку. Вперед, вперед, вперед!'
          : `Найближчий патруль за ${stops(stopsAway)}. Стискайте кільце!`,
      ]),
];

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

export const chase: Wording['chase'] = { feed, callingCard, dispatch, closeCall, net, duel };
