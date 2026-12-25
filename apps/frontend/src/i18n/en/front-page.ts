import type { ThemeName } from '../../core/theme-registry';
import type { Person, Stop } from '../facts';
import { allOf, rounds, stops, ticket } from './numbers';
import { midSentence, nameOf, whereIs } from './places';

export interface FrontPageCopy {
  masthead: string;
  strapline: string;
  headline: string;
  standfirst: string;
  photoCaption: string;
  article: readonly string[];
  facts: readonly { label: string; value: string }[];
}

export interface FrontPageFacts {
  /** The part, not the player. */
  fugitive: Person;
  /** The player's own name, when a person played the part. */
  alias: Person | null;
  stop: Stop;
  /** The nearest famous place, unless he ended up at one. */
  near: Stop | null;
  rounds: number;
  miles: number;
  secretTickets: number;
  closeCall: { round: number; hunter: Person; gap: number; stop: Stop } | null;
  ending: { kind: 'escaped' } | { kind: 'caught'; captor: Person } | { kind: 'cornered'; wall: readonly Person[] };
  /** Takes the place of the standfirst when the game settled a challenge. */
  duel: string | null;
}

const MASTHEADS: Record<ThemeName, { masthead: string; strapline: string }> = {
  classic: { masthead: 'The Evening Lamplighter', strapline: 'Late Night Final · One Penny' },
  'harry-potter': { masthead: 'The Midnight Owl', strapline: 'Delivered by Owl · Two Knuts' },
  barbie: { masthead: 'The Dream Gazette', strapline: 'Sparkle Edition · Free with Every Smile' },
  'hunger-games': { masthead: 'The Capitol Courier', strapline: 'Mandatory Reading · One Tessera' },
  toronto: { masthead: 'The Daily Delay', strapline: 'Yesterday’s News, Shortly · One Toonie' },
};

const YARD = {
  force: 'the Yard',
  humiliated: 'Yard humiliated',
  town: 'the capital',
  appeal: 'Detectives are asking the public to report anyone in a long coat who seems unusually pleased.',
};
const RACCOON_CONTROL: typeof YARD = {
  force: 'Raccoon Control',
  humiliated: 'City humiliated',
  town: 'the city',
  appeal: 'Residents are asked to lock their green bins, and to check who is holding the key.',
};

function write(story: FrontPageFacts): FrontPageCopy {
  const { fugitive, alias, ending, closeCall, duel } = story;
  const who = fugitive.name;
  const { force, humiliated, town, appeal } = fugitive.theme === 'toronto' ? RACCOON_CONTROL : YARD;
  const byline = alias ? `${who}, known to friends as ${alias.name},` : who;
  const where = whereIs(story.stop);
  const whereabouts = story.near ? `${where}, near ${midSentence(nameOf(story.near))},` : where;
  const miles = story.miles.toFixed(1);
  const closest = closeCall
    ? `The closest call came in round ${closeCall.round}, when ${closeCall.hunter.name} was ${stops(closeCall.gap)} away near ${midSentence(nameOf(closeCall.stop))}.`
    : 'Not one detective came close enough to see the colour of the coat.';
  const page = {
    ...MASTHEADS[fugitive.theme],
    facts: [
      { label: 'Rounds on the run', value: String(story.rounds) },
      { label: 'Miles covered', value: miles },
      { label: 'Closest call', value: closeCall ? stops(closeCall.gap) : 'None' },
      { label: `${ticket(fugitive.theme, 'secret')} tickets`, value: String(story.secretTickets) },
    ],
  };

  if (ending.kind === 'cornered') {
    const [last] = ending.wall;
    const alone = ending.wall.length === 1;
    return {
      ...page,
      headline: `Cornered! ${who} has nowhere to run`,
      standfirst:
        duel ?? `${allOf(ending.wall.map(({ name }) => name))} ${alone ? 'blocks' : 'block'} every way out ${where}`,
      photoCaption: `The end of the road, ${where}.`,
      article: [
        `${byline} was boxed in ${where} last night, ending a chase of ${miles} miles across ${town}.`,
        alone
          ? `${last.name} stood in the only way out. “I just waited,” the detective said.`
          : `${last.name} closed the last way out. “We didn’t even have to run,” the squad said.`,
        closest,
      ],
    };
  }

  if (ending.kind === 'caught') {
    const captor = ending.captor.name;
    return {
      ...page,
      headline: `Gotcha! ${who} nabbed ${where}`,
      standfirst: duel ?? `${captor} makes the arrest after ${rounds(story.rounds)} of pursuit`,
      photoCaption: `Last seen ${where}, moments before the handcuffs.`,
      article: [
        `${byline} was caught ${whereabouts} last night, ending a chase of ${miles} miles across ${town}.`,
        `${captor} closed the last few yards alone. “I just followed the tickets,” the detective said.`,
        closest,
      ],
    };
  }

  return {
    ...page,
    headline: `${who} vanishes ${where}!`,
    standfirst: duel ?? `${humiliated} as fugitive slips the net after ${rounds(story.rounds)}`,
    photoCaption: `The last known sighting, ${where}.`,
    article: [
      `${byline} disappeared ${whereabouts} last night after leading ${force} on a ${miles}-mile dance across ${town}.`,
      closest,
      appeal,
    ],
  };
}

export const frontPage = {
  write,
  date: (date: Date) =>
    date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  mapCaption: 'The route, as pieced together by the detectives.',
};
