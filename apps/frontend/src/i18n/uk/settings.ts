import type { GameLength } from '@yard/shared-utils';
import type { Reader } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf } from './cases';
import { count, roundsShort, stops } from './numbers';
import { fugitiveOf } from './people';
import { cityOf } from './places';
import { rideOf } from './rides';
import { table } from './table';

type Settings = Wording['settings'];

const sound: Settings['sound'] = {
  title: 'Звук',
  allMuted: 'Увесь звук вимкнено.',
  unmute: 'Увімкнути',
  music: { name: 'Музика', says: 'Джаз-бенд, що біжить за погонею', volume: 'Гучність музики' },
  effects: { name: 'Звукові ефекти', says: 'Вулиці, пам’ятки, квитки й сирени', volume: 'Гучність ефектів' },
  voices: { name: 'Голоси', says: 'Диспетчер і загін', volume: 'Гучність голосів' },
  percent: (amount) => count(amount, { one: 'відсоток', few: 'відсотки', other: 'відсотків' }),
  off: 'Вимк.',
};

const journeys: Settings['journeys'] = {
  title: 'Поїздки',
  cinematic: { name: 'Як у кіно', says: 'Уся поїздка від початку до кінця. Пропустити можна будь-коли.' },
  quick: { name: 'Швидко', says: 'Коротке затемнення між зупинками.' },
  instant: { name: 'Миттєво', says: 'Одразу на наступну зупинку. Без теревенів.' },
};

const PICTURES = { low: 'Плавно', high: 'Красиво' };

const pictures: Settings['pictures'] = {
  title: 'Вигляд вулиці',
  auto: {
    name: 'Автоматично',
    says: (picked) => `Гра обирає сама. На цьому пристрої: ${PICTURES[picked].toLowerCase()}.`,
  },
  low: {
    name: PICTURES.low,
    says: 'Простіше освітлення. Допоможе, якщо вулиця смикається або сідає батарея.',
  },
  high: {
    name: PICTURES.high,
    says: 'Сяйво ліхтарів, м’які тіні й дощ. Пристроєві доведеться попрацювати.',
  },
};

const maps: Settings['maps'] = {
  title: 'Мапа',
  night: { name: 'Нічна мапа', says: 'Місто затемна, намальоване для гри' },
  google: { name: 'Мапа Google', says: 'Справжні вулиці й світлини для прогулянок' },
  googleFailed: 'Google Maps зараз не вантажиться',
  wrongCity: 'На ній Лондон, а ця погоня в Торонто',
};

const season: Settings['season'] = {
  title: 'Сезон',
  auto: 'За календарем',
  none: 'Звичайні вулиці',
  says: 'Змінюється лише вигляд. Місії йдуть за календарем.',
};

const oneDecimal = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const walking: Settings['walking'] = {
  title: 'Прогулянки вулицею',
  sensitivity: { name: 'Швидкість огляду', says: 'Як хутко повертається погляд' },
  view: { name: 'Кут огляду', says: 'Ширший показує більше вулиці водночас' },
  inverted: { name: 'Інверсія огляду', says: 'Угору означає вниз, як у літаку' },
  bobbing: { name: 'Погойдування', says: 'Погляд трохи хитається з кожним кроком' },
  degrees: (amount) => count(amount, { one: 'градус', few: 'градуси', other: 'градусів' }),
  factor: (amount) => `${oneDecimal.format(amount)}×`,
};

const atTheTable: Settings['atTheTable'] = {
  broadcast: {
    gap: (n: number) => `${stops(n)} до останнього відомого місця`,
    lost: (name: string) => `Таємний квиток. ${name} зникає без сліду.`,
    create: 'Створити посилання для глядачів',
    about: 'Лише перегляд · 24 години · Приховані ходи залишаються таємними',
    share: 'Поділитися з глядачами',
    watch: 'Дивитися погоню',
    connecting: 'Підключення…',
    failed: 'Не вдалося створити посилання. Спробуйте ще раз.',
    expired: 'Трансляція закінчилась або посилання недійсне.',
    retry: 'Відновлення зв’язку…',
    live: 'Наживо',
    replay: 'Повтор',
    back: 'До ефіру',
    final: 'Фінал',
    result: 'До результату',
    round: 'Раунд',
    waiting: 'Чекаємо на перший хід',
    hidden: 'Поза радаром',
    sighting: 'Помічено',
    near: 'Одна зупинка до останнього відомого місця',
    trail: 'Знову на місці останньої появи',
    squad: 'Детективи перемогли',
    escaped: 'Втеча вдалася',
    overhead: 'Вигляд згори',
    voice: 'Голосовий коментар',
    home: 'На головну',
    history: 'Повторити хід',
  },
  title: 'За столом',
  invite: 'Запросити в гру',
  copied: 'Посилання скопійовано',
  game: (code) => `Гра ${code}`,
  call: 'Долучитися до розмови',
  callAbout: 'Голос і відео з друзями',
  talking: (amount) => `Уже на лінії: ${amount}`,
  pair: 'Під’єднати телефон',
  pairAbout: 'Вулицею гуляєш у телефоні, а мапа лишається тут',
  chatter: { name: 'Балачки загону', says: 'Репліки ШІ-гравців на поліційній хвилі' },
  commentaries: {
    'hunger-games': { name: 'Коментар наживо', says: 'Цезар і Клавдій не замовкають усю погоню' },
    toronto: { name: 'Оголошення на станції', says: 'Гучномовець пояснює затримку. Ґорд не вірить.' },
  },
};

const help: Settings['help'] = {
  title: 'Довідка',
  rules: 'Як грати',
  tour: 'Пройти екскурсію',
  tourAbout: 'Коротка прогулянка з гідом, у новій вкладці',
  keysTitle: 'Клавіші',
  keys: {
    walk: ['WASD', 'Іти. Стрілки теж працюють, ще й повертають'],
    run: ['Shift', 'Тримай, щоб бігти'],
    jump: ['Пробіл', 'Стрибнути або пропустити поїздку'],
    crouch: ['C', 'Тримай, щоб присісти'],
    use: ['E', 'Сісти в те, на що дивишся, а всередині рушити'],
    closer: ['Z', 'Тримай, щоб придивитися. Права кнопка мишки робить те саме'],
    torch: ['F', 'Увімкнути чи вимкнути ліхтарик'],
    h: ['H', 'Показати чи сховати ці клавіші'],
    tab: ['Tab', 'Відкрити мапу з вулиці'],
    m: ['M', 'Показати список ходів'],
    space: ['Пробіл', 'Пропустити цю поїздку'],
    s: ['S', 'Увімкнути чи вимкнути звук'],
    o: ['O', 'Налаштування'],
    esc: ['Esc', 'Відпустити мишку'],
  },
};

const leaving: Settings['leaving'] = {
  open: 'Вийти з гри',
  title: 'Вийти з цієї гри?',
  about: 'Поки тебе немає, місце догляне ШІ. Кнопка «Продовжити гру» на початковій сторінці поверне тебе назад.',
  aboutDemo: 'Це демо, тож на цьому гра й скінчиться.',
  stay: 'Граю далі',
  leave: 'Вийти',
};

const pairing: Settings['pairing'] = {
  needsServer: 'Спершу приєднайся до справжньої гри: без сервера телефон не під’єднати.',
  asking: 'Просимо код…',
  picture: 'QR-код для під’єднання',
  about: 'Наведи камеру телефона на цей код або відкрий на телефоні посилання.',
  link: 'Посилання для під’єднання',
  copy: 'Скопіювати',
  copied: 'Скопійовано',
  waiting: 'Чекаємо на твій телефон…',
  offline: 'Комп’ютер втратив зв’язок. Спробуй ще раз, коли зв’язок повернеться.',
  paired: 'Телефон під’єднано',
  lost: 'Телефон від’єднався',
  unpair: 'Від’єднати',
  unpairHint: 'Більше не грати на двох екранах',
};

const LENGTHS: Record<GameLength, string> = { quick: 'Швидка гра', full: 'Повна гра' };

const rules: Settings['rules'] = {
  title: 'Як грати',
  close: 'Закрити правила',
  lesson: 'Краще вчитися на ділі? Візьмися за свою першу справу',
  sections: (theme, game, other) => {
    const x = fugitiveOf(theme);
    const ride = (kind: Parameters<typeof rideOf>[1]) => rideOf(theme, kind);
    const [taxi, bus, underground] = [ride('taxi').nom, ride('bus').nom, ride('underground').nom];
    const { detective, culprit } = game.tickets;
    const button = (reader: Reader) => table.map.whereIs({ role: 'culprit', theme, name: x.nom, typed: false }, reader);
    return [
      {
        title: 'Мета',
        items: [
          `${x.nom} ховається десь у ${cityOf(theme).loc}, а шукати виходить до п’яти детективів.`,
          `Детективи перемагають, якщо хтось із них стає на зупинку, де ховається ${x.nom}, або якщо всі разом заганяють у глухий кут ${x.acc}: черга ходити, а нікуди.`,
          `${x.nom} перемагає, якщо лишається на волі всі ${roundsShort(game.rounds)} або якщо жоден детектив більше не може зрушити з місця.`,
        ],
      },
      {
        title: 'Ходи',
        items: [
          'Кожен починає на своїй зупинці, а на якій саме, вирішує жереб.',
          `Кожен раунд починає ${x.nom}, а далі по черзі ходять детективи. В останньому раунді теж.`,
          `Хід — це поїздка однією лінією до сусідньої зупинки. Коштує він один відповідний квиток: ${taxi} (жовта лінія), ${bus} (зелена) або ${underground} (червона).`,
          'Двом детективам на одній зупинці не можна. Хто не має квитка на жоден хід, пропускає чергу.',
        ],
      },
      {
        title: 'Квитки',
        items: [
          `На початку кожен детектив має такі квитки: ${taxi} — ${detective.taxiTickets}, ${bus} — ${detective.busTickets}, ${underground} — ${detective.undergroundTickets}. Скінчилися, то скінчилися.`,
          `${x.nom} має інший запас: ${taxi} — ${culprit.taxiTickets}, ${bus} — ${culprit.busTickets}, ${underground} — ${culprit.undergroundTickets}, ${ride('secret').nom} — ${culprit.secretTickets}, ${ride('double').nom} — ${culprit.doubleTickets}.`,
        ],
      },
      {
        title: `Хитрощі ${x.gen}`,
        items: [
          `${x.acc} не видно нікому. Виняток — раунди ${allOf(game.reveals.map(String))}: тоді бачать усі.`,
          `${capital(ride('secret').nom)} приховує, чим саме їде ${x.nom}.`,
          `${capital(ride('double').nom)} дозволяє ходити двічі поспіль.`,
          `${capital(ride('river').nom)} (синій пунктир) возить лише ${x.acc} і щоразу забирає ${ride('secret').acc}.`,
        ],
      },
      {
        title: 'Що видно на мапі',
        items: [
          `Граєш за детектива? Натисни «${button('squad')}», і засвітяться всі зупинки, де може бути ${x.nom}.`,
          `Граєш за ${x.acc}? Кнопка «${button('fugitive')}» засвітить ті самі ліхтарі й підкаже, скільки зупинок детективам доведеться обшукати після кожного з твоїх квитків.`,
          'На нічній мапі наведи на будь-яку зупинку, щоб побачити, куди з неї можна поїхати далі. На сенсорному екрані натисни її й утримуй.',
        ],
      },
      {
        title: LENGTHS[other.length],
        items: [
          `${LENGTHS[other.length]} триває ${roundsShort(other.rounds)}. Появи в раундах ${allOf(other.reveals.map(String))}, а квитків ${other.length === 'quick' ? 'менше' : 'більше'}.`,
        ],
      },
      {
        title: 'Керування',
        items: [
          'На вулиці роззирайся й ходи стрілками, WASD або, на сенсорному екрані, джойстиком. Клацай транспорт чи станцію або тисни E, щоб поїхати. H показує всі клавіші.',
          'На мапі клацни підсвічену зупинку, щоб зробити хід. На мапі Google права кнопка відкриває Street View.',
          'Перемикач між мапою та вулицею — угорі екрана, а на вулиці ще й клавіша Tab. M показує список ходів.',
        ],
      },
    ];
  },
};

export const settings: Settings = {
  title: 'Налаштування',
  back: 'Назад до налаштувань',
  close: 'Закрити налаштування',
  sound,
  journeys,
  pictures,
  maps,
  season,
  walking,
  atTheTable,
  help,
  leaving,
  pairing,
  rules,
};
