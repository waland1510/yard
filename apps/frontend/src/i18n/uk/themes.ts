import type { Wording } from '../wording';

export const themes: Wording['themes'] = {
  classic: {
    name: 'Класика',
    culprit: 'Містер Ікс',
    detectives: ['Детектив 1', 'Детектив 2', 'Детектив 3', 'Детектив 4', 'Детектив 5'],
    transportation: {
      taxi: 'Таксі',
      bus: 'Автобус',
      underground: 'Метро',
      secret: 'Таємний квиток',
      double: 'Подвійний хід',
      river: 'Пором',
    },
    transportationShort: {
      taxi: 'Таксі',
      bus: 'Автобус',
      underground: 'Метро',
      secret: 'Таємний',
      double: 'Двічі',
      river: 'Пором',
    },
  },
  'harry-potter': {
    name: 'Гаррі Поттер',
    culprit: 'Белатриса',
    detectives: ['Гаррі', 'Герміона', 'Рон', 'Дикозор', 'Тонкс'],
    transportation: {
      taxi: 'Явлення',
      bus: 'Лицарський автобус',
      underground: 'Порошок флу',
      secret: 'Плащ-невидимка',
      double: 'Часоворот',
      river: 'Летиключ',
    },
    transportationShort: {
      taxi: 'Явлення',
      bus: 'Лицар',
      underground: 'Флу',
      secret: 'Плащ',
      double: 'Часоворот',
      river: 'Летиключ',
    },
  },
  barbie: {
    name: 'Світ Барбі',
    culprit: 'Дазл',
    detectives: ['Марло', 'Джуно', 'Прія', 'Боу', 'Одетта'],
    transportation: {
      taxi: 'Рожевий кабріолет',
      bus: 'Мрієвіз',
      underground: 'Мрієгірка',
      secret: 'Маскування',
      double: 'Гламурний ривок',
      river: 'Рожева яхта',
    },
    transportationShort: {
      taxi: 'Кабріо',
      bus: 'Мрієвіз',
      underground: 'Гірка',
      secret: 'Маска',
      double: 'Ривок',
      river: 'Яхта',
    },
  },
};
