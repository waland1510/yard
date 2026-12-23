import type { Move, RoleType } from '@yard/shared-utils';
import { nodeDisplayName, type TransportKind } from './map-data';
import type { ThemeName } from './theme-registry';

export interface Trip {
  ride: TransportKind;
  theme: ThemeName;
  role: RoleType;
  destination: number;
  /** Paid with a hidden ticket. */
  hushed: boolean;
}

export interface JourneyLine {
  speaker: string;
  text: string;
}

interface Script {
  speaker: string;
  lines: readonly string[];
  detective?: readonly string[];
  culprit?: readonly string[];
  hushed: readonly string[];
}

const CLASSIC: Record<TransportKind, Script> = {
  taxi: {
    speaker: 'Cabbie',
    lines: [
      "You'll never guess who I had in the back of this cab.",
      '{place}? I know a short cut. Everybody says that.',
      "Traffic's murder. Figure of speech, guv.",
      "{place}, right you are. Don't mind the wipers.",
    ],
    detective: [
      '"Follow that cab!" Thirty years I\'ve waited for that.',
      "Lost him again? I'd have checked the river.",
    ],
    culprit: ['You look like that bloke off the posters. No offence.', "Nice hat. Very, what's the word, suspicious."],
    hushed: [
      'Lights off, meter off. I never saw you.',
      "Cash, no names, and I've a terrible memory.",
      'Head down, guv. Blue lights on the left.',
    ],
  },
  bus: {
    speaker: 'Conductor',
    lines: [
      'Hold on to something! {place} next.',
      'Front seat, top deck. Best view in London, that.',
      'Room for one more inside! {place} next.',
      "Ting ting! That's the driver's favourite tune.",
    ],
    detective: ['Detectives ride free, but only if they catch him.'],
    culprit: ['Fares, please! Yes, you, behind the newspaper.'],
    hushed: [
      'Nobody ever looks at the back seat. Sit there.',
      "I'll punch the ticket. I won't read it.",
      'Collar up, sir. {place}, and not a word.',
    ],
  },
  underground: {
    speaker: 'Announcement',
    lines: [
      'The next station is {place}.',
      '{place} next. Kindly let the villains off first.',
      'The next station is {place}. Coats on, collars up.',
      'This train calls at {place}. No loitering.',
    ],
    hushed: [
      '{place} next. The camera there is broken.',
      'Last carriage, far end. {place} is next.',
      '{place}. Change here for nowhere in particular.',
    ],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      '{place} by water. Nobody looks for footprints here.',
      'No lamps on the river, sir. No questions either.',
      "Mind the wet step. And mind who's on the bridge.",
      "Low tide, thick fog. I'd say you were never here.",
    ],
    hushed: [],
  },
};

const WIZARDING: Record<TransportKind, Script> = {
  taxi: {
    speaker: 'Apparition',
    lines: [
      'Breathe in, hold on, and try to arrive in one piece.',
      "Think hard of {place}, and don't sneeze.",
      'Turn on the spot. Your eyebrows should follow.',
    ],
    hushed: ['Cloak on first, then vanish. {place}, quietly.'],
  },
  bus: {
    speaker: 'Conductor',
    lines: [
      'Mind the beds, they wander when we turn.',
      '{place} next! Keep a good hold of your cocoa.',
      'London in four seconds. The brakes are extra.',
    ],
    hushed: ['Under the cloak, back bed. {place}, quietly.'],
  },
  underground: {
    speaker: 'Floo Network',
    lines: [
      'Say it clearly: {place}! Mumbling costs extra.',
      'Elbows in, eyes shut. {place} is the next grate.',
      'Fourth fireplace on the left for {place}.',
    ],
    hushed: ['Whisper it into the ashes: {place}.'],
  },
  river: {
    speaker: 'Portkey',
    lines: [
      "Everybody touch the boot. Don't let go until it stops.",
      'One old boot to {place}, leaving now.',
      'That tug behind your belt is perfectly normal.',
    ],
    hushed: [],
  },
};

const DREAM: Record<TransportKind, Script> = {
  taxi: {
    speaker: 'Car radio',
    lines: [
      'Top down, music up. {place}, here we come!',
      "It's sunny in {place}, and so are you.",
      'Sunglasses on. This is a very bright chase.',
    ],
    hushed: ['Big hat, bigger sunglasses. Nobody knows a thing.'],
  },
  bus: {
    speaker: 'Camper crew',
    lines: [
      'Snacks are in the back. {place} next!',
      'Sing louder, the wheels are keeping time!',
      'Next stop {place}, then marshmallows.',
    ],
    hushed: ['Curtains closed, glitter off. {place}, shh.'],
  },
  underground: {
    speaker: 'Lifeguard',
    lines: [
      'Arms up, heels on! {place} is at the bottom.',
      'One at a time, please. Yes, even you.',
      'Wheeee! Next splash, {place}.',
    ],
    hushed: ['Slide softly. {place} is having a nap.'],
  },
  river: {
    speaker: 'Captain',
    lines: ['Welcome aboard! Next port, {place}.', 'Pink sails, calm seas. {place} ahead!'],
    hushed: [],
  },
};

const SCRIPTS: Record<ThemeName, Record<TransportKind, Script>> = {
  classic: CLASSIC,
  'harry-potter': WIZARDING,
  barbie: DREAM,
};

/** The name as it is read out, so an unnamed stop has no number sign in it. */
export const spokenPlace = (node: number) => nodeDisplayName(node).replace('#', '');

export function linesFor({ ride, theme, role, hushed }: Omit<Trip, 'destination'>): readonly string[] {
  const script = SCRIPTS[theme][ride];
  // A ferry always costs a hidden ticket, so its own lines are already discreet.
  if (hushed && script.hushed.length > 0) return script.hushed;
  return [...((role === 'culprit' ? script.culprit : script.detective) ?? []), ...script.lines];
}

function startingPoint(seed: string): number {
  let hash = 0x811c9dc5;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash ^ (hash >>> 15)) >>> 0;
}

/** Works through every line for this kind of trip before any comes round again. */
export function journeyLine(trip: Trip, channel: string, moves: readonly Move[]): JourneyLine {
  const { ride, theme, role, destination, hushed } = trip;
  const lines = linesFor(trip);
  const taken = moves.filter(
    (move) => move.role === role && move.type === ride && (ride === 'river' || !!move.secret === hushed)
  ).length;
  const line = lines[(startingPoint(`${channel}:${role}:${ride}`) + taken) % lines.length];
  return { speaker: SCRIPTS[theme][ride].speaker, text: line.replace('{place}', spokenPlace(destination)) };
}
