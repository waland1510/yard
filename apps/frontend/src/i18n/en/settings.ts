import type { GameLength, GameRules } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Reader } from '../facts';
import { allOf, stops, ticket } from './numbers';
import { cityOf } from './places';
import { table } from './table';
import { themes } from './themes';

type StreetKey = 'walk' | 'run' | 'jump' | 'crouch' | 'use' | 'closer' | 'torch' | 'h' | 'tab' | 'esc';

/** A choice, with a line about it underneath. */
interface Choice {
  name: string;
  says: string;
}

const sound = {
  title: 'Sound',
  allMuted: 'All sound is muted.',
  unmute: 'Unmute',
  music: { name: 'Music', says: 'The jazz band behind the chase', volume: 'Music volume' },
  effects: { name: 'Sound effects', says: 'Streets, landmarks, tickets and alarms', volume: 'Sound effects volume' },
  voices: { name: 'Voices', says: 'The dispatcher and the squad', volume: 'Voices volume' },
  /** Read aloud for the slider. */
  percent: (amount: number) => `${amount} percent`,
  off: 'Off',
};

const journeys: { title: string } & Record<'cinematic' | 'quick' | 'instant', Choice> = {
  title: 'Journeys',
  cinematic: { name: 'Cinematic', says: 'Enjoy the full ride. Skip whenever you like.' },
  quick: { name: 'Quick', says: 'A brief fade between stops.' },
  instant: { name: 'Instant', says: 'Go straight to the next stop. No dawdling.' },
};

const PICTURES = { low: 'Smooth', high: 'Beautiful' };

const pictures = {
  title: 'Street view',
  auto: {
    name: 'Automatic',
    says: (picked: keyof typeof PICTURES) => `Picks for you. On this device: ${PICTURES[picked]}.`,
  },
  low: {
    name: PICTURES.low,
    says: 'Simpler lighting. Helps if the street stutters or the battery is low.',
  },
  high: {
    name: PICTURES.high,
    says: 'Glowing lamps, soft shadows and rain. Asks more of your device.',
  },
};

/** Two side by side, so the lines underneath are best kept under 45 letters. */
const maps = {
  title: 'Map',
  night: { name: 'Night map', says: 'The city after dark, drawn for the game' },
  google: { name: 'Google map', says: 'Real streets, with photos to walk around in' },
  googleFailed: 'Google Maps isn’t loading right now',
  wrongCity: 'It shows London, and this chase is in Toronto',
};

/** Beside the names of the seasons in the list. */
const season = {
  title: 'Season',
  auto: 'Follow the calendar',
  none: 'The usual streets',
  says: 'Only the look changes. Missions keep to the calendar.',
};

const walking = {
  title: 'Walking around',
  sensitivity: { name: 'Look speed', says: 'How fast the view turns' },
  view: { name: 'Field of view', says: 'A wider one shows more of the street at once' },
  inverted: { name: 'Inverted look', says: 'Up looks down, as in an aeroplane' },
  bobbing: { name: 'Head bob', says: 'The view sways a little with every step' },
  /** Read aloud for the slider. */
  degrees: (amount: number) => `${amount} degrees`,
  factor: (amount: number) => `${amount.toFixed(1)}×`,
};

const atTheTable = {
  broadcast: {
    gap: (n: number) => `${stops(n)} from the last sighting`,
    lost: (name: string) => `A secret ticket. The trail goes cold for ${name}.`,
    create: 'Create spectator link',
    about: 'Watch only · 24 hours · Hidden moves stay hidden',
    share: 'Share spectator link',
    watch: 'Watch the chase',
    connecting: 'Connecting…',
    failed: 'Couldn’t create a link. Tap to retry.',
    expired: 'Broadcast ended or link invalid.',
    retry: 'Reconnecting…',
    live: 'Live',
    replay: 'Replay',
    back: 'Back to live',
    final: 'Final',
    result: 'Back to result',
    round: 'Round',
    waiting: 'Waiting for the first move',
    hidden: 'Off the radar',
    sighting: 'Sighting',
    near: 'One stop from the last sighting',
    trail: 'Back at the last sighting',
    squad: 'The detectives win',
    escaped: 'The fugitive escapes',
    overhead: 'Overhead camera',
    voice: 'Spoken commentary',
    home: 'Home',
    history: 'Replay a move',
  },
  title: 'At the table',
  invite: 'Invite a friend',
  copied: 'Link copied',
  game: (code: string) => `Game ${code}`,
  call: 'Join the call',
  callAbout: 'Voice and video with your friends',
  talking: (count: number) => `${count} already talking`,
  pair: 'Pair your phone',
  pairAbout: 'Walk the street on your phone, keep the map here',
  chatter: { name: 'Squad chatter', says: 'Remarks from the AI players on the police radio' },
  /** In its place where two voices follow the chase. */
  commentaries: {
    'hunger-games': { name: 'Live commentary', says: 'Caesar and Claudius, talking over the whole chase' },
    toronto: { name: 'Station announcements', says: 'The loudspeaker explains the delay. Gord doesn’t buy it.' },
  } as Partial<Record<ThemeName, { name: string; says: string }>>,
};

const help = {
  title: 'Help',
  rules: 'How to play',
  tour: 'Take the tour',
  tourAbout: 'A short guided walk, in a new tab',
  keysTitle: 'Keys',
  /** What to press, as printed on this language's keyboards, and what it does. */
  keys: {
    walk: ['WASD', 'Walk. The arrows work too, and turn you round'],
    run: ['Shift', 'Hold to run'],
    jump: ['Space', 'Jump, or skip a ride'],
    crouch: ['C', 'Hold to crouch'],
    use: ['E', 'Board whatever you’re looking at, or set off once you’re inside'],
    /** Bound by position, so name what is printed left of X: Y in German, W in French. */
    closer: ['Z', 'Hold to look closer. So does the right mouse button'],
    torch: ['F', 'Torch on or off'],
    h: ['H', 'Show or hide these keys'],
    tab: ['Tab', 'Open the map from the street'],
    m: ['M', 'List your moves'],
    space: ['Space', 'Skip this ride'],
    s: ['S', 'Sound on or off'],
    o: ['O', 'Settings'],
    esc: ['Esc', 'Let go of the mouse'],
  } as Record<StreetKey | 'm' | 'space' | 's' | 'o', readonly [string, string]>,
};

const leaving = {
  open: 'Leave the game',
  title: 'Leave this game?',
  /** “Continue game” is the button on the start page. */
  about: 'The AI looks after your seat while you’re away. “Continue game” on the start page brings you back.',
  aboutDemo: 'This is a demo, so the game ends here.',
  /** Two buttons side by side, up to 18 letters each. */
  stay: 'Keep playing',
  leave: 'Leave',
};

const pairing = {
  needsServer: 'Join a live game first. Pairing needs the server.',
  asking: 'Asking for a code…',
  picture: 'Pairing QR code',
  about: 'Point your phone’s camera at this code, or open the link on it.',
  link: 'Pairing link',
  copy: 'Copy',
  copied: 'Copied',
  waiting: 'Waiting for your phone…',
  offline: 'The desktop has lost its connection. Try again once it’s back.',
  /** Pills beneath the turn, up to 20 letters. */
  paired: 'Phone paired',
  lost: 'Phone disconnected',
  unpair: 'Unpair',
  unpairHint: 'Stop playing on two screens',
};

const LENGTHS: Record<GameLength, string> = { quick: 'Quick game', full: 'Full game' };

/** The rules in full. The colours are those of the lines on the map. */
const rules = {
  title: 'How to play',
  close: 'Close rules',
  lesson: 'Rather learn on the job? Play your first case',
  sections: (theme: ThemeName, game: GameRules, other: GameRules): readonly { title: string; items: string[] }[] => {
    const x = themes[theme].culprit;
    const t = themes[theme].transportation;
    const { detective, culprit } = game.tickets;
    const button = (reader: Reader) => table.map.whereIs({ role: 'culprit', theme, name: x, typed: false }, reader);
    return [
      {
        title: 'Goal',
        items: [
          `${x} is hiding somewhere in ${cityOf(theme)}, and up to five detectives are out looking.`,
          `The detectives win by landing on ${x}’s stop, or by cornering ${x}: no move left when it’s ${x}’s turn.`,
          `${x} wins by staying free for all ${game.rounds} rounds, or if every detective is stuck without a move.`,
        ],
      },
      {
        title: 'Turns',
        items: [
          'Everyone starts on a different stop, dealt at random.',
          `${x} moves first in every round, then each detective in order. That goes for the last round too.`,
          `A move takes you along one line to the next stop, for one ticket of that kind: ${t.taxi} (yellow), ${t.bus} (green) or ${t.underground} (red).`,
          'Two detectives can’t share a stop. A detective who can’t afford any move sits the turn out.',
        ],
      },
      {
        title: 'Tickets',
        items: [
          `Each detective starts with ${detective.taxiTickets} ${t.taxi}, ${detective.busTickets} ${t.bus} and ${detective.undergroundTickets} ${t.underground} tickets. When they’re gone, they’re gone.`,
          `${x} starts with ${culprit.taxiTickets} ${t.taxi}, ${culprit.busTickets} ${t.bus}, ${culprit.undergroundTickets} ${t.underground}, ${culprit.secretTickets} ${t.secret} and ${culprit.doubleTickets} ${t.double}.`,
        ],
      },
      {
        title: `${x}’s tricks`,
        items: [
          `Nobody sees ${x}, except on rounds ${allOf(game.reveals.map(String))}, when everybody does.`,
          `A ${ticket(theme, 'secret')} ticket hides which transport ${x} took.`,
          `A ${ticket(theme, 'double')} ticket lets ${x} move twice in a row.`,
          `The ${ticket(theme, 'river')} (blue, dashed) is for ${x} alone, and always costs a ${ticket(theme, 'secret')} ticket.`,
        ],
      },
      {
        title: 'Reading the map',
        items: [
          `As a detective, press “${button('squad')}” to light every stop ${x} could be at.`,
          `As ${x}, press “${button('fugitive')}” to see those same lamps, and how many stops the detectives would have to search after each ticket.`,
          'On the night map, point at any stop to see the roads on from it. On a touchscreen, press and hold it.',
        ],
      },
      {
        title: LENGTHS[other.length],
        items: [
          `A ${other.length} game lasts ${other.rounds} rounds, with sightings on rounds ${allOf(other.reveals.map(String))} and ${other.length === 'quick' ? 'fewer' : 'more'} tickets.`,
        ],
      },
      {
        title: 'Controls',
        items: [
          'In the street, look around and walk with the arrow keys, WASD or, on a touchscreen, the stick. Click a vehicle or a station, or press E, to ride it. H shows all the keys.',
          'On the map, click a highlighted stop to move. On the Google map, right-click any stop for Street View.',
          'Switch between the two at the top of the screen, or press Tab in the street. Press M to list your moves.',
        ],
      },
    ];
  },
};

export const settings = {
  title: 'Settings',
  back: 'Back to settings',
  close: 'Close settings',
  sound,
  journeys,
  pictures,
  maps,
  season,
  walking,
  atTheTable,
  help,
  leaving,
  pairing,
  rules,
};
