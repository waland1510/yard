import type { GameLength, MoveType } from '@yard/shared-utils';
import type { ValidationReason } from '../../core/move-validator';
import type { ThemeName } from '../../core/theme-registry';
import type { Person, Reader, Stop, Ticket } from '../facts';
import { rounds, stops, ticket } from './numbers';
import { cityOf, labelOf, midSentence, nameOf } from './places';

/** One way to leave a stop. */
export interface Ride {
  by: MoveType;
  /** What it costs: the ride's own ticket, or a secret one. */
  paying: Ticket;
  /** Tickets of that kind still in hand, before this ride. */
  left: number;
  to: Stop;
  /** The detective standing at the other end, who makes the ride impossible. */
  guard: Person | null;
}

/** How long until Mr. X is seen again. */
export interface Wait {
  /** 0 is the round being played. */
  rounds: number;
  /** His very next move will be seen. */
  nextMove: boolean;
}

const whose = (who: Person) => `${who.name}’s`;
const tickets = (theme: ThemeName, kind: Ticket, count: number) =>
  `${count} ${ticket(theme, kind)} ${count === 1 ? 'ticket' : 'tickets'}`;

const wait = ({ rounds: away, nextMove }: Wait) => {
  if (away === 0) return 'this round';
  if (nextMove) return 'on the next move';
  return away === 1 ? 'next round' : `in ${rounds(away)}`;
};

const LENGTHS: Record<GameLength, string> = { quick: 'Quick game', full: 'Full game' };
const lasts = (total: number, minutes: number) => `${rounds(total)}, about ${minutes} minutes`;

/** Up to 14 letters each. */
const length = {
  names: LENGTHS,
  lasts,
  line: (game: GameLength, total: number, minutes: number) => `${LENGTHS[game]}: ${lasts(total, minutes)}`,
};

const isStanding = (guard: Person) => `${guard.name} is standing there`;
const noTicketFor = ({ paying, to }: Ride) => `No ${ticket(to.theme, paying)} ticket`;
const leftAfter = ({ left }: Ride) => `${left - 1} left after`;
const way = ({ by, to }: Ride) => `${ticket(to.theme, by)} to ${midSentence(nameOf(to))}, stop ${to.node}`;

const rides = {
  /** Read aloud for a row of the move list. */
  row: (ride: Ride) => {
    if (ride.guard) return `${way(ride)}. Blocked: ${isStanding(ride.guard)}`;
    return `${way(ride)}. ${ride.left > 0 ? `${tickets(ride.to.theme, ride.paying, ride.left)} left` : noTicketFor(ride)}`;
  },
  /** Why a vehicle won't take you. Up to 40 letters. */
  refusal: (ride: Ride) => (ride.guard ? isStanding(ride.guard) : noTicketFor(ride)),
  /** Beside a vehicle, with `leftAfter` after it. Up to 24 letters. */
  cost: ({ paying, to }: Ride) => tickets(to.theme, paying, 1),
  /** What remains once this ride is paid for: one less than `left`. Up to 16 letters. */
  leftAfter,
  /** Follows the key that does it: "E or click to set off". Up to 26 letters each. */
  setOff: { click: 'or click to set off', tap: 'Tap to set off' },
  /** On the sign inside a vehicle, whether or not it may set off. Up to 27 letters. */
  walkOut: 'Walk out to look around',
  /** Read aloud for a vehicle. */
  sign: (ride: Ride) => {
    if (ride.guard) return `${way(ride)}. ${isStanding(ride.guard)}`;
    if (ride.left <= 0) return `${way(ride)}. ${noTicketFor(ride)}`;
    return `${way(ride)}. ${tickets(ride.to.theme, ride.paying, 1)}, ${leftAfter(ride)}`;
  },
  /** A stop on the map, then a line for each way to it. */
  tooltip: (to: Stop, ways: readonly Ride[]) => {
    const guard = ways.find((ride) => ride.guard)?.guard;
    if (guard) return `${labelOf(to)}\n${isStanding(guard)}`;
    const lines = ways.map((ride) => {
      const paidWith = ride.paying === ride.by ? '' : `${ticket(to.theme, ride.paying)} `;
      if (ride.left <= 0) return `${ticket(to.theme, ride.by)}, no ${paidWith}ticket`;
      return `${ticket(to.theme, ride.by)}, ${paidWith && `${paidWith}ticket, `}${leftAfter(ride)}`;
    });
    return [labelOf(to), ...lines].join('\n');
  },
};

const moves = {
  label: 'Available moves',
  /** In capitals, up to 10 letters. */
  title: 'Moves',
  count: (count: number) => `Moves: ${count}`,
  notYet: 'Not your turn yet. Your moves open up when it is.',
  /** Under the name of a stop, up to 24 letters. */
  guarded: (guard: Person) => `${guard.name} is there`,
  /** At the end of a narrow row, up to 11 letters. */
  noTicket: 'no ticket',
  left: (count: number) => `×${count}`,
};

/** The panel at the side: 340 pixels wide. */
const dock = {
  label: 'Game dock',
  collapse: 'Collapse panel',
  expand: 'Expand panel',
  /** The first part of `title`. The code is five or six letters. */
  caseName: (code: string) => `Case ${code}`,
  /** One line of about 30 letters. A longer one is cut short. */
  title: (name: string, round: number, of: number) => `${name} · Round ${round} of ${of}`,
  /** Two tabs side by side, in capitals. Up to 11 letters each. */
  squad: 'Squad',
  trail: 'Trail',
  /** Within the second tab. One letter and the number. */
  trailRound: (round: number) => `R${round}`,
  /** Runs down the folded panel, sideways. */
  rail: (round: number, of: number) => `R ${round} / ${of}`,
  waiting: 'Waiting for the game…',
};

/** Labels are in small capitals, up to 14 letters. The answers beside them have about 24. */
const briefing = {
  label: 'Turn briefing',
  nextReveal: 'Next reveal',
  wait,
  noneLeft: 'none left',
  lastSeen: 'Last seen',
  round: (round: number) => `round ${round}`,
  notYet: 'not yet',
  since: 'Since then',
  soFar: 'Moves so far',
  none: 'none',
  tickets: 'Your tickets',
};

const paid = (theme: ThemeName, by: Ticket, double: boolean) =>
  `${ticket(theme, by)}${double ? `, ${ticket(theme, 'double')}` : ''}`;

const seats = {
  /** Chips the size of a fingernail, in capitals. Up to 5 letters each. */
  ai: 'AI',
  you: 'YOU',
  turn: 'TURN',
  backToYours: 'Return to your seat',
  viewAs: (who: Person) => `View the board as ${who.name}`,
  lastTicket: 'Last ticket',
  tickets: (theme: ThemeName, kind: Ticket, count: number) => `${ticket(theme, kind)}: ${count}`,
};

const trail = {
  /** These two share a line: about 40 letters together with the rounds. */
  title: (fugitive: Person) => `${whose(fugitive)} trail`,
  reveals: (on: readonly number[]) => `Reveals: ${on.join(' · ')}`,
  paid,
  paidIn: (round: number, theme: ThemeName, by: Ticket, double: boolean) =>
    `Round ${round}: ${paid(theme, by, double)}`,
  paidAt: (at: Stop, by: Ticket, double: boolean) => `${paid(at.theme, by, double)}, ${labelOf(at)}`,
  /** The key beneath, three on one line. Up to 11 letters each. */
  played: 'played',
  reveal: 'reveal',
  current: 'current',
};

const turn = {
  yours: 'Your turn',
  /** In capitals across the screen, and in the pill at the top. Up to 24 letters. */
  of: (who: Person) => `${whose(who)} turn`,
};

/** The pills at the top of the screen. On a phone they share one narrow line, so shorter is better. */
const pills = {
  /** Followed by the number, as in "Round 3/24". Hidden on small screens. */
  round: 'Round',
  roundOf: (round: number, of: number) => `Round ${round} of ${of}`,
  over: 'Game over',
  /** Up to 6 letters each. */
  map: 'Map',
  street: 'Street',
  toMap: 'Open the map',
  toStreet: 'Switch to street view',
  /** Names of keys, as printed on this language's keyboards. */
  tabKey: 'Tab',
  spaceKey: 'Space',
  /** Up to 9 letters. */
  skip: 'Skip',
  skipRide: 'Skip ride',
  /** Up to 36 letters. */
  seenNow: (fugitive: Person, round: number) => `${fugitive.name} revealed · round ${round}`,
  seenNext: (fugitive: Person, when: Wait) => `${fugitive.name} is revealed ${wait(when)}`,
  demo: 'Demo',
  demoHint: 'No server and no AI players in this one',
};

/** Buttons above the tickets that only Mr. X has. */
const specials = {
  secretHint: 'Hide which transport you used this move',
  doubleHint: 'Make two moves in a row this turn',
  /** In small capitals, up to 30 letters. */
  secondMove: 'Make your second move',
  /**
   * Something arrives for Mr. X when he takes out a hidden ticket, with a note tied to it: an umbrella in
   * London, an owl for Bellatrix, balloons for Dazzle, a sponsor's parachute for the President, a pigeon with
   * takeaway for Rocco. Nobody else sees it. A note is up to 50 letters and its sender up to 24. Every world has five.
   */
  gifts: {
    classic: [
      { note: 'A spare moustache. Do not wear both.', from: 'Your tailor' },
      { note: 'Sandwiches. The cheese ones are decoys.', from: 'Mother' },
      { note: 'Burn after reading. Mind the curtains.', from: 'A friend at the Yard' },
      { note: 'One umbrella, unclaimed since 1887. Suits you.', from: 'Lost Property' },
      { note: 'Rent is due Friday. Do try to stay at large.', from: 'Your landlady' },
    ],
    'harry-potter': [
      { note: 'Wear the cloak, Bella. Not the laugh.', from: 'Narcissa' },
      { note: 'Invisible is not the same as quiet.', from: 'Lucius' },
      { note: 'Cloak on loan. Scorch marks will be charged.', from: 'Borgin and Burkes' },
      { note: 'Your boots are showing. They are very you.', from: 'Narcissa' },
      { note: 'Do stop hexing the owl. It’s only the post.', from: 'The Owl Office' },
    ],
    barbie: [
      { note: 'Sunglasses indoors. Nobody will ask.', from: 'Your stylist' },
      { note: 'The moustache goes under the nose, sweetie.', from: 'The wig bar' },
      { note: 'New hair, new name, same sparkle.', from: 'Your stylist' },
      { note: 'If anyone asks, you’re a lamp.', from: 'Your best friend' },
      { note: 'Glitter is not a disguise. Wear it anyway.', from: 'Your best friend' },
    ],
    'hunger-games': [
      { note: 'A fresh rose. The old one looked nervous.', from: 'Your gardener' },
      { note: 'Vanish beautifully, sir. Chin up!', from: 'Effie' },
      { note: 'It’s soup. It has been tasted. Twice.', from: 'The kitchens' },
      { note: 'White gloves. Try not to touch the Capitol.', from: 'Your tailor' },
      { note: 'Do smile, sir. You’re live in twelve districts.', from: 'Caesar' },
    ],
    toronto: [
      { note: 'This coat fits three of you. I checked.', from: 'Your tailor' },
      { note: 'Take the shuttle bus. Nobody ever finds it.', from: 'A regular' },
      { note: 'Half a donut. Sorry about the other half.', from: 'Your cousin' },
      { note: 'One transfer, from 1987. Try it anyway.', from: 'Gord' },
      { note: 'New lid on the green bin. Good luck.', from: 'The City' },
    ],
  } satisfies Record<ThemeName, readonly { note: string; from: string }[]>,
};

const cards = {
  /** On the button, up to 11 letters each. */
  button: 'Card',
  ready: 'Card ready',
  hint: 'Leave a taunt here for the detectives to find',
  leaving: (taunt: string) => `Leaving: “${taunt}” Click to take it back.`,
  label: 'Leave a card',
  title: 'Leave a card at this stop',
  about: 'Whoever finds it also learns which round you were here.',
  own: 'Write your own',
  ownLabel: 'Write your own card',
  /** Up to 8 letters. */
  use: 'Use',
  putAway: 'Put the card away',
  /** Inside a round postmark 76 pixels wide, with the number beneath. Up to 7 letters each. */
  postmark: 'Round',
  postmarkAtStart: 'Start',
};

const lastSeen = (roundsAgo: number) =>
  roundsAgo === 0 ? 'Seen here just now' : `Seen here, ${rounds(roundsAgo)} ago`;

/** The map drawn for the game, and Google's. */
const map = {
  /** On a torn scrap of paper. Up to 9 letters, and the motto beneath up to 18. */
  city: cityOf,
  mottoes: {
    classic: 'by night',
    'harry-potter': 'for wizards only',
    barbie: 'by dreamlight',
    'hunger-games': 'by Capitol decree',
    toronto: 'delays expected',
  } satisfies Record<ThemeName, string>,
  /** Written along the water. */
  river: (theme: ThemeName): string => (theme === 'toronto' ? 'The Mighty Don' : 'River Thames'),
  label: (theme: ThemeName): string => `Map of ${cityOf(theme)} at night`,
  piece: (who: Person, at: Stop) => `${who.name}, ${labelOf(at)}`,
  youAreHere: (at: Stop) => `You are here: ${labelOf(at)}`,
  /** A paper tag on a pin, up to 9 letters with the number. */
  tag: (round: number) => `round ${round}`,
  lastSeen,
  lastSeenAt: (roundsAgo: number, at: Stop) => `${lastSeen(roundsAgo)}: ${labelOf(at)}`,
  /** A pill in the corner, up to 26 letters, or 16 on Mr. X's own screen. The answer appears beside it. */
  whereIs: (fugitive: Person, reader: Reader) =>
    reader === 'fugitive' ? 'What they know' : `Where is ${fugitive.name}?`,
  whereIsHint: (fugitive: Person, reader: Reader) =>
    reader === 'fugitive'
      ? 'Light every stop where the detectives could look for you'
      : `Light every stop ${fugitive.name} could be at`,
  dispatch: {
    closing: 'Closing in. Check the lamps!',
    lock: 'One possible stop!',
    near: 'One stop from the sighting!',
  },
  couldBeAt: (count: number) => stops(count),
  /** Mr. X's own, beneath the pill: before a number of stops for each ticket he could play. Up to 18 letters. */
  afterMove: 'After your move',
  afterMoveHint: 'How many stops they would have to search, ticket by ticket',
  afterRide: (theme: ThemeName, paying: Ticket, count: number) => `${ticket(theme, paying)}: ${stops(count)}`,
  /** Up to 18 letters. */
  pin: 'Pin a stop',
  pinning: 'Choose any stop',
  pinHint: 'Show your squad your best guess. Tap your own pin to take it down.',
  /** Folded in the corner, up to 16 letters. */
  key: 'Map key',
  roadsOn: 'Point at a stop to see the roads on from it',
  roadsOnTouch: 'Press and hold a stop to see the roads on from it',
  googleFailed: 'Google Maps isn’t loading, so this is the night map',
  lookAround: 'Look around',
  lookAroundHint: 'Right-click any stop to look there',
  streetViewHint: 'Right-click any stop for Street View',
  streetView: 'Street view',
  close: 'Close',
  /** Photo tours: every stop on the board, or London's pubs. */
  tours: {
    /** Two buttons side by side, up to 10 letters each. */
    stops: 'Stops',
    stopsHint: (count: number) => `Visit all ${count} stops, one photo at a time`,
    pubs: 'Pubs',
    pubsHint: 'Visit 815 London pubs. Purely for police work.',
    /** Where you are, and how far through the tour. */
    place: (name: string, number: number, of: number) => `${name} (${number}/${of})`,
    /** Up to 10 letters each. */
    previous: 'Back',
    next: 'Next',
  },
  /** On a coin in the piece's colour while its portrait loads: a letter for Mr. X, a letter and a number for the rest. */
  coin: (detective: number | null) => (detective === null ? 'X' : `D${detective}`),
};

const street = {
  /** While the first street is prepared, and what follows it after four seconds. */
  preparing: (theme: ThemeName): string =>
    theme === 'toronto' ? 'The next street arrives in two minutes…' : 'The fog is lifting…',
  preparingLong: 'The first visit takes a moment. After that, the streets come up at once.',
  here: 'You are here',
  tickets: 'Your tickets',
  lookHint: 'Click the street to look around',
  thumb: { walk: 'Walk', jump: 'Jump', crouch: 'Crouch', torch: 'Torch' },
};

/** The welcome card in the street. */
const intro = {
  kicker: 'Scotland Yard · First-person',
  /** Large. A gold full stop follows. */
  title: 'Step into the chase',
  text: (theme: ThemeName): string =>
    theme === 'toronto'
      ? 'Toronto is waiting. It’s used to it.'
      : 'London is waiting. Get your bearings before it notices.',
  controls: 'Street view controls',
  /** What to press, up to 8 letters, and what it does. */
  mouse: [
    ['Mouse', 'Look around'],
    ['↑ ← ↓ →', 'Walk and turn, run with Shift. W A S D work too'],
    ['E', 'Board whatever you’re looking at. A click does it too'],
    ['H', 'See all the keys'],
    ['Esc', 'Let go of the mouse'],
  ] as readonly (readonly [string, string])[],
  touch: [
    ['Drag', 'Look around'],
    ['Stick', 'Walk, and run at its edge'],
    ['Tap', 'Choose a vehicle'],
  ] as readonly (readonly [string, string])[],
  enter: 'Enter street view',
  outside: 'Or click outside this card to begin',
};

/** Mr. X surfaces, and a camera finds him. */
const sighting = {
  label: 'Sighting',
  band: 'Police band',
  bandForFugitive: 'Police band, intercepted',
  corner: (round: number) => `Round ${round}`,
  kicker: (fugitive: Person) => `${fugitive.name} sighted`,
  kickerForFugitive: 'They’ve seen you',
  /** Short facts under the name of the stop. */
  at: (stop: Stop, near: Stop) => `Stop ${stop.node}, near ${midSentence(nameOf(near))}`,
  arrived: (theme: ThemeName, by: MoveType | null) =>
    by ? `Arrived by ${ticket(theme, by)}` : 'Arrived on a hidden ticket',
  nearest: (hunter: Person, away: number) => `${hunter.name} is ${stops(Math.max(1, away))} away`,
  next: (away: number) => `Next sighting in ${rounds(away)}`,
  /** On the camera's picture, up to 9 letters each. */
  suspect: 'Suspect',
  live: 'Live',
  still: 'Still',
  /** Up to 6 letters and three figures. */
  camera: (number: string) => `Cam ${number}`,
  searching: 'Searching…',
  skip: 'Skip',
  /**
   * Under the fugitive's portrait, which every world puts up in its own way once the camera has found
   * them: a police bulletin, a Ministry notice, a magazine cover, a face in the sky. Up to 24 letters.
   */
  portrait: {
    classic: 'Wanted by the Yard',
    'harry-potter': 'Wanted by the Ministry',
    barbie: 'Spotted!',
    'hunger-games': 'President of Panem',
    toronto: 'Please do not feed',
  } satisfies Record<ThemeName, string>,
};

const toasts = {
  dismiss: 'Dismiss',
  /** Before the news that somebody saw Mr. X at King's Cross. */
  confirmed: 'Dispatch · Sighting confirmed',
  escaped: (fugitive: Person) => `${fugitive.name} escaped the city`,
  captured: (fugitive: Person) => `${fugitive.name} captured!`,
  over: 'Game over',
  connection: (theme: ThemeName): string =>
    theme === 'toronto' ? 'We are holding for a signal problem…' : 'Trouble on the line to the Yard. Hold on…',
  notYourTurn: (who: Person) => `Hold your horses. It’s ${whose(who)} turn.`,
};

/** Why the game won't make a move. */
const refusals: Record<ValidationReason, string> = {
  'no-ticket': 'You’re out of tickets for that one',
  'detective-collision': 'A detective is already standing there',
  'node-occupied': 'A detective is already standing there',
  'invalid-connection': 'Nothing runs from here to there',
  'not-your-turn': 'It’s not your turn yet',
  'no-secret-tickets': 'You’re out of secret tickets',
  'no-double-tickets': 'You’re out of double tickets',
  'no-second-half': 'There’d be no second move from there. Keep your double.',
  'river-not-allowed': 'Detectives don’t get to use the river',
  'secret-not-allowed': 'Detectives have no secret tickets. Officially.',
  'double-not-allowed': 'Detectives can’t move twice in a row',
  'no-such-node': 'That stop isn’t on any map we have',
};

/** Moves made on a paired phone, with the map on the desktop. */
const phone = {
  /** Shown on both screens: either may be the one that went. */
  lost: 'Your other screen has gone quiet. You can carry on here.',
  moveThere: 'Make the move on your phone',
  connecting: 'Connecting to the desktop…',
  pairAgain: 'On the desktop, choose Unpair if it’s there, then Pair your phone in Settings.',
};

const lobby = {
  title: 'Who’s coming?',
  about: 'Send your friends the link. The AI plays any seat nobody takes, and hands it over if they turn up later.',
  /** Under each portrait, up to 14 letters. */
  you: 'You',
  ready: 'Ready',
  ai: 'AI',
  empty: 'Empty seat',
  invite: 'Invite friends',
  copied: 'Link copied',
  start: 'Start now',
  starting: 'Starting…',
  /** Small print on the start button, up to 32 letters. */
  aiPlays: (empty: number) => (empty === 1 ? 'AI plays the empty seat' : `AI plays the ${empty} empty seats`),
};

const join = {
  /** The game's code follows on a line of its own. */
  invited: 'You’re invited to game',
  pick: 'Pick a free seat. If the AI is playing it, it hands over to you.',
  full: 'Every seat is taken. One opens up here if somebody leaves.',
  aiPlays: 'AI is playing',
  takenBy: (player: string | null) => `Taken by ${player ?? 'another player'}`,
  /** On the seat itself, up to 9 letters before the name. */
  taken: (player: string | null) => (player ? `taken · ${player}` : 'taken'),
  name: 'Your name',
  enter: 'Join the game',
};

const invite = {
  /** Sent to a friend, with the link after it. */
  message: 'Help me catch Mr. X. Your seat is waiting:',
  label: 'Invite a friend',
  hint: 'Invite a friend to this game',
  copied: 'Invite link copied',
  failed: 'Could not copy the link',
};

/** The video call down the right-hand side: 188 pixels wide. */
const call = {
  label: 'Call participants',
  join: 'Join call',
  joining: 'Joining…',
  /** Beside the button, up to 10 letters. */
  others: (count: number) => `${count} in call`,
  you: 'You',
  mute: 'Mute microphone',
  unmute: 'Unmute microphone',
  muted: 'Muted',
  cameraOn: 'Turn camera on',
  cameraOff: 'Turn camera off',
  show: 'Show call',
  collapse: 'Collapse call',
  leave: 'Leave call',
  connecting: 'connecting…',
  errors: {
    audioOnly: 'No camera, so you’ve joined by voice',
    insecure: 'Camera and microphone need HTTPS or localhost',
    neither: 'No camera or microphone, but you can still watch and listen',
    camera: 'Camera unavailable',
    microphone: 'Microphone unavailable',
  },
};

/** A detective moving another's piece. */
const impersonation = {
  /** In tiny capitals. */
  kicker: 'PLAYING AS',
  back: 'Return to your seat',
};

const serverWait = {
  title: 'Waking up Scotland Yard…',
  slow: 'The night desk nods off when it’s quiet. This can take up to a minute.',
  verySlow: 'The night desk is a heavy sleeper today. Your game starts as soon as somebody answers.',
  cancel: 'Back to the menu',
};

/** Things to read while a ride goes by. */
const cabin = {
  /** On a small plate in the taxi, about three lines of 20 letters. */
  licence: 'Licensed to carry four passengers and one secret',
  /** The taxi's meter, up to 9 letters each. */
  hired: 'HIRED',
  offDuty: 'OFF DUTY',
  /** On the front of a bus that takes no passengers. */
  notInService: 'Not in service',
  /** The bell sign on the bus, up to 10 letters each. The second is the Knight Bus. */
  stopping: 'STOPPING',
  brace: 'BRACE',
  /** A sticker on the Underground's doors, one line. */
  doors: 'Keep hats clear of the doors',
  /** Around a lifebelt, up to 11 letters each. The second is Barbie's yacht, the third the District 4 fishing boat. */
  boat: 'QUIET TIDE',
  pinkBoat: 'PINK PEARL',
  capitolBoat: 'MARIGOLD',
  /** The newspaper somebody holds up. The headline is in capitals, up to 16 letters. */
  headline: 'STILL AT LARGE',
  story: 'Police baffled. Hats blamed.',
};

const system = {
  soundOn: 'Turn the sound on (S)',
  soundOff: 'Turn the sound off (S)',
  mute: 'Mute all sound',
  settings: 'Settings',
  settingsHint: 'Settings (O)',
};

const crash = {
  title: 'The trail has gone cold',
  text: 'Something broke, and it wasn’t you. Reload the game and the chase should pick up where it stopped.',
  reload: 'Reload the game',
  leave: 'Back to the start page',
};

export const table = {
  /** For somebody who never gave a name. */
  anonymous: 'Player',
  length,
  rides,
  moves,
  dock,
  briefing,
  seats,
  trail,
  turn,
  pills,
  specials,
  cards,
  map,
  street,
  intro,
  sighting,
  toasts,
  refusals,
  phone,
  lobby,
  join,
  invite,
  call,
  impersonation,
  serverWait,
  cabin,
  system,
  crash,
};
