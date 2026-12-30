import type { ThemeName } from '../../core/theme-registry';
import type { Ride, Wait } from '../en/table';
import type { Person, Ticket } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { count, rounds, roundsShort, stops, stopsShort } from './numbers';
import { casesOf } from './people';
import { cityOf, labelOf, casesOf as placeCases } from './places';
import { rideOf } from './rides';
import { themes } from './themes';

type Table = Wording['table'];

const label = (theme: ThemeName, kind: Ticket) => themes[theme].transportation[kind];
const isSpecial = (kind: Ticket) => kind === 'secret' || kind === 'double';

const wait = ({ rounds: away, nextMove }: Wait) => {
  if (away === 0) return 'цього раунду';
  if (nextMove) return 'наступного ходу';
  return away === 1 ? 'наступного раунду' : `за ${rounds(away)}`;
};

const LENGTHS = { quick: 'Швидка гра', full: 'Повна гра' };
const lasts = (total: number, minutes: number) =>
  `${roundsShort(total)}, близько ${count(minutes, { one: 'хвилини', other: 'хвилин' })}`;

const length: Table['length'] = {
  names: LENGTHS,
  lasts,
  line: (game, total, minutes) => `${LENGTHS[game]}: ${lasts(total, minutes)}`,
};

const isStanding = (guard: Person) => `Там стоїть ${casesOf(guard).nom}`;
const none = (theme: ThemeName, kind: Ticket) =>
  isSpecial(kind) ? `немає ${rideOf(theme, kind).gen}` : `немає квитка ${rideOf(theme, kind).for}`;
const noTicketFor = ({ paying, to }: Ride) => capital(none(to.theme, paying));
const leftAfter = ({ left }: Ride) => `лишиться ${left - 1}`;
const way = ({ by, to }: Ride) => `${label(to.theme, by)} до ${placeCases(to).gen}, зупинка ${to.node}`;
const cost = ({ paying, to: { theme } }: Ride) =>
  isSpecial(paying) ? `1 ${rideOf(theme, paying).nom}` : `${themes[theme].transportationShort[paying]}: 1 квиток`;

const rides: Table['rides'] = {
  row: (ride) => {
    if (ride.guard) return `${way(ride)}. Зайнято. ${isStanding(ride.guard)}`;
    if (ride.left <= 0) return `${way(ride)}. ${noTicketFor(ride)}`;
    return `${way(ride)}. ${label(ride.to.theme, ride.paying)}: лишилося ${ride.left}`;
  },
  refusal: (ride) => (ride.guard ? isStanding(ride.guard) : noTicketFor(ride)),
  cost,
  leftAfter,
  setOff: { click: 'або клацни, щоб рушити', tap: 'Торкни, щоб рушити' },
  walkOut: 'Вийди, щоб роззирнутися',
  sign: (ride) => {
    if (ride.guard) return `${way(ride)}. ${isStanding(ride.guard)}`;
    if (ride.left <= 0) return `${way(ride)}. ${noTicketFor(ride)}`;
    return `${way(ride)}. ${cost(ride)}, ${leftAfter(ride)}`;
  },
  tooltip: (to, ways) => {
    const guard = ways.find((ride) => ride.guard)?.guard;
    if (guard) return `${labelOf(to)}\n${isStanding(guard)}`;
    const lines = ways.map((ride) => {
      const secret = ride.paying !== ride.by;
      const by = label(to.theme, ride.by);
      if (ride.left <= 0) return `${by}, ${secret ? none(to.theme, ride.paying) : 'квитків немає'}`;
      return `${by}, ${secret ? `${rideOf(to.theme, ride.paying).nom}, ` : ''}${leftAfter(ride)}`;
    });
    return [labelOf(to), ...lines].join('\n');
  },
};

const moves: Table['moves'] = {
  label: 'Доступні ходи',
  title: 'Ходи',
  count: (amount) => `Ходів: ${amount}`,
  notYet: 'Зараз ходиш не ти. Дійде черга, і ходи з’являться тут.',
  guarded: (guard) => `Там ${casesOf(guard).nom}`,
  noTicket: 'без квитка',
  left: (amount) => `×${amount}`,
};

const dock: Table['dock'] = {
  label: 'Панель гри',
  collapse: 'Згорнути панель',
  expand: 'Розгорнути панель',
  caseName: (code) => `Справа ${code}`,
  title: (name, round, of) => `${name} · Раунд ${round} з ${of}`,
  squad: 'Загін',
  trail: 'Слід',
  trailRound: (round) => `Р${round}`,
  rail: (round, of) => `Р ${round} / ${of}`,
  waiting: 'Чекаємо на гру…',
};

const briefing: Table['briefing'] = {
  label: 'Зведення перед ходом',
  nextReveal: 'Наступна поява',
  wait,
  noneLeft: 'більше не буде',
  lastSeen: 'Остання поява',
  round: (round) => `раунд ${round}`,
  notYet: 'ще не було',
  since: 'Відтоді',
  soFar: 'Ходи досі',
  none: 'жодного ходу',
  tickets: 'Твої квитки',
};

const paid = (theme: ThemeName, by: Ticket, double: boolean) =>
  `${label(theme, by)}${double ? `, ${rideOf(theme, 'double').nom}` : ''}`;

const seats: Table['seats'] = {
  ai: 'ШІ',
  you: 'ТИ',
  turn: 'ХІД',
  backToYours: 'Повернутися на своє місце',
  viewAs: (who) => `Глянути на мапу очима ${casesOf(who).gen}`,
  lastTicket: 'Останній квиток',
  tickets: (theme, kind, amount) => `${label(theme, kind)}: ${amount}`,
};

const trail: Table['trail'] = {
  title: (fugitive) => `Слід ${casesOf(fugitive).gen}`,
  reveals: (on) => `Появи: ${on.join(', ')}`,
  paid,
  paidIn: (round, theme, by, double) => `Раунд ${round}: ${paid(theme, by, double)}`,
  paidAt: (at, by, double) => `${paid(at.theme, by, double)}, ${labelOf(at)}`,
  played: 'зіграно',
  reveal: 'поява',
  current: 'зараз',
};

const turn: Table['turn'] = {
  yours: 'Твій хід',
  of: (who) => `Ходить ${casesOf(who).nom}`,
};

const pills: Table['pills'] = {
  round: 'Раунд',
  roundOf: (round, of) => `Раунд ${round} з ${of}`,
  over: 'Кінець гри',
  map: 'Мапа',
  street: 'Вулиця',
  toMap: 'Відкрити мапу',
  toStreet: 'Вийти на вулицю',
  tabKey: 'Tab',
  spaceKey: 'Пробіл',
  skip: 'Далі',
  skipRide: 'Пропустити поїздку',
  seenNow: (fugitive, round) => `${casesOf(fugitive).nom}: поява · раунд ${round}`,
  seenNext: (fugitive, when) => `${casesOf(fugitive).nom} вирине ${wait(when)}`,
  demo: 'Демо',
  demoHint: 'Тут немає ні сервера, ні ШІ-гравців',
};

const specials: Table['specials'] = {
  secretHint: 'Приховати, чим ти їдеш цього разу',
  doubleHint: 'Зробити два ходи поспіль',
  secondMove: 'А тепер другий хід',
  gifts: {
    classic: [
      { note: 'Запасні вуса. Обидві пари разом не носити.', from: 'Ваш кравець' },
      { note: 'Бутерброди. Ті, що з сиром, для відводу очей.', from: 'Мама' },
      { note: 'Після прочитання спалити. Обережно з фіранками.', from: 'Друг із Ярду' },
      { note: 'Парасолька, нічия з 1887 року. Вам личить.', from: 'Бюро знахідок' },
      { note: 'У п’ятницю платити за кімнату. Будьте на волі.', from: 'Ваша господиня' },
    ],
    'harry-potter': [
      { note: 'Вдягни плащ, Бело. А сміх зніми.', from: 'Нарциса' },
      { note: 'Невидима ще не означає тиха.', from: 'Луціус' },
      { note: 'Плащ напрокат. За пропалені дірки доплата.', from: 'Борджин і Беркс' },
      { note: 'З-під плаща видно чоботи. Дуже твої чоботи.', from: 'Нарциса' },
      { note: 'Годі проклинати сову. Вона лише листоноша.', from: 'Совина пошта' },
    ],
    barbie: [
      { note: 'Темні окуляри в приміщенні. Ніхто й не спитає.', from: 'Твоя стилістка' },
      { note: 'Вуса клеять під носом, сонечко.', from: 'Салон перук' },
      { note: 'Нова зачіска, нове ім’я, той самий блиск.', from: 'Твоя стилістка' },
      { note: 'Якщо хтось спитає, ти торшер.', from: 'Найкраща подруга' },
      { note: 'Блискітки не маскують. Але ти все одно вдягни.', from: 'Найкраща подруга' },
    ],
    'hunger-games': [
      { note: 'Свіжа троянда. Стара мала знервований вигляд.', from: 'Ваш садівник' },
      { note: 'Зникайте красиво, пане. Підборіддя вгору!', from: 'Еффі' },
      { note: 'Це суп. Його вже куштували. Двічі.', from: 'Кухня' },
      { note: 'Білі рукавички. Капітолію краще не торкатися.', from: 'Ваш кравець' },
      { note: 'Усміхніться, пане. Ви наживо у дванадцяти округах.', from: 'Цезар' },
    ],
    toronto: [
      { note: 'У це пальто таких, як ви, влізе троє. Я міряв.', from: 'Ваш кравець' },
      { note: 'Їдь підмінним автобусом. Його ще ніхто не знайшов.', from: 'Постійний пасажир' },
      { note: 'Пів пончика. За другу половину вибач.', from: 'Твій кузен' },
      { note: 'Квиток на пересадку, 1987 року. Раптом спрацює.', from: 'Ґорд' },
      { note: 'На зеленому баку нова кришка. Щасти.', from: 'Мерія' },
    ],
  },
};

const cards: Table['cards'] = {
  button: 'Візитка',
  ready: 'Візитка є',
  hint: 'Залишити тут шпильку для детективів',
  leaving: (taunt) => `На візитці: «${taunt}» Натисни, щоб забрати назад.`,
  label: 'Залишити візитку',
  title: 'Залишити візитку на цій зупинці',
  about: 'Хто її знайде, той дізнається і раунд, коли її залишено.',
  own: 'Свій текст',
  ownLabel: 'Написати власну візитку',
  use: 'Беру',
  putAway: 'Сховати візитку',
  postmark: 'Раунд',
  postmarkAtStart: 'Старт',
};

const lastSeen = (roundsAgo: number) => (roundsAgo === 0 ? 'Щойно бачили тут' : `Бачили тут ${rounds(roundsAgo)} тому`);

const map: Table['map'] = {
  city: (theme) => cityOf(theme).nom,
  mottoes: {
    classic: 'коли всі сплять',
    'harry-potter': 'маґлам не читати',
    barbie: 'у рожевих снах',
    'hunger-games': 'за наказом Капітолію',
    toronto: 'можливі затримки',
  },
  river: (theme) => (theme === 'toronto' ? 'Могутня Дон-Рівер' : 'Річка Темза'),
  label: (theme) => `Мапа нічного ${cityOf(theme).gen}`,
  piece: (who, at) => `${casesOf(who).nom}, ${labelOf(at)}`,
  youAreHere: (at) => `Ти тут: ${labelOf(at)}`,
  tag: (round) => `раунд ${round}`,
  lastSeen,
  lastSeenAt: (roundsAgo, at) => `${lastSeen(roundsAgo)}: ${labelOf(at)}`,
  whereIs: (fugitive, reader) => (reader === 'fugitive' ? 'Що вони знають' : `Де ${casesOf(fugitive).nom}?`),
  whereIsHint: (fugitive, reader) =>
    reader === 'fugitive'
      ? 'Засвітити всі зупинки, де тебе можуть шукати детективи'
      : `Засвітити всі зупинки, де може бути ${casesOf(fugitive).nom}`,
  dispatch: { closing: 'Коло звужується!', lock: 'Лише одна можлива зупинка!', near: 'За зупинку від місця появи!' },
  couldBeAt: stopsShort,
  afterMove: 'Після твого ходу',
  afterMoveHint: 'Скільки зупинок їм доведеться обшукати, залежно від квитка',
  afterRide: (theme, paying, amount) => `${label(theme, paying)}: ${stopsShort(amount)}`,
  pin: 'Встромити шпильку',
  pinning: 'Обери зупинку',
  pinHint: 'Покажи загонові свою найкращу здогадку. Щоб прибрати шпильку, торкнися її.',
  key: 'Умовні знаки',
  roadsOn: 'Наведи на зупинку, щоб побачити, куди з неї можна поїхати далі',
  roadsOnTouch: 'Натисни й утримуй зупинку, щоб побачити, куди з неї можна поїхати далі',
  googleFailed: 'Google Maps не вантажиться, тому це нічна мапа',
  lookAround: 'Роззирнутися',
  lookAroundHint: 'Клацни зупинку правою кнопкою, щоб там роззирнутися',
  streetViewHint: 'Клацни зупинку правою кнопкою, щоб відкрити Street View',
  streetView: 'Вигляд вулиці',
  close: 'Закрити',
  tours: {
    stops: 'Зупинки',
    stopsHint: (amount) =>
      `Обійти ${count(amount, { one: 'зупинку', few: 'зупинки', other: 'зупинок' })}, світлина за світлиною`,
    pubs: 'Паби',
    pubsHint: '815 лондонських пабів. Суто для потреб слідства.',
    place: (name, number, of) => `${name} (${number}/${of})`,
    previous: 'Назад',
    next: 'Далі',
  },
  coin: (detective) => (detective === null ? 'X' : `Д${detective}`),
};

const street: Table['street'] = {
  preparing: (theme) => (theme === 'toronto' ? 'Наступна вулиця прибуде за дві хвилини…' : 'Туман розходиться…'),
  preparingLong: 'Уперше це триває довше. Далі вулиці з’являтимуться одразу.',
  here: 'Ти тут',
  tickets: 'Твої квитки',
  lookHint: 'Клацни на вулицю, щоб роззирнутися',
  thumb: { walk: 'Іти', jump: 'Стрибнути', crouch: 'Присісти', torch: 'Ліхтарик' },
};

const intro: Table['intro'] = {
  kicker: 'Скотленд-Ярд · Від першої особи',
  title: 'Ставай до погоні',
  text: (theme) =>
    theme === 'toronto' ? 'Торонто чекає. Йому не звикати.' : 'Лондон чекає. Роззирнися, поки він тебе не помітив.',
  controls: 'Керування на вулиці',
  mouse: [
    ['Мишка', 'Роззирнутися'],
    ['↑ ← ↓ →', 'Іти й повертати, а із Shift бігти. W A S D теж працюють'],
    ['E', 'Сісти в те, на що дивишся. Можна й клацнути'],
    ['H', 'Показати всі клавіші'],
    ['Esc', 'Відпустити мишку'],
  ],
  touch: [
    ['Тягни', 'Роззирнутися'],
    ['Джойстик', 'Іти, а біля самого краю бігти'],
    ['Торкни', 'Обрати транспорт'],
  ],
  enter: 'Вийти на вулицю',
  outside: 'Або клацни поза карткою, щоб почати',
};

const sighting: Table['sighting'] = {
  label: 'Поява',
  band: 'Поліційна хвиля',
  bandForFugitive: 'Поліційна хвиля, перехоплено',
  corner: (round) => `Раунд ${round}`,
  kicker: (fugitive) => `${casesOf(fugitive).acc} помічено`,
  kickerForFugitive: 'Тебе помітили',
  at: (stop, near) => `Зупинка ${stop.node}, неподалік ${placeCases(near).gen}`,
  arrived: (theme, by) => (by ? `Прибуття ${rideOf(theme, by).by}` : 'Як сюди потрапляють, приховано'),
  nearest: (hunter, away) => `${casesOf(hunter).nom} за ${stops(Math.max(1, away))}`,
  next: (away) => `Наступна поява за ${rounds(away)}`,
  suspect: 'Об’єкт',
  live: 'Наживо',
  still: 'Стоп-кадр',
  camera: (number) => `Камера ${number}`,
  searching: 'Шукаємо…',
  skip: 'Далі',
  portrait: {
    classic: 'Розшукує Скотленд-Ярд',
    'harry-potter': 'Розшукує Міністерство',
    barbie: 'Потрапила в кадр!',
    'hunger-games': 'Президент Панему',
    toronto: 'Просимо не годувати',
  },
};

const toasts: Table['toasts'] = {
  dismiss: 'Закрити',
  confirmed: 'Диспетчер · Появу підтверджено',
  escaped: (fugitive) => `${casesOf(fugitive).nom} тікає з міста`,
  captured: (fugitive) => `${casesOf(fugitive).acc} спіймано!`,
  over: 'Гру завершено',
  connection: (theme) =>
    theme === 'toronto' ? 'Стоїмо через проблеми із сигналом…' : 'На лінії з Ярдом тріск. Зачекай…',
  notYourTurn: (who) => `Притримай коней. Зараз ходить ${casesOf(who).nom}.`,
};

const refusals: Table['refusals'] = {
  'no-ticket': 'Такі квитки в тебе скінчилися',
  'detective-collision': 'Там уже стоїть детектив',
  'node-occupied': 'Там уже стоїть детектив',
  'invalid-connection': 'Звідси туди нічого не ходить',
  'not-your-turn': 'Зараз ходиш не ти',
  'no-secret-tickets': 'Таємні квитки в тебе скінчилися',
  'no-double-tickets': 'Подвійні ходи в тебе скінчилися',
  'no-second-half': 'Звідти другого ходу вже не буде. Притримай подвійний.',
  'river-not-allowed': 'Детективів на річку не пускають',
  'secret-not-allowed': 'Таємних квитків у детективів немає. Офіційно.',
  'double-not-allowed': 'Детективи не ходять двічі поспіль',
  'no-such-node': 'Такої зупинки немає на жодній нашій мапі',
};

const phone: Table['phone'] = {
  lost: 'Твій другий екран замовк. Можна грати далі тут.',
  moveThere: 'Зроби хід на телефоні',
  connecting: 'З’єднуємося з комп’ютером…',
  pairAgain: 'На комп’ютері натисни «Від’єднати», якщо бачиш таку кнопку, а тоді «Під’єднати телефон» у налаштуваннях.',
};

const lobby: Table['lobby'] = {
  title: 'Хто з нами?',
  about: 'Надішли друзям посилання. На вільних місцях пограє ШІ, а як хтось надійде пізніше, поступиться.',
  you: 'Ти',
  ready: 'На місці',
  ai: 'ШІ',
  empty: 'Вільне місце',
  invite: 'Запросити друзів',
  copied: 'Посилання скопійовано',
  start: 'Почати зараз',
  starting: 'Починаємо…',
  aiPlays: (empty) =>
    empty === 1
      ? 'Вільне місце займе ШІ'
      : `ШІ займе ${count(empty, { one: 'вільне місце', few: 'вільні місця', other: 'вільних місць' })}`,
};

const join: Table['join'] = {
  invited: 'Тебе запрошено до гри',
  pick: 'Обери вільне місце. Якщо там грає ШІ, він поступиться.',
  full: 'Усі місця зайнято. Щойно хтось вийде, одне звільниться.',
  aiPlays: 'Грає ШІ',
  takenBy: (player) => `Місце зайнято: ${player ?? 'тут інший гравець'}`,
  taken: (player) => (player ? `зайнято · ${player}` : 'зайнято'),
  name: 'Твоє ім’я',
  enter: 'Приєднатися до гри',
};

const invite: Table['invite'] = {
  message: 'Допоможи спіймати Містера Ікса. Твоє місце чекає:',
  label: 'Запросити в гру',
  hint: 'Запросити когось у цю гру',
  copied: 'Запрошення скопійовано',
  failed: 'Не вдалося скопіювати посилання',
};

const call: Table['call'] = {
  label: 'Учасники розмови',
  join: 'До розмови',
  joining: 'З’єднуємо…',
  others: (amount) => `${amount} на лінії`,
  you: 'Ти',
  mute: 'Вимкнути мікрофон',
  unmute: 'Увімкнути мікрофон',
  muted: 'Без звуку',
  cameraOn: 'Увімкнути камеру',
  cameraOff: 'Вимкнути камеру',
  show: 'Показати розмову',
  collapse: 'Згорнути розмову',
  leave: 'Вийти з розмови',
  connecting: 'з’єднуємо…',
  errors: {
    audioOnly: 'Камери немає, тож тебе тільки чути',
    insecure: 'Камера й мікрофон працюють лише через HTTPS або localhost',
    neither: 'Ні камери, ні мікрофона, але дивитися й слухати можна',
    camera: 'Камера недоступна',
    microphone: 'Мікрофон недоступний',
  },
};

const impersonation: Table['impersonation'] = {
  kicker: 'ЗАРАЗ ТИ',
  back: 'Повернутися на своє місце',
};

const serverWait: Table['serverWait'] = {
  title: 'Будимо Скотленд-Ярд…',
  slow: 'Нічний черговий куняє, коли тихо. Це може забрати до хвилини.',
  verySlow: 'Нічний черговий сьогодні спить міцно. Гра почнеться, щойно хтось візьме слухавку.',
  cancel: 'Назад до меню',
};

const cabin: Table['cabin'] = {
  licence: 'Дозволено везти чотирьох пасажирів і одну таємницю',
  hired: 'ЗАЙНЯТО',
  offDuty: 'НЕ ВЕЗУ',
  notInService: 'Їде в депо',
  stopping: 'ЗУПИНКА',
  brace: 'ТРИМАЙСЯ',
  doors: 'Не притуляти капелюхів до дверей',
  boat: 'ТИХА ВОДА',
  pinkBoat: 'ПЕРЛИНКА',
  capitolBoat: 'НАГІДКА',
  headline: 'ДОСІ НА ВОЛІ',
  story: 'Поліція безсила. Винні капелюхи.',
};

const system: Table['system'] = {
  soundOn: 'Увімкнути звук (S)',
  soundOff: 'Вимкнути звук (S)',
  mute: 'Вимкнути весь звук',
  settings: 'Налаштування',
  settingsHint: 'Налаштування (O)',
};

const crash: Table['crash'] = {
  title: 'Слід обірвався',
  text: 'Щось зламалося, і ти тут ні до чого. Перезавантаж гру, і погоня має піти далі з того самого місця.',
  reload: 'Перезавантажити гру',
  leave: 'На початкову сторінку',
};

export const table: Table = {
  anonymous: 'Гравець',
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
