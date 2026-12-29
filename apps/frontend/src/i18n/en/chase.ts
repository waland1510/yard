import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Person, Reader, Stop, Ticket } from '../facts';
import { rounds, ticket } from './numbers';
import { labelOf, midSentence, nameOf, whereIs, whereOnTheBoard } from './places';
import { themes } from './themes';

const orders = ['Move in!', 'Watch the exits.', 'Watch the crowd.', 'Close the net.', 'Stay on the trail.'];

const hails: Record<ThemeName, readonly string[]> = {
  classic: [
    'All units, all units.',
    'Control to all cars.',
    'We’ve got a visual.',
    'Clear the channel.',
    'Eyes up, London.',
  ],
  'harry-potter': [
    'All Aurors, all Aurors.',
    'Message from the Ministry.',
    'Wands at the ready.',
    'Aurors, break the silence.',
    'The trace is back.',
  ],
  barbie: ['Calling the whole squad!', 'Squad, you’re on!', 'Pink alert!', 'Drop those sunglasses!', 'Cameras ready?'],
  'hunger-games': [
    'All districts, all districts.',
    'We interrupt the parade.',
    'Panem, look closely.',
    'Back to the live feed.',
    'A Capitol bulletin.',
  ],
  toronto: [
    'Attention, all customers.',
    'Transit control here.',
    'Service update.',
    'To all station staff.',
    'Toronto, mind the gap.',
  ],
};

/** What the others at the table did, in one line each. */
const feed = {
  moved: (who: Person, by: Ticket, to: Stop) =>
    `${who.name} took the ${ticket(who.theme, by)} to ${midSentence(labelOf(to))}`,
  spottedAtKingsCross: (who: Person, round: number) =>
    `${who.name} spotted ${whereIs({ node: KINGS_CROSS, theme: who.theme })} · Round ${round}`,
  surfaced: (who: Person, at: Stop, round: number) => `${who.name} surfaced ${whereOnTheBoard(at)} (round ${round})`,
  used: (who: Person, by: Ticket, double: boolean) =>
    `${who.name} used the ${ticket(who.theme, by)}${double ? ` and plays a ${ticket(who.theme, 'double')}` : ''}`,
  joined: (character: Person, player: string | null) =>
    player ? `${player} joined as ${character.name}` : `${character.name} joined`,
  covered: (character: Person, player: string) => `${player} stepped out, so the AI is playing ${character.name}`,
  renamed: (who: Person, name: string) => `${who.name} now answers to ${name}`,
  pinned: (who: Person, fugitive: Person, at: Stop) => `${who.name} thinks ${fugitive.name} is ${whereOnTheBoard(at)}`,
};

/** `round` is 0 for the stop where the chase began. */
const callingCard = {
  kicker: (finder: Person, suspect: Person, reader: 'fugitive' | 'finder' | 'squad') =>
    reader === 'fugitive'
      ? `${finder.name} found your card`
      : reader === 'finder'
        ? `${suspect.name} left you a card`
        : `${finder.name} found a card`,
  clue: (suspect: Person, round: number, reader: 'fugitive' | 'squad') => {
    const when = round === 0 ? 'started here' : `here in round ${round}`;
    if (reader === 'fugitive') return `Now they know you ${round === 0 ? '' : 'were '}${when}.`;
    return `${suspect.name} ${round === 0 ? '' : 'was '}${when}.`;
  },
};

/** One breath per line, read aloud by the dispatcher. */
const sightings = ({ name }: Person, at: Stop, near: Stop | null): readonly string[] => {
  const location = `${whereIs(at)}${near ? `, near ${midSentence(nameOf(near))}` : ''}`;
  return [
    `${name} spotted ${location}.`,
    `We’ve got ${name} ${location}.`,
    `That’s ${name}, right there ${location}.`,
    `${name} is back in sight ${location}.`,
    `Confirmed. ${name} is ${location}.`,
  ];
};

const distances = (stopsAway: number): readonly string[] => {
  const gap = stopsAway === 1 ? 'one stop' : `${stopsAway} stops`;
  return [
    `Nearest unit, ${gap} away.`,
    `Our closest team is ${gap} out.`,
    `Just ${gap} to the nearest patrol.`,
    `Closest patrol, you’re ${gap} away.`,
    `We’ve got a patrol ${gap} away.`,
  ];
};

const closeCall = {
  narrow: (hunter: Person) => ({
    kicker: 'Too close',
    headline: `${hunter.name} was one stop away`,
    line: 'You got out just in time.',
  }),
  behind: (hunter: Person, at: Stop) => ({
    kicker: 'Right behind you',
    headline: `${hunter.name} is ${whereIs(at)}`,
    line: 'You left there one move ago.',
  }),
};

const net = {
  cornered: (suspect: Person, at: Stop, reader: Reader) => ({
    title: 'Nowhere left to hide',
    detail:
      reader === 'fugitive'
        ? `They know you’re ${whereOnTheBoard(at)}`
        : `${suspect.name} must be ${whereOnTheBoard(at)}`,
  }),
  tight: (from: number, to: number) => ({
    title: `Only ${to} places left to hide`,
    detail: `The net closes: ${from} to ${to}`,
  }),
  closing: (from: number, to: number) => `The net closes: ${from} to ${to}`,
};

const lasted = (name: string, at: number, free: boolean) =>
  free ? `${name} still at large` : `${name} caught in round ${at}`;

const duel = {
  dare: (lastedFor: number, theme: ThemeName, free: boolean) =>
    free
      ? `I got clean away as ${themes[theme].culprit}. Can you?`
      : `I lasted ${rounds(lastedFor)} as ${themes[theme].culprit}. Can you beat that?`,
  won: (rival: string, by: number) => `You outlasted ${rival} by ${rounds(by)}`,
  lost: (rival: string, by: number) => `${rival} outlasted you by ${rounds(by)}`,
  bothFree: (rival: string) => `You and ${rival} both got away`,
  level: (rival: string) => `A dead heat with ${rival}`,
  /** For the newspaper. The two may have the same name. */
  headline: (rival: { name: string; rounds: number; free: boolean }, player: typeof rival) => {
    const other = rival.name === player.name ? `The other ${rival.name}` : rival.name;
    return `${lasted(other, rival.rounds, rival.free)}. ${lasted(player.name, player.rounds, player.free)}.`;
  },
};

export const chase = { feed, callingCard, hails, orders, sightings, distances, closeCall, net, duel };
