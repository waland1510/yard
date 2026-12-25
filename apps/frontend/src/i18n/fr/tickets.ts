import type { MoveType } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Ticket, Words } from '../facts';
import { capital } from '../grammar';
import { slots } from './grammar';
import { eitherOf, figures } from './numbers';

interface RideForms {
  name: string;
  le: string;
  un: string;
  /** How somebody travels: "en bus". */
  en: string;
  /** What they do: "prend le bus". */
  takes: string;
}

const RIDES: Record<ThemeName, Record<MoveType, RideForms>> = {
  classic: {
    taxi: { name: 'taxi', le: 'le taxi', un: 'un taxi', en: 'en taxi', takes: 'prend le taxi' },
    bus: { name: 'bus', le: 'le bus', un: 'un bus', en: 'en bus', takes: 'prend le bus' },
    underground: { name: 'métro', le: 'le métro', un: 'un métro', en: 'en métro', takes: 'prend le métro' },
    river: { name: 'bateau', le: 'le bateau', un: 'un bateau', en: 'en bateau', takes: 'prend le bateau' },
  },
  'harry-potter': {
    taxi: {
      name: 'transplanage',
      le: 'le transplanage',
      un: 'un transplanage',
      en: 'par transplanage',
      takes: 'transplane',
    },
    bus: {
      name: 'Magicobus',
      le: 'le Magicobus',
      un: 'un Magicobus',
      en: 'en Magicobus',
      takes: 'prend le Magicobus',
    },
    underground: {
      name: 'Cheminette',
      le: 'la Cheminette',
      un: 'un coup de Cheminette',
      en: 'par la Cheminette',
      takes: 'file par la Cheminette',
    },
    river: {
      name: 'Portoloin',
      le: 'le Portoloin',
      un: 'un Portoloin',
      en: 'par Portoloin',
      takes: 'empoigne un Portoloin',
    },
  },
  barbie: {
    taxi: {
      name: 'Cabriolet',
      le: 'le Cabriolet rose',
      un: 'un Cabriolet rose',
      en: 'en Cabriolet rose',
      takes: 'saute dans le Cabriolet rose',
    },
    bus: {
      name: 'Camping-star',
      le: 'le Camping-star',
      un: 'un Camping-star',
      en: 'en Camping-star',
      takes: 'monte dans le Camping-star',
    },
    underground: {
      name: 'Toboglam',
      le: 'le Toboglam',
      un: 'un Toboglam',
      en: 'en Toboglam',
      takes: 'dévale le Toboglam',
    },
    river: {
      name: 'Yacht rose',
      le: 'le Yacht rose',
      un: 'un Yacht rose',
      en: 'en Yacht rose',
      takes: 'embarque sur le Yacht rose',
    },
  },
  'hunger-games': {
    taxi: { name: 'char', le: 'le char', un: 'un char', en: 'en char', takes: 'monte sur un char' },
    bus: {
      name: 'hovercraft',
      le: 'l’hovercraft',
      un: 'un hovercraft',
      en: 'en hovercraft',
      takes: 'embarque dans un hovercraft',
    },
    underground: {
      name: 'train',
      le: 'le train des tributs',
      un: 'un train des tributs',
      en: 'par le train des tributs',
      takes: 'prend le train des tributs',
    },
    river: {
      name: 'bateau',
      le: 'le bateau du district Quatre',
      un: 'un bateau du district Quatre',
      en: 'par le bateau du district Quatre',
      takes: 'embarque sur le bateau du district Quatre',
    },
  },
  toronto: {
    taxi: { name: 'vélo', le: 'le vélo', un: 'un vélo', en: 'à vélo', takes: 'enfourche un vélo' },
    bus: { name: 'tram', le: 'le tram', un: 'un tram', en: 'en tram', takes: 'prend le tram' },
    underground: { name: 'métro', le: 'le métro', un: 'un métro', en: 'en métro', takes: 'prend le métro' },
    river: {
      name: 'ferry',
      le: 'le ferry des îles',
      un: 'un ferry des îles',
      en: 'par le ferry des îles',
      takes: 'embarque sur le ferry des îles',
    },
  },
};

interface TrickForms {
  one: string;
  many: string;
  takes: string;
  feminine?: true;
  /** Begins with a vowel sound: "l’Expiation". */
  elided?: true;
}

/** What a fugitive plays on top of an ordinary ride. */
const TRICKS: Record<ThemeName, Record<'secret' | 'double', TrickForms>> = {
  classic: {
    secret: { one: 'ticket secret', many: 'tickets secrets', takes: 'joue un ticket secret' },
    double: { one: 'double tour', many: 'doubles tours', takes: 'joue un double tour' },
  },
  'harry-potter': {
    secret: {
      one: 'cape d’invisibilité',
      many: 'capes d’invisibilité',
      takes: 'enfile la cape d’invisibilité',
      feminine: true,
    },
    double: {
      one: 'Retourneur de temps',
      many: 'Retourneurs de temps',
      takes: 'fait tourner le Retourneur de temps',
    },
  },
  barbie: {
    secret: { one: 'déguisement', many: 'déguisements', takes: 'enfile un déguisement' },
    double: { one: 'sprint glamour', many: 'sprints glamour', takes: 'pique un sprint glamour' },
  },
  'hunger-games': {
    secret: { one: 'parachute argenté', many: 'parachutes argentés', takes: 'reçoit un parachute argenté' },
    double: {
      one: 'Expiation',
      many: 'Expiations',
      takes: 'décrète une Expiation',
      feminine: true,
      elided: true,
    },
  },
  toronto: {
    secret: {
      one: 'navette de remplacement',
      many: 'navettes de remplacement',
      takes: 'monte dans une navette de remplacement',
      feminine: true,
    },
    double: { one: 'paire de trams', many: 'paires de trams', takes: 'joue une paire de trams', feminine: true },
  },
};

const isTrick = (kind: Ticket): kind is 'secret' | 'double' => kind === 'secret' || kind === 'double';

/** "prend le bus", "transplane", "joue un ticket secret". */
export const takes = (theme: ThemeName, kind: Ticket): string =>
  isTrick(kind) ? TRICKS[theme][kind].takes : RIDES[theme][kind].takes;

/** "prend le bus et joue un double tour", but "joue un ticket secret et un double tour". */
export function takesWithDouble(theme: ThemeName, kind: Ticket): string {
  const [verb, second] = [takes(theme, kind).split(' ')[0], takes(theme, 'double')];
  return `${takes(theme, kind)} et ${second.startsWith(`${verb} `) ? ticketForms(theme, ['double']).un : second}`;
}

export const rideForms = (theme: ThemeName, kind: MoveType): RideForms => RIDES[theme][kind];

/** "de bus", but "d’hovercraft". */
export function ofRide(theme: ThemeName, kind: MoveType): string {
  const { name, le } = RIDES[theme][kind];
  return le.startsWith('l’') ? `d’${name}` : `de ${name}`;
}

/** `{ride}`, `{ride.le}`, `{ride.un}`, and `{ride.ticket}`, a "ticket de bus". */
export function rideSlots(key: string, theme: ThemeName, kind: MoveType): Words {
  const { name, le, un } = RIDES[theme][kind];
  const of = ofRide(theme, kind);
  return slots(key, { '': name, le, un, ticket: `ticket ${of}`, tickets: `tickets ${of}` });
}

interface TicketForms {
  name: string;
  le: string;
  un: string;
  du: string;
  /** The last of them, on its own. */
  last: string;
}

const masculine = (name: string): TicketForms => ({
  name,
  le: `le ${name}`,
  un: `un ${name}`,
  du: `du ${name}`,
  last: 'le dernier',
});

/** One ticket, or a choice between several rides: "un ticket de bus ou de métro". Nobody needs a ticket for the river. */
export function ticketForms(theme: ThemeName, kinds: readonly Ticket[]): TicketForms {
  const [only] = kinds;
  if (only === 'river') {
    const { name, le, un } = RIDES[theme].river;
    return { name, le, un, du: le.startsWith('l’') ? `de ${le}` : `du ${name}`, last: 'le dernier' };
  }
  if (isTrick(only)) {
    const { one, feminine, elided } = TRICKS[theme][only];
    if (!feminine) return masculine(one);
    const [le, du] = elided ? [`l’${one}`, `de l’${one}`] : [`la ${one}`, `de la ${one}`];
    return { name: one, le, un: `une ${one}`, du, last: 'la dernière' };
  }
  const rides = kinds.flatMap((kind) => (isTrick(kind) ? [] : [ofRide(theme, kind)]));
  return masculine(`ticket ${eitherOf(rides)}`);
}

/** `{ticket}`, `{ticket.le}`, `{ticket.un}` and `{ticket.du}`. */
export function ticketSlots(key: string, theme: ThemeName, kinds: readonly Ticket[]): Words {
  const { name, le, un, du } = ticketForms(theme, kinds);
  return slots(key, { '': name, le, un, du });
}

/** "3 tickets de bus", "2 doubles tours". */
export function countTickets(theme: ThemeName, kind: Ticket, count: number): string {
  if (isTrick(kind)) return figures(count, { one: TRICKS[theme][kind].one, other: TRICKS[theme][kind].many });
  const of = ofRide(theme, kind);
  return figures(count, { one: `ticket ${of}`, other: `tickets ${of}` });
}

export const secretTickets = (theme: ThemeName) => capital(TRICKS[theme].secret.many);
