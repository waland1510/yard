import { capital } from '../grammar';
import type { Wording } from '../wording';
import { count, form } from './numbers';
import { casesOf } from './places';

const witness: Wording['daily']['witness'] = {
  north: (of) => `Він на північ від ${casesOf(of).gen}. Можу заприсягтися.`,
  south: (of) => `Він на південь від ${casesOf(of).gen}. Можу заприсягтися.`,
  east: (of) => `Подався він на схід від ${casesOf(of).gen}. Там і лишився.`,
  west: (of) => `Подався він на захід від ${casesOf(of).gen}. Там і лишився.`,
  nearRiver: 'Там аж тягнуло річкою, це зовсім поруч.',
  farFromRiver: 'До річки звідти далеченько.',
  station: 'Під тротуаром гудів поїзд. Там станція метро.',
  busStop: 'Стояв якраз на автобусній зупинці.',
  taxisOnly: 'Автобуси тією вулицею не ходять. Самі таксі.',
  nearest: (landmark) => `З відомих місць найближче там ${casesOf(landmark).nom}.`,
};

const verdicts: Wording['daily']['verdicts'] = {
  caught: [
    [
      'Шерлок позаздрив би.',
      'Перші ж двері, і Містер Ікс. Не соромно так хизуватися?',
      'Він навіть капелюха не встиг зняти.',
      'Шеф питає, як тобі це вдалося.',
    ],
    [
      'Ватсон таке записав би.',
      'Двері не ті, детектив той.',
      'Він уже наполовину виліз у вікно.',
      'Дуже охайно. Чай за рахунок Ярду.',
    ],
    [
      'Лестрейд назвав би це тріумфом.',
      'Ще трохи, і було б запізно, детективе.',
      'Бог любить трійцю. Шефові не скажемо.',
      'У звіті напишемо, що так і було задумано.',
    ],
  ],
  escaped: [
    'Він помахав тобі з автобуса.',
    'Він передає вітання. І листівку.',
    'Шеф кличе на розмову. Візьми жетон.',
    'Обшук був дуже ретельний. Тільки не там.',
  ],
};

const days = (amount: number) => `${count(amount, { one: 'день', few: 'дні', other: 'днів' })} поспіль`;

const share: Wording['daily']['share'] = {
  title: (number) => (number === null ? 'Містер Ікс, тренувальна справа' : `Містер Ікс, справа дня №\u00a0${number}`),
  caught: (raids, of) => `спіймано за ${raids}/${of}`,
  escaped: 'втік',
  streak: days,
};

const evidence: Wording['daily']['evidence'] = {
  caseName: (number) => (number === null ? 'Тренувальна справа' : `Справа №\u00a0${number}`),
  caught: (raids) =>
    raids === 1
      ? 'Спіймано за одну облаву'
      : `Спіймано за ${raids}\u00a0${form(raids, { one: 'облаву', few: 'облави', other: 'облав' })}`,
  escaped: 'Він утік',
  streak: (amount) => (amount === 1 ? 'Перший день нової серії' : days(amount)),
  dare: 'А ти його спіймаєш?',
  stamp: { caught: 'Спіймано', escaped: 'Втік' },
};

const month = (date: Date) =>
  capital(date.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/\s*р\.$/, ''));

export const daily: Wording['daily'] = { witness, verdicts, share, evidence, month };
