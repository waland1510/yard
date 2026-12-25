import type { ThemeName } from '../../core/theme-registry';
import type { FrontPageCopy, FrontPageFacts } from '../en/front-page';
import type { Person } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import type { Cases } from './cases';
import { nth, rounds, roundsGen, stops, stopsShort } from './numbers';
import { byFugitive, casesOf, casesOfAll } from './people';
import { afterVowel, casesOf as placeCases, together, whereIs } from './places';

const KM_PER_MILE = 1.609344;
const kilometres = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const PAPERS: Record<ThemeName, Pick<FrontPageCopy, 'masthead' | 'strapline'> & { secrets: string; shame: string }> = {
  classic: {
    masthead: 'Вечірній ліхтарник',
    strapline: 'Нічний випуск · Ціна один пенні',
    secrets: 'Таємних квитків',
    shame: 'Скотленд-Ярд піймав облизня',
  },
  'harry-potter': {
    masthead: 'Опівнічна сова',
    strapline: 'Доставка совою · Ціна два кнати',
    secrets: 'Виходів під плащем',
    shame: 'Міністерство магії піймало облизня',
  },
  barbie: {
    masthead: 'Мрієвісник',
    strapline: 'Блискучий випуск · Безплатно за усмішку',
    secrets: 'Перевдягань',
    shame: 'Штаб Мрієхати піймав облизня',
  },
  'hunger-games': {
    masthead: 'Капітолійський вісник',
    strapline: 'Читати обов’язково · Ціна одна тесера',
    secrets: 'Срібних парашутів',
    shame: 'Штаб Округу 13 піймав облизня',
  },
  toronto: {
    masthead: 'Щоденна затримка',
    strapline: 'Вчорашні новини, вже скоро · Два долари',
    secrets: 'Підмінних автобусів',
    shame: 'Єнотонагляд піймав облизня',
  },
};

const CAPITAL = {
  across: 'через усю столицю',
  appeal: 'Детективи просять повідомляти про всіх осіб у довгому пальті з підозріло задоволеним обличчям.',
};
const TORONTO: typeof CAPITAL = {
  across: 'через усе місто',
  appeal: 'Мешканців просять замкнути зелені баки й перевірити, у кого ключ.',
};

const byline = (who: Cases, form: 'nom' | 'acc', alias: Person | null) =>
  alias ? `${who[form]}, для друзів просто ${alias.name},` : who[form];

function write(story: FrontPageFacts): FrontPageCopy {
  const { alias, ending, closeCall, duel } = story;
  const { theme } = story.fugitive;
  const who = casesOf(story.fugitive);
  const { masthead, strapline, secrets, shame } = PAPERS[theme];
  const { across, appeal } = theme === 'toronto' ? TORONTO : CAPITAL;
  const where = whereIs(story.stop);
  const whereabouts = story.near ? `${where}, неподалік ${placeCases(story.near).gen}` : where;
  const distance = kilometres.format(story.miles * KM_PER_MILE);
  const chase = `Так добігла кінця погоня завдовжки ${distance} кілометра.`;
  const blocking = ending.kind === 'cornered' && ending.wall.length > 1 ? 'перекривають усі' : 'перекриває всі';
  const closest = closeCall
    ? `Найгарячіше було в ${nth(closeCall.round).loc} раунді: ${casesOf(closeCall.hunter).nom} за ${stops(closeCall.gap)} від цілі, неподалік ${placeCases(closeCall.stop).gen}.`
    : 'Жоден детектив не підійшов досить близько, щоб роздивитися, якого кольору пальто.';
  const page = {
    masthead,
    strapline,
    facts: [
      { label: 'Раундів у бігах', value: String(story.rounds) },
      { label: 'Подолано кілометрів', value: distance },
      { label: 'Найменший відрив', value: closeCall ? stopsShort(closeCall.gap) : 'чималий' },
      { label: secrets, value: String(story.secretTickets) },
    ],
  };

  if (ending.kind === 'cornered') {
    const [last] = ending.wall;
    const alone = ending.wall.length === 1;
    return {
      ...page,
      headline: `Глухий кут! ${capital(who.dat)} нікуди тікати`,
      standfirst: duel ?? `${casesOfAll(ending.wall).nom} ${blocking} виходи довкола ${placeCases(story.stop).gen}`,
      photoCaption: `${capital(placeCases(story.stop).nom)}. Кінцева. Просимо звільнити вагони.`,
      article: [
        `Минулої ночі ${byline(who, 'acc', alias)} загнали в глухий кут ${where}. ${chase}`,
        alone
          ? `Єдиний вихід перекриває ${last.name}. «Я просто тут стою», — чуємо скромний коментар.`
          : `Останній вихід перекриває ${last.name}. «Навіть бігти не довелося», — кажуть у загоні.`,
        closest,
      ],
    };
  }

  if (ending.kind === 'caught') {
    const captor = casesOf(ending.captor).nom;
    return {
      ...page,
      headline: `Спіймано! ${who.acc} схопили ${afterVowel(where)}`,
      standfirst: duel ?? `${captor} проводить арешт після ${roundsGen(story.rounds)} погоні`,
      photoCaption: `Остання світлина на волі: ${placeCases(story.stop).nom}, за мить до кайданків.`,
      article: [
        `Минулої ночі ${byline(who, 'acc', alias)} схопили ${afterVowel(whereabouts)}. ${chase}`,
        `Останні метри ${captor} долає самотужки. «Мене привели квитки», — лунає скромне пояснення.`,
        closest,
      ],
    };
  }

  const gone = byFugitive(theme, 'зник', 'зникла');
  return {
    ...page,
    headline: `${byFugitive(theme, 'Був та загув', 'Була та загула')}! ${who.nom} ${together(gone, where)}`,
    standfirst: duel ?? `${shame}. Більше нікого за ${rounds(story.rounds)} погоні`,
    photoCaption: `Тут бачили востаннє: ${placeCases(story.stop).nom}.`,
    article: [
      `Минулої ночі ${byline(who, 'nom', alias)} ${together(gone, whereabouts)}. Перед тим ${byFugitive(theme, 'він', 'вона')} ${distance} кілометра ${byFugitive(theme, 'водив', 'водила')} загін за ніс ${across}.`,
      closest,
      appeal,
    ],
  };
}

export const frontPage: Wording['frontPage'] = {
  write,
  date: (date) =>
    capital(
      date
        .toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        .replace('р.', 'року')
    ),
  mapCaption: 'Маршрут, який детективи відновили за квитками.',
};
