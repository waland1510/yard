import {
  BAKER_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  KINGS_CROSS,
  MILE_END,
  PICCADILLY_CIRCUS,
} from '../core/map-data';
import type { Lesson, Ride, RideLesson, Tip, Verdict } from './first-case';

export const CHIEF = 'Chief Inspector Mudge';
export const COLLEAGUES = { detective2: 'Dobbs', detective3: 'Pike' } as const;

export const WELCOME =
  'New, are you? Splendid. The last one fell in the Thames. Mr. X is loose in London, and you’re going to nick him.';

export const BRIEFING: Record<Exclude<Lesson, 'closed'>, { says: string; task: string }> = {
  taxi: {
    says: 'You’re at Baker Street. No, he’s not in. Mr. X is out there somewhere, and we’ve no idea where.',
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

export const PRAISE: Record<RideLesson | 'tip', string> = {
  taxi: 'Lovely. One move, one ticket. Keep the receipt.',
  tip: 'Could be him. Mind you, so could all of these.',
  bus: 'Not here, so that lamp goes out. That’s detective work, that is.',
  tube: 'Mind the gap. And the pigeons.',
  secret: 'Not here either. Dobbs, Pike, put some lamps out!',
  arrest: 'Hands where I can see them!',
};

export const TIP_OFFS: Record<Tip, { report: string; nudge: string }> = {
  [CAMDEN_MARKET]: {
    report: 'Man arguing with a pigeon',
    nudge: 'A green ring, not a red one, so no Tube. Leave the man and his pigeon alone.',
  },
  [PICCADILLY_CIRCUS]: { report: 'Sunglasses. At midnight', nudge: '' },
  [BUCKINGHAM_PALACE]: {
    report: 'A guard blinked',
    nudge: 'The Palace has no red ring, so no Tube. And let the poor guard blink.',
  },
};

const RIDE_NUDGE: Record<RideLesson, Partial<Record<Ride, string>>> = {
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

const STOP_NUDGE: Record<RideLesson, { any: string; at?: Partial<Record<number, string>> }> = {
  taxi: {
    any: 'No green ring, no bus. You’d be stood there till Tuesday.',
    at: { [CAMDEN_MARKET]: 'A bus stop, well spotted. But those buses go the wrong way. Try the other one.' },
  },
  bus: {
    any: 'Dark as a cellar, that one. Pick a stop with a red lamp.',
    at: { [BAKER_STREET]: 'We’ve just come from there. Pick a stop with a red lamp.' },
  },
  tube: {
    any: 'That’s away from him. A classic beginner’s technique.',
    at: {
      [BAKER_STREET]: 'Good thinking, but Pike’s heading there. You go the other side.',
      [MILE_END]: 'That’s away from him. He’ll send you a postcard.',
    },
  },
  secret: {
    any: 'No lamp there. You’d be arresting a hedge.',
    at: { [KINGS_CROSS]: 'He’s just left King’s Cross. It’s the one place he isn’t.' },
  },
  arrest: { any: 'Wrong way! The lit lamp. The only one.' },
};

const TOO_FAR = [
  'You can’t get there in one go. Follow a road from where you’re standing.',
  'Ambitious. But it’s one road at a time, like the rest of us.',
  'No road goes there from here. Trust me, I’ve been lost in all of them.',
] as const;

const HINT: Record<RideLesson, string> = {
  taxi: 'I’ve put a ring round stop 23.',
  bus: 'I’ve put a ring round Oxford Circus.',
  tube: 'I’ve put a ring round Piccadilly Circus.',
  secret: 'I’ve put a ring round stop 78.',
  arrest: 'I’ve put a ring round King’s Cross.',
};

/** Wrong moves before the Chief gives the answer away. */
export const PATIENCE = 2;

export function nudgeFor(
  lesson: RideLesson,
  node: number,
  verdict: Extract<Verdict, { ok: false }>,
  misses: number
): string {
  const local = STOP_NUDGE[lesson].at?.[node];
  const hint = misses >= PATIENCE ? ` ${HINT[lesson]}` : '';
  switch (verdict.because) {
    case 'here':
      return `You’re already there. Excellent work.${hint}`;
    case 'taken':
      return `One detective to a stop. They bicker.${hint}`;
    case 'too-far':
      return TOO_FAR[misses % TOO_FAR.length] + hint;
    case 'wrong-ride':
      return (local ?? RIDE_NUDGE[lesson][verdict.ride] ?? STOP_NUDGE[lesson].any) + hint;
    case 'wrong-stop':
      return (local ?? STOP_NUDGE[lesson].any) + hint;
  }
}
