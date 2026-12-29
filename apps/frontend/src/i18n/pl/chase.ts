import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';
import { form, rounds, stops } from './numbers';
import { agree, declined, fugitiveOf } from './people';
import { boardForms, placeForms, whereIs, whereOnTheBoard } from './places';
import { pass, ticket } from './tickets';

const orders = ['Naprzód!', 'Obserwujcie wyjścia.', 'Obserwujcie tłum.', 'Zacisnąć pętlę.', 'Trzymajcie się śladu.'];

const hails: Record<ThemeName, readonly string[]> = {
  classic: [
    'Do wszystkich patroli, do wszystkich patroli.',
    'Centrala do wszystkich radiowozów.',
    'Mamy kontakt wzrokowy.',
    'Zwolnić kanał.',
    'Londynie, oczy szeroko otwarte.',
  ],
  'harry-potter': [
    'Do wszystkich aurorów, do wszystkich aurorów.',
    'Wiadomość z Ministerstwa.',
    'Różdżki w pogotowiu.',
    'Aurorzy, koniec ciszy radiowej.',
    'Znów mamy ślad.',
  ],
  barbie: ['Wzywam całą ekipę!', 'Ekipo, do dzieła!', 'Różowy alarm!', 'Opuśćcie okulary!', 'Aparaty gotowe?'],
  'hunger-games': [
    'Do wszystkich dystryktów, do wszystkich dystryktów.',
    'Przerywamy paradę.',
    'Panem, patrz uważnie.',
    'Wracamy na żywo.',
    'Komunikat Kapitolu.',
  ],
  toronto: [
    'Uwaga, wszyscy podróżni.',
    'Tu centrala komunikacji.',
    'Komunikat dla pasażerów.',
    'Do obsługi wszystkich stacji.',
    'Toronto, uwaga na odstęp.',
  ],
};

const feed: Wording['chase']['feed'] = {
  moved: (who, by, to) => `${who.name} ${ticket(who.theme, by).goes} ${boardForms(to).to}`,
  spottedAtKingsCross: (who, round) =>
    `Widziano ${declined(who).acc} ${whereIs({ node: KINGS_CROSS, theme: who.theme })} · Runda ${round}`,
  surfaced: (who, at, round) => `${who.name} pokazuje się ${whereOnTheBoard(at)} (runda ${round})`,
  used: (who, by, double) =>
    `${who.name} pokazuje ${pass(who.theme, by)}${double ? ` i dorzuca ${pass(who.theme, 'double')}` : ''}`,
  joined: (character, player) =>
    player ? `${player} dołącza jako ${character.name}` : `${character.name} dołącza do gry`,
  covered: (character, player) => `${player} wychodzi, rolę ${declined(character).gen} przejmuje AI`,
  renamed: (who, name) => `${declined(who).nom} reaguje teraz na imię ${name}`,
  pinned: (who, fugitive, at) => `${who.name} obstawia, że ${fugitive.name} jest ${whereOnTheBoard(at)}`,
};

const callingCard: Wording['chase']['callingCard'] = {
  kicker: (finder, suspect, reader) => {
    if (reader === 'fugitive') return `${finder.name} znajduje twoją wizytówkę`;
    return reader === 'finder' ? `${suspect.name} zostawia ci wizytówkę` : `${finder.name} znajduje wizytówkę`;
  },
  clue: (suspect, round, reader) => {
    if (reader === 'fugitive')
      return round === 0 ? 'Teraz wiedzą, skąd ruszasz.' : `Teraz wiedzą, że w rundzie ${round} jesteś właśnie tu.`;
    return round === 0
      ? `${suspect.name} ${agree(suspect, 'zaczynał', 'zaczynała')} właśnie tutaj.`
      : `${suspect.name} ${agree(suspect, 'był', 'była')} tu w rundzie ${round}.`;
  },
};

const sightings: Wording['chase']['sightings'] = (suspect, at, near) => {
  const location = `${whereIs(at)}${near ? `, niedaleko ${placeForms(near).gen}` : ''}`;
  const name = declined(suspect);
  return [
    `Widziano ${name.acc} ${location}.`,
    `Mamy ${name.acc} na oku ${location}.`,
    `To ${name.nom}, tam ${location}.`,
    `${name.nom} znów w polu widzenia ${location}.`,
    `Potwierdzam. ${name.nom} jest ${location}.`,
  ];
};

const distances: Wording['chase']['distances'] = (stopsAway) => {
  const gap = stopsAway === 1 ? 'jeden przystanek' : stops(stopsAway);
  return [
    `Najbliższy patrol ma do pokonania ${gap}.`,
    `Nasz zespół jest ${gap} stąd.`,
    `Do najbliższego patrolu tylko ${gap}.`,
    `Pierwszy patrol, macie do celu ${gap}.`,
    `Mamy patrol ${gap} od celu.`,
  ];
};

const closeCall: Wording['chase']['closeCall'] = {
  narrow: (hunter) => ({
    kicker: 'Za blisko',
    headline: `${hunter.name} o jeden przystanek od ciebie`,
    line: 'Znikasz w ostatniej chwili.',
  }),
  behind: (hunter, at) => ({
    kicker: 'Tuż za tobą',
    headline: `${hunter.name} jest ${whereIs(at)}`,
    line: 'Jeszcze ruch temu to było twoje miejsce.',
  }),
};

const closing = (from: number, to: number) => `Sieć się zaciska: z ${from} na ${to}`;

const net: Wording['chase']['net'] = {
  cornered: (suspect, at, reader) => ({
    title: 'Nie ma się gdzie schować',
    detail:
      reader === 'fugitive'
        ? `Wiedzą, że jesteś ${whereOnTheBoard(at)}`
        : `${suspect.name} musi być ${whereOnTheBoard(at)}`,
  }),
  tight: (from, to) => ({
    title: `${form(to, { one: 'Została', few: 'Zostały', other: 'Zostało' })} tylko ${to} ${form(to, { one: 'kryjówka', few: 'kryjówki', other: 'kryjówek' })}`,
    detail: closing(from, to),
  }),
  closing,
};

const lasted = (name: string, at: number, free: boolean) =>
  free ? `${name}: nadal na wolności` : `${name}: wpadka w rundzie ${at}`;

const duel: Wording['chase']['duel'] = {
  dare: (lastedFor, theme, free) =>
    free
      ? `Jako ${fugitiveOf(theme).nom} jestem nie do złapania. A ty?`
      : `Jako ${fugitiveOf(theme).nom} daję radę przez ${rounds(lastedFor, 'acc')}. Przebijesz to?`,
  won: (rival, by) => `${rival} zostaje w tyle o ${rounds(by, 'acc')}`,
  lost: (rival, by) => `${rival} ucieka dłużej o ${rounds(by, 'acc')}`,
  bothFree: (rival) => `${rival} i ty: dwie udane ucieczki`,
  level: (rival) => `Idealny remis. Rywal: ${rival}`,
  headline: (rival, player) => {
    const other = rival.name === player.name ? `Drugi gracz ${rival.name}` : rival.name;
    return `${lasted(other, rival.rounds, rival.free)}. ${lasted(player.name, player.rounds, player.free)}.`;
  },
};

export const chase: Wording['chase'] = { feed, callingCard, hails, orders, sightings, distances, closeCall, net, duel };
