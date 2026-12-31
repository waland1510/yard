import type { TourRide, TourStep } from '../../core/tour-walk';
import type { Stop } from '../facts';
import { nameOf, places } from './places';

/** Large words over a picture, read in about six seconds: a title of up to 30 letters, then two short sentences. */
const scenes = {
  city: {
    title: 'London, after dark',
    says: `${Object.keys(places.landmarks).length} places to chase through, from Big Ben at midnight to a blue whale in the museum.`,
  },
  walk: {
    title: 'Walk it yourself',
    says: 'Stroll the streets, hop on a bus and wander about while it drives, or take the Underground.',
  },
  lamps: {
    title: 'Close the net',
    says: 'Ask “Where is Mr. X?” and every stop he could be at lights up. Then watch the lamps go out.',
  },
  reveal: {
    title: 'Caught on camera',
    says: 'Five times a game he has to surface. The street falls silent, the radio crackles, and there he is.',
  },
  squad: {
    title: 'Back your hunch',
    says: 'Pin the stop where you think he’s hiding. Your squad sees it, and the AI detectives have theories too.',
  },
  hunted: {
    title: 'Or be the one they’re hunting',
    says: 'Play as Mr. X. Your heart pounds as they close in, and blue lights sweep the street.',
  },
  ahead: {
    title: 'Stay one step ahead',
    says: 'See what the detectives have worked out about you. Then check where every road leads next.',
  },
  card: {
    title: 'Leave them a note',
    says: 'Drop a calling card at a stop you’ve just left. With luck, a detective finds it.',
  },
  friends: {
    title: 'Friends, AI or both',
    says: 'Bring one friend or five. The AI plays every empty seat, and gives it up when somebody arrives.',
  },
  paper: {
    title: 'Make the front page',
    says: 'Every chase plays back as a film, then hits the papers with your name in it.',
  },
  daily: {
    title: 'A new case every day',
    says: 'One trail and three raids, the same for everyone. Then compare notes with your friends.',
  },
  career: {
    title: 'Make a name for yourself',
    says: 'Rise from Constable to Commissioner, or from Pickpocket to The Ghost of London.',
  },
};

interface Hint {
  title: string;
  says: string;
}

/** The same tour on foot. Its guide is a small card: a title of up to 26 letters, then up to 100 letters. */
const walk = {
  /** Also the name of the game on the map's panel, before the round. Up to 14 letters. */
  kicker: 'Guided tour',
  /** Large. A gold full stop follows. */
  title: 'Come for a walk',
  about: 'Three rides, four famous places and one fugitive. It takes about two minutes.',
  begin: 'Start walking',
  pictures: 'Just show me pictures',
  guide: 'Your guide',
  /** The guide puts the keys to press under these. The marker is the gold sign over the next vehicle. */
  touch: {
    look: 'Swipe to look around. Can you spot Big Ben?',
    walk: 'Push the stick up to walk. Push farther to run.',
    taxi: 'Follow the gold marker or tap the taxi button.',
    bus: 'Follow the marker or tap the bus button.',
    underground: 'Follow the marker or tap the Tube button.',
    map: 'Open the map to pick up Mr. X’s trail.',
    out: 'Use the stick to walk out through the marked door.',
  },
  steps: {
    look: { title: 'Welcome to Westminster', says: 'Move the mouse to look around. Big Ben enjoys being admired.' },
    walk: { title: 'Stretch your legs', says: 'Walk with the arrow keys or W A S D. Hold Shift to run.' },
    taxi: { title: 'Take the taxi', says: 'Follow the gold marker to your taxi. Look at it and press E.' },
    bus: {
      title: 'Now catch the bus',
      says: 'Follow the marker, step on at the back and press E. Nobody checks tickets today.',
    },
    underground: { title: 'Down you go', says: 'Follow the marker into the station and press E. Stand on the right.' },
    map: { title: 'Time to think', says: 'Every ride brings you closer to Mr. X. Press Tab to open the map.' },
    lamps: { title: 'So where is he?', says: 'Press the glowing button, “Where is Mr. X?”.' },
    end: {
      title: 'He’s under a red lamp',
      says: 'Each lamp is a stop he could be at. Now you know everything the Yard does.',
    },
  } as Record<TourStep, Hint>,
  /** During a ride. */
  riding: {
    taxi: { title: 'Sit back', says: 'Look out of the window. In a hurry? Space skips any ride.' },
    bus: { title: 'Have a wander', says: 'Walk around while it drives. C crouches, and Z looks closer.' },
    underground: {
      title: 'Mind the gap',
      says: 'Get on the train and walk about while it runs. F switches on your torch.',
    },
  } as Record<TourRide, Hint>,
  /** After a ride, still inside the vehicle. */
  out: { title: 'Here we are', says: 'The door is open. Walk out, and the marker will show you the way.' },
  /** They have opened the map before the guide got to it. */
  early: { title: 'That’s the map', says: 'We’ll get to it. Your guide is waiting in the street.' },
  /** Two small buttons on the card, up to 18 letters each. */
  skip: 'Skip this step',
  leave: 'End the tour',
  /** A button beside `startPlaying`, `firstCase` and `today`: stay in the city, without the guide. */
  wander: 'Keep walking',
  wrongRide: (to: Stop) => `Not that one. Yours goes to ${nameOf(to)}.`,
  /** On the marker. */
  away: (metres: number) => `${metres} m`,
};

export const tour = {
  /** The browser tab. */
  tab: 'A look around Scotland Yard',
  label: 'A look around the game',
  scenes,
  walk,
  /** While the server wakes up, the tour fills the wait. */
  waking: 'Waking up Scotland Yard. Your game is next…',
  ready: 'Your game is ready',
  over: 'The city is waiting',
  previous: 'Previous',
  next: 'Next',
  pause: 'Pause',
  carryOn: 'Carry on',
  playNow: 'Play now',
  close: 'Close',
  toMenu: 'Back to the menu',
  startPlaying: 'Start playing',
  firstCase: 'Take your first case',
  today: 'Today’s case',
  /** At the end of the pictures, for those who can walk the same tour. */
  onFoot: 'Take the walk',
};
