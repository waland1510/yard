import * as at from '../../core/landmark-nodes';
import type { Lesson, Ride, RideLesson, Tip } from '../../training/first-case';
import type { Stop } from '../facts';
import { eitherOf } from './numbers';
import { labelOf, whereOnTheBoard } from './places';
import { themes } from './themes';

const chief = 'Chief Inspector Mudge';

/** The two detectives on the player's side. Their names stand over their pieces on the map. */
const colleagues = { detective2: 'Dobbs', detective3: 'Pike' };

/** Mudge's lines are read aloud, over the radio. `says` sets the scene, and `task` is what to do, plainly. */
const welcome =
  'New, are you? Splendid. The last one fell in the Thames. Mr. X is loose in London, and you’re going to nick him.';

const briefing: Record<Exclude<Lesson, 'closed'>, { says: string; task: string }> = {
  taxi: {
    says: 'You’re at Baker Street. No, he’s not in. Mr. X is out there somewhere, and we’ve no idea where.',
    task: 'Take a taxi to a stop with a green ring. That’s a bus stop.',
  },
  tip: {
    says: 'He leaves his tickets behind, the litterbug. A taxi, then the Underground. So now he’s at a Tube station.',
    task: 'Tube stations have a red ring. Which tip-off could be him?',
  },
  bus: {
    says: 'Never trust one witness. Each red lamp is somewhere he could be.',
    task: 'Catch a bus to a stop with a lamp.',
  },
  tube: {
    says: 'King’s Cross! Every few rounds he has to show his face. After him!',
    task: 'Ride the Underground to a stop next door to him.',
  },
  secret: {
    says: 'A secret ticket. Taxi, bus or Tube? He’s not telling. So every road out of King’s Cross gets a lamp.',
    task: 'Go and stand on a lamp. Either he’s there, or it goes out.',
  },
  arrest: {
    says: 'The Underground! Only two lamps had a station, and both lines run back to King’s Cross. Forgot his umbrella, I expect.',
    task: 'One lamp left. Go and get him!',
  },
};

const praise: Record<RideLesson | 'tip', string> = {
  taxi: 'Lovely. One move, one ticket. Keep the receipt.',
  tip: 'Could be him. Mind you, so could all of these.',
  bus: 'Not here, so that lamp goes out. That’s detective work, that is.',
  tube: 'Mind the gap. And the pigeons.',
  secret: 'Not here either. Dobbs, Pike, put some lamps out!',
  arrest: 'Hands where I can see them!',
};

/** Three sightings to choose from. `nudge` is for the wrong ones; Piccadilly Circus is the right one. */
const tipOffs: Record<Tip, { report: string; nudge: string }> = {
  [at.CAMDEN_MARKET]: {
    report: 'Man arguing with a pigeon',
    nudge: 'A green ring, not a red one, so no Tube. Leave the man and his pigeon alone.',
  },
  [at.PICCADILLY_CIRCUS]: { report: 'Sunglasses. At midnight', nudge: '' },
  [at.BUCKINGHAM_PALACE]: {
    report: 'A guard blinked',
    nudge: 'The Palace has no red ring, so no Tube. And let the poor guard blink.',
  },
};

/** After the wrong kind of ride. Taxi roads are thin and yellow, bus roads green, Tube lines thick and red. */
const wrongRide: Record<RideLesson, Partial<Record<Ride, string>>> = {
  taxi: {
    bus: 'That’s a bus. We’ll get to buses. Thin yellow road, please.',
    underground: 'That’s the Underground. Walk before you tunnel. Thin yellow road.',
  },
  bus: {
    taxi: 'Another taxi? I’m not made of money. Green road this time.',
    underground: 'No Tube here. Green road, Detective.',
  },
  tube: {
    taxi: 'By taxi? He’ll have retired by the time you arrive. Thick red line.',
    bus: 'By bus? He’ll be in Brazil. Thick red line.',
  },
  secret: { underground: 'Steady on, that’s miles away. A taxi or a bus will do.' },
  arrest: {
    taxi: 'Wrong way! The lit lamp. The only one.',
    underground: 'Wrong way! The lit lamp. The only one.',
  },
};

/** After the right ride to the wrong stop. `at` has something to say about certain stops. */
const wrongStop: Record<RideLesson, { any: string; at?: Partial<Record<number, string>> }> = {
  taxi: {
    any: 'No green ring, no bus. You’d be stood there till Tuesday.',
    at: { [at.CAMDEN_MARKET]: 'A bus stop, well spotted. But those buses go the wrong way. Try the other one.' },
  },
  bus: {
    any: 'Dark as a cellar, that one. Pick a stop with a red lamp.',
    at: { [at.BAKER_STREET]: 'We’ve just come from there. Pick a stop with a red lamp.' },
  },
  tube: {
    any: 'That’s away from him. A classic beginner’s technique.',
    at: {
      [at.BAKER_STREET]: 'Good thinking, but Pike’s heading there. You go the other side.',
      [at.MILE_END]: 'That’s away from him. He’ll send you a postcard.',
    },
  },
  secret: {
    any: 'No lamp there. You’d be arresting a hedge.',
    at: { [at.KINGS_CROSS]: 'He’s just left King’s Cross. It’s the one place he isn’t.' },
  },
  arrest: { any: 'Wrong way! The lit lamp. The only one.' },
};

const tooFar = [
  'You can’t get there in one go. Follow a road from where you’re standing.',
  'Ambitious. But it’s one road at a time, like the rest of us.',
  'No road goes there from here. Trust me, I’ve been lost in all of them.',
];

/** Follows any of the nudges above, once the player has been wrong twice. */
const hints: Record<RideLesson, string> = {
  taxi: 'I’ve put a ring round stop 23.',
  bus: 'I’ve put a ring round Oxford Circus.',
  tube: 'I’ve put a ring round Piccadilly Circus.',
  secret: 'I’ve put a ring round stop 78.',
  arrest: 'I’ve put a ring round King’s Cross.',
};

const lamps = (count: number) => `${count} ${count === 1 ? 'lamp' : 'lamps'}`;

/** On the board. */
const map = {
  label: (here: Stop, lit: number) => `Map of London at night, ${lamps(lit)} lit. You are ${whereOnTheBoard(here)}`,
  /** Read aloud for a stop within reach: "Taxi or Bus to Oxford Circus, lamp lit". */
  stop: (rides: readonly Ride[], stop: Stop, lit: boolean) =>
    `${eitherOf(rides.map((ride) => themes.classic.transportation[ride]))} to ${labelOf(stop)}${lit ? ', lamp lit' : ''}`,
  /** Over the player's own piece: about 8 letters. */
  you: 'You',
};

const ending = {
  title: 'You nicked him!',
  says: 'Arrested at King’s Cross, by bus. Not bad, Rookie. I’ve already told everyone I trained you.',
  /** Two big buttons. `busy` replaces the name while the game opens. */
  detective: {
    name: 'Play a real game',
    about: 'As a detective, against a craftier Mr. X',
    busy: 'Calling the squad…',
  },
  fugitive: { name: 'Be Mr. X instead', about: 'Five detectives are after you', busy: 'Packing a disguise…' },
  refused: 'The Yard couldn’t open your case. Please try again.',
  again: 'Play it again',
  toTitle: 'Title screen',
  back: 'Back',
};

/** The way in, on the title screen. */
const invitation = {
  newcomer: { name: 'Never played? Take your first case', about: 'Two minutes, one arrest' },
  again: 'Replay the training case',
};

export const training = {
  title: 'Your first case',
  home: 'Scotland Yard',
  sound: { on: 'Sound on', off: 'Sound off' },
  radio: 'Police radio',
  step: (number: number, of: number) => `Step ${number} of ${of}`,
  start: 'Report for duty',
  skip: 'Skip training',
  chief,
  colleagues,
  welcome,
  briefing,
  praise,
  tipOffs,
  wrongRide,
  wrongStop,
  tooFar,
  alreadyThere: 'You’re already there. Excellent work.',
  taken: 'One detective to a stop. They bicker.',
  hints,
  sighted: 'Mr. X sighted',
  hisTickets: 'Mr. X’s tickets',
  /** On a round when he'll be seen, in place of its ticket: about 10 letters. */
  surfaces: 'Shows up',
  yourTickets: 'Your tickets',
  /** Rubber-stamped across his photograph: about 8 letters. */
  stamp: 'Nicked',
  map,
  ending,
  invitation,
};
