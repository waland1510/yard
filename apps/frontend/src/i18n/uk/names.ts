import type { Wording } from '../wording';
import { byFugitive, casesOf } from './people';
import { themes } from './themes';

type Names = Wording['names'];

export const names: Names = {
  seat: (role) => (role === 'culprit' ? themes.classic.culprit : `Детектив ${role.slice(-1)}`),
  rename: (who) => `Дати ${casesOf(who).dat} нове ім’я`,
  renameYourself: 'Змінити своє ім’я',
  suggest: 'Ім’я навмання',
  save: 'Зберегти ім’я',
  cancel: 'Лишити старе ім’я',
  field: (who) => `Нове ім’я для ${casesOf(who).gen}`,
  yourField: 'Твоє нове ім’я',
  leaveEmpty: (usual) => `Лиши порожнім, і буде просто ${casesOf(usual).nom}`,
  problems: {
    empty: 'Без імені навіть протоколу не складеш',
    fugitive: ({ name, theme }) => `${name} лише ${byFugitive(theme, 'один, і той зайвий', 'одна, і та зайва')}`,
    taken: 'На це ім’я вже хтось відгукується',
  },
  silly: [
    'Гарбуз',
    'Не Верблюд',
    'Липове Алібі',
    'Кіт у Мішку',
    'Халепа',
    'Останнє Печиво',
    'Казна-Хто',
    'Магнітна Буря',
    'П’яте Колесо',
    'Холодець',
    'Ліва Рукавичка',
    'Псевдонім',
    'Мамина Радість',
    'Протяг',
    'Невчасний Чих',
    'Обідня Перерва',
    'Гречка',
    'Шило на Мило',
    'Можливий Дощ',
    'Ґава',
    'Слід від Чашки',
    'Понеділок',
    'Зайвий Ґудзик',
    'Пшик',
  ],
};
