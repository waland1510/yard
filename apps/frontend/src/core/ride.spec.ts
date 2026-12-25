import type { RoleType } from '@yard/shared-utils';
import { rideOf } from './ride';
import { getTheme } from './theme-registry';

const classic = getTheme('classic');
const rideTo = (guard?: RoleType) =>
  rideOf(
    { kind: 'taxi', targetNodeId: 23 },
    {
      tickets: { taxi: 4, bus: 2, underground: 0, secret: 0 },
      blocked: new Map(guard && [[23, guard]]),
      names: { detective1: 'Ada', detective2: 'Biscuit', detective3: '' },
      secretArmed: false,
    },
    classic
  );

describe('rideOf', () => {
  it.each([
    ['detective1', 'Ada', true],
    ['detective2', 'Biscuit', true],
    ['detective3', classic.characters.detectives[2].name, false],
  ] as const)('rideOf_whereTheWayIsBarredBy %s_saysItIs "%s"', (role, name, typed) => {
    expect(rideTo(role).guard).toEqual({ role, theme: 'classic', name, typed });
  });

  it('rideOf_whereNobodyStands_hasNoGuard', () => {
    expect(rideTo().guard).toBeNull();
  });
});
