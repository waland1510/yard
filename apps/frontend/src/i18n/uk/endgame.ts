import type { ChaseFacts } from '../en/endgame';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { count, roundsShort, stops } from './numbers';
import { casesOf, casesOfAll } from './people';
import { cityOf, labelOf, nameOf, whereIs } from './places';
import { rideOf } from './rides';

type Endgame = Wording['endgame'];

const KM_PER_MILE = 1.609344;
const oneDecimal = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const kilometres = (miles: number) => `${oneDecimal.format(miles * KM_PER_MILE)}\u00a0км`;
const points = (amount: number) => count(amount, { one: 'бал', few: 'бали', other: 'балів' });
const onDay = (date: Date) =>
  date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*р\.$/, '');

const page: Endgame['page'] = {
  cornered: 'Глухий кут!',
  victory: 'Перемога',
  wins: (winner) => `Перемагає ${casesOf(winner).nom}`,
  share: 'Поділитися шпальтою',
  challenge: 'Кинути виклик',
  watch: 'Переглянути втечу',
  next: 'Нова гра проти ШІ',
  play: 'Зіграти ще раз',
  switchSides: 'Змінити бік',
  raise: 'Підняти ставки',
  highest: 'Найвищий рівень',
  rookie: 'Новачок',
  again: 'Нова гра',
  medals: 'Здобуті медалі',
  saved: 'Шпальту збережено',
  notPrinted: 'Друкарський верстат заклинило. Цього разу без першої шпальти.',
  challengeCopied: 'Виклик скопійовано. Надішли його комусь азартному.',
  challengeFailed: 'Не вдалося поділитися викликом',
};

const howItEnded = (ending: ChaseFacts['ending']) => {
  if (ending.kind === 'escaped') return 'так і не спіймано';
  return ending.kind === 'caught'
    ? `арештовує ${casesOf(ending.captor).nom}`
    : `у кут заганяє ${casesOf(ending.wall[0]).nom}`;
};

const verdict: Endgame['verdict'] = {
  won: 'Перемога',
  lost: 'Поразка',
  title: ({ kind }) => (kind === 'cornered' ? 'Глухий кут!' : kind === 'caught' ? 'Спіймано!' : 'Утеча вдалася!'),
  story: ({ ending, fugitive, at, round, by }) => {
    const whom = casesOf(fugitive);
    if (ending.kind === 'escaped')
      return `Позаду ${roundsShort(round)}, а ${whom.acc} так і не спіймано. Остання зупинка: ${labelOf(at)}.`;
    if (ending.kind === 'cornered')
      return `Раунд ${round}. ${capital(whom.nom)} у пастці ${whereIs(at)}: усі виходи ${ending.wall.length === 1 ? 'перекриває' : 'перекривають'} ${casesOfAll(ending.wall).nom}.`;
    const ride = by ? ` ${rideOf(fugitive.theme, by).by}` : '';
    return `Раунд ${round}. ${capital(casesOf(ending.captor).nom)} прибуває${ride}, і ${whom.acc} спіймано ${whereIs(at)}.`;
  },
  film: 'Короткий фільм про всю погоню, разом із таємними ходами.',
};

const film: Endgame['film'] = {
  label: 'Фільм про втечу',
  skip: 'До першої шпальти',
  suspect: 'Об’єкт',
  opening: {
    kicker: (ending, fugitive) => `${verdict.title(ending, fugitive)} А ось як усе було.`,
    title: 'Велика втеча',
    route: (fugitive) => `Справжній маршрут ${casesOf(fugitive).gen}. Показуємо вперше`,
  },
  finale: {
    facts: ({ rounds, miles, ending }) =>
      [
        roundsShort(rounds),
        kilometres(miles),
        ending.kind === 'cornered' ? `тікати нікуди завдяки ${casesOfAll(ending.wall).dat}` : howItEnded(ending),
      ].join(' · '),
  },
  recording: 'Запис',
  camera: (number, at) => `Камера ${number} · ${nameOf(at)}`,
  round: (round) => `Раунд ${round}`,
  ride: (theme, by, secretly) =>
    secretly
      ? `${capital(rideOf(theme, 'secret').nom)} · насправді ${rideOf(theme, by).by}`
      : capital(rideOf(theme, by).by),
  close: (gap) => `За ${stops(gap)}`,
  unaware: (hunter) => `${casesOf(hunter).nom} навіть не здогадується`,
};

const ENDED = { cornered: 'Глухий кут', caught: 'Арешт', escaped: 'Утеча' };
const spot = (seen: readonly number[], ended: keyof typeof ENDED | null) =>
  [
    ...(seen.length ? [`${seen.length === 1 ? 'раунд' : 'раунди'} ${seen.join(', ')}`] : []),
    ...(ended ? [ENDED[ended]] : []),
  ].join(' · ');

const keepsake: Endgame['keepsake'] = {
  chart: { open: 'Глянути зоряну мапу', title: 'Зоряна мапа' },
  album: { open: 'Відкрити альбом наліпок', title: 'Альбом наліпок' },
  score: { open: 'Глянути оцінки продюсерів', title: 'Оцінки продюсерів' },
  save: 'Зберегти картинку',
  saved: 'Картинку збережено',
  failed: 'Не вдалося зберегти картинку',
  close: 'Закрити',
  stars: {
    kicker: 'НОВЕ СУЗІР’Я',
    drawnBy: (fugitive) => `Малюнок над ${cityOf(fugitive.theme).ins}: ${casesOf(fugitive).nom}`,
    star: spot,
    facts: ({ rounds, miles, sightings, ending }, date) =>
      [
        roundsShort(rounds),
        kilometres(miles),
        count(sightings, { one: 'поява', few: 'появи', other: 'появ' }),
        howItEnded(ending),
        onDay(date),
      ].join('  ·  '),
    label: (name, fugitive, facts) =>
      `${name}: сузір’я над ${cityOf(fugitive.theme).ins}, намальоване слідами ${casesOf(fugitive).gen}. ${facts}.`,
  },
  stickers: {
    title: (fugitive) => `${casesOf(fugitive).nom}: велика втеча`,
    tally: (earned, of, lasted, date) => `${earned} з ${of} наліпок  ·  ${roundsShort(lasted)}  ·  ${onDay(date)}`,
    label: (fugitive, of, earned) =>
      `Альбом наліпок ${casesOf(fugitive).gen}, ${earned.length} з ${of}: ${earned.map(({ title, note }) => `${title}, ${note}`).join('; ')}.`,
  },
  scorecard: {
    kicker: 'ОЦІНКИ ПРОДЮСЕРІВ',
    title: 'Президент Панему в бігах',
    outOf: (top) => `з ${top}`,
    spot,
    judge: (name) => `${name}:`,
    facts: ({ rounds, miles, ending }, date) =>
      [
        roundsShort(rounds),
        kilometres(miles),
        ending.kind === 'escaped' ? 'так і не спіймано' : ending.kind === 'caught' ? 'спіймано' : 'загнано в кут',
        onDay(date),
      ].join('  ·  '),
    label: (fugitive, score, top, facts) => `Продюсери ставлять ${casesOf(fugitive).dat} ${score} з ${top}. ${facts}.`,
  },
};

const medal: Endgame['medal'] = {
  fresh: 'Нова',
  label: (name, how, fresh) => `${name}, ${fresh ? 'нова медаль' : 'здобуто'}. ${how}`,
  locked: 'Ще не здобуто:',
  how: 'За які заслуги',
  close: 'Закрити медаль',
};

const career: Endgame['career'] = {
  label: 'Твоя кар’єра',
  promotion: 'Підвищення',
  points,
  gained: (amount) => `+${points(amount)}`,
  top: 'Вище вже нікуди',
  toNext: (amount, title) => `Ще ${points(amount)} до звання «${title}»`,
  warrantCard: 'Службове посвідчення',
  promoted: 'Підвищено',
  wanted: 'Розшук',
  alias: (fugitive) => `${casesOf(fugitive).nom}, на прізвисько`,
  reward: 'Винагорода',
};

const orders: Endgame['orders'] = {
  label: 'Таємні накази',
  done: 'Наказ виконано',
  allDone: 'Усе виконано',
  tally: (done, of) => `Виконано наказів: ${done} з ${of}`,
  earned: (seal) => `Печатка «${seal}» твоя. Вона вже в особовій справі.`,
  share: 'Похвалитися печаткою',
  copied: 'Скопійовано. Встав будь-де.',
};

const wardrobe: Endgame['wardrobe'] = {
  label: 'Новинка в гардеробі',
  newOutfit: 'Нове вбрання',
  newVehicle: 'Новий транспорт',
  wear: 'Одягти',
  use: 'Обрати',
  worn: 'Обрано',
  outfitOn: 'А тепер переглянь утечу ще раз.',
  vehicleOn: 'Чекатиме, доки знову зіграєш за Містера Ікса.',
};

const reviewMap: Endgame['reviewMap'] = {
  motto: 'після погоні',
  piece: (who, at) => `${casesOf(who).nom}, ${labelOf(at)}`,
  setOut: (who, from) => `${casesOf(who).nom}, старт: ${labelOf(from)}`,
};

export const endgame: Endgame = { page, verdict, film, keepsake, medal, career, orders, wardrobe, reviewMap };
