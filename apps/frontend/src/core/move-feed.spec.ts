import { FULL_GAME, type Move } from '@yard/shared-utils';
import { stopLabel } from './chase-story';
import { describeJoin, describeMove } from './move-feed';
import { getTheme } from './theme-registry';

const classic = getTheme('classic');

function culpritMoves(count: number): Move[] {
  return Array.from({ length: count }, (_, i) => ({ role: 'culprit', type: 'taxi', position: 10 + i }));
}

describe('moveFeed', () => {
  it('moveFeed_culpritOnHiddenRound_omitsPosition', () => {
    const move = { role: 'culprit' as const, type: 'bus' as const, position: 123 };
    const line = describeMove(move, culpritMoves(2), classic, FULL_GAME);
    expect(line.kind).toBe('info');
    expect(line.message).not.toContain(stopLabel(123, 'classic'));
    expect(line.message).toContain(classic.transportation.bus);
  });

  it('moveFeed_culpritOnRevealRound_showsPosition', () => {
    const move = { role: 'culprit' as const, type: 'taxi' as const, position: 123 };
    const line = describeMove(move, culpritMoves(3), classic, FULL_GAME);
    expect(line.kind).toBe('reveal');
    expect(line.message).toContain(stopLabel(123, 'classic'));
  });

  it('moveFeed_stationDispatch_requiresAPublicSightingInAnyWorld', () => {
    const move = { role: 'culprit' as const, type: 'bus' as const, position: 46, secret: true };
    const hidden = describeMove(move, [...culpritMoves(1), move], classic, FULL_GAME);
    expect(hidden.kind).toBe('info');
    expect(hidden.message).not.toContain('King');
    const visible = [...culpritMoves(2), move];
    expect(describeMove(move, visible, classic, FULL_GAME)).toEqual({
      kind: 'station-sighting',
      message: 'Mr. X spotted at King’s Cross · Round 3',
    });
    expect(describeMove(move, visible, getTheme('barbie'), FULL_GAME)).toEqual({
      kind: 'station-sighting',
      message: 'Dazzle spotted at King’s Cross · Round 3',
    });
    expect(describeMove({ ...move, role: 'detective1' }, visible, classic, FULL_GAME).kind).toBe('info');
  });

  it('moveFeed_culpritSecretTicket_hidesTransport', () => {
    const move = { role: 'culprit' as const, type: 'underground' as const, position: 50, secret: true };
    const line = describeMove(move, culpritMoves(1), classic, FULL_GAME);
    expect(line.message).toContain(classic.transportation.secret);
    expect(line.message).not.toContain(classic.transportation.underground);
  });

  it('moveFeed_detectiveMove_namesTransportAndDestination', () => {
    const move = { role: 'detective2' as const, type: 'bus' as const, position: 77 };
    const line = describeMove(move, [], classic, FULL_GAME);
    expect(line.message).toContain(classic.characters.detectives[1].name);
    expect(line.message).toContain(classic.transportation.bus);
    expect(line.message).toContain(stopLabel(77, 'classic'));
  });

  it('moveFeed_joinWithUsername_includesNameAndCharacter', () => {
    const line = describeJoin('culprit', 'dew', classic);
    expect(line.message).toBe(`dew joined as ${classic.characters.culprit.name}`);
  });
});
