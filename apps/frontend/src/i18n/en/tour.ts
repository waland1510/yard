import { places } from './places';

/** Large words over a picture, read in about six seconds: a title of up to 30 letters, then two short sentences. */
const scenes = {
  city: {
    title: 'London, after dark',
    says: `${Object.keys(places.landmarks).length} places to chase through, from Big Ben at midnight to a blue whale in the museum.`,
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

export const tour = {
  /** The browser tab. */
  tab: 'A look around Scotland Yard',
  label: 'A look around the game',
  scenes,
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
};
