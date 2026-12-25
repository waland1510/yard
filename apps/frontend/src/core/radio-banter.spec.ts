import { FULL_GAME, type Move, type MoveType, type Player, type RoleType } from '@yard/shared-utils';
import { getConnections } from '../game/connections';
import { BAKER_STREET, BANK, COVENT_GARDEN, isRevealRound, LANDMARK_NAMES, movesUntilReveal } from './map-data';
import { automatedSeats, type Channel, isOnAir, type Remark, remarkAfter } from './radio-banter';
import {
  type Cue,
  PLACE_LINES,
  SHARED_SCRIPT,
  SHOWS,
  type Show,
  TEMPERAMENT,
  THEME_SCRIPTS,
  type Voice,
  voiceOf,
} from './radio-lines';
import { getTheme, THEME_NAMES, THEMES, type ThemeName } from './theme-registry';

const WITH_RADIO = THEME_NAMES.filter((theme) => !SHOWS[theme]);
const SQUAD: readonly RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'];
const EVERYONE: readonly RoleType[] = [...SQUAD, 'culprit'];
const STARTS = [13, 26, 29, 34, 50, 53, 91, 94, 103, 112, 117, 132, 138, 141, 155, 174, 197, 198];
const GAMES = 30;

function showOf(theme: ThemeName): Show {
  const show = SHOWS[theme];
  if (!show) throw new Error(`Nobody follows the chase in ${theme}`);
  return show;
}

const channelOf = (name: string, theme: ThemeName = 'classic', seats = EVERYONE): Channel => ({
  name,
  theme: getTheme(theme),
  players: [],
  automated: new Set(seats),
});

function dice(seed: number) {
  let state = seed + 1;
  return (sides: number) => {
    state = (state * 48271) % 2147483647;
    return state % sides;
  };
}

/** A full game of legal wandering: 24 moves for Mr. X, five replies to each turn. */
function wholeGame(seed: number): Move[] {
  const roll = dice(seed);
  const at = new Map(EVERYONE.map((role, i) => [role, STARTS[(seed + i * 3) % STARTS.length]]));
  const spent = new Map<string, number>();
  const moves: Move[] = [];
  let doubles = 2;
  let secrets = 5;
  const step = (role: RoleType, extra: Partial<Move> = {}) => {
    const taken = new Set(at.values());
    const left = { taxi: 10, bus: 8, underground: 4, river: 0 };
    const ways = getConnections(at.get(role) ?? 1, role === 'culprit').filter(
      ({ targetNodeId, kind }) =>
        !taken.has(targetNodeId) && (role === 'culprit' || (spent.get(role + kind) ?? 0) < left[kind])
    );
    if (ways.length === 0) return;
    const { kind, targetNodeId } = ways[roll(ways.length)];
    spent.set(role + kind, (spent.get(role + kind) ?? 0) + 1);
    at.set(role, targetNodeId);
    moves.push({ role, type: kind, position: targetNodeId, ...extra });
  };
  for (let round = 1; round <= 24; round++) {
    const secret = secrets > 0 && roll(5) === 0;
    if (secret) secrets--;
    const double = doubles > 0 && round < 24 && roll(9) === 0;
    step('culprit', { secret, double });
    if (double) {
      doubles--;
      round++;
      step('culprit');
    }
    for (const role of SQUAD) step(role);
  }
  return moves;
}

const listen = (moves: readonly Move[], channel: Channel) =>
  moves.flatMap((_, i) => remarkAfter(moves.slice(0, i + 1), channel) ?? []);

const roundsIn = (moves: readonly Move[]) => moves.filter(({ role }) => role === 'culprit').length;

const hop = (type: MoveType, position = 1, extra: Partial<Move> = {}): Move => ({
  role: 'culprit',
  type,
  position,
  ...extra,
});

/** Everything that might be said about one moment, over many different channels. */
function chorus(moves: readonly Move[], theme: ThemeName = 'classic', seats = EVERYONE): Remark[] {
  return Array.from({ length: 150 }, (_, i) => remarkAfter(moves, channelOf(`case-${i}`, theme, seats))).filter(
    (remark) => remark !== null
  );
}

describe('remarkAfter over whole games', () => {
  const games = Array.from({ length: GAMES }, (_, seed) => {
    const moves = wholeGame(seed);
    return { moves, remarks: listen(moves, channelOf(`game-${seed}`)) };
  });

  it('remarkAfter_overWholeGames_speaksAboutOnceEveryRoundOrTwo', () => {
    for (const { moves, remarks } of games) {
      const roundsPerRemark = roundsIn(moves) / remarks.length;
      expect(roundsPerRemark).toBeGreaterThan(1);
      expect(roundsPerRemark).toBeLessThan(2.4);
    }
    const remarks = games.reduce((sum, game) => sum + game.remarks.length, 0);
    const rounds = games.reduce((sum, { moves }) => sum + roundsIn(moves), 0);
    expect(rounds / remarks).toBeGreaterThan(1.3);
    expect(rounds / remarks).toBeLessThan(2);
  });

  it('remarkAfter_overWholeGames_neverRepeatsALine', () => {
    for (const { remarks } of games) {
      expect(new Set(remarks.map(({ text }) => text)).size).toBe(remarks.length);
    }
  });

  it('remarkAfter_acrossManyGames_usesMostOfTheScript', () => {
    const heard = new Set(games.flatMap(({ remarks }) => remarks.map(({ text }) => text)));
    expect(heard.size).toBeGreaterThan(130);
  });

  it('remarkAfter_overWholeGames_leavesSilenceBetweenRemarks', () => {
    for (const { moves, remarks } of games) {
      const surfaced = ({ id }: Remark) =>
        moves[id - 1].role === 'culprit' && isRevealRound(roundsIn(moves.slice(0, id)), FULL_GAME);
      remarks.slice(1).forEach((remark, i) => {
        if (surfaced(remark)) return;
        expect(remark.id - remarks[i].id).toBeGreaterThanOrEqual(surfaced(remarks[i]) ? 9 : 5);
      });
    }
  });

  it('remarkAfter_beforeASighting_keepsTheAirClear', () => {
    for (const { moves, remarks } of games) {
      for (const { id } of remarks) {
        const { role, double } = moves[id - 1];
        expect(double).not.toBe(true);
        if (role !== 'culprit') expect(movesUntilReveal(roundsIn(moves.slice(0, id)), FULL_GAME)).not.toBe(1);
      }
    }
  });

  it('remarkAfter_overWholeGames_givesEveryoneAVoice', () => {
    for (const { remarks } of games) {
      expect(new Set(remarks.map(({ role }) => role)).size).toBeGreaterThanOrEqual(5);
    }
  });

  it.each(WITH_RADIO)('remarkAfter_in_%s_fillsEveryBlankAndStaysShort', (theme) => {
    for (const { moves } of games.slice(0, 12)) {
      for (const { text, name } of listen(moves, channelOf('themed', theme))) {
        expect(text).not.toMatch(/[{}]|undefined|\s{2}/);
        expect(text.length).toBeLessThanOrEqual(100);
        expect(JSON.stringify(THEMES[theme].characters)).toContain(name);
      }
    }
  });
});

describe('remarkAfter secrecy', () => {
  it('remarkAfter_whenHiddenPositionsDiffer_saysExactlyTheSame', () => {
    for (let seed = 0; seed < GAMES; seed++) {
      const moves = wholeGame(seed);
      let round = 0;
      const elsewhere = moves.map((move) => {
        if (move.role !== 'culprit' || isRevealRound(++round, FULL_GAME)) return move;
        return { ...move, position: [BANK, COVENT_GARDEN, BAKER_STREET][round % 3] };
      });
      expect(elsewhere).not.toEqual(moves);
      expect(listen(elsewhere, channelOf(`game-${seed}`))).toEqual(listen(moves, channelOf(`game-${seed}`)));
    }
  });

  it('remarkAfter_whenAHiddenTicketPaidForAnotherRide_saysExactlyTheSame', () => {
    const squad = SQUAD.map((role): Move => ({ role, type: 'taxi', position: 2 }));
    const rides: readonly Move[] = [
      hop('river'),
      hop('river', 1, { secret: true }),
      hop('underground', 1, { secret: true }),
      hop('taxi', 1, { secret: true }),
    ];
    for (let i = 0; i < 40; i++) {
      const answers = rides.map((ride) =>
        listen([hop('taxi'), hop('taxi'), hop('taxi', BANK), ...squad, ride], channelOf(`case-${i}`))
      );
      for (const answer of answers) expect(answer).toEqual(answers[0]);
    }
  });

  it('remarkAfter_whenJoiningLateOrRosterReordered_hearsTheSameRemark', () => {
    const moves = wholeGame(4);
    const live = listen(moves, channelOf('shared'));
    const reordered = listen(moves, channelOf('shared', 'classic', [...EVERYONE].reverse()));
    expect(reordered).toEqual(live);
    expect(listen(moves, channelOf('another'))).not.toEqual(live);
  });
});

describe('remarkAfter speakers', () => {
  it('remarkAfter_withHumansAtTheTable_neverSpeaksForThem', () => {
    const seats: readonly RoleType[] = ['detective3', 'detective5'];
    for (let seed = 0; seed < 10; seed++) {
      const roles = listen(wholeGame(seed), channelOf(`game-${seed}`, 'classic', seats)).map(({ role }) => role);
      expect(roles.length).toBeGreaterThan(5);
      expect(roles.every((role) => role !== null && seats.includes(role))).toBe(true);
    }
  });

  it('remarkAfter_withNobodyAutomated_staysSilent', () => {
    expect(listen(wholeGame(1), channelOf('full', 'classic', []))).toEqual([]);
  });

  it('remarkAfter_whenOnlyMrXIsAutomated_tauntsAfterASighting', () => {
    const taunts = chorus([hop('taxi'), hop('bus'), hop('taxi', BANK)], 'classic', ['culprit']);
    expect(taunts).toHaveLength(150);
    expect(new Set(taunts.map(({ role }) => role))).toEqual(new Set(['culprit']));
  });

  it('remarkAfter_atASighting_namesThePlace', () => {
    const sighting = chorus([hop('taxi'), hop('bus'), hop('taxi', BANK)], 'classic', SQUAD);
    expect(sighting.every(({ text }) => /\bat Bank\b/i.test(text))).toBe(true);
    const street = chorus([hop('taxi'), hop('bus'), hop('taxi', 84)], 'classic', SQUAD);
    expect(street.every(({ text }) => /\bon Pickpocket Lane\b/i.test(text))).toBe(true);
  });

  it('remarkAfter_inOtherThemes_usesTheirNamesAndPronouns', () => {
    const spotted = chorus([hop('taxi'), hop('bus'), hop('taxi', BANK)], 'harry-potter').map(({ text }) => text);
    expect(spotted.some((text) => text.includes('Bellatrix'))).toBe(true);
    expect(spotted.join(' ')).not.toMatch(/Mr\. X|\b(he|him|his)\b/i);
  });

  it('remarkAfter_onADetectivesLastTicket_letsOnlyThatDetectiveMentionIt', () => {
    const tube: Move = { role: 'detective2', type: 'underground', position: 2 };
    const others = SQUAD.filter((role) => role !== 'detective2');
    const waits = [...others, ...others].map((role): Move => ({ role, type: 'taxi', position: 2 }));
    const moves = [hop('taxi'), tube, tube, ...waits, tube];
    const mentions = chorus(moves).filter(({ text }) => text.includes('Underground ticket'));
    expect(mentions.length).toBeGreaterThan(20);
    expect(mentions.every(({ role }) => role === 'detective2')).toBe(true);
  });
});

const player = (role: RoleType, extra: Partial<Player> = {}): Player => ({
  id: 1,
  role,
  position: 1,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
  ...extra,
});

describe('names on the air', () => {
  const [hunch, pearl] = THEMES.classic.characters.detectives.map(({ name }) => name);
  const table = [
    player('culprit', { username: 'AI_Moriarty', isAI: true }),
    player('detective1', { username: 'Ada' }),
    player('detective2', { username: 'AI_Biscuit', isAI: true }),
    player('detective3', { username: 'Bram', isAI: true }),
  ];
  const automated = EVERYONE.filter((role) => role !== 'detective1');
  const known = (name: string): Channel => ({ ...channelOf(name, 'classic', automated), players: table });
  const everyRemark = (moves: readonly Move[]) =>
    Array.from({ length: 150 }, (_, i) => remarkAfter(moves, known(`case-${i}`)) ?? []).flat();

  it('remarkAfter_byASquadWithNicknames_isSignedWithThem', () => {
    const { culprit, detectives } = THEMES.classic.characters;
    const signed = new Map(
      everyRemark([hop('taxi'), hop('bus'), hop('taxi', BANK)]).map(({ role, name }) => [role, name])
    );
    expect(Object.fromEntries(signed)).toEqual({
      culprit: culprit.name,
      detective2: 'Biscuit',
      detective3: detectives[2].name,
      detective4: detectives[3].name,
      detective5: detectives[4].name,
    });
  });

  it.each([
    ['anAiDetective', 'Biscuit', pearl, 'detective2'],
    ['aRealPerson', hunch, 'Ada', 'detective1'],
  ] as const)('remarkAfter_about %s_callsThem "%s"', (_, name, never, role) => {
    const waits = [...SQUAD, ...SQUAD].map((other): Move => ({ role: other, type: 'taxi', position: 2 }));
    const remarks = everyRemark([hop('taxi'), ...waits, { role, type: 'taxi', position: COVENT_GARDEN }]);
    const mentions = remarks.filter(({ text }) => text.includes(name));
    expect(mentions.length).toBeGreaterThan(10);
    expect(mentions.filter((remark) => remark.role === role)).toEqual([]);
    expect(remarks.filter(({ text }) => text.includes(never))).toEqual([]);
  });

  it('remarkAfter_whateverAnybodyIsCalled_isTheSameRemarkAtTheSameMoment', () => {
    const heard = (channel: Channel) =>
      listen(wholeGame(2), channel).map(({ id, role, text }) => [id, role, text.replaceAll('Biscuit', pearl)]);
    expect(heard(known('shared'))).toEqual(heard(channelOf('shared', 'classic', automated)));
  });
});

describe('automatedSeats', () => {
  const table = { channel: 'abc', viewer: 'culprit' as const, humans: new Set<string>() };

  it('automatedSeats_inARealGame_countsOnlySeatsGivenToTheAi', () => {
    const roster = [
      player('culprit', { isAI: true }),
      player('detective1', { isAI: true }),
      player('detective2', { username: 'AI_detective2' }),
      player('detective3', { username: 'Olha' }),
      player('detective4'),
    ];
    expect([...automatedSeats(roster, table)]).toEqual(['detective1', 'detective2']);
  });

  it('automatedSeats_whenSomebodyTookAnAiSeat_leavesThemAlone', () => {
    const roster = [player('detective1', { isAI: true }), player('detective2', { isAI: true })];
    expect([...automatedSeats(roster, { ...table, humans: new Set(['detective1']) })]).toEqual(['detective2']);
  });

  it('automatedSeats_inADemo_countsEveryoneButTheViewer', () => {
    const roster = [player('culprit'), player('detective1', { username: 'Ada' })];
    expect([...automatedSeats(roster, { ...table, channel: 'mock-manhunt' })]).toEqual(['detective1']);
  });
});

describe('radio script', () => {
  const linesIn = (script: (typeof THEME_SCRIPTS)[ThemeName]) =>
    Object.values(script).flatMap((voices) => Object.values(voices).flat());
  const voices = Object.keys(TEMPERAMENT) as Voice[];

  it.each(WITH_RADIO)('script_for_%s_hasOverAHundredLinesWithNoneTwice', (theme) => {
    const lines = [...linesIn(SHARED_SCRIPT), ...linesIn(THEME_SCRIPTS[theme]), ...Object.values(PLACE_LINES).flat()];
    expect(lines.length).toBeGreaterThan(160);
    expect(new Set(lines).size).toBe(lines.length);
  });

  it.each(WITH_RADIO)('script_for_%s_givesEveryDetectiveSomethingForEveryCue', (theme) => {
    const cues: readonly Cue[] = ['taxi', 'bus', 'underground', ...(Object.keys(SHARED_SCRIPT) as Cue[])];
    expect(new Set(SQUAD.map((role) => voiceOf(role, theme))).size).toBe(5);
    for (const voice of voices.filter((name) => name !== 'fugitive')) {
      for (const cue of cues) {
        const lines = [...(SHARED_SCRIPT[cue]?.[voice] ?? []), ...(THEME_SCRIPTS[theme][cue]?.[voice] ?? [])];
        expect(lines, `${voice} ${cue}`).not.toHaveLength(0);
      }
    }
  });
});

describe.each([
  { theme: 'hunger-games', runner: 'Snow', first: 'Katniss', second: 'Peeta' },
  { theme: 'toronto', runner: 'raccoon', first: 'Queenie', second: 'Duff' },
] as const)('remarkAfter in $theme, where a show follows the chase', ({ theme, runner, first, second }) => {
  const show = showOf(theme);
  const games = Array.from({ length: GAMES }, (_, seed) => {
    const moves = wholeGame(seed);
    return { moves, remarks: listen(moves, channelOf(`game-${seed}`, theme)) };
  });
  const lines = games.flatMap(({ remarks }) => remarks.flatMap(({ text, reply }) => [text, reply?.text ?? '']));

  it('liveShow_overWholeGames_isOneExchangeEveryRoundOrTwo', () => {
    for (const { moves, remarks } of games) {
      const roundsPerRemark = roundsIn(moves) / remarks.length;
      expect(roundsPerRemark).toBeGreaterThan(1);
      expect(roundsPerRemark).toBeLessThan(2.4);
      expect(new Set(remarks.map(({ text }) => text)).size).toBe(remarks.length);
    }
  });

  it('liveShow_everyExchange_isOpenedByTheHostAndAnsweredByTheFoil', () => {
    for (const { role, name, reply } of games.flatMap(({ remarks }) => remarks)) {
      expect(role).toBeNull();
      expect([name, reply?.name]).toEqual([show.host, show.foil]);
    }
    for (const line of lines) {
      expect(line).not.toMatch(/[{}]|undefined|\s{2}/);
      expect(line.length).toBeGreaterThan(0);
      expect(line.length).toBeLessThanOrEqual(110);
    }
  });

  it('liveShow_whoeverRuns_isTheWorldsOwnFugitive', () => {
    const said = lines.join(' ');
    expect(said).toContain(runner);
    expect(said).not.toMatch(/\bshe’s\b/i);
  });

  it('liveShow_withOnlyPeopleAtTheTable_isStillOnTheAir', () => {
    const { moves, remarks } = games[0];
    expect(isOnAir(theme, new Set())).toBe(true);
    expect(isOnAir('classic', new Set())).toBe(false);
    expect(listen(moves, channelOf('game-0', theme, []))).toEqual(remarks);
  });

  it('liveShow_whenHiddenPositionsDiffer_saysExactlyTheSame', () => {
    const { moves } = games[1];
    let round = 0;
    const moved = moves.map((move) => {
      if (move.role !== 'culprit') return move;
      round++;
      return isRevealRound(round, FULL_GAME) ? move : { ...move, position: BANK };
    });
    expect(listen(moved, channelOf('game-1', theme))).toEqual(games[1].remarks);
  });

  it('liveShow_acrossManyGames_usesMostOfTheScript', () => {
    const heard = new Set(games.flatMap(({ remarks }) => remarks.map(({ text }) => text)));
    expect(heard.size).toBeGreaterThan(65);
  });

  it('liveShow_aboutADetective_usesANicknameTheSquadWasGiven', () => {
    const players = SQUAD.map((role) =>
      player(role, { username: role === 'detective1' ? 'AI_Mags' : undefined, isAI: true })
    );
    const named = games.flatMap(({ moves }, seed) =>
      listen(moves, { ...channelOf(`game-${seed}`, theme, SQUAD), players })
    );
    const about = named.flatMap(({ text, reply }) => [text, reply?.text ?? '']).join(' ');
    expect(about).toContain('Mags');
    expect(about).not.toContain(first);
    expect(about).toContain(second);
  });

  it('liveShow_places_haveAnExchangeForEveryLandmark', () => {
    expect(Object.keys(show.places).map(Number).sort()).toEqual(Object.keys(LANDMARK_NAMES).map(Number).sort());
  });

  it('liveShow_script_staysWithinALineOfSubtitlesAndNeverRepeatsAnOpener', () => {
    const exchanges = [...Object.values(show.script).flat(), ...Object.values(show.places).flat()];
    for (const line of exchanges.flat()) expect(line.length, line).toBeLessThanOrEqual(95);
    const openers = exchanges.map(([opener]) => opener);
    expect(new Set(openers).size).toBe(openers.length);
  });
});
