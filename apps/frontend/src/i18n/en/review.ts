import type { Credit, MomentKey, NetSummary, ReviewEntry, ReviewFacts, RoundFacts } from '../../core/case-review-copy';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import { career } from './career';
import { allOf, counted, eitherOf, stops, ticket, times } from './numbers';
import { labelOf, whereOnTheBoard } from './places';
import { themes } from './themes';

const lamps = (count: number) => counted(count, 'lamp');
const rounds = (count: number) => counted(count, 'round');

/**
 * Words in braces are filled in per moment. A counted one ({lamps}, {was}, {gap}, {rounds}) may be
 * "one lamp" or "14 lamps", so it never opens a sentence and never governs a verb that would have
 * to agree with it. {count} is the bare number of lamps, for a search blown open, where it is
 * never one. {ticket} never follows "a" or "an". Nobody is he, she or you: both sides read the
 * same file, in every theme. A lamp count is the end of the round's, as the chart shows it, unless
 * the line says when it was taken.
 */
const moments: Record<MomentKey, ReviewEntry> = {
  'closest-call': {
    title: 'The closest call',
    lines: [
      'At the end of round {round} {detective} was {gap} from {fugitive}, who was {where}. No detective ended a round nearer without making an arrest.',
      'Round {round} ended with {fugitive} {where}, {detective} standing {gap} away and {lamps} lit. Short of an arrest, no round ended closer.',
      '{detective} finished round {round} standing {gap} from {fugitive}, with {lamps} to choose from. The right one was {stop}.',
      'Round {round} was the nearest miss on the chart. {detective} ended it {gap} short of {stop}, with {lamps} lit.',
    ],
  },
  'closest-passing': {
    title: 'The closest call',
    lines: [
      'Halfway through the {ticket} ticket in round {round}, {fugitive} was {where} and {detective} was {gap} away. The second move came before anyone could close in.',
      'Round {round} was the first of two moves on the {ticket} ticket. It left {fugitive} {where}, {gap} from {detective}, with the second move still to play.',
      '{fugitive} paused {where} in round {round}, between the two moves of the {ticket} ticket, {gap} from {detective}. No round ended closer without an arrest.',
    ],
  },
  'net-held': {
    title: 'The net held',
    lines: [
      'By round {round} the squad had it down to {lamps}. {fugitive} was {where}, and never got clear again.',
      'From round {round} the search stayed small: {lamps} lit, with {fugitive} {where}. The rest was legwork.',
      'Round {round}: {lamps} lit and {fugitive} {where}. The squad kept the net tight until it closed.',
    ],
  },
  'net-best': {
    title: 'Through the net',
    lines: [
      'Sightings aside, the search was never tighter than in round {round}: {lamps} lit, and {fugitive} {where}. Nobody got there.',
      'Round {round} was the squad’s best without a sighting: {lamps} lit, with {fugitive} {where}. The moment passed.',
      'No round without a sighting ended tighter than round {round}: {lamps} lit, and {fugitive} {where}, as the map said. That was as near as the lamps came.',
    ],
  },
  'net-slipped': {
    title: 'Through the net',
    lines: [
      'By round {round} the squad had it down to {lamps}. {fugitive} was {where}, just as the map said, and left before anyone arrived.',
      'Round {round} ended with {lamps} lit and {fugitive} {where}. Nobody got there.',
      'The squad closed round {round} with {lamps} lit. {fugitive} was {where}, and was gone a move later.',
    ],
  },
  'blown-secret': {
    title: 'The lamps came back',
    lines: [
      'The squad had {was} lit going into round {round}. One {ticket} ticket later it was {lamps}.',
      '{fugitive} showed the {ticket} ticket in round {round} and nothing else. The search went from {was} to {count}.',
      'Round {round}: no word on how {fugitive} travelled, so every stop within reach had to be lit. From {was} to {count}.',
      'From {was} to {count} on a single {ticket} ticket. {fugitive} had gone to {stop}, now one lamp in a crowd.',
    ],
  },
  'blown-double': {
    title: 'Twice in one turn',
    lines: [
      '{fugitive} played the {ticket} ticket and moved twice, in {span}, before the squad moved once. From {was} to {count}.',
      'Two moves, one turn. The squad had {was} lit going into {span}, and {lamps} by the time it could reply.',
      'The {ticket} ticket took up {span}. By the time a detective could answer, {fugitive} was {where} and {was} had become {lamps}.',
    ],
  },
  'blown-river': {
    title: 'Away by {ticket}',
    lines: [
      'No detective can follow by {ticket}. {fugitive} took it in round {round}, and the search went from {was} to {count}.',
      'The {ticket} is {fugitive}’s alone. In round {round} it led to {stop}, and {was} became {count}.',
      'Round {round}: a ride nobody saw, by a way nobody else could take. {fugitive} arrived {where}, and the squad lit {lamps} and hoped.',
    ],
  },
  'blown-ride': {
    title: 'One ride, {count} lamps',
    lines: [
      'The squad had {was} lit going into round {round}. One {ticket} ride later it was {lamps}.',
      'No trick to it. {fugitive} took the {ticket} in round {round}, in plain view, and the search went from {was} to {count}.',
      'Round {round}: one {ticket} ticket, and too many places it could lead. From {was} to {count}, with {fugitive} {where}.',
    ],
  },
  'missed-few': {
    title: 'There for the taking',
    lines: [
      'Round {round}, with {detective} to move: {lamps} lit, and {fugitive} {where}, one {ticket} ticket away. {detective} went to {elsewhere}.',
      '{detective} could have reached {stop} on one {ticket} ticket in round {round}, and with {lamps} lit at the time it was worth a look. {detective} looked at {elsewhere}.',
      'When {detective} came to move in round {round} the squad had {lamps} lit, {fugitive} was {where}, and the {ticket} ticket that would have ended it was in hand. {detective} went to {elsewhere}.',
      'The arrest was one {ticket} ticket from {detective} in round {round}, with {lamps} lit at that moment to point the way. {elsewhere} got the visit instead.',
    ],
  },
  'missed-many': {
    title: 'Lost in the lamps',
    lines: [
      '{detective} was one {ticket} ticket from {fugitive} in round {round} and went to {elsewhere}. With {lamps} lit at the time, nobody could call it a mistake.',
      'The arrest was one {ticket} ticket from {detective} in round {round}. With {lamps} lit when the turn came, there was no telling.',
      'Round {round}, with {detective} to move: {fugitive} {where}, one {ticket} ticket away, and {lamps} lit. {detective} tried {elsewhere}.',
    ],
  },
  'no-ticket': {
    title: 'The wrong tickets',
    lines: [
      '{detective} stood one stop from {fugitive} in round {round}, and the only way across was by {ticket}. {detective} had no such ticket left.',
      'Round {round}: {fugitive} {where}, {detective} one stop away, and not one {ticket} ticket left to get there.',
      'One {ticket} ticket would have ended it in round {round}. {detective} had none when the turn came, with {lamps} lit and {fugitive} {where}.',
    ],
  },
  'widest-search': {
    title: 'Anybody’s guess',
    lines: [
      'In round {round} the squad had {lamps} lit before a detective moved. {fugitive} was {where}.',
      'Round {round}, before the squad replied: {lamps} lit, and the right one was {stop}.',
      'The squad had {lamps} to choose from once {fugitive} had moved in round {round}. The right one was {stop}.',
    ],
  },
  caught: {
    title: 'The arrest',
    lines: [
      '{detective} arrived {where} in round {round}. {fugitive} was already there.',
      'It ended {where} in round {round}. {detective} had {lamps} to pick from and picked the right one.',
      'Round {round}, {stop}. {detective} made the arrest, and the file was closed.',
      '{fugitive} was {where} when {detective} got there in round {round}. That was the end of the chase.',
    ],
  },
  cornered: {
    title: 'Cornered',
    lines: [
      'No arrest was needed. By round {round}, {detective} stood in every way out of {stop}, and {fugitive} had nowhere to go.',
      '{fugitive} reached {stop} in round {round}, and by the end of the round every way out was taken. {detective} had closed the last of them.',
      'Round {round}: {fugitive} {where}, with a ticket in hand and nowhere to spend it. {detective} had seen to that.',
    ],
  },
  escaped: {
    title: 'Got clean away',
    lines: [
      '{fugitive} lasted all {rounds}. The last sighting was {where}, with {detective} nearest and {gap} short.',
      'After {rounds} {fugitive} was still at large {where}. The nearest detective, {detective}, was {gap} away.',
      'The last move ended {where}, in full view. {detective} was nearest, {gap} off, and the squad was out of rounds.',
    ],
  },
  stranded: {
    title: 'The squad stranded',
    lines: [
      'By round {round} no detective had a move left to make. {fugitive} was {where} and did not need one.',
      'The chase stopped in round {round} because the squad could not go on. {fugitive}, {where}, could.',
      'Round {round}: every detective was stuck. {fugitive} won from {stop} without taking another step.',
    ],
  },
};

/** Each stands under its player's name, so none repeats it. */
const credits: Record<Credit['kind'], ReviewEntry> = {
  arrest: {
    title: 'Arresting officer',
    lines: [
      'Made the arrest {where} in round {round}.',
      'Reached {stop} in round {round} and found {fugitive} in.',
      'Was {where} in round {round} when it counted. So was {fugitive}.',
    ],
  },
  door: {
    title: 'Held the door',
    lines: [
      'Stood in a way out of {stop} in round {round}. It was enough.',
      'Blocked a way out of {stop} and left {fugitive} to work out the rest.',
      'Made no arrest and did not need to. Was standing in the way in round {round}.',
      'Held one of the ways out of {stop} in round {round}, and that was that.',
      'Was one of the reasons {fugitive} could not leave {stop}.',
    ],
  },
  'lamps-out': {
    title: 'Most lamps out',
    lines: [
      'Accounted for {lamps}, more than anyone else on the squad.',
      'Ruled out {lamps}. Nobody ruled out more.',
      'Answered for {lamps}. Somebody has to be in the places where {fugitive} is not.',
    ],
  },
  'lamps-dark': {
    title: 'Lamps out',
    lines: [
      'Ruled out {lamps} the slow way, by being there.',
      'Crossed {lamps} off the map in person.',
      'Accounted for {lamps}. {fugitive} was elsewhere.',
      'Was there to rule out {lamps}.',
      'Ruled out {lamps}. Not there either.',
    ],
  },
  lead: {
    title: 'Leading the pack',
    lines: [
      'The nearest detective at the end of {rounds}.',
      'Ended {rounds} nearer to {fugitive} than the rest of the squad.',
      'Was the squad’s nearest for {rounds}. {fugitive} kept looking back.',
      'Closest of the squad when {rounds} ended.',
      'At the end of {rounds}, the detective {fugitive} had most reason to watch.',
    ],
  },
  nearest: {
    title: 'Nearest of all',
    lines: [
      'Came nearer than anyone: {gap} away in round {round}.',
      'Was {gap} from {fugitive} at the end of round {round}. Nobody got closer.',
      'Got within {gap} in round {round}, the squad’s best.',
    ],
  },
  heels: {
    title: 'On the heels',
    lines: [
      'Ended {rounds} one stop from {fugitive}.',
      'Finished {rounds} one stop behind {fugitive}. It is the hardest stop to make up.',
      'Finished {rounds} next door to {fugitive}, which is persistence.',
      'Stood next door to {fugitive} when {rounds} ended. The door stayed shut.',
      'One stop short of {fugitive} at the end of {rounds}. Close is a kind of evidence.',
    ],
  },
  'best-approach': {
    title: 'Best approach',
    lines: [
      'Nearest in round {round}, at {gap}.',
      'Got within {gap} in round {round}, and no nearer.',
      'Closest in round {round}: {gap} away.',
      'Was {gap} away in round {round}. That was the high point.',
      'Round {round} was the nearest of it: {gap} away.',
    ],
  },
  'far-side': {
    title: 'The far side',
    lines: [
      'Never nearer than {gap}. Somebody has to mind the far side of the map.',
      'Kept {gap} or more from {fugitive} all night. The far side of the map was never safer.',
      'Best approach: {gap}. The streets searched were, at least, thoroughly searched.',
      'Came within {gap} of {fugitive} and no nearer. The view from there was excellent.',
      'Was never less than {gap} from the chase. Every squad needs a perimeter.',
    ],
  },
  'next-door': {
    title: 'Hidden in plain sight',
    lines: [
      'Ended {rounds} one stop from a detective and was not disturbed.',
      'Spent {rounds} next door to a detective. Nobody knocked.',
      'Sat one stop from a detective at the end of {rounds}. The detective had other plans.',
    ],
  },
  pinned: {
    title: 'One lamp, no arrest',
    lines: [
      'Was down to a single lamp {times}, and was gone before anyone arrived.',
      'Slipped a one-lamp net {times}.',
      'Sat under the only lamp lit {times}. Nobody came.',
    ],
  },
  'out-of-reach': {
    title: 'Out of reach',
    lines: [
      'No detective came nearer than {gap}.',
      'Kept the whole squad at {gap} or more, all night.',
      'The nearest anyone came was {gap}. Nobody saw the colour of the coat.',
    ],
  },
  'widest-net': {
    title: 'Lamps everywhere',
    lines: [
      'Had the squad lighting {lamps} at once in round {round}.',
      'In round {round} the squad had {lamps} lit. One of them was right.',
      'Stretched the search to {lamps} in round {round}.',
    ],
  },
  'on-the-run': {
    title: 'On the run',
    lines: [
      'At large for {rounds}.',
      'Lasted {rounds} with the whole squad looking.',
      'Stayed loose for {rounds}. Some nights are shorter than others.',
    ],
  },
};

const labels = {
  name: 'The Reconstruction',
  open: 'Reconstruct the chase',
  back: 'Back to the front page',
  page: 'Front page',
  map: 'Map of the chase',
  reach: 'How near the squad came',
  recentre: 'Re-centre the map',
  moments: 'Turning points',
  credits: 'For the record',
  round: 'Round',
  lineUp: 'The line-up',
  previous: 'Previous round',
  next: 'Next round',
  play: 'Play',
  pause: 'Pause',
  ticket: 'Ticket',
  sighting: 'Sighting',
  moment: 'Turning point',
  arrest: 'arrest',
};

const chart = {
  title: 'The net',
  lamps: 'Lamps lit',
  gap: 'Nearest detective',
};

function words(facts: ReviewFacts): Words {
  const { theme, round, detectives, tickets, stop, elsewhere } = facts;
  return {
    fugitive: themes[theme].culprit,
    detective: detectives && allOf(detectives.map(({ name }) => name)),
    stop: stop && labelOf(stop),
    where: stop && whereOnTheBoard(stop),
    elsewhere: elsewhere && labelOf(elsewhere),
    round: round === undefined ? undefined : String(round),
    span: round === undefined ? undefined : `rounds ${round - 1} and ${round}`,
    rounds: facts.rounds === undefined ? undefined : rounds(facts.rounds),
    times: facts.times === undefined ? undefined : times(facts.times),
    lamps: facts.lamps === undefined ? undefined : lamps(facts.lamps),
    count: facts.lamps === undefined ? undefined : String(facts.lamps),
    was: facts.was === undefined ? undefined : lamps(facts.was),
    gap: facts.gap === undefined ? undefined : stops(facts.gap),
    ticket: tickets && eitherOf(tickets.map((kind) => ticket(theme, kind))),
  };
}

const header = (theme: ThemeName, free: boolean) => {
  const fugitive = themes[theme].culprit;
  return {
    kicker: `${career.issuers[theme]} · ${free ? 'Still at large' : 'Case closed'}`,
    standfirst: `Where ${fugitive} really was, against what the squad believed.`,
    truth: `Where ${fugitive} really was`,
    belief: `Lamps: where ${fugitive} could have been`,
  };
};

const lineUp = (stop: Stop, lit: number) =>
  `Nobody had moved yet. ${themes[stop.theme].culprit} was ${whereOnTheBoard(stop)}, and the squad had ${lamps(lit)} lit.`;

function round({ theme, round: number, of, sighting, by, hidden, stop, double, lit, end }: RoundFacts) {
  const fugitive = themes[theme].culprit;
  const ride = `took the ${ticket(theme, by)} to ${labelOf(stop)}`;
  return {
    name: `Round ${number} of ${of}${sighting ? ', a sighting' : ''}`,
    text: [
      hidden ? `${fugitive} showed the ${ticket(theme, 'secret')} ticket and ${ride}.` : `${fugitive} ${ride}.`,
      double === 'first' ? `The ${ticket(theme, 'double')} ticket made it the first of two moves.` : '',
      double === 'second' ? `It was the second move on the ${ticket(theme, 'double')} ticket.` : '',
      sighting ? 'Everybody saw it.' : '',
      lit === null ? '' : `By the end of the round the squad had ${lamps(lit)} lit.`,
      end?.gap === 'arrest' ? `${end.hunter.name} made the arrest.` : '',
      end && end.gap !== 'arrest' ? `Nearest detective: ${end.hunter.name}, ${stops(end.gap)} away.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

/** Under the button that opens the review. */
const hook = (at: number, title: string) => `Round ${at}: ${title.charAt(0).toLowerCase()}${title.slice(1)}`;

const inRounds = (what: string, at: readonly number[]) => {
  if (at.length === 0) return '';
  const many = at.length === 1 ? '' : 's';
  return ` ${what}${many} in round${many} ${allOf(at.map(String))}.`;
};

/** For readers who can't see the chart. */
const timeline = (of: number, sightings: readonly number[], turningPoints: readonly number[]) =>
  `A chase of ${rounds(of)}.${inRounds('Sighting', sightings)}${inRounds('Turning point', turningPoints)}`;

function net({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} in round ${widest.round}`
      : `most in round ${widest.round}, with ${lamps(widest.lamps)}, and fewest in round ${tightest.round}, with ${lamps(tightest.lamps)}`;
  const reach = nearest
    ? ` Short of an arrest, no round ended with a detective closer than ${stops(nearest.gap)}; round ${nearest.round} ended that close.`
    : '';
  return `${chart.lamps} at the end of each round${sightingsAside ? ', sightings aside' : ''}: ${range}.${reach}`;
}

export const review = { moments, credits, labels, chart, words, header, lineUp, round, hook, timeline, net, stops };
