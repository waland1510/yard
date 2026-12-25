import { readMessage, readMove } from './read-message';

const read = (message: unknown) => readMessage(JSON.stringify(message));

describe('readMessage', () => {
  it.each(['', 'nonsense', 'null', '5', '"joinGame"', '[]', '{}', '{"type":5}'])(
    'readMessage_from%j_isNotAMessage',
    (raw) => {
      expect(readMessage(raw)).toBeNull();
    }
  );

  it('readMessage_fromAPage_comesThroughAsItWas', () => {
    const join = {
      type: 'joinGame',
      channel: 'abc12',
      data: { role: 'detective1', username: 'Ada', clientId: 'a-1', deviceType: 'phone', rounds: 24 },
    };
    expect(read(join)).toEqual(join);
  });

  it('readMessage_withNonsenseAboutThePage_leavesItOut', () => {
    const data = { role: 'detective9', currentRole: 'x', username: { first: 'Eve' }, clientId: [[]], deviceType: 7 };
    expect(read({ type: 'joinGame', channel: 5, data: { ...data, rounds: 24 } })).toEqual({
      type: 'joinGame',
      data: { rounds: 24 },
    });
    expect(read({ type: 'fillSeats', channel: 'abc12' })?.data).toEqual({});
    expect(read({ type: 'joinGame', data: { clientId: 'x'.repeat(101), deviceType: 'toaster' } })?.data).toEqual({});
  });
});

describe('readMove', () => {
  const move = { role: 'detective1', type: 'taxi', position: 13 } as const;

  it('readMove_withMoreThanAMove_keepsTheMove', () => {
    const { secret, double } = { secret: true, double: 'no' as never };
    expect(readMove({ ...move, secret, double, winner: 'culprit', taunt: 'Ha!' })).toEqual({
      ...move,
      secret: true,
      double: false,
    });
  });

  it.each(['taxi', 'bus', 'underground', 'river'] as const)('readMove_by%s_isAMove', (type) => {
    expect(readMove({ ...move, type })).toMatchObject({ ...move, type });
  });

  it.each([{ role: undefined }, { type: 'broom' as never }, { type: undefined }, { position: 0 }, { position: 1.5 }])(
    'readMove_with%j_isNoMove',
    (part) => {
      expect(readMove({ ...move, ...part })).toBeNull();
    }
  );
});
