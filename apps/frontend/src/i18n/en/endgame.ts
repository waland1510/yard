import type { ThemeName } from '../../core/theme-registry';
import type { Person, Stop } from '../facts';
import type { FrontPageFacts } from './front-page';
import { allOf, rounds, ticket } from './numbers';
import { cityOf, labelOf, nameOf, whereIs } from './places';
import type { Ride } from './table';

/** How the chase ended, and who ended it. */
export type Ending = FrontPageFacts['ending'];

export interface ChaseFacts {
  rounds: number;
  miles: number;
  /** How often everybody saw him. */
  sightings: number;
  ending: Ending;
}

export interface VerdictFacts {
  ending: Ending;
  fugitive: Person;
  /** Where he was when it ended. */
  at: Stop;
  round: number;
  /** What the captor came by. Null when he got away, or when nobody knows. */
  by: Ride['by'] | null;
}

const amount = (count: number) => count.toLocaleString('en-GB');
const miles = (distance: number) => `${distance.toFixed(1)} miles`;
const plural = (count: number, thing: string) => `${count} ${thing}${count === 1 ? '' : 's'}`;
const onDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Beside the front page. */
const page = {
  /** In a large stamp, up to 24 letters. */
  cornered: 'Cornered!',
  victory: 'Victory',
  wins: (winner: Person) => `${winner.name} wins`,
  share: 'Share the front page',
  challenge: 'Challenge a friend',
  watch: 'Watch the getaway',
  next: 'Next chase vs AI',
  play: 'Play again',
  switchSides: 'Switch sides',
  raise: 'Raise the stakes',
  highest: 'Already on Hard',
  rookie: 'Rookie',
  again: 'New game',
  medals: 'Medals earned',
  saved: 'Front page saved',
  notPrinted: 'The presses have jammed. No front page this time.',
  challengeCopied: 'Challenge copied. Paste it to a friend.',
  challengeFailed: 'Could not share the challenge',
};

/** The first thing on screen when a game ends: what just happened, before the film and the front page. */
const verdict = {
  won: 'You win',
  lost: 'You lose',
  /** In huge letters, up to 15 of them. The film opens and closes with it too. */
  title: ({ kind }: Ending, _fugitive: Person): string =>
    kind === 'cornered' ? 'Cornered!' : kind === 'caught' ? 'Caught!' : 'Got away!',
  /** Two short sentences, up to 150 letters. */
  story: ({ ending, fugitive, at, round, by }: VerdictFacts): string => {
    if (ending.kind === 'escaped')
      return `${fugitive.name} was still free after ${rounds(round)}. Last stop: ${labelOf(at)}.`;
    if (ending.kind === 'cornered')
      return `Round ${round}. ${fugitive.name} is stuck ${whereIs(at)}: ${allOf(ending.wall.map(({ name }) => name))} ${ending.wall.length === 1 ? 'blocks' : 'block'} every way out.`;
    const arrives = by ? `arrives by ${ticket(fugitive.theme, by)}` : 'arrives';
    return `Round ${round}. ${ending.captor.name} ${arrives} and catches ${fugitive.name} ${whereIs(at)}.`;
  },
  /** Under the button that starts the film. */
  film: 'A short film of the whole chase, secret moves included.',
};

/** Large captions over a short film of the escape. */
const film = {
  label: 'The getaway film',
  skip: 'Skip to the front page',
  /** On the camera's frame around him, up to 9 letters. */
  suspect: 'Suspect',
  opening: {
    kicker: (ending: Ending, fugitive: Person) => `${verdict.title(ending, fugitive)} Here is how it happened.`,
    /** In huge capitals, up to 14 letters. */
    title: 'The Getaway',
    route: (fugitive: Person) => `The true route of ${fugitive.name}, never seen before`,
  },
  finale: {
    facts: ({ rounds: lasted, miles: covered, ending }: Omit<ChaseFacts, 'sightings'>) => {
      const end =
        ending.kind === 'cornered'
          ? `nowhere left to go, thanks to ${allOf(ending.wall.map(({ name }) => name))}`
          : ending.kind === 'caught'
            ? `caught by ${ending.captor.name}`
            : 'never caught';
      return `${rounds(lasted)} · ${miles(covered)} · ${end}`;
    },
  },
  /** On a security camera's picture. */
  recording: 'Rec',
  camera: (number: string, at: Stop) => `Cam ${number} · ${nameOf(at)}`,
  round: (round: number) => `Round ${round}`,
  ride: (theme: ThemeName, by: Ride['by'], secretly: boolean) =>
    secretly ? `${ticket(theme, 'secret')} ticket · it was the ${ticket(theme, by)}` : `By ${ticket(theme, by)}`,
  /** In red capitals, up to 18 letters. The gap is one stop or two. */
  close: (gap: number): string => (gap === 1 ? 'One stop away' : 'Two stops away'),
  unaware: (hunter: Person) => `${hunter.name} had no idea`,
};

const ENDED = { cornered: 'Cornered', caught: 'Caught', escaped: 'Gone' };

/**
 * Three souvenirs, painted as pictures: a star chart in the Harry Potter world, a sticker album in Barbie's
 * and the Gamemakers' scorecard in the Hunger Games.
 */
const keepsake = {
  chart: { open: 'See your star chart', title: 'Star chart' },
  album: { open: 'Open your sticker album', title: 'Sticker album' },
  score: { open: 'See the Gamemakers’ scorecard', title: 'Gamemakers’ scorecard' },
  save: 'Save the picture',
  saved: 'Picture saved',
  failed: 'Could not save the picture',
  close: 'Close',
  stars: {
    /** Small capitals set wide, up to 30 letters. The constellation's name follows. */
    kicker: 'A NEW CONSTELLATION',
    /** Up to 50 letters. */
    drawnBy: (fugitive: Person) => `Drawn over ${cityOf(fugitive.theme)} by ${fugitive.name}`,
    /** Beside a star: the rounds he was seen there, and how it ended if this was his last stop. Up to 24 letters. */
    star: (seen: readonly number[], ended: Ending['kind'] | null) =>
      [...(seen.length ? [`round ${seen.join(', ')}`] : []), ...(ended ? [ENDED[ended]] : [])].join(' · '),
    /** One line of up to 95 letters, date included. */
    facts: ({ rounds: lasted, miles: covered, sightings, ending }: ChaseFacts, date: Date) =>
      [
        rounds(lasted),
        miles(covered),
        plural(sightings, 'sighting'),
        ending.kind === 'escaped'
          ? 'never caught'
          : ending.kind === 'caught'
            ? `caught by ${ending.captor.name}`
            : `cornered by ${ending.wall[0].name}`,
        onDay.format(date),
      ].join('  ·  '),
    label: (name: string, fugitive: Person, facts: string) =>
      `${name}: the constellation ${fugitive.name} drew over ${cityOf(fugitive.theme)}. ${facts}.`,
  },
  stickers: {
    /** On a label across the top, up to 24 letters. */
    title: (fugitive: Person) => `${fugitive.name}’s Big Getaway`,
    /** One line of up to 75 letters. */
    tally: (earned: number, of: number, lasted: number, date: Date) =>
      `${earned} of ${of} stickers  ·  ${rounds(lasted)}  ·  ${onDay.format(date)}`,
    label: (fugitive: Person, of: number, earned: readonly { title: string; note: string }[]) =>
      `${fugitive.name}’s sticker album, ${earned.length} of ${of}: ${earned.map(({ title, note }) => `${title}, ${note}`).join('; ')}.`,
  },
  scorecard: {
    /** Small capitals set wide, up to 30 letters. */
    kicker: 'THE GAMEMAKERS’ SCORECARD',
    /** Under the fugitive's name, up to 40 letters. */
    title: 'President of Panem, at large',
    /** Under a large figure, up to 12 letters. */
    outOf: (top: number) => `out of ${top}`,
    /** Beside a stop, up to 24 letters. */
    spot: (seen: readonly number[], ended: Ending['kind'] | null) =>
      [...(seen.length ? [`round ${seen.join(', ')}`] : []), ...(ended ? [ENDED[ended]] : [])].join(' · '),
    /** In bold before what the judge wrote. */
    judge: (name: string) => `${name}:`,
    /** One line of up to 80 letters. */
    facts: ({ rounds: lasted, miles: covered, ending }: ChaseFacts, date: Date) =>
      [
        rounds(lasted),
        miles(covered),
        ending.kind === 'escaped' ? 'never caught' : ending.kind === 'caught' ? 'caught' : 'cornered',
        onDay.format(date),
      ].join('  ·  '),
    label: (fugitive: Person, score: number, top: number, facts: string) =>
      `The Gamemakers give ${fugitive.name} ${score} out of ${top}. ${facts}.`,
  },
};

const medal = {
  /** On a small ribbon, up to 6 letters. */
  fresh: 'New',
  label: (name: string, how: string, fresh: boolean) => `${name}, ${fresh ? 'new medal' : 'earned'}. ${how}`,
  /** Read aloud before the medal's name. */
  locked: 'Not earned yet:',
  how: 'How you earned it',
  close: 'Close medal',
};

const career = {
  label: 'Your career',
  promotion: 'Promotion',
  points: (total: number) => `${amount(total)} points`,
  gained: (points: number) => `+${points} points`,
  top: 'Top of the ladder',
  toNext: (points: number, title: string) => `${points} to ${title}`,
  warrantCard: 'Warrant card',
  /** A rubber stamp, up to 11 letters. */
  promoted: 'Promoted',
  /** Across the top of a poster, in huge letters. Up to 9 letters. */
  wanted: 'Wanted',
  /** The rank follows on a line of its own, as in "Mr. X, alias The Ghost of London". */
  alias: (fugitive: Person) => `${fugitive.name}, alias`,
  /** The sum follows. */
  reward: 'Reward',
};

const orders = {
  label: 'Sealed orders',
  /** Under a wax seal 98 pixels wide. Up to 16 letters each. */
  done: 'Order done',
  allDone: 'All orders done',
  tally: (count: number, of: number) => `${count} of ${of} orders done`,
  earned: (seal: string) => `You’ve earned ${seal}. It’s in your file.`,
  share: 'Share your seal',
  copied: 'Copied. Paste it anywhere.',
};

const wardrobe = {
  label: 'New in your wardrobe',
  /** On a small ribbon, up to 16 letters. */
  newOutfit: 'New disguise',
  newVehicle: 'New vehicle',
  /** Small buttons, up to 9 letters each. */
  wear: 'Wear it',
  use: 'Use it',
  worn: 'On',
  outfitOn: 'Now watch the getaway again.',
  vehicleOn: 'Yours the next time you’re Mr. X.',
};

/** The map of the reconstruction. Its other words are in `review`. */
const reviewMap = {
  /** Under the city's name on a scrap of paper, up to 18 letters. */
  motto: 'after the chase',
  piece: (who: Person, at: Stop) => `${who.name}, ${labelOf(at)}`,
  setOut: (who: Person, from: Stop) => `${who.name}, set out from ${labelOf(from)}`,
};

export const endgame = { page, verdict, film, keepsake, medal, career, orders, wardrobe, reviewMap };
