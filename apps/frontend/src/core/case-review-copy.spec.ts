import {
  GAME_GRAPH,
  type GameLength,
  type GameState,
  type MoveType,
  type Player,
  type RoleType,
  RULES,
} from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import {
  HEURISTIC_V_CRAFTY_FULL_4,
  HEURISTIC_V_CRAFTY_FULL_5,
  HEURISTIC_V_CRAFTY_FULL_14,
  HEURISTIC_V_CRAFTY_FULL_39,
  HEURISTIC_V_CRAFTY_QUICK_19,
  HEURISTIC_V_RANDOM_QUICK_17,
  RANDOM_V_CRAFTY_FULL_10,
  SHY_V_FLEEING_FULL_20,
} from '../test/reviewed-games';
import { issuerFor } from './career-ranks';
import { buildCaseReview, type CaseReview, type TurningPoint } from './case-review';
import {
  type Cast,
  CHART,
  CREDIT_COPY,
  type Credit,
  creditsOf,
  describeNet,
  describeTimeline,
  FEW_LAMPS,
  MOMENT_COPY,
  type Moment,
  type MomentKey,
  momentKey,
  momentsOf,
  REVIEW,
  type ReviewCopy,
  writeCredits,
  writeHeader,
  writeMoments,
  writeReviewCopy,
} from './case-review-copy';
import { CASE_REVIEW_DEMO, CASE_REVIEW_DEMO_CHANNEL, finishedState, type RecordedGame } from './case-review-demo';
import { SEATS } from './challenge';
import { placeOf } from './chase-story';
import { castName } from './front-page-copy';
import { GETAWAY_DEMO_STARTS, getawayDemoState } from './getaway-demo';
import { type NetClosing, netLine } from './net-closing';
import { characterFor, getTheme, THEME_NAMES, type ThemeName, transportLabel } from './theme-registry';

type Entry = (typeof MOMENT_COPY)[MomentKey];
type Words = Partial<Record<string, string>>;

interface Played {
  name: string;
  players: readonly Player[];
  review: CaseReview;
  starts: readonly number[];
}

function played(name: string, { players, moves }: GameState, length: GameLength, starts: readonly number[]): Played {
  const review = buildCaseReview(moves, players, RULES[length]);
  if (!review) throw new Error(`${name} has no review`);
  return { name, players, review, starts };
}

const recorded = (name: string, game: RecordedGame): Played =>
  played(name, finishedState(game, name), game.length, game.starts);

const THE_DEMO = recorded('theDemo', CASE_REVIEW_DEMO);
const THE_GETAWAY = played('theGetaway', getawayDemoState(), 'full', GETAWAY_DEMO_STARTS);
const A_LATE_ARREST = recorded('aLateArrest', FULL_ARREST);
const A_STRANDED_SQUAD = recorded('aStrandedSquad', FULL_STRANDED);
const A_QUICK_ARREST = recorded('aQuickArrest', QUICK_ARREST);
const A_QUICK_CORNER = recorded('aQuickCorner', QUICK_CORNERED);
const A_QUICK_ESCAPE = recorded('aQuickEscape', QUICK_ESCAPE);
const A_NET_BEATEN_LATER = recorded('aNetBeatenLater', HEURISTIC_V_CRAFTY_FULL_39);
const A_DOUBLE_THAT_WIDENED = recorded('aDoubleThatWidened', HEURISTIC_V_CRAFTY_FULL_14);
const A_DOUBLE_BEFORE_A_CORNER = recorded('aDoubleBeforeACorner', HEURISTIC_V_CRAFTY_FULL_5);
const A_TWO_ROUND_ARREST = recorded('aTwoRoundArrest', HEURISTIC_V_RANDOM_QUICK_17);
const A_DISTANT_SQUAD = recorded('aDistantSquad', RANDOM_V_CRAFTY_FULL_10);
const A_WALL_OF_FOUR = recorded('aWallOfFour', SHY_V_FLEEING_FULL_20);
const A_FOUR_ROUND_ARREST = recorded('aFourRoundArrest', HEURISTIC_V_CRAFTY_FULL_4);
const A_SQUAD_IN_THE_WAY = recorded('aSquadInTheWay', HEURISTIC_V_CRAFTY_QUICK_19);
const A_NET_THAT_WIDENED = recorded('aNetThatWidened', {
  length: 'quick',
  starts: [132, 34, 117, 13, 103, 91],
  log: `
0t114 1b63 2t116 3u67 4t102 5t105
0t132 1b100 2b142 3u89 4t115 5t88
0t140*+ 0b156 1b82 2b157 3u140 4t126 5t89
0b184 1b67 2t156 3t154 4t140 5u159
0t196* 1u111 2t169 3b156 4u153 5u185
0t195 1u163 2t184 3t169 4t166 5u153
0t182 1b191 2t196 3t184 4t181 5b180
0t195 1t192 2t195`,
});
const GAMES: readonly Played[] = [
  THE_DEMO,
  THE_GETAWAY,
  A_LATE_ARREST,
  A_STRANDED_SQUAD,
  A_QUICK_ARREST,
  A_QUICK_CORNER,
  A_QUICK_ESCAPE,
  A_NET_BEATEN_LATER,
  A_DOUBLE_THAT_WIDENED,
  A_DOUBLE_BEFORE_A_CORNER,
  A_TWO_ROUND_ARREST,
  A_DISTANT_SQUAD,
  A_WALL_OF_FOUR,
  A_FOUR_ROUND_ARREST,
  A_SQUAD_IN_THE_WAY,
  A_NET_THAT_WIDENED,
];
const byName = (...games: Played[]): [string, Played][] => games.map((game) => [game.name, game]);
const EVERY_GAME = byName(...GAMES);
const having = (kind: TurningPoint['kind']) =>
  EVERY_GAME.filter(([, { review }]) => review.turningPoints.some((point) => point.kind === kind));

const CHANNELS = Array.from({ length: 60 }, (_, code) => `game-${code}`);
const SQUAD = THE_DEMO.players;
const DETECTIVES = SEATS.filter((role) => role !== 'culprit');
const GROUND: readonly MoveType[] = ['taxi', 'bus', 'underground'];

const castOf = (players: readonly Player[] = SQUAD, theme: ThemeName = 'classic', channel = 'game-0'): Cast => ({
  channel,
  players,
  theme: getTheme(theme),
});

const counted = (count: number, one: string) => (count === 1 ? `one ${one}` : `${count} ${one}s`);
const lampsLit = (count: number) => counted(count, 'lamp');
const stopsAway = (count: number) => counted(count, 'stop');

function last<T>(items: readonly T[]): T {
  const item = items.at(-1);
  if (item === undefined) throw new Error('nothing there');
  return item;
}

const UNFILLED = /[{}]|\b(?:undefined|null|NaN)\b|\s{2}|^\s|\s$/;
const UNCAPPED = /(?:^|[.!?] )[a-z0-9]/;
const PRONOUN = /\b(?:he|she|him|his|her|hers|you|your|yours)\b/i;
const MISCOUNTED = [
  /\b1 (?:lamp|stop|round|time)s?\b/,
  /\bone (?:lamp|stop|round|time)s\b/i,
  /\b\d+ (?:lamp|stop|round|time)\b/,
  /\b(?:lamp|stop|round) (?:were|are|have)\b/,
  /\b(?:lamps|stops|rounds) (?:was|is|has)\b/,
  /\ban? (?:one|no|\d+) (?:lamp|stop|round)s?\b/i,
  /\b(?:1|2|one|two) times\b/i,
];
const SIDE_BY_SIDE = /\d \d/;
const RECORD = /\btight(?:er|est)\b|\bbest\b|\bfewe(?:r|st)\b|\bsmallest\b|\b[Nn]o round\b/;
const TAKEN_WHEN =
  /\bto move\b|at the time|at that moment|when the turn came|before a detective moved|before the squad replied|once .+ had moved/;
const SEARCHED = /\b(?:look(?:ed|ing)?|check(?:ed|ing)?|search(?:ed|ing)|went|sent|put(?:ting)?(?: \S+){0,2} out)\b/i;
const WAITED = /found every way out|already|st(?:and|ood) still/;

const SLOT = /\{(\w+)\}/;
const NUMBER = String.raw`(?:one|no|\d+)`;
const SHAPES: Words = {
  round: String.raw`\d+`,
  count: String.raw`\d+`,
  lamps: `${NUMBER} lamps?`,
  was: `${NUMBER} lamps?`,
  gap: `${NUMBER} stops?`,
  rounds: `${NUMBER} rounds?`,
  times: String.raw`once|twice|\d+ times`,
  where: '(?:at|on) .+',
  span: String.raw`rounds \d+ and \d+`,
};
const literally = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

interface Reading {
  line: string;
  words: Words;
}

function readings(text: string, lines: readonly string[], theme: ThemeName): Reading[] {
  const fugitive = literally(characterFor(getTheme(theme), 'culprit').name);
  return lines.flatMap((line) => {
    const parts = line.split(SLOT);
    const slots = parts.filter((_, at) => at % 2 === 1);
    const source = parts
      .map((part, at) =>
        at % 2 === 0 ? literally(part) : `(${part === 'fugitive' ? fugitive : (SHAPES[part] ?? '.+')})`
      )
      .join('');
    const found = new RegExp(`^${source}$`).exec(text);
    return found ? [{ line, words: Object.fromEntries(slots.map((slot, at) => [slot, found[at + 1]])) }] : [];
  });
}

function read(text: string, lines: readonly string[], theme: ThemeName = 'classic'): Reading {
  const found = readings(text, lines, theme);
  expect(
    found.map(({ line }) => line),
    text
  ).toHaveLength(1);
  return found[0];
}

const only = (words: Words, slots: readonly string[]): Words =>
  Object.fromEntries(slots.filter((slot) => slot in words).map((slot) => [slot, words[slot]]));

const SCENE = { step: 40, round: 9, stop: 84, lamps: 3 };
const MOMENTS: Record<MomentKey, Moment> = {
  'closest-call': { ...SCENE, kind: 'closest-call', detective: 'detective1', gap: 2, passing: false },
  'closest-passing': { ...SCENE, kind: 'closest-call', detective: 'detective1', gap: 2, passing: true },
  'net-held': { ...SCENE, kind: 'tightest-net', held: true, tightest: true },
  'net-best': { ...SCENE, kind: 'tightest-net', held: false, tightest: true },
  'net-slipped': { ...SCENE, kind: 'tightest-net', held: false, tightest: false },
  'blown-secret': { ...SCENE, lamps: 25, kind: 'blown-open', by: 'secret', was: 4 },
  'blown-double': { ...SCENE, lamps: 25, kind: 'blown-open', by: 'double', was: 4 },
  'blown-river': { ...SCENE, stop: 157, lamps: 25, kind: 'blown-open', by: 'river', was: 4 },
  'blown-ride': { ...SCENE, lamps: 25, kind: 'blown-open', by: 'bus', was: 4 },
  'missed-few': { ...SCENE, kind: 'missed-arrest', detective: 'detective2', ticket: 'taxi', elsewhere: 150 },
  'missed-many': {
    ...SCENE,
    lamps: 14,
    kind: 'missed-arrest',
    detective: 'detective4',
    ticket: 'underground',
    elsewhere: 150,
  },
  'no-ticket': { ...SCENE, kind: 'no-ticket', detective: 'detective3', needed: ['bus'] },
  'widest-search': { ...SCENE, lamps: 61, kind: 'widest-search' },
  caught: { ...SCENE, kind: 'caught', detective: 'detective5' },
  cornered: { ...SCENE, kind: 'cornered', wall: ['detective4', 'detective2', 'detective5'] },
  escaped: { ...SCENE, round: 24, lamps: 1, kind: 'escaped', detective: 'detective3', gap: 2 },
  stranded: { ...SCENE, round: 17, lamps: 14, kind: 'stranded' },
};
const MOMENT_KEYS = Object.keys(MOMENTS) as MomentKey[];

const AT_84 = { stop: 'Pickpocket Lane #84', where: 'on Pickpocket Lane #84' };
const saying = (words: Words): Words => ({ fugitive: 'Mr. X', ...AT_84, round: '9', lamps: '3 lamps', ...words });
const blownBy = (ticket: string): Words => saying({ was: '4 lamps', lamps: '25 lamps', count: '25', ticket });
const SAID: Record<MomentKey, Words> = {
  'closest-call': saying({ detective: 'Ada', gap: '2 stops' }),
  'closest-passing': saying({ detective: 'Ada', gap: '2 stops', ticket: 'Double' }),
  'net-held': saying({}),
  'net-best': saying({}),
  'net-slipped': saying({}),
  'blown-secret': blownBy('Secret'),
  'blown-double': { ...blownBy('Double'), span: 'rounds 8 and 9' },
  'blown-river': { ...blownBy('River'), stop: 'Sunk Cost Wharf #157', where: 'at Sunk Cost Wharf #157' },
  'blown-ride': blownBy('Bus'),
  'missed-few': saying({ detective: 'Bram', ticket: 'Taxi', elsewhere: 'Brolly Graveyard #150' }),
  'missed-many': saying({
    lamps: '14 lamps',
    detective: 'Dev',
    ticket: 'Underground',
    elsewhere: 'Brolly Graveyard #150',
  }),
  'no-ticket': saying({ detective: 'Cleo', ticket: 'Bus' }),
  'widest-search': saying({ lamps: '61 lamps' }),
  caught: saying({ detective: 'Edie' }),
  cornered: saying({ detective: 'Dev, Bram and Edie' }),
  escaped: saying({ round: '24', rounds: '24 rounds', lamps: 'one lamp', detective: 'Cleo', gap: '2 stops' }),
  stranded: saying({ round: '17', lamps: '14 lamps' }),
};

const CREDITS: Record<Credit['kind'], Credit> = {
  arrest: { kind: 'arrest', role: 'detective1', round: 9, stop: 84 },
  door: { kind: 'door', role: 'detective2', round: 9, stop: 84 },
  'lamps-out': { kind: 'lamps-out', role: 'detective3', lamps: 7 },
  'lamps-dark': { kind: 'lamps-dark', role: 'detective4', lamps: 7 },
  lead: { kind: 'lead', role: 'detective5', rounds: 4 },
  heels: { kind: 'heels', role: 'detective1', rounds: 4 },
  nearest: { kind: 'nearest', role: 'detective2', round: 9, gap: 2 },
  'best-approach': { kind: 'best-approach', role: 'detective3', round: 9, gap: 2 },
  'far-side': { kind: 'far-side', role: 'detective4', gap: 4 },
  'next-door': { kind: 'next-door', role: 'culprit', rounds: 4 },
  pinned: { kind: 'pinned', role: 'culprit', times: 3 },
  'out-of-reach': { kind: 'out-of-reach', role: 'culprit', gap: 4 },
  'widest-net': { kind: 'widest-net', role: 'culprit', round: 9, lamps: 14 },
  'on-the-run': { kind: 'on-the-run', role: 'culprit', rounds: 4 },
};
const CREDIT_KINDS = Object.keys(CREDITS) as Credit['kind'][];

const NOTED: Record<Credit['kind'], Words> = {
  arrest: { ...AT_84, round: '9' },
  door: { ...AT_84, round: '9' },
  'lamps-out': { lamps: '7 lamps' },
  'lamps-dark': { lamps: '7 lamps' },
  lead: { rounds: '4 rounds' },
  heels: { rounds: '4 rounds' },
  nearest: { round: '9', gap: '2 stops' },
  'best-approach': { round: '9', gap: '2 stops' },
  'far-side': { gap: '4 stops' },
  'next-door': { rounds: '4 rounds' },
  pinned: { times: '3 times' },
  'out-of-reach': { gap: '4 stops' },
  'widest-net': { round: '9', lamps: '14 lamps' },
  'on-the-run': { rounds: '4 rounds' },
};

const sayEveryLine = (key: MomentKey, moment: Moment, cast: Cast) =>
  writeMoments(
    MOMENT_COPY[key].lines.map(() => moment),
    cast
  );

const noteEveryLine = (credit: Credit, cast: Cast) =>
  writeCredits(
    CREDIT_COPY[credit.kind].lines.map(() => credit),
    cast
  );

function counting(key: MomentKey, count: number): Moment {
  const moment = MOMENTS[key];
  switch (moment.kind) {
    case 'blown-open':
      return { ...moment, was: count, lamps: count + 13 };
    case 'missed-arrest':
      return { ...moment, lamps: key === 'missed-few' ? Math.min(count, FEW_LAMPS) : Math.max(count, FEW_LAMPS + 1) };
    case 'closest-call':
    case 'escaped':
      return { ...moment, lamps: count, gap: count };
    default:
      return { ...moment, lamps: count };
  }
}

function countsIn(moment: Moment): Words {
  return {
    round: String(moment.round),
    rounds: counted(moment.round, 'round'),
    lamps: lampsLit(moment.lamps),
    count: String(moment.lamps),
    was: 'was' in moment ? lampsLit(moment.was) : undefined,
    gap: 'gap' in moment ? stopsAway(moment.gap) : undefined,
  };
}

function tallying(kind: Credit['kind'], count: number): Credit {
  const credit = CREDITS[kind];
  switch (credit.kind) {
    case 'lamps-out':
    case 'lamps-dark':
      return { ...credit, lamps: count };
    case 'widest-net':
      return { ...credit, lamps: Math.max(count, FEW_LAMPS + 1) };
    case 'lead':
    case 'heels':
    case 'next-door':
    case 'on-the-run':
      return { ...credit, rounds: count };
    case 'nearest':
    case 'best-approach':
      return { ...credit, gap: count };
    case 'far-side':
    case 'out-of-reach':
      return { ...credit, gap: Math.max(count, 3) };
    case 'pinned':
      return { ...credit, times: count };
    default:
      return credit;
  }
}

function talliesIn(credit: Credit): Words {
  const often = (times: number) => (times === 1 ? 'once' : times === 2 ? 'twice' : `${times} times`);
  return {
    round: 'round' in credit ? String(credit.round) : undefined,
    rounds: 'rounds' in credit ? counted(credit.rounds, 'round') : undefined,
    lamps: 'lamps' in credit ? lampsLit(credit.lamps) : undefined,
    gap: 'gap' in credit ? stopsAway(credit.gap) : undefined,
    times: 'times' in credit ? often(credit.times) : undefined,
  };
}

function momentOf<K extends Moment['kind']>(review: CaseReview, kind: K): Extract<Moment, { kind: K }> {
  const moment = momentsOf(review).find((found): found is Extract<Moment, { kind: K }> => found.kind === kind);
  if (!moment) throw new Error(`no ${kind} among the moments`);
  return moment;
}

function pointOf<K extends TurningPoint['kind']>(review: CaseReview, kind: K): Extract<TurningPoint, { kind: K }> {
  const point = review.turningPoints.find((found): found is Extract<TurningPoint, { kind: K }> => found.kind === kind);
  if (!point) throw new Error(`no ${kind} among the turning points`);
  return point;
}

const swapping = (review: CaseReview, old: TurningPoint, point: TurningPoint): CaseReview => ({
  ...review,
  turningPoints: review.turningPoints.map((kept) => (kept === old ? point : kept)),
});

const without = (review: CaseReview, ...kinds: TurningPoint['kind'][]): CaseReview => ({
  ...review,
  turningPoints: review.turningPoints.filter(({ kind }) => !kinds.includes(kind)),
});

function relitAt(review: CaseReview, at: number, lit: number): CaseReview {
  const lamps = new Set(Array.from({ length: lit }, (_, more) => review.steps[at].hideout + more));
  return { ...review, steps: review.steps.map((step, index) => (index === at ? { ...step, lit: lamps } : step)) };
}

function relit(review: CaseReview, when: number, lit: number): CaseReview {
  return {
    ...relitAt(review, review.rounds[when - 1].last, lit),
    rounds: review.rounds.map((round) => (round.round === when ? { ...round, lit } : round)),
  };
}

type SharedCredit = 'door' | 'lamps-dark' | 'lead' | 'heels' | 'best-approach' | 'far-side';

function sharedBy(kind: SharedCredit | 'nearest', role: RoleType): Credit {
  switch (kind) {
    case 'door':
      return { kind, role, round: 9, stop: 84 };
    case 'lamps-dark':
      return { kind, role, lamps: 7 };
    case 'lead':
    case 'heels':
      return { kind, role, rounds: 4 };
    case 'far-side':
      return { kind, role, gap: 4 };
    default:
      return { kind, role, round: 9, gap: 2 };
  }
}

function withTwos(key: MomentKey): Moment {
  const moment = { ...counting(key, 2), round: 16 };
  if (moment.kind === 'cornered') return { ...moment, wall: ['detective2'] };
  return 'detective' in moment ? { ...moment, detective: 'detective2' } : moment;
}

const creditFor = (review: CaseReview, role: RoleType) => creditsOf(review).find((credit) => credit.role === role);

const everyString = (copy: ReviewCopy): string[] => [
  copy.kicker,
  copy.heading,
  copy.standfirst,
  copy.truth,
  copy.belief,
  copy.hook,
  copy.timeline,
  ...copy.rounds.flatMap(({ name, text, lamps, gap }) => [name, text, lamps, gap]),
  ...copy.points.flatMap(({ title, text }) => [title, text]),
  ...copy.record.flatMap(({ title, text, name, character }) => [title, text, name, character]),
];

const everyWording = (deck: Record<string, Entry>) =>
  Object.values(deck).flatMap(({ title, lines }) => [title, ...lines]);

const DECKS: readonly (readonly [string, Record<string, Entry>])[] = [
  ['MOMENT_COPY', MOMENT_COPY],
  ['CREDIT_COPY', CREDIT_COPY],
];

describe('the copy decks', () => {
  it('MOMENT_COPY_itsEntries_coverEveryKindOfMomentAndNoOther', () => {
    expect(Object.keys(MOMENT_COPY).sort()).toEqual([...MOMENT_KEYS].sort());
  });

  it('CREDIT_COPY_itsEntries_coverEveryKindOfCreditAndNoOther', () => {
    expect(Object.keys(CREDIT_COPY).sort()).toEqual([...CREDIT_KINDS].sort());
  });

  it.each(DECKS)('%s_everyEntry_hasATitleAndAtLeastThreeDifferentSentences', (_deck, entries) => {
    for (const [key, { title, lines }] of Object.entries(entries)) {
      expect(title, key).toMatch(/^\S(?:.*\S)?$/);
      expect(lines.length, key).toBeGreaterThanOrEqual(3);
      expect(new Set(lines).size, key).toBe(lines.length);
      for (const line of lines) expect(line, key).toMatch(/^\S.*\.$/);
    }
  });

  it.each(DECKS)('%s_noTwoEntries_shareASentence', (_deck, entries) => {
    const lines = Object.values(entries).flatMap((entry) => entry.lines);

    expect(new Set(lines).size).toBe(lines.length);
  });

  it('CREDIT_COPY_everyEntry_hasItsOwnTitle', () => {
    const titles = CREDIT_KINDS.map((kind) => CREDIT_COPY[kind].title);

    expect(new Set(titles).size).toBe(titles.length);
  });

  it('MOMENT_COPY_twoEntries_shareATitleOnlyWhenTheyTellTheSameKindOfMoment', () => {
    const sharing = MOMENT_KEYS.flatMap((key, at) =>
      MOMENT_KEYS.slice(at + 1)
        .filter((other) => MOMENT_COPY[other].title === MOMENT_COPY[key].title)
        .map((other) => [key, other])
    );

    expect(sharing).toEqual([
      ['closest-call', 'closest-passing'],
      ['net-best', 'net-slipped'],
    ]);
    for (const [key, other] of sharing) expect(MOMENTS[other].kind).toBe(MOMENTS[key].kind);
  });

  it('MOMENT_COPY_aClosestCallInAPassingRound_namesTheDoubleAndGivesNoDetectiveATurn', () => {
    const { title, lines } = MOMENT_COPY['closest-passing'];

    expect(title).toBe(MOMENT_COPY['closest-call'].title);
    for (const line of lines) {
      expect(line).toContain('the {ticket} ticket');
      expect(line).not.toMatch(/\{detective\} (?:finished|ended)|ended it|to choose from/);
    }
  });

  it('MOMENT_COPY_aNetThatDidNotHold_claimsARecordOnlyInTheEntryForTheTightest', () => {
    for (const line of MOMENT_COPY['net-best'].lines) expect(line).toMatch(RECORD);
    for (const key of ['net-slipped', 'net-held'] as const) {
      for (const line of MOMENT_COPY[key].lines) expect(line, key).not.toMatch(RECORD);
    }
  });

  it.each(['missed-few', 'missed-many', 'no-ticket', 'widest-search'] as const)(
    'MOMENT_COPY_aLampCountIn_%s_isSaidWithTheMomentItWasTaken',
    (key) => {
      const quoting = MOMENT_COPY[key].lines.flatMap((line) =>
        line.split('. ').filter((sentence) => sentence.includes('{lamps}'))
      );

      expect(quoting.length).toBeGreaterThan(0);
      for (const sentence of quoting) expect(sentence).toMatch(TAKEN_WHEN);
    }
  );

  it('MOMENT_COPY_aMissedArrestLostInTheLamps_neverCallsWhereTheDetectiveWentAGuess', () => {
    for (const line of MOMENT_COPY['missed-many'].lines) expect(line).not.toMatch(/guess/i);
  });

  it.each(['lamps-out', 'lamps-dark'] as const)(
    'CREDIT_COPY_%s_neverSaysTheDetectiveWentToLookOrPutALampOut',
    (kind) => {
      for (const line of CREDIT_COPY[kind].lines) expect(line).not.toMatch(SEARCHED);
    }
  );

  it.each(['lamps-out', 'lamps-dark'] as const)('CREDIT_COPY_%s_neverCallsALampCountThatMayBeOneThem', (kind) => {
    for (const line of CREDIT_COPY[kind].lines) expect(line).not.toMatch(/\{lamps\}.*\b(?:them|they|those|these)\b/i);
  });

  it.each(DECKS)('%s_everyTitleAndLine_callsNobodyHeSheOrYou', (_deck, entries) => {
    for (const wording of everyWording(entries)) expect(wording).not.toMatch(PRONOUN);
  });

  it.each(DECKS)('%s_aTicketSlot_neverFollowsAOrAn', (_deck, entries) => {
    for (const wording of everyWording(entries)) expect(wording).not.toMatch(/\ban?\s+\{ticket\}/i);
  });

  it.each(DECKS)('%s_aCountedSlot_neverOpensASentence', (_deck, entries) => {
    for (const wording of everyWording(entries)) {
      expect(wording).not.toMatch(/(?:^|[.!?]\s+)\{(?:lamps|was|gap|rounds|times)\}/);
    }
  });

  it.each(DECKS)('%s_aCountedSlot_neverGovernsAVerbThatWouldHaveToAgree', (_deck, entries) => {
    for (const wording of everyWording(entries)) {
      expect(wording).not.toMatch(/\{(?:lamps|was|gap|rounds)\}\s+(?:is|are|was|were|has|have)\b/);
      expect(wording).not.toMatch(/\bthere\s+(?:is|are|was|were)\s+\{(?:lamps|was|gap|rounds)\}/i);
    }
  });

  it('FEW_LAMPS_againstTheLiveCaption_marksTheSameTightSearch', () => {
    const ring = { x: 0, y: 0, radius: 1 };
    const closing = (to: number): NetClosing => ({
      id: 1,
      runId: 1,
      from: 20,
      to,
      ring: { from: ring, to: ring },
      dying: new Map(),
      over: false,
    });
    const classic = getTheme('classic');

    expect(netLine(closing(FEW_LAMPS), new Set(), classic)).toMatchObject({
      mood: 'tight',
      title: `Only ${FEW_LAMPS} places left to hide`,
    });
    expect(netLine(closing(FEW_LAMPS + 1), new Set(), classic).mood).toBe('closing');
  });

  it('REVIEW_andCHART_everyLabel_isFilledInAndTheControlsDiffer', () => {
    for (const label of [...Object.values(REVIEW), ...Object.values(CHART)]) {
      expect(label).toMatch(/^\S(?:.*\S)?$/);
      expect(label).not.toMatch(UNFILLED);
    }
    const controls = [REVIEW.open, REVIEW.back, REVIEW.previous, REVIEW.next, REVIEW.play, REVIEW.pause];
    expect(new Set(controls).size).toBe(controls.length);
  });
});

describe('momentKey', () => {
  it('momentKey_everySampleMoment_namesItsOwnEntry', () => {
    expect(MOMENT_KEYS.map((key) => momentKey(MOMENTS[key]))).toEqual(MOMENT_KEYS);
  });

  it('momentKey_aMissedArrest_turnsOnWhetherOnlyAFewLampsWereLit', () => {
    const missed = MOMENTS['missed-few'];
    expect(momentKey({ ...missed, lamps: 1 })).toBe('missed-few');
    expect(momentKey({ ...missed, lamps: FEW_LAMPS })).toBe('missed-few');
    expect(momentKey({ ...missed, lamps: FEW_LAMPS + 1 })).toBe('missed-many');
  });

  it('momentKey_aSearchBlownOpen_turnsOnTheTicketThatDidIt', () => {
    const blownOpenBy = (by: Extract<Moment, { kind: 'blown-open' }>['by']) =>
      momentKey({ ...SCENE, lamps: 25, kind: 'blown-open', by, was: 4 });

    expect([blownOpenBy('taxi'), blownOpenBy('bus'), blownOpenBy('underground')]).toEqual([
      'blown-ride',
      'blown-ride',
      'blown-ride',
    ]);
    expect(blownOpenBy('secret')).toBe('blown-secret');
    expect(blownOpenBy('double')).toBe('blown-double');
    expect(blownOpenBy('river')).toBe('blown-river');
  });

  it('momentKey_theTightestNet_turnsOnWhetherItHeldAndThenOnWhetherNoneWasTighter', () => {
    const net = (held: boolean, tightest: boolean) => momentKey({ ...SCENE, kind: 'tightest-net', held, tightest });

    expect([net(true, true), net(true, false)]).toEqual(['net-held', 'net-held']);
    expect(net(false, true)).toBe('net-best');
    expect(net(false, false)).toBe('net-slipped');
  });

  it('momentKey_theClosestCall_turnsOnWhetherItsRoundWasTheFirstHalfOfADouble', () => {
    const call = (passing: boolean) =>
      momentKey({ ...SCENE, kind: 'closest-call', detective: 'detective1', gap: 1, passing });

    expect(call(false)).toBe('closest-call');
    expect(call(true)).toBe('closest-passing');
  });
});

describe('writeMoments', () => {
  it.each(THEME_NAMES)('writeMoments_everyLineOfEveryEntryIn_%s_fillsEverySlot', (theme) => {
    for (const key of MOMENT_KEYS) {
      const notes = sayEveryLine(key, MOMENTS[key], castOf(SQUAD, theme));
      expect(new Set(notes.map(({ text }) => text)).size, key).toBe(MOMENT_COPY[key].lines.length);
      for (const { title, text } of notes) {
        expect(title, key).not.toMatch(UNFILLED);
        expect(text, key).not.toMatch(UNFILLED);
        expect(text, key).not.toMatch(UNCAPPED);
      }
    }
  });

  it.each(MOMENT_KEYS)('writeMoments_everyLineOf_%s_saysWhatTheMomentHolds', (key) => {
    const entry = MOMENT_COPY[key];
    for (const { title, text } of sayEveryLine(key, MOMENTS[key], castOf())) {
      const said = { ...read(title, [entry.title]).words, ...read(text, entry.lines).words };
      expect(said, text).toEqual(only(SAID[key], Object.keys(said)));
      expect(Object.keys(said).filter((slot) => !(slot in SAID[key]))).toEqual([]);
    }
  });

  it.each([1, 14])('writeMoments_withACountOf_%i_countsInWordsThatAgree', (count) => {
    for (const key of MOMENT_KEYS) {
      const moment = counting(key, count);
      const counts = countsIn(moment);
      expect(momentKey(moment)).toBe(key);
      for (const { title, text } of sayEveryLine(key, moment, castOf())) {
        for (const wrong of MISCOUNTED) expect(`${title}. ${text}`).not.toMatch(wrong);
        const said = read(text, MOMENT_COPY[key].lines).words;
        expect(said, text).toMatchObject(only(counts, Object.keys(said)));
      }
    }
  });

  it('writeMoments_aMissedArrestUnderAFewLamps_saysWhoWasOneTicketAwayAndWhereTheyWentInstead', () => {
    const texts = sayEveryLine('missed-few', MOMENTS['missed-few'], castOf()).map(({ text }) => text);

    expect(texts).toContain(
      'Round 9, with Bram to move: 3 lamps lit, and Mr. X on Pickpocket Lane #84, one Taxi ticket away. Bram went to Brolly Graveyard #150.'
    );
  });

  it('writeMoments_aSearchBlownOpenByADouble_namesBothRoundsOfTheTurnAndNeitherAlone', () => {
    const texts = sayEveryLine('blown-double', { ...MOMENTS['blown-double'], round: 7 }, castOf()).map(
      ({ text }) => text
    );

    expect(texts).toContain(
      'Two moves, one turn. The squad had 4 lamps lit going into rounds 6 and 7, and 25 lamps by the time it could reply.'
    );
    for (const text of texts) {
      expect(text).toContain('rounds 6 and 7');
      expect(text).not.toMatch(/\bround \d/);
    }
  });

  it('writeMoments_anUnnamedSeatAGapOfTwoAndATwoFigureRound_neverPrintTwoNumeralsSideBySide', () => {
    const unnamed = SQUAD.map((player) => ({ ...player, username: undefined }));

    expect(castName('detective2', unnamed, getTheme('classic'))).toBe('Detective 2');
    for (const key of MOMENT_KEYS) {
      const moment = withTwos(key);
      expect(momentKey(moment)).toBe(key);
      for (const { title, text } of sayEveryLine(key, moment, castOf(unnamed))) {
        expect(`${title}. ${text}`, key).not.toMatch(SIDE_BY_SIDE);
      }
    }
    expect(sayEveryLine('closest-call', withTwos('closest-call'), castOf(unnamed)).map(({ text }) => text)).toContain(
      'At the end of round 16 Detective 2 was 2 stops from Mr. X, who was on Pickpocket Lane #84. No detective ended a round nearer without making an arrest.'
    );
  });

  it('writeMoments_humanAiUnnamedAndEmptySeats_nameThePlayerOrElseThePart', () => {
    const seat = { position: 1, taxiTickets: 1, busTickets: 1, undergroundTickets: 1 };
    const players: Player[] = [
      { ...seat, id: 1, role: 'culprit', username: 'Sam' },
      { ...seat, id: 2, role: 'detective1', username: ' Ada ' },
      { ...seat, id: 3, role: 'detective2', username: 'AI_detective2' },
      { ...seat, id: 4, role: 'detective3', username: 'Robo', isAI: true },
      { ...seat, id: 5, role: 'detective4' },
    ];
    const arrestBy = (detective: RoleType, theme: ThemeName) =>
      sayEveryLine('caught', { ...SCENE, kind: 'caught', detective }, castOf(players, theme)).map(
        ({ text }) => read(text, MOMENT_COPY.caught.lines, theme).words.detective
      );
    const everyLineSays = (name: string) => MOMENT_COPY.caught.lines.map(() => name);

    expect(arrestBy('detective1', 'classic')).toEqual(everyLineSays('Ada'));
    expect(arrestBy('detective2', 'classic')).toEqual(everyLineSays('Detective 2'));
    expect(arrestBy('detective3', 'classic')).toEqual(everyLineSays('Detective 3'));
    expect(arrestBy('detective4', 'classic')).toEqual(everyLineSays('Detective 4'));
    expect(arrestBy('detective5', 'classic')).toEqual(everyLineSays('Detective 5'));
    expect(arrestBy('detective1', 'harry-potter')).toEqual(everyLineSays('Ada'));
    expect(arrestBy('detective2', 'harry-potter')).toEqual(everyLineSays('Hermione'));
    expect(arrestBy('detective5', 'barbie')).toEqual(everyLineSays('Odette'));
  });

  it('writeMoments_aHumanFugitive_isStillCalledByThePart', () => {
    const players: Player[] = SQUAD.map((player) =>
      player.role === 'culprit' ? { ...player, username: 'Sam' } : player
    );
    const texts = MOMENT_KEYS.flatMap((key) => sayEveryLine(key, MOMENTS[key], castOf(players))).map(
      ({ text }) => text
    );

    expect(texts.filter((text) => text.includes('Sam'))).toEqual([]);
    expect(texts.filter((text) => text.includes('Mr. X')).length).toBeGreaterThan(MOMENT_KEYS.length);
  });

  it('writeMoments_aCorner_namesTheWholeWallInTheOrderGiven', () => {
    const wallOf = (...wall: RoleType[]) =>
      sayEveryLine('cornered', { ...SCENE, kind: 'cornered', wall }, castOf()).map(
        ({ text }) => read(text, MOMENT_COPY.cornered.lines).words.detective
      );
    const everyLineSays = (names: string) => MOMENT_COPY.cornered.lines.map(() => names);

    expect(wallOf('detective4', 'detective2', 'detective5')).toEqual(everyLineSays('Dev, Bram and Edie'));
    expect(wallOf('detective5', 'detective1')).toEqual(everyLineSays('Edie and Ada'));
    expect(wallOf('detective3')).toEqual(everyLineSays('Cleo'));
  });

  it('writeMoments_noTicketForEitherOfTwoLines_namesBothAsAChoice', () => {
    const needing = (theme: ThemeName) =>
      sayEveryLine(
        'no-ticket',
        { ...SCENE, kind: 'no-ticket', detective: 'detective3', needed: ['bus', 'underground'] },
        castOf(SQUAD, theme)
      ).map(({ text }) => read(text, MOMENT_COPY['no-ticket'].lines, theme).words.ticket);
    const everyLineSays = (tickets: string) => MOMENT_COPY['no-ticket'].lines.map(() => tickets);

    expect(needing('classic')).toEqual(everyLineSays('Bus or Underground'));
    expect(needing('harry-potter')).toEqual(everyLineSays('Knight Bus or Floo Network'));
  });

  it.each([
    ['classic', 'Mr. X', 'Away by River', 'Taxi', 'on Pickpocket Lane #84'],
    ['harry-potter', 'Bellatrix', 'Away by Portkey', 'Apparition', 'at Potion Court #84'],
    ['barbie', 'Dazzle', 'Away by Pink Yacht', 'Pink Convertible', 'at Disco Place #84'],
  ] as const)('writeMoments_in_%s_usesItsOwnFugitiveTicketsAndStreets', (theme, fugitive, title, taxi, where) => {
    const cast = castOf(SQUAD, theme);
    const river = sayEveryLine('blown-river', MOMENTS['blown-river'], cast);
    const missed = sayEveryLine('missed-few', MOMENTS['missed-few'], cast);

    expect(river.map((note) => note.title)).toEqual(river.map(() => title));
    expect(missed.map(({ text }) => read(text, MOMENT_COPY['missed-few'].lines, theme).words.ticket)).toEqual(
      missed.map(() => taxi)
    );
    expect(missed.filter(({ text }) => text.includes(`${fugitive} ${where}`)).length).toBeGreaterThan(0);
  });

  it('writeMoments_theSameChannel_writesTheSameWordsEveryTime', () => {
    const moments = MOMENT_KEYS.map((key) => MOMENTS[key]);
    const first = writeMoments(moments, castOf(SQUAD, 'classic', 'KEEP-42'));
    writeMoments(moments, castOf(SQUAD, 'barbie', 'OTHER-7'));

    expect(writeMoments(moments, castOf(SQUAD, 'classic', 'KEEP-42'))).toEqual(first);
  });

  it('writeMoments_aMomentAlone_readsTheSameAsAmongTheOthersInAnyOrder', () => {
    const moments = MOMENT_KEYS.map((key) => MOMENTS[key]);
    const together = writeMoments(moments, castOf());

    expect(moments.map((moment) => writeMoments([moment], castOf())[0])).toEqual(together);
    expect(writeMoments([...moments].reverse(), castOf()).reverse()).toEqual(together);
  });

  it('writeMoments_acrossChannels_startsEveryEntryOnEachOfItsLines', () => {
    for (const key of MOMENT_KEYS) {
      const texts = CHANNELS.map((channel) => writeMoments([MOMENTS[key]], castOf(SQUAD, 'classic', channel))[0].text);
      expect(new Set(texts).size, key).toBe(MOMENT_COPY[key].lines.length);
    }
  });
});

describe('writeCredits', () => {
  it.each(THEME_NAMES)('writeCredits_everyLineOfEveryEntryIn_%s_fillsEverySlot', (theme) => {
    for (const kind of CREDIT_KINDS) {
      const notes = noteEveryLine(CREDITS[kind], castOf(SQUAD, theme));
      expect(new Set(notes.map(({ text }) => text)).size, kind).toBe(CREDIT_COPY[kind].lines.length);
      for (const { title, text, name, character } of notes) {
        for (const written of [title, text, name, character]) expect(written, kind).not.toMatch(UNFILLED);
        expect(text, kind).not.toMatch(UNCAPPED);
      }
    }
  });

  it.each(CREDIT_KINDS)('writeCredits_everyLineOf_%s_saysWhatTheCreditHolds', (kind) => {
    const entry = CREDIT_COPY[kind];
    const noted = { fugitive: 'Mr. X', ...NOTED[kind] };
    for (const { title, text } of noteEveryLine(CREDITS[kind], castOf())) {
      const said = read(text, entry.lines).words;
      expect(title).toBe(entry.title);
      expect(said, text).toEqual(only(noted, Object.keys(said)));
      expect(Object.keys(said).filter((slot) => !(slot in noted))).toEqual([]);
    }
  });

  it.each([1, 2, 14])('writeCredits_withACountOf_%i_countsInWordsThatAgree', (count) => {
    for (const kind of CREDIT_KINDS) {
      const credit = tallying(kind, count);
      const tallies = talliesIn(credit);
      for (const { text } of noteEveryLine(credit, castOf())) {
        for (const wrong of MISCOUNTED) expect(text).not.toMatch(wrong);
        const said = read(text, CREDIT_COPY[kind].lines).words;
        expect(said, text).toMatchObject(only(tallies, Object.keys(said)));
      }
    }
  });

  it('writeCredits_aSingleLampSlippedOnceTwiceOrMore_saysHowOften', () => {
    const slipped = (times: number) =>
      noteEveryLine({ kind: 'pinned', role: 'culprit', times }, castOf()).map(({ text }) => text);

    expect(slipped(1)).toContain('Slipped a one-lamp net once.');
    expect(slipped(2)).toContain('Slipped a one-lamp net twice.');
    expect(slipped(14)).toContain('Slipped a one-lamp net 14 times.');
  });

  it('writeCredits_aCreditUnderItsPlayersName_carriesTheNameAndThePart', () => {
    const players: Player[] = SQUAD.map((player) => {
      if (player.role === 'culprit') return { ...player, username: 'Sam' };
      return player.role === 'detective2' ? { ...player, username: 'AI_detective2', isAI: true } : player;
    });
    const credits: Credit[] = [CREDITS['next-door'], CREDITS.heels, CREDITS.nearest];

    expect(
      writeCredits(credits, castOf(players, 'harry-potter')).map(({ role, name, character }) => [role, name, character])
    ).toEqual([
      ['culprit', 'Sam', 'Bellatrix'],
      ['detective1', 'Ada', 'Harry'],
      ['detective2', 'Hermione', 'Hermione'],
    ]);
  });

  it('writeCredits_aHumanFugitive_isStillCalledByThePartInsideEveryLine', () => {
    const players: Player[] = SQUAD.map((player) =>
      player.role === 'culprit' ? { ...player, username: 'Sam' } : player
    );
    const texts = CREDIT_KINDS.flatMap((kind) => noteEveryLine(CREDITS[kind], castOf(players))).map(({ text }) => text);

    expect(texts.filter((text) => text.includes('Sam'))).toEqual([]);
    expect(texts.filter((text) => text.includes('Mr. X')).length).toBeGreaterThan(0);
  });

  it.each(['door', 'lamps-dark', 'lead', 'heels', 'best-approach', 'far-side'] as const)(
    'writeCredits_theWholeSquadOn_%s_saysFiveDifferentSentences',
    (kind) => {
      const credits = DETECTIVES.map((role) => sharedBy(kind, role));

      expect(CREDIT_COPY[kind].lines).toHaveLength(5);
      for (const channel of CHANNELS) {
        const said = writeCredits(credits, castOf(SQUAD, 'classic', channel)).map(
          ({ text }) => read(text, CREDIT_COPY[kind].lines).line
        );
        expect(new Set(said).size, channel).toBe(5);
      }
    }
  );

  it('writeCredits_moreCreditsThanTheirEntryHasLines_usesEveryLineBeforeAnyIsSaidAgain', () => {
    const { lines } = CREDIT_COPY.nearest;
    const credits = DETECTIVES.map((role) => sharedBy('nearest', role));
    const said = writeCredits(credits, castOf()).map(({ text }) => read(text, lines).line);

    expect(lines).toHaveLength(3);
    expect(new Set(said.slice(0, 3)).size).toBe(3);
    expect(new Set(said).size).toBe(3);
  });

  it('writeCredits_mostLampsOutBesideLampsOut_saysTwoDifferentSentencesEachAsItWouldReadAlone', () => {
    const out: Credit = { kind: 'lamps-out', role: 'detective1', lamps: 7 };
    const dark: Credit = { kind: 'lamps-dark', role: 'detective2', lamps: 7 };
    const alone = (credit: Credit, channel: string) =>
      writeCredits([credit], castOf(SQUAD, 'classic', channel))[0].text;

    for (const channel of CHANNELS) {
      const [first, second] = writeCredits([out, dark], castOf(SQUAD, 'classic', channel));
      expect([first.text, second.text], channel).toEqual([alone(out, channel), alone(dark, channel)]);
      expect(second.text, channel).not.toBe(first.text);
    }
  });

  it('writeCredits_aTwoFigureRoundAndACountOfTwo_neverPrintTwoNumeralsSideBySide', () => {
    for (const kind of CREDIT_KINDS) {
      const tally = tallying(kind, 2);
      const credit = 'round' in tally ? { ...tally, round: 16 } : tally;
      for (const { title, text } of noteEveryLine(credit, castOf())) {
        expect(`${title}. ${text}`, kind).not.toMatch(SIDE_BY_SIDE);
      }
    }
  });

  it('writeCredits_theSameChannel_writesTheSameWordsEveryTime', () => {
    const credits = CREDIT_KINDS.map((kind) => CREDITS[kind]);
    const first = writeCredits(credits, castOf(SQUAD, 'classic', 'KEEP-42'));
    writeCredits(credits, castOf(SQUAD, 'barbie', 'OTHER-7'));

    expect(writeCredits(credits, castOf(SQUAD, 'classic', 'KEEP-42'))).toEqual(first);
  });

  it('writeCredits_acrossChannels_startsEveryEntryOnEachOfItsLines', () => {
    for (const kind of CREDIT_KINDS) {
      const texts = CHANNELS.map((channel) => writeCredits([CREDITS[kind]], castOf(SQUAD, 'classic', channel))[0].text);
      expect(new Set(texts).size, kind).toBe(CREDIT_COPY[kind].lines.length);
    }
  });
});

describe('writeHeader', () => {
  it.each([
    ['escaped', 'Still at large'],
    ['stranded', 'Still at large'],
    ['caught', 'Case closed'],
    ['cornered', 'Case closed'],
  ] as const)('writeHeader_aChaseThatEnded_%s_saysOnTheKicker %s', (ending, verdict) => {
    expect(writeHeader(ending, getTheme('classic')).kicker).toBe(`Scotland Yard · ${verdict}`);
    for (const theme of THEME_NAMES) {
      expect(writeHeader(ending, getTheme(theme)).kicker).toBe(`${issuerFor(theme)} · ${verdict}`);
    }
  });

  it.each([
    ['classic', 'Mr. X'],
    ['harry-potter', 'Bellatrix'],
    ['barbie', 'Dazzle'],
  ] as const)('writeHeader_in_%s_namesItsOwnFugitive', (theme, fugitive) => {
    expect(writeHeader('escaped', getTheme(theme))).toMatchObject({
      heading: REVIEW.name,
      standfirst: `Where ${fugitive} really was, against what the squad believed.`,
      truth: `Where ${fugitive} really was`,
      belief: `Lamps: where ${fugitive} could have been`,
    });
  });
});

describe('describeTimeline', () => {
  it('describeTimeline_sightingsAndOneTurningPoint_listsTheirRounds', () => {
    expect(describeTimeline(14, [3, 8, 13], [9])).toBe(
      'A chase of 14 rounds. Sightings in rounds 3, 8 and 13. Turning point in round 9.'
    );
  });

  it('describeTimeline_nothingToMark_saysOnlyHowLongTheChaseWas', () => {
    expect(describeTimeline(2, [], [])).toBe('A chase of 2 rounds.');
    expect(describeTimeline(1, [], [])).toBe('A chase of one round.');
  });

  it('describeTimeline_turningPointsOutOfOrderOrSharingARound_listsEachRoundOnceInOrder', () => {
    expect(describeTimeline(24, [], [15, 5, 15, 11])).toBe(
      'A chase of 24 rounds. Turning points in rounds 5, 11 and 15.'
    );
    expect(describeTimeline(9, [2], [9, 2])).toBe(
      'A chase of 9 rounds. Sighting in round 2. Turning points in rounds 2 and 9.'
    );
  });
});

describe('describeNet', () => {
  const widest = { round: 2, lamps: 127 };

  it('describeNet_withAClosestCall_saysTheWidestTheTightestAndTheNearest', () => {
    const net = { sightingsAside: true, widest, tightest: { round: 9, lamps: 1 }, nearest: { round: 11, gap: 1 } };

    expect(describeNet(net)).toBe(
      'Lamps lit at the end of each round, sightings aside: most in round 2, with 127 lamps, and fewest in round 9, with one lamp. Short of an arrest, no round ended with a detective closer than one stop; round 11 ended that close.'
    );
  });

  it('describeNet_withoutAClosestCall_leavesTheNearestDetectiveOut', () => {
    const net = { sightingsAside: true, widest, tightest: { round: 9, lamps: 2 }, nearest: null };

    expect(describeNet(net)).toBe(
      'Lamps lit at the end of each round, sightings aside: most in round 2, with 127 lamps, and fewest in round 9, with 2 lamps.'
    );
  });

  it('describeNet_figuresTakenFromEveryRound_setsNoSightingsAside', () => {
    const net = { sightingsAside: false, widest, tightest: { round: 9, lamps: 2 }, nearest: null };

    expect(describeNet(net)).toBe(
      'Lamps lit at the end of each round: most in round 2, with 127 lamps, and fewest in round 9, with 2 lamps.'
    );
  });

  it('describeNet_theMostAndTheFewestInTheSameRound_saysItsLampsOnce', () => {
    const only = { round: 1, lamps: 44 };

    expect(describeNet({ sightingsAside: true, widest: only, tightest: only, nearest: { round: 1, gap: 2 } })).toBe(
      'Lamps lit at the end of each round, sightings aside: 44 lamps in round 1. Short of an arrest, no round ended with a detective closer than 2 stops; round 1 ended that close.'
    );
    expect(describeNet({ sightingsAside: false, widest: only, tightest: only, nearest: null })).toBe(
      'Lamps lit at the end of each round: 44 lamps in round 1.'
    );
  });
});

describe('momentsOf', () => {
  it('momentsOf_theDemo_tellsTheFiveMomentsOfItsChase', () => {
    expect(momentsOf(THE_DEMO.review)).toEqual([
      {
        step: 46,
        round: 9,
        stop: 153,
        lamps: 3,
        kind: 'no-ticket',
        detective: 'detective2',
        needed: ['underground'],
      },
      { step: 62, round: 12, stop: 164, lamps: 65, kind: 'blown-open', by: 'taxi', was: 27 },
      {
        step: 106,
        round: 20,
        stop: 146,
        lamps: 2,
        kind: 'missed-arrest',
        detective: 'detective1',
        ticket: 'taxi',
        elsewhere: 121,
      },
      { step: 116, round: 21, stop: 147, lamps: 1, kind: 'tightest-net', held: false, tightest: true },
      { step: 126, round: 24, stop: 164, lamps: 1, kind: 'escaped', detective: 'detective2', gap: 2 },
    ]);
  });

  it.each(EVERY_GAME)('momentsOf_%s_keepsEveryTurningPointInOrderAtTheStopWhereTheFugitiveWas', (_name, { review }) => {
    const moments = momentsOf(review);

    expect(moments.map(({ step }) => step)).toEqual(review.turningPoints.map(({ step }) => step));
    expect(moments.map(({ stop }) => stop)).toEqual(moments.map(({ step }) => review.steps[step].hideout));
    expect(moments.map(({ round }) => round)).toEqual(moments.map(({ step }) => review.steps[step].round));
  });

  it.each(EVERY_GAME)('momentsOf_%s_endsOnHowTheChaseEnded', (_name, { review, players }) => {
    const hideout = players.find(({ role }) => role === 'culprit')?.position;
    const ending = last(momentsOf(review));

    expect(ending).toMatchObject({
      kind: review.ending,
      step: review.steps.length - 1,
      round: review.rounds.length,
      stop: hideout,
    });
    if (ending.kind === 'caught') {
      expect(players.find(({ role }) => role === ending.detective)?.position).toBe(hideout);
    }
  });

  it('momentsOf_theEndings_nameTheCaptorTheWallOrTheNearestDetective', () => {
    expect(last(momentsOf(A_LATE_ARREST.review))).toMatchObject({ kind: 'caught', detective: 'detective5' });
    expect(last(momentsOf(A_QUICK_ARREST.review))).toMatchObject({ kind: 'caught', detective: 'detective3' });
    expect(last(momentsOf(A_QUICK_CORNER.review))).toMatchObject({
      kind: 'cornered',
      wall: ['detective5', 'detective3', 'detective2'],
    });
    expect(last(momentsOf(A_QUICK_ESCAPE.review))).toMatchObject({ kind: 'escaped', detective: 'detective2', gap: 2 });
    expect(last(momentsOf(A_STRANDED_SQUAD.review))).toEqual({
      kind: 'stranded',
      step: 120,
      round: 23,
      stop: 63,
      lamps: 15,
    });
  });

  it.each(EVERY_GAME)('momentsOf_%s_countsTheLampsAsTheyStoodWhenItHappened', (_name, { review }) => {
    for (const { kind, step, round, lamps } of momentsOf(review)) {
      const { first, last: end, lit } = review.rounds[round - 1];
      if (kind === 'missed-arrest' || kind === 'no-ticket' || kind === 'caught') {
        expect(review.steps[step].mover, kind).not.toBe('culprit');
        expect(lamps, kind).toBe(review.steps[step - 1].lit.size);
      } else if (kind === 'blown-open' || kind === 'widest-search') {
        expect([step, lamps], kind).toEqual([first, review.steps[first].lit.size]);
      } else {
        expect([step, lamps], kind).toEqual([end, lit]);
      }
    }
  });

  it('momentsOf_theWidestSearch_isCountedOnTheFugitivesOwnStepBeforeTheSquadReplied', () => {
    const { review, players } = A_FOUR_ROUND_ARREST;
    const widest = momentOf(review, 'widest-search');

    expect(widest).toEqual({ kind: 'widest-search', step: 7, round: 2, stop: 168, lamps: 136 });
    expect(review.steps[widest.step]).toMatchObject({ mover: 'culprit', round: 2 });
    expect(review.rounds[1]).toMatchObject({ round: 2, first: 7, lit: 131 });
    for (const channel of CHANNELS) {
      const [point] = writeReviewCopy(review, castOf(players, 'classic', channel)).points;
      expect(read(point.text, MOMENT_COPY['widest-search'].lines).words.lamps).toBe('136 lamps');
      expect(point.text).toMatch(TAKEN_WHEN);
    }
  });

  it.each(having('closest-call'))(
    'momentsOf_theClosestCallIn_%s_isPassingOnlyWhenNoDetectiveHadATurnInItsRound',
    (_name, { review }) => {
      const call = momentOf(review, 'closest-call');
      const { first, last: end, double } = review.rounds[call.round - 1];

      expect(call.step).toBe(end);
      expect(call.passing).toBe(double === 'first');
      expect(call.passing).toBe(first === end);
    }
  );

  it('momentsOf_aClosestCallInTheFirstHalfOfADouble_isMarkedAsPassing', () => {
    const { review } = A_QUICK_CORNER;

    expect(momentOf(review, 'closest-call')).toEqual({
      kind: 'closest-call',
      step: 19,
      round: 4,
      stop: 157,
      lamps: 1,
      detective: 'detective3',
      gap: 1,
      passing: true,
    });
    expect(review.steps.filter(({ round, mover }) => round === 4 && mover !== 'culprit')).toEqual([]);
    expect(momentOf(A_QUICK_ARREST.review, 'closest-call')).toMatchObject({ round: 8, passing: false });
  });

  it.each(having('blown-open'))(
    'momentsOf_aSearchBlownOpenIn_%s_countsFromBeforeTheTurnToAfterIt',
    (_name, { review }) => {
      const blown = momentOf(review, 'blown-open');
      const { mover, double } = review.steps[blown.step];
      const turn = double === 'second' ? 2 : 1;

      expect(mover).toBe('culprit');
      expect(double).not.toBe('first');
      expect(blown.by === 'double').toBe(double === 'second');
      expect(blown.was).toBe(review.steps[blown.step - turn].lit.size);
      expect(blown.lamps).toBe(review.steps[blown.step].lit.size);
      expect(blown.lamps).toBeGreaterThan(Math.max(blown.was, FEW_LAMPS));
    }
  );

  it('momentsOf_aSearchBlownOpen_saysWhichTicketDidIt', () => {
    expect(momentOf(THE_DEMO.review, 'blown-open').by).toBe('taxi');
    expect(momentOf(A_QUICK_ARREST.review, 'blown-open').by).toBe('secret');
    expect(momentOf(A_LATE_ARREST.review, 'blown-open')).toMatchObject({ by: 'river', round: 7, stop: 115 });
  });

  it('momentsOf_aSearchBlownOpenByADouble_datesAndPlacesItWhereTheSecondMoveEnded', () => {
    const { review, players } = THE_DEMO;
    const second = review.steps.findIndex(({ double }) => double === 'second');
    const { round, hideout } = review.steps[second];
    const widened: TurningPoint = {
      kind: 'blown-open',
      step: second,
      round,
      who: 'culprit',
      score: 0.9,
      from: 4,
      to: 30,
    };
    const doubled: CaseReview = { ...review, turningPoints: [widened, pointOf(review, 'ending')] };

    expect(review.steps[second - 1]).toMatchObject({ mover: 'culprit', double: 'first', round: round - 1 });
    expect(momentsOf(doubled)[0]).toEqual({
      kind: 'blown-open',
      by: 'double',
      step: second,
      round,
      stop: hideout,
      was: 4,
      lamps: 30,
    });
    for (const channel of CHANNELS) {
      const { points, hook, timeline } = writeReviewCopy(doubled, castOf(players, 'classic', channel));
      expect(points[0]).toMatchObject({ kind: 'blown-open', step: second, title: 'Twice in one turn' });
      expect(read(points[0].text, MOMENT_COPY['blown-double'].lines).words).toMatchObject({
        span: `rounds ${round - 1} and ${round}`,
      });
      expect(hook).toBe(`Round ${round}: twice in one turn`);
      expect(timeline).toContain(`Turning points in rounds ${round} and 24.`);
    }
  });

  it.each([
    [
      A_DOUBLE_THAT_WIDENED.name,
      A_DOUBLE_THAT_WIDENED,
      { step: 32, round: 7, stop: 83, was: 6, lamps: 49 },
      '6, 7, 9 and 10',
    ],
    [
      A_DOUBLE_BEFORE_A_CORNER.name,
      A_DOUBLE_BEFORE_A_CORNER,
      { step: 26, round: 6, stop: 131, was: 4, lamps: 21 },
      '5, 6, 14 and 18',
    ],
  ] as const)(
    'momentsOf_aSearchBlownOpenByTheDoubleIn_%s_sitsOnTheRoundOfItsSecondMoveEverywhereItIsNamed',
    (_name, { review, players }, scene, marked) => {
      const { step, round } = scene;

      expect(momentOf(review, 'blown-open')).toEqual({ ...scene, kind: 'blown-open', by: 'double' });
      expect(review.steps[step]).toMatchObject({ mover: 'culprit', double: 'second', round });
      expect(review.steps[step - 1]).toMatchObject({ mover: 'culprit', double: 'first', round: round - 1 });
      for (const channel of CHANNELS) {
        const { points, timeline } = writeReviewCopy(review, castOf(players, 'classic', channel));
        const point = points.find(({ kind }) => kind === 'blown-open');
        expect(point).toMatchObject({ step, title: 'Twice in one turn' });
        expect(read(point?.text ?? '', MOMENT_COPY['blown-double'].lines).words.span).toBe(
          `rounds ${round - 1} and ${round}`
        );
        expect(point?.text).not.toMatch(/\bround \d/);
        expect(timeline).toContain(`Turning points in rounds ${marked}.`);
      }

      const opening = writeReviewCopy(without(review, 'tightest-net', 'closest-call'), castOf(players));
      expect(opening.points[opening.opening]).toMatchObject({ kind: 'blown-open', step });
      expect(opening.hook).toBe(`Round ${round}: twice in one turn`);
    }
  );

  it('momentsOf_aDetectiveWhoNeededOnlyTheRiver_isNoTurningPoint', () => {
    const { review, players } = THE_DEMO;
    const stuck = pointOf(review, 'out-of-reach');
    const needing = (...needed: MoveType[]) => swapping(review, stuck, { ...stuck, needed });
    const kinds = (told: CaseReview) => momentsOf(told).map(({ kind }) => kind);

    expect(kinds(review)).toEqual(['no-ticket', 'blown-open', 'missed-arrest', 'tightest-net', 'escaped']);
    expect(kinds(needing('river'))).toEqual(['blown-open', 'missed-arrest', 'tightest-net', 'escaped']);
    expect(momentOf(needing('river', 'underground'), 'no-ticket').needed).toEqual(['underground']);
    expect(momentOf(needing('bus', 'river', 'underground'), 'no-ticket').needed).toEqual(['bus', 'underground']);

    const copy = writeReviewCopy(needing('river'), castOf(players));
    expect(copy.points.map(({ kind }) => kind)).toEqual(['blown-open', 'missed-arrest', 'tightest-net', 'escaped']);
    expect(copy.points[copy.opening].kind).toBe('missed-arrest');
    expect(copy.timeline).toContain('Turning points in rounds 12, 20, 21 and 24.');
    for (const written of everyString(copy)) expect(written).not.toMatch(UNFILLED);
  });

  it('momentsOf_aPointWithNobodyToName_isLeftOutAndNotHalfWritten', () => {
    const { review, players } = A_QUICK_ARREST;
    const call = pointOf(review, 'closest-call');
    const nobody = swapping({ ...review, captor: null }, call, { ...call, who: null });

    expect(momentsOf(nobody).map(({ kind }) => kind)).toEqual(['blown-open']);
    const copy = writeReviewCopy(nobody, castOf(players));
    expect(copy.points).toHaveLength(1);
    for (const written of everyString(copy)) expect(written).not.toMatch(UNFILLED);
  });

  it('momentsOf_aMissedArrestOrAMissingTicketWithNobodyToName_isLeftOutAndNotHalfWritten', () => {
    const { review, players } = THE_DEMO;
    const anonymous: CaseReview = {
      ...review,
      turningPoints: review.turningPoints.map((point) => ({ ...point, who: null })),
    };

    expect(momentsOf(review).map(({ kind }) => kind)).toEqual([
      'no-ticket',
      'blown-open',
      'missed-arrest',
      'tightest-net',
      'escaped',
    ]);
    expect(momentsOf(anonymous).map(({ kind }) => kind)).toEqual(['blown-open', 'tightest-net', 'escaped']);
    for (const written of everyString(writeReviewCopy(anonymous, castOf(players)))) {
      expect(written).not.toMatch(UNFILLED);
    }
  });

  it('momentsOf_anEndingWithNoWallOrNoNearestDetective_isLeftOutAndNotHalfWritten', () => {
    const walled = A_QUICK_CORNER.review;
    const { review, players } = A_QUICK_ESCAPE;
    const final = review.steps.length - 1;
    const nobodyNear: CaseReview = {
      ...review,
      steps: review.steps.map((step, at) => (at === final ? { ...step, hunter: null, gap: null } : step)),
    };
    const kinds = (told: CaseReview) => momentsOf(told).map(({ kind }) => kind);

    expect(kinds(walled)).toContain('cornered');
    expect(kinds({ ...walled, wall: [] })).toEqual(kinds(walled).slice(0, -1));
    expect(kinds(review)).toContain('escaped');
    expect(kinds(nobodyNear)).toEqual(kinds(review).slice(0, -1));

    const copy = writeReviewCopy(nobodyNear, castOf(players));
    expect(last(copy.rounds).text).not.toContain('Nearest detective');
    for (const written of everyString(copy)) expect(written).not.toMatch(UNFILLED);
  });

  it.each(byName(THE_DEMO, A_LATE_ARREST, A_STRANDED_SQUAD, A_QUICK_ESCAPE))(
    'momentsOf_aMissedArrestIn_%s_namesATicketThatReallyLedThereAndWhereTheDetectiveWent',
    (_name, { review }) => {
      const missed = momentOf(review, 'missed-arrest');
      const { mover, from, to, missed: found } = review.steps[missed.step];

      expect(missed).toMatchObject({ detective: mover, elsewhere: to, ticket: found?.by, lamps: found?.lit });
      expect(GAME_GRAPH.get(from ?? 0)?.[missed.ticket]).toContain(missed.stop);
      expect(missed.elsewhere).not.toBe(missed.stop);
    }
  );

  it('momentsOf_aMissedArrest_usesTheTicketTheEngineReports', () => {
    const { review, players } = THE_DEMO;
    const missed = pointOf(review, 'missed-arrest');
    const byBus = swapping(review, missed, { ...missed, by: 'bus' });
    const text = (told: CaseReview, channel: string) =>
      writeReviewCopy(told, castOf(players, 'classic', channel)).points[2].text;
    const tickets = (told: CaseReview) =>
      CHANNELS.map((channel) => read(text(told, channel), MOMENT_COPY['missed-few'].lines).words.ticket);

    expect(momentOf(review, 'missed-arrest').ticket).toBe('taxi');
    expect(momentOf(byBus, 'missed-arrest').ticket).toBe('bus');
    expect(new Set(tickets(review))).toEqual(new Set(['Taxi']));
    expect(new Set(tickets(byBus))).toEqual(new Set(['Bus']));
  });

  it.each(byName(THE_DEMO, THE_GETAWAY, A_QUICK_ESCAPE))(
    'momentsOf_aDetectiveWithoutTheTicketIn_%s_namesALineThatReallyRanThere',
    (_name, { review }) => {
      const stuck = momentOf(review, 'no-ticket');
      const { mover, from } = review.steps[stuck.step];

      expect(stuck.detective).toBe(mover);
      expect(stuck.needed.length).toBeGreaterThan(0);
      for (const line of stuck.needed) expect(GAME_GRAPH.get(from ?? 0)?.[line]).toContain(stuck.stop);
    }
  );

  it('momentsOf_theTightestNet_heldOnlyWhenTheSquadWon', () => {
    expect(momentOf(A_LATE_ARREST.review, 'tightest-net')).toMatchObject({ round: 21, lamps: 1, held: true });
    for (const { review } of [THE_DEMO, THE_GETAWAY, A_STRANDED_SQUAD]) {
      expect(momentOf(review, 'tightest-net').held).toBe(false);
    }
    expect(momentOf({ ...A_LATE_ARREST.review, ending: 'escaped' }, 'tightest-net').held).toBe(false);
  });

  it('momentsOf_aNetThatLaterGrewPastAFewLamps_didNotHoldThoughTheSquadWon', () => {
    const { review } = A_LATE_ARREST;
    const ending = review.rounds.length;
    const heldWith = (lit: number) => momentOf(relit(review, ending, lit), 'tightest-net').held;

    expect(momentOf(review, 'tightest-net').round).toBeLessThan(ending);
    expect(heldWith(FEW_LAMPS)).toBe(true);
    expect(heldWith(FEW_LAMPS + 1)).toBe(false);
    expect(momentOf(A_QUICK_CORNER.review, 'tightest-net')).toMatchObject({ round: 3, held: false });
    expect(A_QUICK_CORNER.review.rounds.filter(({ round, lit }) => round > 3 && lit > FEW_LAMPS)).not.toEqual([]);
  });

  it('momentsOf_aNetThatWasItselfMoreThanAFewLamps_didNotHoldWhateverCameBeforeIt', () => {
    const { review } = A_LATE_ARREST;
    const net = momentOf(review, 'tightest-net').round;
    const heldWith = (when: number, lit: number) => momentOf(relit(review, when, lit), 'tightest-net').held;

    expect(heldWith(net, FEW_LAMPS)).toBe(true);
    expect(heldWith(net, FEW_LAMPS + 1)).toBe(false);
    expect(heldWith(net - 1, FEW_LAMPS + 1)).toBe(true);
  });

  it('momentsOf_aStepRelitInTheMiddleOfALaterRound_breaksANetWhoseRoundsAllEndedSmall', () => {
    const { review } = A_LATE_ARREST;
    const net = momentOf(review, 'tightest-net');
    const { first, last: end } = last(review.rounds);
    const heldWith = (at: number, lit: number) => momentOf(relitAt(review, at, lit), 'tightest-net').held;

    expect(first).toBeGreaterThan(net.step);
    expect(first).toBeLessThan(end);
    expect(heldWith(first, FEW_LAMPS)).toBe(true);
    expect(heldWith(first, FEW_LAMPS + 1)).toBe(false);
    expect(heldWith(net.step - 1, FEW_LAMPS + 1)).toBe(true);
  });

  it('momentsOf_aNetThatWidenedInTheMiddleOfALaterRound_didNotHoldThoughEveryRoundEndedSmall', () => {
    const { review, players } = A_NET_THAT_WIDENED;
    const net = momentOf(review, 'tightest-net');
    const later = review.steps.slice(net.step + 1).map(({ lit }) => lit.size);

    expect(review.ending).toBe('caught');
    expect(net).toMatchObject({ round: 5, lamps: 1, held: false, tightest: true });
    expect(review.rounds.filter(({ round, lit }) => round >= net.round && lit > FEW_LAMPS)).toEqual([]);
    expect(Math.max(...later)).toBe(8);
    for (const channel of CHANNELS) {
      const { points, opening } = writeReviewCopy(review, castOf(players, 'classic', channel));
      expect(points.map(({ title }) => title)).toEqual([
        'The closest call',
        'Through the net',
        'The lamps came back',
        'The arrest',
      ]);
      expect(points[opening].kind).toBe('closest-call');
    }
  });

  it('momentsOf_aNetWithFewerLampsInALaterRound_isNotCalledTheTightest', () => {
    const { review, players } = A_NET_BEATEN_LATER;
    const net = momentOf(review, 'tightest-net');

    expect(net).toMatchObject({ round: 4, lamps: 2, held: false, tightest: false });
    expect(last(review.rounds)).toMatchObject({ round: 14, sighting: false, lit: 1 });
    expect(momentKey(net)).toBe('net-slipped');
    for (const channel of CHANNELS) {
      const { points, timeline } = writeReviewCopy(review, castOf(players, 'classic', channel));
      expect(points[0]).toMatchObject({ kind: 'tightest-net', title: 'Through the net' });
      expect(read(points[0].text, MOMENT_COPY['net-slipped'].lines).words).toMatchObject({
        round: '4',
        lamps: '2 lamps',
      });
      expect(points[0].text).not.toMatch(RECORD);
      expect(timeline).toContain('fewest in round 14, with one lamp.');
    }
  });

  it.each(having('tightest-net'))(
    'momentsOf_theNetIn_%s_isTheTightestOnlyWhenNoRoundWithoutASightingEndedWithFewerLamps',
    (_name, { review, players }) => {
      const net = momentOf(review, 'tightest-net');
      const fewest = Math.min(...review.rounds.filter(({ sighting }) => !sighting).map(({ lit }) => lit));

      expect(net.tightest).toBe(net.lamps === fewest);
      for (const channel of CHANNELS) {
        const point = writeReviewCopy(review, castOf(players, 'classic', channel)).points.find(
          ({ kind }) => kind === 'tightest-net'
        );
        expect(RECORD.test(point?.text ?? ''), point?.text).toBe(net.tightest && !net.held);
      }
    }
  );
});

describe('creditsOf', () => {
  it('creditsOf_theDemo_findsOneThingWorthSayingAboutEachPlayer', () => {
    expect(creditsOf(THE_DEMO.review)).toEqual([
      { kind: 'next-door', role: 'culprit', rounds: 13 },
      { kind: 'lead', role: 'detective1', rounds: 8 },
      { kind: 'lamps-out', role: 'detective2', lamps: 13 },
      { kind: 'heels', role: 'detective3', rounds: 2 },
      { kind: 'best-approach', role: 'detective4', round: 23, gap: 1 },
      { kind: 'heels', role: 'detective5', rounds: 5 },
    ]);
  });

  it.each(EVERY_GAME)('creditsOf_%s_listsTheFugitiveFirstAndThenTheSquadInSeatOrder', (_name, { review }) => {
    expect(creditsOf(review).map(({ role }) => role)).toEqual(SEATS);
  });

  it.each(byName(A_LATE_ARREST, A_QUICK_ARREST))(
    'creditsOf_%s_creditsTheCaptorWithTheArrest',
    (_name, { review, players }) => {
      const hideout = players.find(({ role }) => role === 'culprit')?.position;
      const captor = players.find(({ role, position }) => role !== 'culprit' && position === hideout)?.role;

      expect(creditsOf(review).filter(({ kind }) => kind === 'arrest')).toEqual([
        { kind: 'arrest', role: captor, round: review.rounds.length, stop: hideout },
      ]);
    }
  );

  it('creditsOf_aCorner_creditsEveryoneInTheWallWithTheDoor', () => {
    const { review, players } = A_QUICK_CORNER;
    const stop = players.find(({ role }) => role === 'culprit')?.position;

    expect(creditsOf(review).filter(({ kind }) => kind === 'door')).toEqual([
      { kind: 'door', role: 'detective2', round: 9, stop },
      { kind: 'door', role: 'detective3', round: 9, stop },
      { kind: 'door', role: 'detective5', round: 9, stop },
    ]);
    expect([...review.wall].sort()).toEqual(['detective2', 'detective3', 'detective5']);
  });

  it.each(EVERY_GAME)(
    'creditsOf_%s_namesMostLampsOutOnlyForTheOneWhoRuledOutMoreThanAnyoneElse',
    (_name, { review }) => {
      const ruledOut = new Map(review.detectives.map(({ role, searched, blocked }) => [role, searched + blocked]));
      const credits = creditsOf(review);
      const most = credits.filter(({ kind }) => kind === 'lamps-out');

      expect(most.length).toBeLessThanOrEqual(1);
      for (const credit of credits) {
        if (credit.kind !== 'lamps-out' && credit.kind !== 'lamps-dark') continue;
        const others = [...ruledOut].filter(([role]) => role !== credit.role).map(([, lamps]) => lamps);
        expect(credit.lamps).toBe(ruledOut.get(credit.role));
        expect(credit.lamps).toBeGreaterThan(0);
        if (credit.kind === 'lamps-out') expect(Math.max(...others)).toBeLessThan(credit.lamps);
      }
    }
  );

  it('creditsOf_aDetectiveWhoOnlyStoodWhereLampsWouldHaveLit_isCreditedWithRulingThemOutAndNeverWithLooking', () => {
    const { review, players } = A_SQUAD_IN_THE_WAY;

    expect(review.detectives.find(({ role }) => role === 'detective2')).toMatchObject({ searched: 0, blocked: 3 });
    expect(creditFor(review, 'detective2')).toEqual({ kind: 'lamps-dark', role: 'detective2', lamps: 3 });
    for (const channel of CHANNELS) {
      const note = writeReviewCopy(review, castOf(players, 'classic', channel)).record[2];
      expect(note).toMatchObject({ role: 'detective2', title: 'Lamps out' });
      expect(read(note.text, CREDIT_COPY['lamps-dark'].lines).words.lamps).toBe('3 lamps');
      expect(note.text).not.toMatch(SEARCHED);
    }
  });

  it('creditsOf_theNearestDetectiveOfASquadThatNeverCameWithinThreeStops_leadsThePackAndIsNeverSaidToBeJustBehind', () => {
    const { review, players } = A_DISTANT_SQUAD;

    expect(review.detectives.find(({ role }) => role === 'detective3')).toMatchObject({
      nearest: 10,
      closest: { gap: 3 },
    });
    expect(creditFor(review, 'detective3')).toEqual({ kind: 'lead', role: 'detective3', rounds: 10 });
    for (const channel of CHANNELS) {
      const note = writeReviewCopy(review, castOf(players, 'classic', channel)).record[3];
      expect(note).toMatchObject({ role: 'detective3', title: 'Leading the pack' });
      expect(read(note.text, CREDIT_COPY.lead.lines).words.rounds).toBe('10 rounds');
      expect(`${note.title}. ${note.text}`).not.toMatch(/behind|never far|heels|next door|stops?\b/i);
    }
  });

  it('creditsOf_aTieForMostLampsOut_givesNobodyTheTitle', () => {
    const { review } = THE_DEMO;
    const tied: CaseReview = {
      ...review,
      detectives: review.detectives.map((tally) => (tally.role === 'detective1' ? { ...tally, searched: 7 } : tally)),
    };

    expect(creditFor(review, 'detective2')).toEqual({ kind: 'lamps-out', role: 'detective2', lamps: 13 });
    expect(creditFor(tied, 'detective2')).toEqual({ kind: 'lamps-dark', role: 'detective2', lamps: 13 });
    expect(creditFor(A_QUICK_ARREST.review, 'detective2')).toEqual({
      kind: 'lamps-dark',
      role: 'detective2',
      lamps: 4,
    });
    expect(creditsOf(A_QUICK_ARREST.review).filter(({ kind }) => kind === 'lamps-out')).toEqual([]);
  });

  it.each(EVERY_GAME)('creditsOf_%s_countsOnTheHeelsOnlyRoundsEndedOneRideBehind', (_name, { review }) => {
    const settled = review.rounds
      .filter(({ double }) => double !== 'first')
      .map(({ last: end }) => review.steps[end])
      .filter(({ arrest }) => !arrest);

    for (const credit of creditsOf(review)) {
      if (credit.kind !== 'heels') continue;
      const oneRideBehind = settled.filter(({ hideout, detectives }) =>
        GROUND.some((line) => GAME_GRAPH.get(detectives.get(credit.role) ?? 0)?.[line]?.includes(hideout))
      );
      expect(credit.rounds, credit.role).toBe(oneRideBehind.length);
      expect(credit.rounds).toBeGreaterThanOrEqual(2);
    }
  });

  it('creditsOf_aDetectiveNextDoorWhenAColleagueMadeTheArrest_isNotOnTheHeelsForThatRound', () => {
    const { review } = A_QUICK_ARREST;
    const arrest = last(review.steps);
    const unranked: CaseReview = {
      ...review,
      detectives: review.detectives.map((tally) =>
        tally.role === 'detective1' ? { ...tally, best: 'closest' } : tally
      ),
    };

    expect(arrest).toMatchObject({ arrest: true, round: 9 });
    expect(arrest.away.get('detective1')).toBe(1);
    expect(creditFor(review, 'detective1')).toEqual({ kind: 'lead', role: 'detective1', rounds: 4 });
    expect(creditFor(unranked, 'detective1')).toEqual({ kind: 'heels', role: 'detective1', rounds: 4 });
  });

  it('creditsOf_aDetectiveWhoNeverCameWithinThreeStops_mindedTheFarSide', () => {
    const { review } = A_QUICK_ESCAPE;
    const keeping = (least: number): CaseReview => ({
      ...review,
      steps: review.steps.map((step) => ({
        ...step,
        away: new Map(
          [...step.away].map(([role, gap]): [RoleType, number] => [
            role,
            role === 'detective4' ? Math.max(gap, least) : gap,
          ])
        ),
      })),
    });

    expect(creditFor(review, 'detective4')).toEqual({ kind: 'best-approach', role: 'detective4', round: 5, gap: 2 });
    expect(creditFor(keeping(2), 'detective4')).toMatchObject({ kind: 'best-approach' });
    expect(creditFor(keeping(3), 'detective4')).toEqual({ kind: 'far-side', role: 'detective4', gap: 3 });
    expect(creditFor(keeping(4), 'detective4')).toEqual({ kind: 'far-side', role: 'detective4', gap: 4 });
  });

  it('creditsOf_theOneDetectiveWhoEndedARoundNearerThanAllTheOthers_isNearestOfAll', () => {
    const { review } = A_QUICK_ESCAPE;
    const othersNoNearerThan = (role: RoleType, gap: number): CaseReview => ({
      ...review,
      detectives: review.detectives.map((tally) =>
        tally.role === role || !tally.closest ? tally : { ...tally, closest: { ...tally.closest, gap } }
      ),
    });

    expect(creditFor(review, 'detective5')).toEqual({ kind: 'best-approach', role: 'detective5', round: 7, gap: 1 });
    expect(creditFor(othersNoNearerThan('detective5', 3), 'detective5')).toEqual({
      kind: 'nearest',
      role: 'detective5',
      round: 7,
      gap: 1,
    });
    expect(creditFor(othersNoNearerThan('detective5', 1), 'detective5')).toMatchObject({ kind: 'best-approach' });
    expect(creditFor({ ...othersNoNearerThan('detective5', 3), ending: 'caught' }, 'detective5')).toMatchObject({
      kind: 'best-approach',
    });
  });

  it('creditsOf_aNearestApproachMadeBeforeTheRoundWasOver_isOnlyABestApproach', () => {
    const { review } = A_QUICK_ESCAPE;
    const alone: CaseReview = {
      ...review,
      detectives: review.detectives.map((tally) =>
        tally.role === 'detective4' || !tally.closest ? tally : { ...tally, closest: { ...tally.closest, gap: 3 } }
      ),
    };
    const closest = review.detectives.find(({ role }) => role === 'detective4')?.closest;

    expect(closest).toMatchObject({ gap: 2, round: 5 });
    expect(review.rounds[4]).toMatchObject({ round: 5, double: 'first' });
    expect(creditFor(alone, 'detective4')).toEqual({ kind: 'best-approach', role: 'detective4', round: 5, gap: 2 });
  });

  it('creditsOf_aDetectiveWithNothingToShow_getsNoLine', () => {
    const { review, players } = A_QUICK_ESCAPE;
    const blank: CaseReview = {
      ...review,
      detectives: review.detectives.map((tally) =>
        tally.role === 'detective4' ? { ...tally, closest: null, best: 'ruled-out' } : tally
      ),
    };
    const seated = SEATS.filter((role) => role !== 'detective4');

    expect(review.detectives.find(({ role }) => role === 'detective4')).toMatchObject({ searched: 0, blocked: 0 });
    expect(creditsOf(blank).map(({ role }) => role)).toEqual(seated);
    expect(writeReviewCopy(blank, castOf(players)).record.map(({ role }) => role)).toEqual(seated);
  });

  it('creditsOf_aFugitiveWhoStayedFree_countsTheRoundsEndedNextDoorToADetective', () => {
    const free = [THE_DEMO, THE_GETAWAY, A_STRANDED_SQUAD, A_QUICK_ESCAPE];

    expect(free.map(({ review }) => creditFor(review, 'culprit'))).toEqual(
      [13, 18, 18, 7].map((rounds) => ({ kind: 'next-door', role: 'culprit', rounds }))
    );
  });

  it('creditsOf_aFugitiveNextDoorAtTheEndOfASingleRound_isNotSaidToHaveHiddenInPlainSight', () => {
    const { review } = A_QUICK_ESCAPE;
    const nextDoorOnlyIn = (...kept: number[]): CaseReview => ({
      ...review,
      steps: review.steps.map((step) => (step.gap === 1 && !kept.includes(step.round) ? { ...step, gap: 2 } : step)),
    });

    expect(review.rounds.slice(3, 6).map(({ round, double }) => [round, double])).toEqual([
      [4, null],
      [5, 'first'],
      [6, 'second'],
    ]);
    expect(creditFor(nextDoorOnlyIn(4, 6), 'culprit')).toEqual({ kind: 'next-door', role: 'culprit', rounds: 2 });
    expect(creditFor(nextDoorOnlyIn(4), 'culprit')).toEqual({ kind: 'pinned', role: 'culprit', times: 1 });
    expect(creditFor(nextDoorOnlyIn(5, 6), 'culprit')).toEqual({ kind: 'pinned', role: 'culprit', times: 1 });
  });

  it('creditsOf_aFugitiveWhoLost_isCreditedWithTheNetsSlippedOrTheWidestSearch', () => {
    expect(creditFor(A_LATE_ARREST.review, 'culprit')).toEqual({ kind: 'pinned', role: 'culprit', times: 2 });
    expect(creditFor(A_QUICK_ARREST.review, 'culprit')).toEqual({
      kind: 'widest-net',
      role: 'culprit',
      round: 6,
      lamps: 8,
    });
    expect(creditFor(A_QUICK_CORNER.review, 'culprit')).toEqual({
      kind: 'widest-net',
      role: 'culprit',
      round: 6,
      lamps: 8,
    });
  });

  it('creditsOf_aFreeFugitiveNobodyCameWithinThreeStopsOf_wasOutOfReach', () => {
    const { review } = A_QUICK_ESCAPE;
    const distant: CaseReview = {
      ...review,
      steps: review.steps.map((step) => ({ ...step, gap: step.gap === null ? null : Math.max(step.gap, 3) })),
    };
    const unpinned: CaseReview = { ...distant, culprit: { ...review.culprit, pinned: 0 } };

    expect(creditFor(distant, 'culprit')).toEqual({ kind: 'pinned', role: 'culprit', times: 1 });
    expect(creditFor(unpinned, 'culprit')).toEqual({ kind: 'out-of-reach', role: 'culprit', gap: 3 });
    expect(creditFor({ ...unpinned, ending: 'caught' }, 'culprit')).toMatchObject({ kind: 'widest-net' });
  });

  it('creditsOf_aFugitiveWhoseSearchNeverGrewPastAFewLamps_wasSimplyOnTheRun', () => {
    const { review } = A_QUICK_ARREST;
    const { culprit } = review;
    const peaking = (lit: number): CaseReview => ({
      ...review,
      culprit: { ...culprit, peak: culprit.peak && { ...culprit.peak, lit } },
    });

    expect(creditFor(peaking(FEW_LAMPS + 1), 'culprit')).toMatchObject({ kind: 'widest-net', lamps: FEW_LAMPS + 1 });
    expect(creditFor(peaking(FEW_LAMPS), 'culprit')).toEqual({ kind: 'on-the-run', role: 'culprit', rounds: 9 });
    expect(creditFor({ ...review, culprit: { ...culprit, peak: null } }, 'culprit')).toEqual({
      kind: 'on-the-run',
      role: 'culprit',
      rounds: 9,
    });
  });
});

describe('writeReviewCopy', () => {
  const opensOn = ({ players }: Played, review: CaseReview) => {
    const { points, opening } = writeReviewCopy(review, castOf(players));
    return [opening, points[opening].kind];
  };

  it.each(EVERY_GAME)('writeReviewCopy_%s_leavesNothingUnfilledInAnyTheme', (_name, { review, players }) => {
    for (const theme of THEME_NAMES) {
      const copy = writeReviewCopy(review, castOf(players, theme));
      for (const written of everyString(copy)) expect(written, theme).not.toMatch(UNFILLED);
      for (const { text } of [...copy.rounds, ...copy.points, ...copy.record]) {
        expect(text, theme).not.toMatch(UNCAPPED);
        expect(text, theme).not.toMatch(PRONOUN);
      }
      expect(`${copy.standfirst} ${copy.timeline}`).not.toMatch(UNCAPPED);
    }
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_namesTheLineUpAndThenEveryRoundPlayed', (_name, { review, players }) => {
    const { rounds } = writeReviewCopy(review, castOf(players));
    const of = review.rounds.length;
    const { reveals } = review.rules;

    expect(rounds.map(({ name }) => name)).toEqual([
      'The line-up',
      ...review.rounds.map((_, at) => `Round ${at + 1} of ${of}${reveals.includes(at + 1) ? ', a sighting' : ''}`),
    ]);
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_startsFromTheLineUpTheGameWasDealt', (_name, { review, players, starts }) => {
    for (const theme of THEME_NAMES) {
      const [lineUp] = writeReviewCopy(review, castOf(players, theme)).rounds;
      const fugitive = characterFor(getTheme(theme), 'culprit').name;
      const where = wording().places.whereOnTheBoard({ node: starts[0], theme });

      expect(lineUp).toMatchObject({
        text: `Nobody had moved yet. ${fugitive} was ${where}, and the squad had 13 lamps lit.`,
        lamps: '13',
      });
    }
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_saysEveryRideWhereItLedAndWhatWasShown', (_name, { review, players }) => {
    for (const themeName of THEME_NAMES) {
      const theme = getTheme(themeName);
      const { rounds } = writeReviewCopy(review, castOf(players, themeName));
      const fugitive = characterFor(theme, 'culprit').name;
      const double = transportLabel(theme, 'double');

      review.rounds.forEach((round, at) => {
        const { text } = rounds[at + 1];
        const { ticket, hideout, double: half } = review.steps[round.first];
        const ride = `took the ${transportLabel(theme, round.transport)} to ${placeOf(hideout, themeName).label}.`;
        const shown = ticket === 'secret' ? `showed the ${transportLabel(theme, 'secret')} ticket and ` : '';

        expect(text.startsWith(`${fugitive} ${shown}${ride}`), text).toBe(true);
        expect(text.includes(`The ${double} ticket made it the first of two moves.`), text).toBe(half === 'first');
        expect(text.includes(`It was the second move on the ${double} ticket.`), text).toBe(half === 'second');
        expect(text.includes('Everybody saw it.'), text).toBe(review.rules.reveals.includes(round.round));
      });
    }
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_countsTheLampsOfEveryHiddenRoundAndOfNoSighting',
    (_name, { review, players }) => {
      const { rounds } = writeReviewCopy(review, castOf(players));

      review.rounds.forEach((round, at) => {
        const { text, lamps } = rounds[at + 1];
        const end = review.steps[round.last];

        expect(lamps).toBe(String(end.lit.size));
        if (review.rules.reveals.includes(round.round) || end.arrest) {
          expect(text).not.toMatch(/lamp|the squad had/);
        } else {
          expect(text).toContain(`By the end of the round the squad had ${lampsLit(end.lit.size)} lit.`);
          expect(text.match(/lamp/g)).toHaveLength(1);
        }
      });
    }
  );

  it.each(EVERY_GAME)('writeReviewCopy_%s_namesTheNearestDetectiveAsEveryRoundEnded', (_name, { review, players }) => {
    const theme = getTheme('classic');
    const { rounds } = writeReviewCopy(review, castOf(players));

    review.rounds.forEach((round, at) => {
      const { text, gap } = rounds[at + 1];
      const { hunter, gap: stops, arrest } = review.steps[round.last];
      const name = hunter ? castName(hunter, players, theme) : '';

      if (arrest) {
        expect(text.endsWith(`${name} made the arrest.`), text).toBe(true);
        expect(gap).toBe('arrest');
      } else {
        expect(text.endsWith(`Nearest detective: ${name}, ${stopsAway(stops ?? 0)} away.`), text).toBe(true);
        expect(gap).toBe(stopsAway(stops ?? 0));
      }
    });
  });

  it('writeReviewCopy_aRoundThatEndedInAnArrest_namesTheCaptorAndCountsNoLamps', () => {
    const { review, players } = A_QUICK_ARREST;

    expect(last(writeReviewCopy(review, castOf(players)).rounds)).toEqual({
      name: 'Round 9 of 9',
      text: 'Mr. X took the Bus to Sunk Cost Wharf #157. Cleo made the arrest.',
      lamps: '2',
      gap: 'arrest',
    });
  });

  it('writeReviewCopy_theDemo_captionsItsSecretDoubleAndSightedRounds', () => {
    const { rounds } = writeReviewCopy(THE_DEMO.review, castOf(THE_DEMO.players));

    expect(rounds[0]).toEqual({
      name: 'The line-up',
      text: 'Nobody had moved yet. Mr. X was at Rubber Stamp Row #117, and the squad had 13 lamps lit.',
      lamps: '13',
      gap: '3 stops',
    });
    expect(rounds[1]).toEqual({
      name: 'Round 1 of 24',
      text: 'Mr. X showed the Secret ticket and took the Taxi to Covent Garden. By the end of the round the squad had 63 lamps lit. Nearest detective: Ada, 3 stops away.',
      lamps: '63',
      gap: '3 stops',
    });
    expect(rounds[7].text).toBe(
      'Mr. X took the Bus to St. Paul’s. The Double ticket made it the first of two moves. By the end of the round the squad had 15 lamps lit. Nearest detective: Bram, one stop away.'
    );
    expect(rounds[8]).toEqual({
      name: 'Round 8 of 24, a sighting',
      text: 'Mr. X took the Taxi to Queue Street #139. It was the second move on the Double ticket. Everybody saw it. Nearest detective: Bram, one stop away.',
      lamps: '1',
      gap: 'one stop',
    });
    expect(rounds[20].text).toBe(
      'Mr. X took the Taxi to Puddle Street #146. It was the second move on the Double ticket. By the end of the round the squad had one lamp lit. Nearest detective: Edie, one stop away.'
    );
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_tellsThreeToFiveTurningPointsInOrderWithTheEndingLast',
    (_name, { review, players }) => {
      const { points } = writeReviewCopy(review, castOf(players));
      const steps = points.map(({ step }) => step);
      const told = review.turningPoints.map(({ kind }) => {
        if (kind === 'ending') return review.ending;
        return kind === 'out-of-reach' ? 'no-ticket' : kind;
      });

      if (review.rounds.length > 2) expect(points.length).toBeGreaterThanOrEqual(3);
      expect(points.length).toBeLessThanOrEqual(5);
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
      expect(new Set(steps).size).toBe(steps.length);
      expect(points.map(({ kind }) => kind)).toEqual(told);
      expect(last(points)).toMatchObject({ kind: review.ending, step: review.steps.length - 1 });
      expect(points.filter(({ kind }) => ['caught', 'cornered', 'escaped', 'stranded'].includes(kind))).toHaveLength(1);
    }
  );

  it('writeReviewCopy_theDemo_titlesItsPointsAfterWhatHappened', () => {
    const { points } = writeReviewCopy(THE_DEMO.review, castOf(THE_DEMO.players));

    expect(points.map(({ title }) => title)).toEqual([
      'The wrong tickets',
      'One ride, 65 lamps',
      'There for the taking',
      'Through the net',
      'Got clean away',
    ]);
  });

  it.each([
    [THE_DEMO.name, 'missed-arrest', THE_DEMO],
    [THE_GETAWAY.name, 'no-ticket', THE_GETAWAY],
    [A_STRANDED_SQUAD.name, 'missed-arrest', A_STRANDED_SQUAD],
    [A_QUICK_ESCAPE.name, 'missed-arrest', A_QUICK_ESCAPE],
    [A_LATE_ARREST.name, 'tightest-net', A_LATE_ARREST],
    [A_QUICK_ARREST.name, 'closest-call', A_QUICK_ARREST],
    [A_QUICK_CORNER.name, 'closest-call', A_QUICK_CORNER],
    [A_DOUBLE_THAT_WIDENED.name, 'tightest-net', A_DOUBLE_THAT_WIDENED],
    [A_NET_BEATEN_LATER.name, 'closest-call', A_NET_BEATEN_LATER],
    [A_NET_THAT_WIDENED.name, 'closest-call', A_NET_THAT_WIDENED],
    [A_DISTANT_SQUAD.name, 'tightest-net', A_DISTANT_SQUAD],
  ] as const)('writeReviewCopy_%s_opensOnIts %s', (_name, kind, { review, players }) => {
    for (const theme of THEME_NAMES) {
      const { points, opening } = writeReviewCopy(review, castOf(players, theme));
      expect(points[opening].kind).toBe(kind);
    }
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_opensOnOneOfItsOwnPoints', (_name, { review, players }) => {
    for (const channel of CHANNELS) {
      const { points, opening } = writeReviewCopy(review, castOf(players, 'classic', channel));
      expect(Number.isInteger(opening)).toBe(true);
      expect(points[opening]).toBeDefined();
    }
  });

  it('writeReviewCopy_afterTheFugitiveStayedFree_opensOnTheSquadsNearestMiss', () => {
    const { review } = A_QUICK_ESCAPE;

    expect(opensOn(A_QUICK_ESCAPE, review)).toEqual([0, 'missed-arrest']);
    expect(opensOn(A_QUICK_ESCAPE, without(review, 'missed-arrest'))).toEqual([0, 'no-ticket']);
    expect(opensOn(A_QUICK_ESCAPE, without(review, 'missed-arrest', 'out-of-reach'))).toEqual([1, 'closest-call']);
    expect(opensOn(A_QUICK_ESCAPE, without(review, 'missed-arrest', 'out-of-reach', 'closest-call'))).toEqual([
      0,
      'blown-open',
    ]);
    expect(opensOn(THE_DEMO, THE_DEMO.review)).toEqual([2, 'missed-arrest']);
    expect(opensOn(THE_DEMO, without(THE_DEMO.review, 'missed-arrest', 'out-of-reach'))).toEqual([1, 'tightest-net']);
    expect(opensOn(THE_GETAWAY, THE_GETAWAY.review)).toEqual([2, 'no-ticket']);
    expect(opensOn(A_QUICK_CORNER, { ...A_QUICK_CORNER.review, ending: 'escaped' })).toEqual([1, 'closest-call']);
    expect(opensOn(A_LATE_ARREST, { ...A_LATE_ARREST.review, ending: 'escaped' })).toEqual([2, 'missed-arrest']);
  });

  it('writeReviewCopy_afterTheSquadWon_opensOnTheNetThatHeldAndNotOnAMissedArrest', () => {
    const { review } = A_LATE_ARREST;

    expect(review.turningPoints.map(({ kind }) => kind)).toContain('missed-arrest');
    expect(momentOf(review, 'tightest-net').held).toBe(true);
    expect(opensOn(A_LATE_ARREST, review)).toEqual([3, 'tightest-net']);
    expect(opensOn(A_LATE_ARREST, without(review, 'tightest-net'))).toEqual([1, 'closest-call']);
    expect(opensOn(A_LATE_ARREST, without(review, 'tightest-net', 'closest-call'))).toEqual([0, 'blown-open']);
  });

  it('writeReviewCopy_afterTheSquadWonWithANetThatDidNotHold_opensOnTheClosestCallAndOnTheNetOnlyFailingOne', () => {
    const { review, players } = A_QUICK_CORNER;
    const late = A_LATE_ARREST.review;

    expect(momentsOf(review).map(({ kind }) => kind)).toEqual([
      'tightest-net',
      'closest-call',
      'blown-open',
      'cornered',
    ]);
    expect(momentOf(review, 'tightest-net').held).toBe(false);
    expect(opensOn(A_QUICK_CORNER, review)).toEqual([1, 'closest-call']);
    expect(opensOn(A_QUICK_CORNER, without(review, 'closest-call'))).toEqual([0, 'tightest-net']);
    expect(opensOn(A_QUICK_CORNER, without(review, 'closest-call', 'tightest-net'))).toEqual([0, 'blown-open']);
    expect(writeReviewCopy(review, castOf(players)).hook).toBe('Round 4: the closest call');

    expect(opensOn(A_LATE_ARREST, relit(late, late.rounds.length, FEW_LAMPS))).toEqual([3, 'tightest-net']);
    expect(opensOn(A_LATE_ARREST, relit(late, late.rounds.length, FEW_LAMPS + 1))).toEqual([1, 'closest-call']);
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_hooksWithTheRoundAndTitleOfItsOpeningPoint', (_name, { review, players }) => {
    for (const theme of THEME_NAMES) {
      const { hook, points, opening } = writeReviewCopy(review, castOf(players, theme));
      const { title, step } = points[opening];

      expect(hook).toBe(`Round ${review.steps[step].round}: ${title.charAt(0).toLowerCase()}${title.slice(1)}`);
      expect(hook).toMatch(/^Round \d+: [a-z]/);
    }
  });

  it('writeReviewCopy_theDemoOnItsOwnChannel_hooksWithTheArrestThatWasThereForTheTaking', () => {
    const { review, players } = THE_DEMO;

    expect(writeReviewCopy(review, castOf(players, 'classic', CASE_REVIEW_DEMO_CHANNEL))).toMatchObject({
      kicker: 'Scotland Yard · Still at large',
      heading: 'The Reconstruction',
      opening: 2,
      hook: 'Round 20: there for the taking',
    });
  });

  it('writeReviewCopy_aReviewWithNoTurningPoints_hasNoHookAndStillDescribesTheChase', () => {
    const { review, players } = A_QUICK_ARREST;
    const copy = writeReviewCopy({ ...review, turningPoints: [] }, castOf(players));

    expect(copy).toMatchObject({ points: [], opening: 0, hook: '' });
    expect(copy.rounds).toHaveLength(10);
    expect(copy.timeline).toBe(
      'A chase of 9 rounds. Sightings in rounds 2, 4 and 7. Lamps lit at the end of each round, sightings aside: most in round 1, with 55 lamps, and fewest in round 8, with 2 lamps.'
    );
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_recordsTheFugitiveFirstThenTheSquadInSeatOrderOnceEach',
    (_name, { review, players }) => {
      for (const themeName of THEME_NAMES) {
        const theme = getTheme(themeName);
        const { record } = writeReviewCopy(review, castOf(players, themeName));
        const roles = record.map(({ role }) => role);

        expect(roles).toEqual(SEATS.filter((seat) => roles.includes(seat)));
        expect(roles[0]).toBe('culprit');
        expect(roles.length).toBeGreaterThan(1);
        for (const { role, name, character } of record) {
          expect(name).toBe(castName(role, players, theme));
          expect(character).toBe(characterFor(theme, role).name);
        }
      }
    }
  );

  it('writeReviewCopy_humansAndUnnamedSeats_goOnTheRecordUnderTheNameOrThePart', () => {
    const names = ({ review, players }: Played, theme: ThemeName) =>
      writeReviewCopy(review, castOf(players, theme)).record.map(({ name, character }) => [name, character]);

    expect(names(THE_DEMO, 'classic')).toEqual([
      ['Mr. X', 'Mr. X'],
      ['Ada', 'Detective 1'],
      ['Bram', 'Detective 2'],
      ['Cleo', 'Detective 3'],
      ['Dev', 'Detective 4'],
      ['Edie', 'Detective 5'],
    ]);
    expect(names(THE_GETAWAY, 'harry-potter')).toEqual(
      ['Bellatrix', 'Harry', 'Hermione', 'Ron', 'Mad-Eye', 'Tonks'].map((part) => [part, part])
    );
  });

  it('writeReviewCopy_anAiSeatAndAHumanFugitive_areWrittenAsThePartInsideTheText', () => {
    const { review } = THE_DEMO;
    const players: Player[] = THE_DEMO.players.map((player) => {
      if (player.role === 'culprit') return { ...player, username: 'Sam' };
      return player.role === 'detective2' ? { ...player, username: 'AI_detective2', isAI: true } : player;
    });
    const copy = writeReviewCopy(review, castOf(players, 'harry-potter'));
    const texts = everyString({ ...copy, record: copy.record.map((note) => ({ ...note, name: '' })) });

    expect(copy.record.slice(0, 3).map(({ name }) => name)).toEqual(['Sam', 'Ada', 'Hermione']);
    expect(texts.filter((text) => /\bSam\b|Bram|AI_/.test(text))).toEqual([]);
    expect(last(copy.points).text).toContain('Hermione');
    expect(copy.rounds[9].text).toContain('Nearest detective: Hermione, one stop away.');
  });

  it.each([
    ['harry-potter', 'Bellatrix', ['Mr. X', 'Dazzle', 'Scotland Yard']],
    ['barbie', 'Dazzle', ['Mr. X', 'Bellatrix', 'Scotland Yard']],
    ['classic', 'Mr. X', ['Bellatrix', 'Dazzle', 'Ministry of Magic']],
  ] as const)('writeReviewCopy_in_%s_callsTheFugitive %s everywhere', (theme, fugitive, strangers) => {
    for (const { review, players } of GAMES) {
      const copy = writeReviewCopy(review, castOf(players, theme));
      const texts = everyString(copy);

      for (const stranger of strangers) expect(texts.filter((text) => text.includes(stranger))).toEqual([]);
      expect(copy.rounds.filter(({ text }) => !text.includes(fugitive))).toEqual([]);
      expect(copy.standfirst).toContain(fugitive);
      expect(copy.record[0].name).toBe(fugitive);
    }
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_saysOnTheKickerWhetherTheFugitiveIsStillAtLarge',
    (_name, { review, players }) => {
      const free = review.ending === 'escaped' || review.ending === 'stranded';

      for (const theme of THEME_NAMES) {
        const { kicker, heading } = writeReviewCopy(review, castOf(players, theme));
        expect(kicker).toBe(`${issuerFor(theme)} · ${free ? 'Still at large' : 'Case closed'}`);
        expect(heading).toBe('The Reconstruction');
      }
    }
  );

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_listsEverySightingAndEveryTurningPointInItsTimeline',
    (_name, { review, players }) => {
      const { timeline, points } = writeReviewCopy(review, castOf(players));
      const of = review.rounds.length;
      const listed = (what: string) => {
        const found = new RegExp(`${what}s? in rounds? ([^.]+)\\.`).exec(timeline);
        return (found?.[1].match(/\d+/g) ?? []).map(Number);
      };
      const marked = [...new Set(points.map(({ step }) => review.steps[step].round))].sort((a, b) => a - b);
      const seen = review.rules.reveals.filter((round) => round <= of);
      const sightings = seen.length === 1 ? 'Sighting in round' : 'Sightings in rounds';

      expect(timeline.startsWith(`A chase of ${of} rounds. ${sightings} `), timeline).toBe(true);
      expect(listed('Sighting')).toEqual(seen);
      expect(listed('Turning point')).toEqual(marked);
    }
  );

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_sumsUpTheNetWithTheMostAndTheFewestLampsOfItsHiddenRounds',
    (_name, { review, players }) => {
      const { timeline, rounds } = writeReviewCopy(review, castOf(players));
      const found = /: most in round (\d+), with (.+?), and fewest in round (\d+), with (.+?)\./.exec(timeline);
      const hidden = review.rounds.filter(({ round }) => !review.rules.reveals.includes(round));
      const litIn = (round: string | undefined) => review.rounds[Number(round) - 1]?.lit;
      const most = Math.max(...hidden.map(({ lit }) => lit));
      const fewest = Math.min(...hidden.map(({ lit }) => lit));

      expect(hidden.length).toBeLessThan(review.rounds.length);
      expect(timeline).toContain(' Lamps lit at the end of each round, sightings aside: ');
      if (most === fewest) {
        expect(timeline).toContain(`sightings aside: ${lampsLit(most)} in round ${hidden[0].round}.`);
        expect(timeline).not.toMatch(/\b(?:most|fewest) in round/);
      } else {
        expect(found?.slice(2)).toEqual([lampsLit(most), found?.[3], lampsLit(fewest)]);
        expect([litIn(found?.[1]), litIn(found?.[3])]).toEqual([most, fewest]);
        expect(review.rules.reveals).not.toContain(Number(found?.[1]));
        expect(review.rules.reveals).not.toContain(Number(found?.[3]));
        expect([rounds[Number(found?.[1])].lamps, rounds[Number(found?.[3])].lamps]).toEqual([
          String(most),
          String(fewest),
        ]);
      }
    }
  );

  it.each(having('closest-call'))(
    'writeReviewCopy_%s_saysOfTheNearestDetectiveWhatItsOwnRoundCaptionsShow',
    (_name, { review, players }) => {
      const { timeline, rounds } = writeReviewCopy(review, castOf(players));
      const [, gap, round] = /no round ended with a detective closer than (.+?); round (\d+) ended that close\./.exec(
        timeline
      ) ?? [undefined, '', ''];
      const gaps = review.rounds.filter(({ last: end }) => !review.steps[end].arrest).map((played) => played.gap ?? 0);

      expect(gap).toBe(stopsAway(Math.min(...gaps)));
      expect(rounds[Number(round)].gap).toBe(gap);
    }
  );

  it('writeReviewCopy_theDemo_describesItsWholeTimelineForAReaderWhoCannotSeeTheChart', () => {
    expect(writeReviewCopy(THE_DEMO.review, castOf(THE_DEMO.players)).timeline).toBe(
      'A chase of 24 rounds. Sightings in rounds 3, 8, 13, 18 and 24. Turning points in rounds 9, 12, 20, 21 and 24. Lamps lit at the end of each round, sightings aside: most in round 2, with 114 lamps, and fewest in round 20, with one lamp.'
    );
    expect(writeReviewCopy(A_QUICK_ARREST.review, castOf(A_QUICK_ARREST.players)).timeline).toBe(
      'A chase of 9 rounds. Sightings in rounds 2, 4 and 7. Turning points in rounds 6, 8 and 9. Lamps lit at the end of each round, sightings aside: most in round 1, with 55 lamps, and fewest in round 8, with 2 lamps. Short of an arrest, no round ended with a detective closer than one stop; round 8 ended that close.'
    );
  });

  it('writeReviewCopy_aChaseWithASingleHiddenRound_saysItsLampsOnceAndNotAsBothMostAndFewest', () => {
    const { review, players } = A_TWO_ROUND_ARREST;

    expect(review.rounds.map(({ round, sighting, lit }) => [round, sighting, lit])).toEqual([
      [1, false, 44],
      [2, true, 1],
    ]);
    expect(writeReviewCopy(review, castOf(players)).timeline).toBe(
      'A chase of 2 rounds. Sighting in round 2. Turning points in rounds 1 and 2. Lamps lit at the end of each round, sightings aside: 44 lamps in round 1. Short of an arrest, no round ended with a detective closer than 2 stops; round 1 ended that close.'
    );
  });

  it('writeReviewCopy_theFiguresOfTheNet_areSetAsideFromSightingsOnlyWhenSomeRoundsWereSightingsAndSomeWereNot', () => {
    const { review, players } = A_QUICK_ARREST;
    const seenIn = (sighting: (round: number) => boolean): CaseReview => ({
      ...review,
      rounds: review.rounds.map((played) => ({ ...played, sighting: sighting(played.round) })),
    });
    const net = (told: CaseReview) => /Lamps lit[^.]+\./.exec(writeReviewCopy(told, castOf(players)).timeline)?.[0];

    expect(net(review)).toBe(
      'Lamps lit at the end of each round, sightings aside: most in round 1, with 55 lamps, and fewest in round 8, with 2 lamps.'
    );
    expect(net(seenIn(() => false))).toBe(
      'Lamps lit at the end of each round: most in round 1, with 55 lamps, and fewest in round 2, with one lamp.'
    );
    expect(net(seenIn(() => true))).toBe(
      'Lamps lit at the end of each round: most in round 1, with 55 lamps, and fewest in round 2, with one lamp.'
    );
    expect(net(seenIn((round) => round > 1))).toBe(
      'Lamps lit at the end of each round, sightings aside: 55 lamps in round 1.'
    );
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_readsTheSameOnEveryCallForTheSameChannel', (_name, { review, players }) => {
    const first = writeReviewCopy(review, castOf(players, 'classic', 'KEEP-42'));
    for (const other of GAMES) writeReviewCopy(other.review, castOf(other.players, 'barbie', 'OTHER-7'));

    expect(writeReviewCopy(review, castOf(players, 'classic', 'KEEP-42'))).toEqual(first);
    expect(writeReviewCopy(review, castOf([...players].reverse(), 'classic', 'KEEP-42'))).toEqual(first);
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_choosesItsWordsByTheChannelAndNothingElseByIt',
    (_name, { review, players }) => {
      const copies = CHANNELS.map((channel) => writeReviewCopy(review, castOf(players, 'classic', channel)));
      const [first] = copies;
      const wordless = ({ points, record, ...rest }: ReviewCopy) => ({
        ...rest,
        points: points.map(({ kind, step, title }) => ({ kind, step, title })),
        record: record.map(({ role, name, character, title }) => ({ role, name, character, title })),
      });

      for (const copy of copies) expect(wordless(copy)).toEqual(wordless(first));
      first.points.forEach((_, at) => {
        expect(new Set(copies.map(({ points }) => points[at].text)).size, `point ${at}`).toBeGreaterThan(1);
      });
      first.record.forEach((_, at) => {
        expect(new Set(copies.map(({ record }) => record[at].text)).size, `credit ${at}`).toBeGreaterThan(1);
      });
    }
  );

  it.each(EVERY_GAME)('writeReviewCopy_%s_writesEachPointAsItWouldReadAlone', (_name, { review, players }) => {
    const moments = momentsOf(review);

    for (const channel of CHANNELS.slice(0, 12)) {
      const cast = castOf(players, 'classic', channel);
      const { points } = writeReviewCopy(review, cast);
      expect(points.map(({ title, text }) => ({ title, text }))).toEqual(
        moments.map((moment) => writeMoments([moment], cast)[0])
      );
    }
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_saysNoLineTwiceWhileAnotherOfItsEntryIsUnused',
    (_name, { review, players }) => {
      const credits = creditsOf(review);

      for (const channel of CHANNELS) {
        const { points, record } = writeReviewCopy(review, castOf(players, 'classic', channel));
        const said = record.map(({ text }, at) => read(text, CREDIT_COPY[credits[at].kind].lines).line);

        expect(new Set(points.map(({ text }) => text)).size).toBe(points.length);
        expect(new Set(said).size, channel).toBe(record.length);
        for (const kind of new Set(credits.map((credit) => credit.kind))) {
          const mine = said.filter((_, at) => credits[at].kind === kind);
          expect(new Set(mine).size, `${kind} on ${channel}`).toBe(
            Math.min(mine.length, CREDIT_COPY[kind].lines.length)
          );
        }
      }
    }
  );

  it.each([
    [A_STRANDED_SQUAD.name, 'heels', A_STRANDED_SQUAD],
    [A_WALL_OF_FOUR.name, 'door', A_WALL_OF_FOUR],
  ] as const)(
    'writeReviewCopy_fourCreditsOfOneKindIn_%s_areFourDifferentSentences',
    (_name, kind, { review, players }) => {
      const sharing = creditsOf(review).flatMap((credit, at) => (credit.kind === kind ? [at] : []));

      expect(sharing).toHaveLength(4);
      for (const channel of CHANNELS) {
        const { record } = writeReviewCopy(review, castOf(players, 'classic', channel));
        expect(new Set(sharing.map((at) => record[at].text)).size, channel).toBe(4);
      }
    }
  );

  it('writeReviewCopy_aClosestCallInAPassingRound_saysItFellBetweenTheTwoMovesAndGivesNoDetectiveATurn', () => {
    const { review, players } = A_QUICK_CORNER;
    const callOn = (channel: string) => writeReviewCopy(review, castOf(players, 'classic', channel)).points[1];
    const texts = CHANNELS.map((channel) => callOn(channel).text);

    expect(callOn('quick-1')).toEqual({
      kind: 'closest-call',
      step: 19,
      title: 'The closest call',
      text: 'Round 4 was the first of two moves on the Double ticket. It left Mr. X at Sunk Cost Wharf #157, one stop from Cleo, with the second move still to play.',
    });
    expect(new Set(texts).size).toBe(MOMENT_COPY['closest-passing'].lines.length);
    for (const text of texts) {
      expect(read(text, MOMENT_COPY['closest-passing'].lines).words).toMatchObject({
        round: '4',
        detective: 'Cleo',
        gap: 'one stop',
        ticket: 'Double',
      });
      expect(readings(text, MOMENT_COPY['closest-call'].lines, 'classic')).toEqual([]);
      expect(text).not.toMatch(/Cleo (?:finished|ended)|to choose from/);
    }
  });

  it('writeReviewCopy_aCornerClosedAfterTheFugitiveArrived_neverHasTheWayOutTakenOnArrivalOrAnyoneStandingStill', () => {
    const { review, players } = A_QUICK_CORNER;
    const { first } = last(review.rounds);
    const closing = review.steps.slice(first + 1).map(({ mover }) => mover);
    const texts = CHANNELS.map(
      (channel) => last(writeReviewCopy(review, castOf(players, 'classic', channel)).points).text
    );

    expect(review.wall).toEqual(['detective5', 'detective3', 'detective2']);
    expect(review.wall.filter((role) => review.steps[first].away.get(role) !== 1)).toEqual([
      'detective5',
      'detective2',
    ]);
    expect(review.wall.filter((role) => !closing.includes(role))).toEqual([]);
    expect(texts).toContain(
      'Mr. X reached Cold Tea Street #168 in round 9, and by the end of the round every way out was taken. Edie, Cleo and Bram had closed the last of them.'
    );
    expect(new Set(texts).size).toBe(MOMENT_COPY.cornered.lines.length);
    for (const text of texts) expect(text).not.toMatch(WAITED);
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_quotesALampCountOffTheChartOnlyForAMoveMadeInsideTheRoundAndSaysWhen',
    (_name, { review, players }) => {
      const moments = momentsOf(review);

      for (const channel of CHANNELS.slice(0, 12)) {
        const { points, rounds } = writeReviewCopy(review, castOf(players, 'classic', channel));

        points.forEach(({ kind, step, text }, at) => {
          const said = read(text, MOMENT_COPY[momentKey(moments[at])].lines).words;
          const charted = rounds[review.steps[step].round].lamps;
          if (said.lamps === undefined || said.lamps === lampsLit(Number(charted))) return;
          expect(['missed-arrest', 'no-ticket', 'widest-search', 'blown-open'], text).toContain(kind);
          if (kind !== 'blown-open') expect(text).toMatch(TAKEN_WHEN);
        });
      }
    }
  );

  it.each(EVERY_GAME)('writeReviewCopy_%s_neverPrintsTwoNumeralsSideBySide', (_name, { review, players }) => {
    for (const channel of CHANNELS) {
      for (const written of everyString(writeReviewCopy(review, castOf(players, 'classic', channel)))) {
        expect(written, channel).not.toMatch(SIDE_BY_SIDE);
      }
    }
  });

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_putsIntoEveryPointThePlaceAndTheLampsOfItsStep',
    (_name, { review, players }) => {
      const moments = momentsOf(review);

      for (const theme of THEME_NAMES) {
        for (const channel of CHANNELS.slice(0, 12)) {
          const { points } = writeReviewCopy(review, castOf(players, theme, channel));

          points.forEach(({ kind, step, title, text }, at) => {
            const entry = MOMENT_COPY[momentKey(moments[at])];
            const said = { ...read(title, [entry.title], theme).words, ...read(text, entry.lines, theme).words };
            const { round, double, hideout } = review.steps[step];
            const before = review.steps[step - 1].lit.size;
            const after = review.steps[step].lit.size;
            const { labelOf, whereOnTheBoard } = wording().places;
            const stop = { node: hideout, theme };
            const facts: Words = {
              stop: labelOf(stop),
              where: whereOnTheBoard(stop),
              round: String(round),
              span: `rounds ${round - 1} and ${round}`,
              count: String(after),
              was: lampsLit(review.steps[step - (double === 'second' ? 2 : 1)].lit.size),
              lamps: lampsLit(['missed-arrest', 'no-ticket', 'caught'].includes(kind) ? before : after),
            };
            const checked = Object.keys(said).filter((slot) => slot in facts);

            expect(only(said, checked), text).toEqual(only(facts, checked));
          });
        }
      }
    }
  );

  it.each(EVERY_GAME)(
    'writeReviewCopy_%s_agreesWithItsOwnRoundCaptionsOnWhoWasNearestAndWhoMadeTheArrest',
    (_name, { review, players }) => {
      const moments = momentsOf(review);

      for (const channel of CHANNELS.slice(0, 12)) {
        const { points, rounds } = writeReviewCopy(review, castOf(players, 'classic', channel));

        points.forEach(({ kind, step, text }, at) => {
          const caption = rounds[review.steps[step].round].text;
          const { detective, gap } = read(text, MOMENT_COPY[momentKey(moments[at])].lines).words;
          if (kind === 'closest-call' || kind === 'escaped') {
            expect(caption).toContain(`Nearest detective: ${detective}, ${gap} away.`);
          }
          if (kind === 'caught') expect(caption).toContain(`${detective} made the arrest.`);
        });
      }
    }
  );

  it.each(EVERY_GAME)('writeReviewCopy_%s_creditsOnTheRecordWhatItsRoundCaptionsShow', (_name, { review, players }) => {
    const credits = creditsOf(review);
    const { rounds, record } = writeReviewCopy(review, castOf(players));
    const settled = rounds.slice(1).filter((_, at) => review.rounds[at].double !== 'first');

    credits.forEach((credit, at) => {
      if (credit.kind === 'next-door') {
        expect(settled.filter(({ text }) => text.endsWith(', one stop away.'))).toHaveLength(credit.rounds);
      }
      if (credit.kind === 'lead') {
        const nearest = `Nearest detective: ${record[at].name},`;
        expect(settled.filter(({ text }) => text.includes(nearest))).toHaveLength(credit.rounds);
      }
      if (credit.kind === 'arrest') expect(last(rounds).text).toContain(`${record[at].name} made the arrest.`);
    });
  });

  it.each(EVERY_GAME)('writeReviewCopy_%s_changesTheNamesWithTheThemeButNotTheStory', (_name, { review, players }) => {
    const story = (theme: ThemeName) => {
      const { rounds, points, record, opening } = writeReviewCopy(review, castOf(players, theme));
      return {
        opening,
        rounds: rounds.map(({ name, lamps, gap }) => ({ name, lamps, gap })),
        points: points.map(({ kind, step }) => ({ kind, step })),
        record: record.map(({ role, title }) => ({ role, title })),
      };
    };

    expect(story('harry-potter')).toEqual(story('classic'));
    expect(story('barbie')).toEqual(story('classic'));
  });
});
