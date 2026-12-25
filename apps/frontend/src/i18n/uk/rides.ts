import type { ThemeName } from '../../core/theme-registry';
import type { Ticket } from '../facts';
import { eitherOf } from './cases';

/** `by` is how one travels ("автобусом"), `for` what the ticket is good for ("квиток на автобус"). */
interface RideCases {
  nom: string;
  gen: string;
  acc: string;
  by: string;
  for: string;
}

const ride = (nom: string, gen: string, acc: string, by: string): RideCases => ({
  nom,
  gen,
  acc,
  by,
  for: `на ${acc}`,
});
const same = (nom: string): RideCases => ride(nom, nom, nom, `на ${nom}`);

const rides: Record<ThemeName, Record<Ticket, RideCases>> = {
  classic: {
    taxi: same('таксі'),
    bus: ride('автобус', 'автобуса', 'автобус', 'автобусом'),
    underground: same('метро'),
    river: ride('пором', 'порома', 'пором', 'поромом'),
    secret: ride('таємний квиток', 'таємного квитка', 'таємний квиток', 'таємним квитком'),
    double: ride('подвійний хід', 'подвійного ходу', 'подвійний хід', 'подвійним ходом'),
  },
  'harry-potter': {
    taxi: ride('явлення', 'явлення', 'явлення', 'явленням'),
    bus: ride('Лицарський автобус', 'Лицарського автобуса', 'Лицарський автобус', 'Лицарським автобусом'),
    underground: ride('порошок флу', 'порошку флу', 'порошок флу', 'порошком флу'),
    river: ride('летиключ', 'летиключа', 'летиключ', 'летиключем'),
    secret: ride('плащ-невидимка', 'плаща-невидимки', 'плащ-невидимку', 'плащем-невидимкою'),
    double: ride('часоворот', 'часовороту', 'часоворот', 'часоворотом'),
  },
  barbie: {
    taxi: ride('рожевий кабріолет', 'рожевого кабріолета', 'рожевий кабріолет', 'рожевим кабріолетом'),
    bus: ride('Мрієвіз', 'Мрієвоза', 'Мрієвіз', 'Мрієвозом'),
    underground: ride('Мрієгірка', 'Мрієгірки', 'Мрієгірку', 'Мрієгіркою'),
    river: ride('рожева яхта', 'рожевої яхти', 'рожеву яхту', 'рожевою яхтою'),
    secret: ride('маскування', 'маскування', 'маскування', 'маскуванням'),
    double: ride('гламурний ривок', 'гламурного ривка', 'гламурний ривок', 'гламурним ривком'),
  },
  'hunger-games': {
    taxi: ride('колісниця', 'колісниці', 'колісницю', 'колісницею'),
    bus: ride('вертоліт', 'вертольота', 'вертоліт', 'вертольотом'),
    underground: ride('потяг трибутів', 'потяга трибутів', 'потяг трибутів', 'потягом трибутів'),
    river: ride('човен Округу 4', 'човна Округу 4', 'човен Округу 4', 'човном Округу 4'),
    secret: ride('срібний парашут', 'срібного парашута', 'срібний парашут', 'зі срібним парашутом'),
    double: ride('Червона чверть', 'Червоної чверті', 'Червону чверть', 'Червоною чвертю'),
  },
  toronto: {
    taxi: ride('міський велосипед', 'міського велосипеда', 'міський велосипед', 'міським велосипедом'),
    bus: ride('трамвай', 'трамвая', 'трамвай', 'трамваєм'),
    underground: same('метро'),
    river: ride('острівний пором', 'острівного порома', 'острівний пором', 'острівним поромом'),
    secret: ride('підмінний автобус', 'підмінного автобуса', 'підмінний автобус', 'підмінним автобусом'),
    double: ride('пара трамваїв', 'пари трамваїв', 'пару трамваїв', 'парою трамваїв'),
  },
};

export const rideOf = (theme: ThemeName, kind: Ticket): RideCases => rides[theme][kind];

export function anyRideOf(theme: ThemeName, kinds: readonly Ticket[]): RideCases {
  const each = kinds.map((kind) => rideOf(theme, kind));
  const list = (form: keyof RideCases) => eitherOf(each.map((cases) => cases[form]));
  return { nom: list('nom'), gen: list('gen'), acc: list('acc'), by: list('by'), for: list('for') };
}
