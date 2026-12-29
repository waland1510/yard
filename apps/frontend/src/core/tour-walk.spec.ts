import { FULL_GAME, type GameState, type Player, RULES } from '@yard/shared-utils';
import { getConnections } from '../game/connections';
import { SEATS } from './challenge';
import { spendsSecretTicket, validateMove } from './move-validator';
import {
  CHASE_SO_FAR,
  isOnLeg,
  legAt,
  stepAfter,
  TOUR_CHANNEL,
  TOUR_LEGS,
  TOUR_STEPS,
  tourState,
  VISITOR,
} from './tour-walk';
import { whereabouts } from './whereabouts';

const seatOf = ({ players }: GameState, role: string) => players.find((player) => player.role === role) as Player;

describe('the route', () => {
  it.each(TOUR_LEGS)('tourLegs_$ride_isARideOnTheBoard', ({ from, ride, to }) => {
    expect(getConnections(from)).toContainEqual(expect.objectContaining({ kind: ride, targetNodeId: to }));
  });

  it('tourLegs_oneAfterTheOther_makeOneWalk', () => {
    expect(TOUR_LEGS.slice(1).map(({ from }) => from)).toEqual(TOUR_LEGS.slice(0, -1).map(({ to }) => to));
  });

  it('legAt_beforeTheFirstRide_isAlreadyTheTaxi', () => {
    expect(['look', 'walk', 'taxi'].map((step) => legAt(step as 'look')?.ride)).toEqual(['taxi', 'taxi', 'taxi']);
    expect(legAt('map')).toBeNull();
    expect(legAt(null)).toBeNull();
  });

  it('stepAfter_everyStep_leadsToTheEnd', () => {
    expect(TOUR_STEPS.map(stepAfter)).toEqual([...TOUR_STEPS.slice(1), 'end']);
  });

  it('isOnLeg_anotherRideToTheSameStop_isNot', () => {
    const [leg] = TOUR_LEGS;
    expect(isOnLeg(leg, { kind: 'taxi', targetNodeId: leg.to })).toBe(true);
    expect(isOnLeg(leg, { kind: 'bus', targetNodeId: leg.to })).toBe(false);
    expect(isOnLeg(leg, { kind: 'taxi', targetNodeId: leg.from })).toBe(false);
  });
});

describe('the chase it walks into', () => {
  it('tourState_itsChaseSoFar_breaksNoRule', () => {
    const { tickets } = RULES[CHASE_SO_FAR.length];
    const players: Player[] = SEATS.map((role, seat) => ({
      id: seat + 1,
      role,
      position: CHASE_SO_FAR.starts[seat],
      ...tickets[role === 'culprit' ? 'culprit' : 'detective'],
    }));
    for (const { role = 'culprit', type, position, secret, double } of tourState('').moves) {
      const move = { role, transport: type, targetNodeId: position, secret, double };
      expect(validateMove(move, { currentTurn: role, players })).toEqual({ ok: true });
      const mover = seatOf({ players } as GameState, role);
      mover.position = position;
      if (spendsSecretTicket(type, secret)) continue;
      if (type === 'taxi') mover.taxiTickets -= 1;
      else if (type === 'bus') mover.busTickets -= 1;
      else mover.undergroundTickets -= 1;
    }
  });

  it('tourState_forAVisitor_isTheirTurnAtWestminster', () => {
    const state = tourState('Val');
    expect(state).toMatchObject({ channel: TOUR_CHANNEL, status: 'active', currentTurn: VISITOR });
    expect(seatOf(state, VISITOR)).toMatchObject({ position: TOUR_LEGS[0].from, username: 'Val' });
  });

  it('tourState_afterTheThreeRides_leavesAFewLampsWithMrXUnderOne', () => {
    const state = tourState('');
    const visitor = seatOf(state, VISITOR);
    const others = state.players.filter(({ role }) => role !== VISITOR && role !== 'culprit');
    for (const { to } of TOUR_LEGS) {
      expect(others.map(({ position }) => position)).not.toContain(to);
      visitor.position = to;
    }
    const lamps = whereabouts(state.moves, state.players, FULL_GAME);
    expect(lamps.size).toBeGreaterThan(4);
    expect(lamps.size).toBeLessThan(13);
    expect(lamps).toContain(seatOf(state, 'culprit').position);
  });
});
