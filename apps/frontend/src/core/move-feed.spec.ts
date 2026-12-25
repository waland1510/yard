import { FULL_GAME, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { stopLabel } from './chase-story';
import { describeCover, describeJoin, describeMove, describeRename, pinLine } from './move-feed';
import { getTheme } from './theme-registry';

const classic = getTheme('classic');
const { culprit, detectives } = classic.characters;
const NOBODY: Player[] = [];

function culpritMoves(count: number): Move[] {
  return Array.from({ length: count }, (_, i) => ({ role: 'culprit', type: 'taxi', position: 10 + i }));
}

describe('moveFeed', () => {
  it('moveFeed_culpritOnHiddenRound_omitsPosition', () => {
    const move = { role: 'culprit' as const, type: 'bus' as const, position: 123 };
    const line = describeMove(move, culpritMoves(2), NOBODY, classic, FULL_GAME);
    expect(line.kind).toBe('info');
    expect(line.message).not.toContain(stopLabel(123, 'classic'));
    expect(line.message).toContain(classic.transportation.bus);
  });

  it('moveFeed_culpritOnRevealRound_showsPosition', () => {
    const move = { role: 'culprit' as const, type: 'taxi' as const, position: 123 };
    const line = describeMove(move, culpritMoves(3), NOBODY, classic, FULL_GAME);
    expect(line.kind).toBe('reveal');
    expect(line.message).toContain(stopLabel(123, 'classic'));
  });

  it('moveFeed_stationDispatch_requiresAPublicSightingInAnyWorld', () => {
    const move = { role: 'culprit' as const, type: 'bus' as const, position: 46, secret: true };
    const hidden = describeMove(move, [...culpritMoves(1), move], NOBODY, classic, FULL_GAME);
    expect(hidden.kind).toBe('info');
    expect(hidden.message).not.toContain('King');
    const visible = [...culpritMoves(2), move];
    expect(describeMove(move, visible, NOBODY, classic, FULL_GAME)).toEqual({
      kind: 'station-sighting',
      message: 'Mr. X spotted at King’s Cross · Round 3',
    });
    expect(describeMove(move, visible, NOBODY, getTheme('barbie'), FULL_GAME)).toEqual({
      kind: 'station-sighting',
      message: 'Dazzle spotted at King’s Cross · Round 3',
    });
    expect(describeMove({ ...move, role: 'detective1' }, visible, NOBODY, classic, FULL_GAME).kind).toBe('info');
  });

  it('moveFeed_culpritSecretTicket_hidesTransport', () => {
    const move = { role: 'culprit' as const, type: 'underground' as const, position: 50, secret: true };
    const line = describeMove(move, culpritMoves(1), NOBODY, classic, FULL_GAME);
    expect(line.message).toContain(classic.transportation.secret);
    expect(line.message).not.toContain(classic.transportation.underground);
  });

  it('moveFeed_detectiveMove_namesTransportAndDestination', () => {
    const move = { role: 'detective2' as const, type: 'bus' as const, position: 77 };
    const line = describeMove(move, [], NOBODY, classic, FULL_GAME);
    expect(line.message).toContain(classic.characters.detectives[1].name);
    expect(line.message).toContain(classic.transportation.bus);
    expect(line.message).toContain(stopLabel(77, 'classic'));
  });

  it('moveFeed_joinWithUsername_includesNameAndCharacter', () => {
    const line = describeJoin('culprit', 'dew', classic);
    expect(line.message).toBe(`dew joined as ${classic.characters.culprit.name}`);
  });
});

describe('names in the feed', () => {
  const seat = (role: RoleType, username?: string, isAI = false): Player => ({
    id: 1,
    role,
    username,
    isAI,
    position: 1,
    taxiTickets: 1,
    busTickets: 1,
    undergroundTickets: 1,
  });
  const table = [
    seat('culprit', 'Sam'),
    seat('detective1', 'Ada'),
    seat('detective2', 'AI_Biscuit', true),
    seat('detective3', 'AI_detective3', true),
  ];

  it.each([
    ['detective1', 'Ada'],
    ['detective2', 'Biscuit'],
    ['detective3', detectives[2].name],
  ] as const)('describeMove_by %s_isTheNewsOf "%s"', (role, name) => {
    const { message } = describeMove({ role, type: 'taxi', position: 77 }, [], table, classic, FULL_GAME);
    expect(message.startsWith(`${name} `)).toBe(true);
  });

  it.each([
    ['whileHidden', 2, 123],
    ['atASighting', 3, 123],
    ['atKingsCross', 3, 46],
  ])('describeMove_byMrX %s_neverSaysWhoPlaysHim', (_, round, position) => {
    const move = { role: 'culprit', type: 'taxi', position } as const;
    const { message } = describeMove(move, culpritMoves(round), table, classic, FULL_GAME);
    expect(message).toContain(culprit.name);
    expect(message).not.toContain('Sam');
  });

  it('pinLine_whoeverPins_saysTheirNameAndTheAliasOfMrX', () => {
    const line = pinLine({ role: 'detective1', node: 77 }, table, classic);
    expect(line.startsWith('Ada ')).toBe(true);
    expect(line).toContain(culprit.name);
    expect(line).not.toContain('Sam');
  });

  it.each([
    ['a nickname', 'AI_detective2', 'AI_Biscuit', detectives[1].name, 'Biscuit'],
    ['another nickname', 'AI_Kipper', 'AI_Biscuit', 'Kipper', 'Biscuit'],
    ['the name they came with', 'AI_Biscuit', 'AI_detective2', 'Biscuit', detectives[1].name],
    ['a new name of their own', 'Bram', 'Ace', 'Bram', 'Ace'],
  ])('describeRename_to %s_saysTheOldNameAndTheNew', (_, before, after, was, is) => {
    const line = describeRename('detective2', [seat('detective2', before)], [seat('detective2', after)], classic);
    expect(line?.kind).toBe('info');
    expect(line?.message).toMatch(new RegExp(`^${was} .*${is}`));
  });

  it('describeRename_ofTheOnePlayingMrX_isNoNews', () => {
    expect(describeRename('culprit', [seat('culprit', 'Sam')], [seat('culprit', 'Nell')], classic)).toBeNull();
  });

  it.each([
    ['the same', 'Bram', 'Bram'],
    ['their own character', 'AI_detective2', `AI_${detectives[1].name.toUpperCase()}`],
    ['a colleague', 'AI_detective2', 'AI_Ada'],
  ])('describeRename_to %s_isNoNews', (_, before, after) => {
    const others = [seat('culprit'), seat('detective1', 'Ada')];
    const roster = (username: string) => [...others, seat('detective2', username)];
    expect(describeRename('detective2', roster(before), roster(after), classic)).toBeNull();
  });

  it('describeCover_whenTheAiTakesOver_namesPeopleButNotNicknamedSeatsNobodyLeft', () => {
    const before = [seat('detective1', 'Ada'), seat('detective2', 'AI_Biscuit'), seat('detective3')];
    const after = before.map((player) => ({ ...player, isAI: true }));
    const lines = describeCover(before, after, classic);
    expect(lines).toHaveLength(1);
    expect(lines[0].message).toMatch(new RegExp(`^Ada .*${detectives[0].name}`));
  });
});
