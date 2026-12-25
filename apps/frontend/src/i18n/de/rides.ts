import type { ThemeName } from '../../core/theme-registry';
import type { Ticket } from '../facts';
import { type Declined, definite, type Genus, indefinite } from './cases';
import { eitherOf } from './numbers';
import { themes } from './themes';

interface Ride {
  genus: Genus;
  /** What the conductor punches. Always "das", with an s in the plural. */
  card: string;
  /** "mit dem Taxi" */
  by: string;
  /** Follows a name: "Mister X nahm das Taxi". For a ride, "zur Baker Street" may come after it. */
  took: string;
  declined?: Declined;
}

const RIDES: Record<ThemeName, Record<Ticket, Ride>> = {
  classic: {
    taxi: { genus: 'n', card: 'Taxiticket', by: 'mit dem Taxi', took: 'nahm das Taxi' },
    bus: { genus: 'm', card: 'Busticket', by: 'mit dem Bus', took: 'nahm den Bus' },
    underground: { genus: 'f', card: 'U-Bahn-Ticket', by: 'mit der U-Bahn', took: 'nahm die U-Bahn' },
    river: { genus: 'f', card: 'Fährticket', by: 'mit der Fähre', took: 'nahm die Fähre' },
    secret: { genus: 'n', card: 'Geheimticket', by: 'mit einem Geheimticket', took: 'nahm ein Geheimticket' },
    double: { genus: 'm', card: 'Doppelticket', by: 'per Doppelzug', took: 'setzte zum Doppelzug an' },
  },
  'harry-potter': {
    taxi: { genus: 'n', card: 'Apparier-Ticket', by: 'durch Apparieren', took: 'apparierte' },
    bus: {
      genus: 'm',
      card: 'Ritter-Ticket',
      by: 'mit dem Fahrenden Ritter',
      took: 'nahm den Fahrenden Ritter',
      declined: { der: 'der Fahrende Ritter', den: 'den Fahrenden Ritter', dem: 'dem Fahrenden Ritter' },
    },
    underground: { genus: 'n', card: 'Floh-Ticket', by: 'per Flohnetzwerk', took: 'nahm das Flohnetzwerk' },
    river: { genus: 'm', card: 'Portschlüssel-Ticket', by: 'per Portschlüssel', took: 'nahm einen Portschlüssel' },
    secret: {
      genus: 'm',
      card: 'Tarnumhang-Ticket',
      by: 'unterm Tarnumhang',
      took: 'warf sich den Tarnumhang über',
    },
    double: { genus: 'm', card: 'Zeitumkehrer-Ticket', by: 'per Zeitumkehrer', took: 'drehte am Zeitumkehrer' },
  },
  barbie: {
    taxi: { genus: 'n', card: 'Pinkmobil-Ticket', by: 'mit dem Pinkmobil', took: 'nahm das Pinkmobil' },
    bus: { genus: 'm', card: 'Camper-Ticket', by: 'mit dem Traumcamper', took: 'nahm den Traumcamper' },
    underground: { genus: 'f', card: 'Rutschen-Ticket', by: 'über die Traumrutsche', took: 'nahm die Traumrutsche' },
    river: { genus: 'f', card: 'Yacht-Ticket', by: 'mit der Traumyacht', took: 'nahm die Traumyacht' },
    secret: { genus: 'f', card: 'Kostüm-Ticket', by: 'in Verkleidung', took: 'schlüpfte in eine Verkleidung' },
    double: { genus: 'm', card: 'Sprint-Ticket', by: 'per Glitzersprint', took: 'setzte zum Glitzersprint an' },
  },
  'hunger-games': {
    taxi: { genus: 'm', card: 'Streitwagen-Ticket', by: 'mit dem Streitwagen', took: 'nahm den Streitwagen' },
    bus: { genus: 'n', card: 'Hovercraft-Ticket', by: 'mit dem Hovercraft', took: 'nahm das Hovercraft' },
    underground: { genus: 'm', card: 'Tributzug-Ticket', by: 'mit dem Tributzug', took: 'nahm den Tributzug' },
    river: {
      genus: 'n',
      card: 'Boots-Ticket',
      by: 'mit dem Boot aus Distrikt 4',
      took: 'nahm das Boot aus Distrikt 4',
    },
    secret: {
      genus: 'm',
      card: 'Fallschirm-Ticket',
      by: 'mit einem Silberfallschirm',
      took: 'bekam einen Silberfallschirm',
    },
    double: { genus: 'n', card: 'Jubiläums-Ticket', by: 'per Jubel-Jubiläum', took: 'rief ein Jubel-Jubiläum aus' },
  },
  toronto: {
    taxi: { genus: 'n', card: 'Leihradticket', by: 'mit dem Leihrad', took: 'nahm das Leihrad' },
    bus: { genus: 'f', card: 'Straßenbahnticket', by: 'mit der Straßenbahn', took: 'nahm die Straßenbahn' },
    underground: { genus: 'f', card: 'U-Bahn-Ticket', by: 'mit der U-Bahn', took: 'nahm die U-Bahn' },
    river: { genus: 'f', card: 'Fährticket', by: 'mit der Inselfähre', took: 'nahm die Inselfähre' },
    secret: { genus: 'm', card: 'Ersatzbus-Ticket', by: 'mit einem Ersatzbus', took: 'nahm einen Ersatzbus' },
    double: { genus: 'm', card: 'Doppelpack-Ticket', by: 'im Doppelpack', took: 'setzte zum Doppelpack an' },
  },
};

export const nameOfRide = (theme: ThemeName, kind: Ticket) => themes[theme].transportation[kind];
/** What isn't a ride has no ticket of its own: a cloak is a cloak. */
const EXTRAS: Record<ThemeName, Record<'secret' | 'double', string>> = {
  classic: { secret: 'Geheimtickets', double: 'Doppelzüge' },
  'harry-potter': { secret: 'Tarnumhänge', double: 'Zeitumkehrer' },
  barbie: { secret: 'Verkleidungen', double: 'Glitzersprints' },
  'hunger-games': { secret: 'Silberfallschirme', double: 'Jubel-Jubiläen' },
  toronto: { secret: 'Ersatzbusse', double: 'Doppelpacks' },
};

const isExtra = (kind: Ticket) => kind === 'secret' || kind === 'double';

/** "Taxitickets", "Tarnumhänge" */
export const manyTickets = (theme: ThemeName, kind: Ticket) =>
  isExtra(kind) ? EXTRAS[theme][kind] : `${RIDES[theme][kind].card}s`;

const oneTicket = (theme: ThemeName, kind: Ticket) =>
  isExtra(kind) ? nameOfRide(theme, kind) : RIDES[theme][kind].card;

/** "1 Taxiticket", "3 Verkleidungen" */
export const ticketCount = (theme: ThemeName, kind: Ticket, count: number) =>
  `${count}\u00a0${count === 1 ? oneTicket(theme, kind) : manyTickets(theme, kind)}`;

/** "kein Taxiticket", "keine Verkleidung" */
export const noTicket = (theme: ThemeName, kind: Ticket) =>
  `k${indefinite(isExtra(kind) ? RIDES[theme][kind].genus : 'n', oneTicket(theme, kind)).ein}`;

export const took = (theme: ThemeName, kind: Ticket) => RIDES[theme][kind].took;

export function rideForms(theme: ThemeName, kind: Ticket) {
  const { genus, card, by, declined } = RIDES[theme][kind];
  const name = nameOfRide(theme, kind);
  return { ...definite(genus, name), ...declined, ...indefinite(genus, name), card, cards: `${card}s`, by };
}

type RideForms = ReturnType<typeof rideForms>;

/** One ride, or a choice: "mit dem Bus oder mit der U-Bahn". */
export function choiceOfRides(theme: ThemeName, kinds: readonly Ticket[]): RideForms {
  const [first, ...rest] = kinds.map((kind) => rideForms(theme, kind));
  if (rest.length === 0) return first;
  const either = (form: keyof RideForms) => eitherOf([first, ...rest].map((ride) => ride[form]));
  return { ...first, card: either('card'), cards: either('cards'), by: either('by') };
}
