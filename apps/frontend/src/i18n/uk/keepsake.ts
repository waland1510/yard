import type { Gender } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { nth, stopsShort, times } from './numbers';
import { casesOf } from './people';

const TEMPERS = {
  caught: ['Спійманий', 'Сонний', 'Заплутаний', 'Присоромлений', 'Сором’язливий', 'Збентежений', 'Сполоханий'],
  free: ['Невловимий', 'Неквапливий', 'Усміхнений', 'Слизький', 'Місячний', 'Безшумний', 'Мандрівний'],
};
const FIGURES: readonly (readonly [string, Gender])[] = [
  ['Чапля', 'f'],
  ['Чайник', 'm'],
  ['Тхір', 'm'],
  ['Парасолька', 'f'],
  ['Метелик', 'm'],
  ['Сорока', 'f'],
  ['Капелюх', 'm'],
  ['Заєць', 'm'],
  ['Ліхтарник', 'm'],
  ['Вугор', 'm'],
  ['Борсук', 'm'],
];

const constellation: Wording['keepsake']['constellation'] = (ending, temper, figure) => {
  const [name, gender] = FIGURES[figure];
  const he = TEMPERS[ending][temper];
  return `${gender === 'f' ? he.replace(/ий$/, 'а') : he} ${name}`;
};

const stickers: Wording['keepsake']['stickers'] = {
  missing: 'Не цього разу',
  times: (count) => capital(times(count)),
  seen: (round) => `Поява у ${nth(round).loc} раунді`,
  closeCall: 'На волосину',
  gap: (hunter, away) => `${casesOf(hunter).nom}, ${stopsShort(away)}`,
  cornered: 'Глухий кут!',
  caught: 'Спіймано!',
  escaped: 'Шукай вітру в полі!',
};

const judges: Wording['keepsake']['judges'] = {
  seneca: {
    name: 'Сенека',
    remarks: [
      'Сміливо обіграв декорації. Пересунув моє улюблене дерево.',
      'Винахідливо. Паркани доведеться підняти.',
      'Один бал додав за бороду. За його, не за свою.',
      'Я лише на секунду глянув на фуршет.',
    ],
  },
  effie: {
    name: 'Еффі',
    remarks: [
      'А манери! Зате яка розкішна хода.',
      'Пройшов повз мене й слова не сказав. У білому!',
      'Пунктуальний, як завжди. Не в той бік, але пунктуальний.',
      'Це ж червоне дерево, а він по ньому ногами.',
    ],
  },
  claudius: {
    name: 'Клавдій',
    remarks: [
      'Гм.',
      'Правил не порушено. Правила писав він.',
      'Просили заокруглити в більший бік. Заокруглив.',
      'А потяг йому хто дав?',
    ],
  },
};

export const keepsake: Wording['keepsake'] = { constellation, stickers, judges };
