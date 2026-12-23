import { type GameRules, type Move, type MoveType, type Player, type RoleType, rulesFor } from '@yard/shared-utils';
import { placeOf } from './chase-story';
import { isRevealRound, LANDMARK_NAMES, movesUntilReveal } from './map-data';
import { CASTING, type Cue, PLACE_LINES, SHARED_SCRIPT, TEMPERAMENT, THEME_SCRIPTS, type Voice } from './radio-lines';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

export interface Remark {
  /** The length of the log it answers, so each is unique within a game. */
  id: number;
  role: RoleType;
  name: string;
  temperament: string;
  portrait: string;
  text: string;
}

export interface Channel {
  /** The game's code. */
  name: string;
  theme: Theme;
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

type Words = Readonly<Record<string, string>>;

interface Moment {
  cue: Cue;
  weight: number;
  words?: Words;
  speakers: readonly RoleType[];
  /** Lines anyone may use here, on top of the speaker's own. */
  extra?: readonly string[];
}

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const PRONOUNS: Record<ThemeName, Words> = {
  classic: { he: 'he', him: 'him', his: 'his' },
  'harry-potter': { he: 'she', him: 'her', his: 'her' },
  barbie: { he: 'she', him: 'her', his: 'her' },
};
const DETECTIVES: readonly RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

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

/** The lobby names the seats it hands to the AI `AI_<role>`, as `castName` knows. */
export function automatedSeats(players: readonly Player[], { channel, viewer, humans }: Table): Set<RoleType> {
  // Demos have no server to mark seats, but only ever one person in them.
  const demo = channel.startsWith('mock');
  const automated = players.filter(({ role, isAI, username }) => {
    if (role === viewer || humans.has(role)) return false;
    return demo || !!isAI || !!username?.startsWith('AI_');
  });
  return new Set(automated.map(({ role }) => role));
}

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

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

function rideWord(theme: Theme, ride: Ride): string {
  const label = theme.transportation[ride];
  return theme.id === 'classic' && ride !== 'underground' ? label.toLowerCase() : label;
}

function fill(line: string, words: Words): string {
  return line.replace(/\{(\w+)\}/g, (_, key: string) => {
    const word = words[key.toLowerCase()] ?? '';
    return key === key.toLowerCase() ? word : capital(word);
  });
}

function voiceOf(role: RoleType, theme: Theme): Voice {
  return role === 'culprit' ? 'fugitive' : CASTING[theme.id][DETECTIVES.indexOf(role)];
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
    const { name, exact } = placeOf(node);
    const words = { place: name, where: `${exact ? 'at' : 'near'} ${name}` };
    return [{ cue: 'sighting', weight: 1, words, speakers }];
  }
  if (trail[trail.length - 2]?.double) return [{ cue: 'double', weight: 1, speakers }];
  if (!ride) return [{ cue: 'secret', weight: 1, speakers }];
  if (round === 1) return [{ cue: 'opening', weight: 1, speakers }];

  const moments: Moment[] = [{ cue: ride, weight: 2, speakers }];
  const streak = runOf(trail, (move) => move.ride === ride);
  if (streak >= STREAK) {
    const words = { ride: rideWord(theme, ride), n: NUMBERS[streak] ?? 'countless' };
    moments.push({ cue: 'streak', weight: 5, words, speakers });
  }
  const unseen = runOf(trail, (move) => move.node === null);
  if (unseen >= QUIET_ROUNDS) moments.push({ cue: 'quiet', weight: 2, words: { n: NUMBERS[unseen] }, speakers });
  if (movesUntilReveal(round, rules) === 1) moments.push({ cue: 'soon', weight: 3, speakers });
  if (round >= rules.rounds * LATE) {
    const left = rules.rounds - round;
    const words = { rounds: `${NUMBERS[left]} ${left === 1 ? 'round' : 'rounds'}` };
    moments.push({ cue: 'late', weight: 4, words, speakers });
  }
  return moments;
}

function detectiveMoments(
  log: readonly PublicMove[],
  { name: code, theme, automated }: Channel,
  idle: boolean
): Moment[] {
  const { role, ride, node } = log[log.length - 1];
  const itself = automated.has(role) ? [role] : [];
  const squad = [...automated].filter((seat) => seat !== 'culprit');
  const moments: Moment[] = idle ? [{ cue: 'idle', weight: 2, speakers: squad }] : [];
  const left = ride && ticketsLeft(log, role, ride, rulesFor(code));
  if (ride && (left === 0 || left === 1)) {
    const cue = left ? 'last-ticket' : 'out-of-tickets';
    moments.push({ cue, weight: 4, words: { ride: rideWord(theme, ride) }, speakers: itself });
  }
  const place = node === null ? undefined : LANDMARK_NAMES[node];
  if (node !== null && place) {
    const words = { place, mate: characterFor(theme, role).name };
    moments.push({ cue: 'arrive', weight: 4, words, speakers: itself, extra: PLACE_LINES[node] });
    moments.push({ cue: 'colleague', weight: 2, words, speakers: squad.filter((seat) => seat !== role) });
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

/**
 * What comes over the radio once these moves have been played, or null for silence. The game so far
 * is replayed each time, so everyone hears the same remark however late they joined.
 */
export function remarkAfter(moves: readonly Move[], channel: Channel): Remark | null {
  const { theme, automated, name: seed } = channel;
  if (automated.size === 0) return null;
  // The roster may arrive in another order on another device.
  const seats = [...DETECTIVES, 'culprit' as const].filter((role) => automated.has(role));
  const log = publicLog(moves, rulesFor(seed));
  const said = new Set<string>();
  const words: Words = { ...PRONOUNS[theme.id], x: characterFor(theme, 'culprit').name };
  let recent: RoleType[] = [];
  let spokeAt = Number.NEGATIVE_INFINITY;
  let remark: Remark | null = null;

  for (let id = 1; id <= log.length; id++) {
    remark = null;
    const moments = momentsAt(log.slice(0, id), { ...channel, automated: new Set(seats) }, spokeAt)
      .map((moment) => ({ ...moment, rank: chance(seed, id, moment.cue) ** (1 / moment.weight) }))
      .sort((a, b) => b.rank - a.rank);
    for (const { cue, speakers, extra = [], words: details } of moments) {
      const options = speakers
        .map((role) => {
          const voice = voiceOf(role, theme);
          const own = [...(SHARED_SCRIPT[cue]?.[voice] ?? []), ...(THEME_SCRIPTS[theme.id][cue]?.[voice] ?? [])];
          return { role, voice, lines: [...own, ...extra].filter((line) => !said.has(line)) };
        })
        .filter(({ lines }) => lines.length > 0);
      if (options.length === 0) continue;
      const fresh = options.filter(({ role }) => !recent.includes(role));
      const { role, voice, lines } = pick(fresh.length > 0 ? fresh : options, chance(seed, id, 'who'));
      const line = pick(lines, chance(seed, id, 'line'));
      const { name, image } = characterFor(theme, role);
      said.add(line);
      recent = [role, ...recent].slice(0, 2);
      spokeAt = cue === 'sighting' ? id + FILM_MOVES : id;
      const text = fill(line, { ...words, ...details });
      remark = { id, role, name, temperament: TEMPERAMENT[voice], portrait: image, text };
      break;
    }
  }
  return remark;
}
