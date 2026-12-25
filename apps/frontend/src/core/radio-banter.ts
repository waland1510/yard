import {
  type GameRules,
  isAIName,
  type Move,
  type MoveType,
  type Player,
  type RoleType,
  rulesFor,
} from '@yard/shared-utils';
import { fill } from '../i18n/grammar';
import { wording } from '../i18n/wording';
import { characterPerson, DETECTIVES, gendersOf, personOf } from './cast';
import { isRevealRound, LANDMARK_NAMES, movesUntilReveal } from './map-data';
import {
  type Cue,
  PLACE_LINES,
  type RadioFacts,
  SHARED_SCRIPT,
  SHOWS,
  type Show,
  TEMPERAMENT,
  THEME_SCRIPTS,
  voiceOf,
} from './radio-lines';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

export interface Remark {
  /** The length of the log it answers, so each is unique within a game. */
  id: number;
  /** Null for a presenter, who has no seat in the game. */
  role: RoleType | null;
  name: string;
  temperament: string;
  /** Empty for a presenter, whom the screen draws itself. */
  portrait: string;
  text: string;
  /** The second presenter's answer. */
  reply?: { name: string; text: string };
}

export interface Channel {
  /** The game's code. */
  name: string;
  theme: Theme;
  players: readonly Player[];
  /** The seats nobody is sitting in. Only they may talk. */
  automated: ReadonlySet<RoleType>;
}

type Ride = Exclude<MoveType, 'river'>;

/** A move as everyone at the table knows it. Every remark is chosen from these alone. */
interface PublicMove {
  role: RoleType;
  /** Null when he hid his ticket. A ferry always costs a hidden one. */
  ride: Ride | null;
  double: boolean;
  /** Null while Mr. X is out of sight. */
  node: number | null;
  /** How many moves Mr. X has made. */
  round: number;
}

interface Moment {
  cue: Cue;
  weight: number;
  about?: Omit<RadioFacts, 'theme'>;
  speakers: readonly RoleType[];
  /** Lines anyone may use here, on top of the speaker's own. */
  extra?: readonly string[];
}

const REST = { least: 5, spread: 4 };
/** Moves of quiet that even a hidden ticket or a double has to respect. */
const SHORT_REST = 5;
/** AI players keep moving while the sighting plays, so its remark starts about this many moves late. */
const FILM_MOVES = 4;
const PROMPT_CHANCE = 0.7;
const IDLE_CHANCE = 0.2;
const STREAK = 3;
const QUIET_ROUNDS = 3;
const LATE = 19 / 24;

interface Table {
  channel: string;
  viewer: RoleType | null;
  /** Seats known to hold a person, whatever the roster says. */
  humans: ReadonlySet<string>;
}

export function automatedSeats(players: readonly Player[], { channel, viewer, humans }: Table): Set<RoleType> {
  // Demos have no server to mark seats, but only ever one person in them.
  const demo = channel.startsWith('mock');
  const automated = players.filter(({ role, isAI, username }) => {
    if (role === viewer || humans.has(role)) return false;
    return demo || !!isAI || isAIName(username);
  });
  return new Set(automated.map(({ role }) => role));
}

/** Real people go by their characters' names on the radio, because the lines need to know a "he" from a "she". */
const onAir = (role: RoleType, { players, theme, automated }: Channel) =>
  automated.has(role) ? personOf(role, players, theme) : characterPerson(theme, role);

function publicLog(moves: readonly Move[], rules: GameRules): PublicMove[] {
  let round = 0;
  return moves.flatMap(({ role, type, secret, double, position }) => {
    if (!role) return [];
    if (role === 'culprit') round++;
    return {
      role,
      ride: secret || type === 'river' ? null : type,
      double: !!double,
      node: role !== 'culprit' || isRevealRound(round, rules) ? position : null,
      round,
    };
  });
}

/** The same channel and moment give the same number on every device. */
function chance(...seed: readonly (string | number)[]): number {
  let hash = 0x811c9dc5;
  for (const char of seed.join(':')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

function pick<T>(options: readonly T[], roll: number): T {
  return options[Math.floor(roll * options.length)];
}

function ticketsLeft(log: readonly PublicMove[], role: RoleType, ride: Ride, { tickets }: GameRules): number {
  const dealt = tickets[role === 'culprit' ? 'culprit' : 'detective'][`${ride}Tickets`];
  return dealt - log.filter((move) => move.role === role && move.ride === ride).length;
}

/** How many of the latest moves in a row pass the test. */
function runOf(trail: readonly PublicMove[], test: (move: PublicMove) => boolean): number {
  let run = 0;
  while (run < trail.length && test(trail[trail.length - 1 - run])) run++;
  return run;
}

function fugitiveMoments(log: readonly PublicMove[], { name: code, theme, automated }: Channel): Moment[] {
  const rules = rulesFor(code);
  const trail = log.filter(({ role }) => role === 'culprit');
  const { ride, node, round } = trail[trail.length - 1];
  const speakers = [...automated];
  if (node !== null) {
    return [{ cue: 'sighting', weight: 1, about: { stop: { node, theme: theme.id } }, speakers }];
  }
  if (trail[trail.length - 2]?.double) return [{ cue: 'double', weight: 1, speakers }];
  if (!ride) return [{ cue: 'secret', weight: 1, speakers }];
  if (round === 1) return [{ cue: 'opening', weight: 1, speakers }];

  const moments: Moment[] = [{ cue: ride, weight: 2, speakers }];
  const streak = runOf(trail, (move) => move.ride === ride);
  if (streak >= STREAK) {
    moments.push({ cue: 'streak', weight: 5, about: { ride, count: streak }, speakers });
  }
  const unseen = runOf(trail, (move) => move.node === null);
  if (unseen >= QUIET_ROUNDS) moments.push({ cue: 'quiet', weight: 2, about: { count: unseen }, speakers });
  if (movesUntilReveal(round, rules) === 1) moments.push({ cue: 'soon', weight: 3, speakers });
  if (round >= rules.rounds * LATE) {
    moments.push({ cue: 'late', weight: 4, about: { roundsLeft: rules.rounds - round }, speakers });
  }
  return moments;
}

function detectiveMoments(log: readonly PublicMove[], channel: Channel, idle: boolean): Moment[] {
  const { name: code, theme, automated } = channel;
  const { role, ride, node } = log[log.length - 1];
  const itself = automated.has(role) ? [role] : [];
  const squad = [...automated].filter((seat) => seat !== 'culprit');
  const moments: Moment[] = idle ? [{ cue: 'idle', weight: 2, speakers: squad }] : [];
  const left = ride && ticketsLeft(log, role, ride, rulesFor(code));
  if (ride && (left === 0 || left === 1)) {
    const cue = left ? 'last-ticket' : 'out-of-tickets';
    moments.push({ cue, weight: 4, about: { ride, mate: onAir(role, channel) }, speakers: itself });
  }
  if (node !== null && LANDMARK_NAMES[node]) {
    const about = { stop: { node, theme: theme.id }, mate: onAir(role, channel) };
    moments.push({ cue: 'arrive', weight: 4, about, speakers: itself, extra: PLACE_LINES[node] });
    moments.push({ cue: 'colleague', weight: 2, about, speakers: squad.filter((seat) => seat !== role) });
  }
  return moments;
}

function momentsAt(log: readonly PublicMove[], channel: Channel, spokeAt: number): Moment[] {
  const { role, double, node, round } = log[log.length - 1];
  const { name: seed } = channel;
  if (double) return [];
  const since = log.length - spokeAt;
  const rested = since >= REST.least + Math.floor(chance(seed, spokeAt, 'rest') * REST.spread);
  if (role !== 'culprit') {
    // The air stays clear before a sighting, so nothing is cut off by it.
    if (!rested || movesUntilReveal(round, rulesFor(seed)) === 1) return [];
    return detectiveMoments(log, channel, chance(seed, log.length, 'idle') < IDLE_CHANCE);
  }
  const moments = fugitiveMoments(log, channel);
  if (node !== null || rested) return moments;
  const striking = moments[0].cue === 'secret' || moments[0].cue === 'double';
  return striking && since >= SHORT_REST && chance(seed, log.length, 'prompt') < PROMPT_CHANCE ? moments : [];
}

interface Airtime {
  channel: Channel;
  /** A number from 0 to 1 for each purpose, the same on every device. */
  roll: (purpose: string) => number;
  said: Set<string>;
  recent: RoleType[];
}

type Words = Omit<Remark, 'id'>;

function seatSpeaks(
  { cue, speakers, extra = [], about }: Moment,
  { channel, roll, said, recent }: Airtime
): Words | null {
  const { theme } = channel;
  const options = speakers
    .map((role) => {
      const voice = voiceOf(role, theme.id);
      const own = [...(SHARED_SCRIPT[cue]?.[voice] ?? []), ...(THEME_SCRIPTS[theme.id][cue]?.[voice] ?? [])];
      return { role, voice, lines: [...own, ...extra].filter((line) => !said.has(line)) };
    })
    .filter(({ lines }) => lines.length > 0);
  if (options.length === 0) return null;
  const fresh = options.filter(({ role }) => !recent.includes(role));
  const { role, voice, lines } = pick(fresh.length > 0 ? fresh : options, roll('who'));
  const line = pick(lines, roll('line'));
  said.add(line);
  recent.unshift(role);
  recent.length = Math.min(recent.length, 2);
  const genders = gendersOf(theme.id, { me: role, x: 'culprit', mate: about?.mate?.role });
  const text = fill(line, wording().radio.words({ theme: theme.id, ...about }), genders);
  const { name } = onAir(role, channel);
  const { image } = characterFor(theme, role);
  return { role, name, temperament: TEMPERAMENT[voice], portrait: image, text };
}

const presentersOf =
  (show: Show) =>
  ({ cue, about }: Moment, { channel, roll, said }: Airtime): Words | null => {
    if (cue === 'colleague') return null;
    const { theme } = channel;
    const here = cue === 'arrive' && about?.stop ? (show.places[about.stop.node] ?? []) : [];
    const [local, general] = [here, show.script[cue]].map((lines) => lines.filter(([opener]) => !said.has(opener)));
    const lines = local.length > 0 ? local : general;
    if (lines.length === 0) return null;
    const [opener, answer] = pick(lines, roll('line'));
    said.add(opener);
    const words = wording().radio.words({ theme: theme.id, ...about });
    const genders = gendersOf(theme.id, { x: 'culprit', mate: about?.mate?.role });
    return {
      role: null,
      name: show.host,
      temperament: '',
      portrait: '',
      text: fill(opener, words, genders),
      reply: { name: show.foil, text: fill(answer, words, genders) },
    };
  };

/** Whether anything can ever be said: by an AI player, or by the presenters, who need nobody's seat. */
export const isOnAir = (theme: ThemeName, automated: ReadonlySet<RoleType>) => !!SHOWS[theme] || automated.size > 0;

/**
 * What comes over the radio once these moves have been played, or null for silence. The game so far
 * is replayed each time, so everyone hears the same remark however late they joined.
 */
export function remarkAfter(moves: readonly Move[], channel: Channel): Remark | null {
  const { theme, automated, name: seed } = channel;
  if (!isOnAir(theme.id, automated)) return null;
  const show = SHOWS[theme.id];
  const speak = show ? presentersOf(show) : seatSpeaks;
  // The roster may arrive in another order on another device.
  const seats = [...DETECTIVES, 'culprit' as const].filter((role) => automated.has(role));
  const ordered = { ...channel, automated: new Set(seats) };
  const log = publicLog(moves, rulesFor(seed));
  const said = new Set<string>();
  const recent: RoleType[] = [];
  let spokeAt = Number.NEGATIVE_INFINITY;
  let remark: Remark | null = null;

  for (let id = 1; id <= log.length; id++) {
    remark = null;
    const roll = (purpose: string) => chance(seed, id, purpose);
    const moments = momentsAt(log.slice(0, id), ordered, spokeAt)
      .map((moment) => ({ ...moment, rank: roll(moment.cue) ** (1 / moment.weight) }))
      .sort((a, b) => b.rank - a.rank);
    for (const moment of moments) {
      const words = speak(moment, { channel: ordered, roll, said, recent });
      if (!words) continue;
      spokeAt = moment.cue === 'sighting' ? id + FILM_MOVES : id;
      remark = { id, ...words };
      break;
    }
  }
  return remark;
}
