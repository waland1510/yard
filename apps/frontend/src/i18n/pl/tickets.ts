import type { ThemeName } from '../../core/theme-registry';
import type { Ticket } from '../facts';
import { capital } from '../grammar';

interface TicketForms {
  nom: string;
  gen: string;
  acc: string;
  ins: string;
  /** What somebody does with it, before "na ulicę Kieszonkowców". */
  goes: string;
}

const CLASSIC: Record<Ticket, TicketForms> = {
  taxi: { nom: 'taksówka', gen: 'taksówki', acc: 'taksówkę', ins: 'taksówką', goes: 'jedzie taksówką' },
  bus: { nom: 'autobus', gen: 'autobusu', acc: 'autobus', ins: 'autobusem', goes: 'jedzie autobusem' },
  underground: { nom: 'metro', gen: 'metra', acc: 'metro', ins: 'metrem', goes: 'jedzie metrem' },
  river: { nom: 'prom', gen: 'promu', acc: 'prom', ins: 'promem', goes: 'płynie promem' },
  secret: {
    nom: 'tajny bilet',
    gen: 'tajnego biletu',
    acc: 'tajny bilet',
    ins: 'tajnym biletem',
    goes: 'jedzie na tajny bilet',
  },
  double: {
    nom: 'podwójny ruch',
    gen: 'podwójnego ruchu',
    acc: 'podwójny ruch',
    ins: 'podwójnym ruchem',
    goes: 'rusza się dwa razy',
  },
};

const HARRY_POTTER: Record<Ticket, TicketForms> = {
  taxi: { nom: 'teleportacja', gen: 'teleportacji', acc: 'teleportację', ins: 'teleportacją', goes: 'teleportuje się' },
  bus: {
    nom: 'Błędny Rycerz',
    gen: 'Błędnego Rycerza',
    acc: 'Błędnego Rycerza',
    ins: 'Błędnym Rycerzem',
    goes: 'jedzie Błędnym Rycerzem',
  },
  underground: {
    nom: 'Sieć Fiuu',
    gen: 'Sieci Fiuu',
    acc: 'Sieć Fiuu',
    ins: 'Siecią Fiuu',
    goes: 'podróżuje Siecią Fiuu',
  },
  river: { nom: 'świstoklik', gen: 'świstoklika', acc: 'świstoklik', ins: 'świstoklikiem', goes: 'łapie świstoklik' },
  secret: {
    nom: 'peleryna-niewidka',
    gen: 'peleryny-niewidki',
    acc: 'pelerynę-niewidkę',
    ins: 'peleryną-niewidką',
    goes: 'rusza pod peleryną-niewidką',
  },
  double: {
    nom: 'zmieniacz czasu',
    gen: 'zmieniacza czasu',
    acc: 'zmieniacz czasu',
    ins: 'zmieniaczem czasu',
    goes: 'rusza ze zmieniaczem czasu',
  },
};

const BARBIE: Record<Ticket, TicketForms> = {
  taxi: {
    nom: 'różowy kabriolet',
    gen: 'różowego kabrioletu',
    acc: 'różowy kabriolet',
    ins: 'różowym kabrioletem',
    goes: 'jedzie różowym kabrioletem',
  },
  bus: {
    nom: 'Kamper Marzeń',
    gen: 'Kampera Marzeń',
    acc: 'Kamper Marzeń',
    ins: 'Kamperem Marzeń',
    goes: 'jedzie Kamperem Marzeń',
  },
  underground: {
    nom: 'Zjeżdżalnia Marzeń',
    gen: 'Zjeżdżalni Marzeń',
    acc: 'Zjeżdżalnię Marzeń',
    ins: 'Zjeżdżalnią Marzeń',
    goes: 'mknie Zjeżdżalnią Marzeń',
  },
  river: {
    nom: 'różowy jacht',
    gen: 'różowego jachtu',
    acc: 'różowy jacht',
    ins: 'różowym jachtem',
    goes: 'płynie różowym jachtem',
  },
  secret: { nom: 'przebranie', gen: 'przebrania', acc: 'przebranie', ins: 'przebraniem', goes: 'rusza w przebraniu' },
  double: {
    nom: 'sprint w szpilkach',
    gen: 'sprintu w szpilkach',
    acc: 'sprint w szpilkach',
    ins: 'sprintem w szpilkach',
    goes: 'rusza sprintem w szpilkach',
  },
};

const HUNGER_GAMES: Record<Ticket, TicketForms> = {
  taxi: { nom: 'rydwan', gen: 'rydwanu', acc: 'rydwan', ins: 'rydwanem', goes: 'jedzie rydwanem' },
  bus: {
    nom: 'poduszkowiec',
    gen: 'poduszkowca',
    acc: 'poduszkowiec',
    ins: 'poduszkowcem',
    goes: 'leci poduszkowcem',
  },
  underground: {
    nom: 'pociąg trybutów',
    gen: 'pociągu trybutów',
    acc: 'pociąg trybutów',
    ins: 'pociągiem trybutów',
    goes: 'jedzie pociągiem trybutów',
  },
  river: {
    nom: 'kuter z Czwartego Dystryktu',
    gen: 'kutra z Czwartego Dystryktu',
    acc: 'kuter z Czwartego Dystryktu',
    ins: 'kutrem z Czwartego Dystryktu',
    goes: 'płynie kutrem z Czwartego Dystryktu',
  },
  secret: {
    nom: 'srebrny spadochron',
    gen: 'srebrnego spadochronu',
    acc: 'srebrny spadochron',
    ins: 'srebrnym spadochronem',
    goes: 'rusza ze srebrnym spadochronem',
  },
  double: {
    nom: 'Ćwierćwiecze Poskromienia',
    gen: 'Ćwierćwiecza Poskromienia',
    acc: 'Ćwierćwiecze Poskromienia',
    ins: 'Ćwierćwieczem Poskromienia',
    goes: 'rusza z okazji Ćwierćwiecza Poskromienia',
  },
};

const TORONTO: Record<Ticket, TicketForms> = {
  taxi: {
    nom: 'rower miejski',
    gen: 'roweru miejskiego',
    acc: 'rower miejski',
    ins: 'rowerem miejskim',
    goes: 'jedzie rowerem miejskim',
  },
  bus: { nom: 'tramwaj', gen: 'tramwaju', acc: 'tramwaj', ins: 'tramwajem', goes: 'jedzie tramwajem' },
  underground: { nom: 'metro', gen: 'metra', acc: 'metro', ins: 'metrem', goes: 'jedzie metrem' },
  river: {
    nom: 'prom wyspiarski',
    gen: 'promu wyspiarskiego',
    acc: 'prom wyspiarski',
    ins: 'promem wyspiarskim',
    goes: 'płynie promem wyspiarskim',
  },
  secret: {
    nom: 'autobus zastępczy',
    gen: 'autobusu zastępczego',
    acc: 'autobus zastępczy',
    ins: 'autobusem zastępczym',
    goes: 'jedzie autobusem zastępczym',
  },
  double: {
    nom: 'para tramwajów',
    gen: 'pary tramwajów',
    acc: 'parę tramwajów',
    ins: 'parą tramwajów',
    goes: 'jedzie parą tramwajów',
  },
};

const FORMS: Record<ThemeName, Record<Ticket, TicketForms>> = {
  classic: CLASSIC,
  'harry-potter': HARRY_POTTER,
  barbie: BARBIE,
  'hunger-games': HUNGER_GAMES,
  toronto: TORONTO,
};

export const ticket = (theme: ThemeName, kind: Ticket): TicketForms => FORMS[theme][kind];

export const ticketName = (theme: ThemeName, kind: Ticket) => capital(ticket(theme, kind).nom);

/** A ride needs a ticket for it. "Tajny bilet", or whatever stands for it elsewhere, is one already. */
const isTicketItself = (kind: Ticket) => kind === 'secret' || kind === 'double';

const asPaid = (inCase: 'nom' | 'acc') => (theme: ThemeName, kind: Ticket) =>
  isTicketItself(kind) ? ticket(theme, kind)[inCase] : `bilet na ${ticket(theme, kind).acc}`;

/** "bilet na metro", but simply "tajny bilet". `fare` is the nominative, `pass` the accusative. */
export const fare = asPaid('nom');
export const pass = asPaid('acc');

export const stock = (theme: ThemeName, kind: Ticket, count: number) =>
  `${isTicketItself(kind) ? ticketName(theme, kind) : `Bilety na ${ticket(theme, kind).acc}`}: ${count}`;

export const missing = (theme: ThemeName, kind: Ticket) =>
  isTicketItself(kind) ? `brak ${ticket(theme, kind).gen}` : `brak biletu na ${ticket(theme, kind).acc}`;
