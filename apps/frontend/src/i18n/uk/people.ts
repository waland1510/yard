import type { RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Gender, Person } from '../facts';
import { allOf, type Cases, declined, undeclined } from './cases';

interface Character {
  gender: Gender;
  cases: Cases;
}

const he = (cases: Cases): Character => ({ gender: 'm', cases });
const she = (cases: Cases): Character => ({ gender: 'f', cases });

const cast: Record<ThemeName, Record<RoleType, Character>> = {
  classic: {
    culprit: he(
      declined('Містер Ікс', 'Містера Ікса', 'Містерові Іксу', 'Містера Ікса', 'Містером Іксом', 'Містере Ікс')
    ),
    detective1: he(declined('Здогад', 'Здогада', 'Здогадові', 'Здогада', 'Здогадом', 'Здогаде')),
    detective2: she(declined('Вишня', 'Вишні', 'Вишні', 'Вишню', 'Вишнею', 'Вишне')),
    detective3: she(declined('Рутина', 'Рутини', 'Рутині', 'Рутину', 'Рутиною', 'Рутино')),
    detective4: he(declined('Дефіс', 'Дефіса', 'Дефісові', 'Дефіса', 'Дефісом', 'Дефісе')),
    detective5: he(declined('Неїжборщ', 'Неїжборща', 'Неїжборщеві', 'Неїжборща', 'Неїжборщем', 'Неїжборще')),
  },
  'harry-potter': {
    culprit: she(declined('Белатриса', 'Белатриси', 'Белатрисі', 'Белатрису', 'Белатрисою', 'Белатрисо')),
    detective1: he(undeclined('Гаррі')),
    detective2: she(declined('Герміона', 'Герміони', 'Герміоні', 'Герміону', 'Герміоною', 'Герміоно')),
    detective3: he(declined('Рон', 'Рона', 'Ронові', 'Рона', 'Роном', 'Роне')),
    detective4: he(declined('Дикозор', 'Дикозора', 'Дикозорові', 'Дикозора', 'Дикозором', 'Дикозоре')),
    detective5: she(undeclined('Тонкс')),
  },
  barbie: {
    culprit: she(undeclined('Дазл')),
    detective1: he(undeclined('Марло')),
    detective2: she(undeclined('Джуно')),
    detective3: she(declined('Прія', 'Прії', 'Прії', 'Прію', 'Прією', 'Пріє')),
    detective4: he(undeclined('Боу')),
    detective5: she(declined('Одетта', 'Одетти', 'Одетті', 'Одетту', 'Одеттою', 'Одетто')),
  },
  'hunger-games': {
    culprit: he(undeclined('Сноу')),
    detective1: she(undeclined('Катніс')),
    detective2: he(declined('Піта', 'Піти', 'Піті', 'Піту', 'Пітою', 'Піто')),
    detective3: he(declined('Гейл', 'Гейла', 'Гейлові', 'Гейла', 'Гейлом', 'Гейле')),
    detective4: he(declined('Фінік', 'Фініка', 'Фінікові', 'Фініка', 'Фініком', 'Фініку')),
    detective5: she(declined('Джоанна', 'Джоанни', 'Джоанні', 'Джоанну', 'Джоанною', 'Джоанно')),
  },
  toronto: {
    culprit: he(undeclined('Рокко')),
    detective1: she(undeclined('Квіні')),
    detective2: he(declined('Дафф', 'Даффа', 'Даффові', 'Даффа', 'Даффом', 'Даффе')),
    detective3: she(declined('Діна', 'Діни', 'Діні', 'Діну', 'Діною', 'Діно')),
    detective4: he(declined('Вінстон', 'Вінстона', 'Вінстонові', 'Вінстона', 'Вінстоном', 'Вінстоне')),
    detective5: he(undeclined('Ронсі')),
  },
};

/** A name somebody typed stays as it is, so the noun in front of it does the declining. */
function asTyped(name: string, role: RoleType): Cases {
  const noun = role === 'culprit' ? 'гравц' : 'детектив';
  const [a, evi, om] = role === 'culprit' ? ['я', 'еві', 'ем'] : ['а', 'ові', 'ом'];
  return declined(
    name,
    `${noun}${a} ${name}`,
    `${noun}${evi} ${name}`,
    `${noun}${a} ${name}`,
    `${noun}${om} ${name}`,
    name
  );
}

export const casesOf = ({ typed, name, role, theme }: Person): Cases =>
  typed ? asTyped(name, role) : cast[theme][role].cases;

export function casesOfAll(people: readonly Person[]): Cases {
  const each = people.map(casesOf);
  const list = (form: keyof Cases) => allOf(each.map((cases) => cases[form]));
  return declined(list('nom'), list('gen'), list('dat'), list('acc'), list('ins'), list('voc'));
}

const SQUAD: readonly RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'];
export const squadOf = (theme: ThemeName): Cases =>
  casesOfAll(SQUAD.map((role) => ({ role, theme, name: '', typed: false })));

export const fugitiveOf = (theme: ThemeName): Cases => cast[theme].culprit.cases;

/** The form that suits the fugitive of this world. */
export const byFugitive = (theme: ThemeName, his: string, her: string) =>
  cast[theme].culprit.gender === 'f' ? her : his;
