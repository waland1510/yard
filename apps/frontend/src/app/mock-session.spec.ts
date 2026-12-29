import { FULL_GAME } from '@yard/shared-utils';
import { CASE_REVIEW_DEMO_CHANNEL } from '../core/case-review-demo';
import { DETECTIVES, personOf } from '../core/cast';
import { culpritMoveCount } from '../core/move-validator';
import { THEMES } from '../core/theme-registry';
import { TOUR_CHANNEL } from '../core/tour-walk';
import { getConnections } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { initializeMockSession, isShowcase } from './mock-session';

afterEach(() => {
  useGameStateStore.getState().reset();
  useRunnerStore.setState({ squadNames: {} });
});

it('mockSession_stationPreview_startsAtThePlayableHub', () => {
  const { startNode } = initializeMockSession('detective1', 'Player', 'mock-kings-cross');
  expect(startNode).toBe(46);
  const { players } = useGameStateStore.getState();
  expect(players.filter((player) => player.position === startNode).map((player) => player.role)).toEqual([
    'detective1',
  ]);
  expect(getConnections(startNode)).toHaveLength(12);
});

it.each(['detective3', 'culprit'] as const)('mockSession_caseReviewDemo_%s_opensOnTheFinishedGame', (role) => {
  initializeMockSession(role, 'Val', CASE_REVIEW_DEMO_CHANNEL);
  const { status, channel, winner, moves } = useGameStateStore.getState();
  expect({ status, channel, winner }).toEqual({
    status: 'finished',
    channel: CASE_REVIEW_DEMO_CHANNEL,
    winner: 'culprit',
  });
  expect(culpritMoveCount(moves)).toBe(24);
  expect(moves).toHaveLength(126);
});

it('mockSession_caseReviewDemo_staysOpenOutsideDevelopment', () => {
  expect(isShowcase(CASE_REVIEW_DEMO_CHANNEL)).toBe(true);
  expect(isShowcase('mock-case-review-2')).toBe(false);
});

it.each(['detective3', 'culprit'] as const)('mockSession_%s_playsUnderTheirOwnName', (role) => {
  initializeMockSession(role, 'Val');
  const named = useGameStateStore.getState().players.filter((player) => player.username);
  expect(named.map((player) => [player.role, player.username])).toEqual([[role, 'Val']]);
});

it.each([
  ['detective1', ['Val', 'Biscuit', 'Bailey', 'Docket', 'Trifle']],
  ['culprit', ['Kettle', 'Biscuit', 'Bailey', 'Docket', 'Trifle']],
] as const)('mockSession_%s_callsTheSquadByTheNamesFromSetUp', (role, names) => {
  const { nameSquad } = useRunnerStore.getState();
  nameSquad('classic', { detective1: 'Kettle', detective2: 'Biscuit' });
  nameSquad('barbie', { detective3: 'Kipper' });
  initializeMockSession(role, 'Val');
  const { players } = useGameStateStore.getState();
  expect(DETECTIVES.map((seat) => personOf(seat, players, THEMES.classic).name)).toEqual(names);
});

describe('a demo that nobody else plays', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const demo = () => {
    useRunnerStore.getState().setIdentity('culprit', 'Val');
    initializeMockSession('culprit', 'Val', 'mock-walk');
  };
  const { setCurrentTurn } = useGameStateStore.getState();
  const turn = () => useGameStateStore.getState().currentTurn;

  it('mockSession_afterYourMove_givesYouTheTurnBack', () => {
    demo();
    for (let round = 0; round < 3; round++) {
      setCurrentTurn('detective1');
      vi.advanceTimersByTime(5000);
      expect(turn()).toBe('culprit');
    }
  });

  it('mockSession_whileYouPlayADetective_leavesTheTurnWithThem', () => {
    demo();
    useRunnerStore.setState({ viewingAs: 'detective1' });
    setCurrentTurn('detective1');
    vi.advanceTimersByTime(5000);
    expect(turn()).toBe('detective1');
    useRunnerStore.setState({ viewingAs: 'culprit' });
    vi.advanceTimersByTime(5000);
    expect(turn()).toBe('culprit');
  });

  it('mockSession_onceYouHaveLeft_touchesNoOtherGame', () => {
    demo();
    setCurrentTurn('detective1');
    useGameStateStore.getState().reset();
    useGameStateStore.setState({ channel: 'abc123', currentTurn: 'detective2' });
    vi.advanceTimersByTime(5000);
    expect(turn()).toBe('detective2');
  });

  it('mockSession_opened_hasTheTicketsOfARealGame', () => {
    demo();
    const { players } = useGameStateStore.getState();
    expect(players[0]).toMatchObject(FULL_GAME.tickets.culprit);
    expect(players[1]).toMatchObject(FULL_GAME.tickets.detective);
  });
});

it('mockSession_theTour_joinsAChaseAlreadyUnderWay', () => {
  const { startNode } = initializeMockSession('detective1', '', TOUR_CHANNEL);
  const { status, currentTurn, moves, players } = useGameStateStore.getState();
  expect({ status, currentTurn }).toEqual({ status: 'active', currentTurn: 'detective1' });
  expect(culpritMoveCount(moves)).toBe(5);
  expect(players.find(({ role }) => role === 'detective1')?.position).toBe(startNode);
});

it('mockSession_regularDemo_keepsItsUsualStart', () => {
  expect(initializeMockSession().startNode).toBe(1);
});

it('mockSession_parkPreview_keepsWestClearAndAllFiveRidesAvailable', () => {
  const { startNode } = initializeMockSession('detective1', 'Player', 'mock-regents-park');
  expect(startNode).toBe(1);
  const connections = getConnections(startNode);
  expect(connections).toHaveLength(5);
  expect(connections.some((ride) => ride.direction === 'west')).toBe(false);
  expect(
    connections
      .filter((ride) => ride.targetNodeId === 46)
      .map((ride) => ride.kind)
      .sort()
  ).toEqual(['bus', 'underground']);
});

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_bakerStreet_%s_hasTenRoutesAndNoOverlappingPlayer',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-baker-street');
    expect(startNode).toBe(13);
    const { players } = useGameStateStore.getState();
    const others = players.filter((player) => player.role !== role).map((player) => player.position);
    expect(others).not.toContain(startNode);
    const rides = getConnections(startNode);
    expect(rides).toHaveLength(10);
    expect(rides.some((ride) => others.includes(ride.targetNodeId))).toBe(false);
    expect(rides).toContainEqual(expect.objectContaining({ kind: 'underground', targetNodeId: 46 }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_oxfordCircus_%s_canUseAllThirteenRoutes',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-oxford-circus');
    expect(startNode).toBe(67);
    const { players } = useGameStateStore.getState();
    const others = players.filter((player) => player.role !== role).map((player) => player.position);
    const rides = getConnections(startNode);
    expect(rides).toHaveLength(13);
    expect(rides.some((ride) => others.includes(ride.targetNodeId))).toBe(false);
    expect(rides).toContainEqual(expect.objectContaining({ kind: 'underground', targetNodeId: 13 }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_piccadillyCircus_%s_hasTenRoutesIncludingBothLandmarkConnections',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-piccadilly-circus');
    expect(startNode).toBe(79);
    const { players } = useGameStateStore.getState();
    const others = players.filter((player) => player.role !== role).map((player) => player.position);
    const rides = getConnections(startNode);
    expect(rides).toHaveLength(10);
    expect(rides.some((ride) => others.includes(ride.targetNodeId))).toBe(false);
    for (const targetNodeId of [46, 67]) {
      expect(rides).toContainEqual(expect.objectContaining({ kind: 'underground', targetNodeId }));
    }
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_leicesterSquare_%s_hasNineAvailableRoutes',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-leicester-square');
    expect(startNode).toBe(89);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode);
    expect(rides).toHaveLength(9);
    expect(rides.some((ride) => others.includes(ride.targetNodeId))).toBe(false);
    for (const targetNodeId of [13, 67]) {
      expect(rides).toContainEqual(expect.objectContaining({ kind: 'underground', targetNodeId }));
    }
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_towerHill_%s_keepsAllTaxisAvailable', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-tower-hill');
  expect(startNode).toBe(128);
  const others = useGameStateStore
    .getState()
    .players.filter((player) => player.role !== role)
    .map((player) => player.position);
  const rides = getConnections(startNode);
  expect(rides.map((ride) => ride.targetNodeId).sort()).toEqual([116, 129, 134, 142]);
  expect(rides.every((ride) => ride.kind === 'taxi' && !others.includes(ride.targetNodeId))).toBe(true);
});

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_stPauls_%s_keepsAllRoutesOpen', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-st-pauls');
  expect(startNode).toBe(140);
  const others = useGameStateStore
    .getState()
    .players.filter((player) => player.role !== role)
    .map((player) => player.position);
  const rides = getConnections(startNode);
  expect(rides).toHaveLength(13);
  expect(rides.every((ride) => !others.includes(ride.targetNodeId))).toBe(true);
  expect(
    rides
      .filter((ride) => ride.kind === 'underground')
      .map((ride) => ride.targetNodeId)
      .sort((a, b) => a - b)
  ).toEqual([89, 153, 159]);
});

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_bank_%s_keepsEveryRouteOpen', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-bank');
  expect(startNode).toBe(153);
  const others = useGameStateStore
    .getState()
    .players.filter((player) => player.role !== role)
    .map((player) => player.position);
  const rides = getConnections(startNode);
  expect(rides).toHaveLength(13);
  expect(rides.every((ride) => !others.includes(ride.targetNodeId))).toBe(true);
  expect(
    rides
      .filter((ride) => ride.kind === 'underground')
      .map((ride) => ride.targetNodeId)
      .sort((a, b) => a - b)
  ).toEqual([111, 140, 163, 185]);
});

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_liverpoolStreet_%s_keepsAllExitsClear',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-liverpool-street');
    expect(startNode).toBe(159);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode);
    expect(rides).toHaveLength(13);
    expect(rides.every((ride) => !others.includes(ride.targetNodeId))).toBe(true);
    expect(
      rides
        .filter((ride) => ride.kind === 'underground')
        .map((ride) => ride.targetNodeId)
        .sort((a, b) => a - b)
    ).toEqual([89, 140, 185]);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_waterloo_%s_preservesAllRoadRoutes', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-waterloo');
  expect(startNode).toBe(165);
  const rides = getConnections(startNode, true);
  expect(rides.filter((ride) => ride.kind === 'bus')).toHaveLength(3);
  expect(rides.filter((ride) => ride.kind === 'taxi')).toHaveLength(4);
  expect(rides).toHaveLength(7);
  const { players } = useGameStateStore.getState();
  expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
});

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_bondStreet_%s_keepsAllExitsClear', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-bond-street');
  expect(startNode).toBe(185);
  const rides = getConnections(startNode, true);
  expect(rides).toHaveLength(9);
  expect(
    rides
      .filter((ride) => ride.kind === 'underground')
      .map((ride) => ride.targetNodeId)
      .sort((a, b) => a - b)
  ).toEqual([153, 159]);
  const { players } = useGameStateStore.getState();
  expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
});

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_holborn_%s_keepsTheSouthCourtClear', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-holborn');
  expect(startNode).toBe(199);
  const rides = getConnections(startNode, true);
  expect(rides).toHaveLength(6);
  expect(rides.every((ride) => ride.direction !== 'south')).toBe(true);
  expect(
    rides
      .filter((ride) => ride.kind === 'bus')
      .map((ride) => ride.targetNodeId)
      .sort((a, b) => a - b)
  ).toEqual([159, 161, 185, 187]);
  const { players } = useGameStateStore.getState();
  expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
});

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_marylebone_%s_leavesTheWestTerraceClear',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-marylebone');
    expect(startNode).toBe(3);
    const rides = getConnections(startNode, true);
    expect(rides).toHaveLength(5);
    expect(rides.every((ride) => ride.direction !== 'west')).toBe(true);
    expect(
      rides
        .filter((ride) => ride.kind === 'bus')
        .map((ride) => ride.targetNodeId)
        .sort((a, b) => a - b)
    ).toEqual([22, 23]);
    const { players } = useGameStateStore.getState();
    expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_mileEnd_%s_keepsNineStreetRoutesOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-mile-end');
    expect(startNode).toBe(111);
    const rides = getConnections(startNode, true);
    expect(rides).toHaveLength(9);
    expect(rides.some((ride) => ride.kind === 'river')).toBe(false);
    expect(rides).toContainEqual(
      expect.objectContaining({ kind: 'underground', direction: 'north', targetNodeId: 79 })
    );
    const { players } = useGameStateStore.getState();
    expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_westminster_%s_keepsFerriesExclusiveToMrX',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-westminster');
    expect(startNode).toBe(115);
    const rides = getConnections(startNode, role === 'culprit');
    expect(rides.filter((ride) => ride.kind === 'taxi')).toHaveLength(4);
    expect(
      rides
        .filter((ride) => ride.kind === 'river')
        .map((ride) => ride.targetNodeId)
        .sort((a, b) => a - b)
    ).toEqual(role === 'culprit' ? [118, 157] : []);
    const { players } = useGameStateStore.getState();
    expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_towerBridge_%s_reservesTheWestBankForTheFerry',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-tower-bridge');
    expect(startNode).toBe(118);
    const rides = getConnections(startNode, role === 'culprit');
    const destinations = (kind: string) =>
      rides
        .filter((ride) => ride.kind === kind)
        .map((ride) => ride.targetNodeId)
        .sort((a, b) => a - b);
    expect(destinations('taxi')).toEqual([105, 117, 119]);
    expect(destinations('bus')).toEqual([105, 116, 135]);
    expect(destinations('river')).toEqual(role === 'culprit' ? [115] : []);
    expect(rides.every((ride) => (ride.direction === 'west') === (ride.kind === 'river'))).toBe(true);
    const { players } = useGameStateStore.getState();
    expect(rides.every((ride) => players.every((player) => player.position !== ride.targetNodeId))).toBe(true);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_camdenMarket_%s_keepsTheMarketClearAndAllFiveRidesAvailable',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-camden-market');
    expect(startNode).toBe(14);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(rides).toHaveLength(5);
    expect(others).not.toContain(startNode);
    expect(rides.some((ride) => ride.direction === 'north' || others.includes(ride.targetNodeId))).toBe(false);
    expect(
      rides
        .filter((ride) => ride.targetNodeId === 13)
        .map((ride) => ride.kind)
        .sort()
    ).toEqual(['bus', 'taxi']);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_coventGarden_%s_hasFiveFreeTaxisIncludingLeicesterSquare',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-covent-garden');
    expect(startNode).toBe(88);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    expect(others).not.toContain(startNode);
    const rides = getConnections(startNode, true);
    expect(rides).toHaveLength(5);
    expect(
      rides.every((ride) => ride.kind === 'taxi' && ride.direction !== 'north' && !others.includes(ride.targetNodeId))
    ).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 89 }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_trafalgarSquare_%s_keepsTheSouthClearAndAllFiveRoutesOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-trafalgar-square');
    expect(startNode).toBe(87);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(others).not.toContain(startNode);
    expect(rides).toHaveLength(5);
    expect(rides.every((ride) => ride.direction !== 'south' && !others.includes(ride.targetNodeId))).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 88, kind: 'taxi' }));
    expect(rides.filter((ride) => ride.kind === 'bus')).toHaveLength(3);
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_buckinghamPalace_%s_keepsTheForecourtClearAndAllSixRoutesOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-buckingham-palace');
    expect(startNode).toBe(102);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(others).not.toContain(startNode);
    expect(rides).toHaveLength(6);
    expect(rides.every((ride) => ride.direction !== 'west' && !others.includes(ride.targetNodeId))).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 115, kind: 'taxi' }));
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 67, kind: 'bus' }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_hydePark_%s_keepsTheLakeClearAndAllFourTaxisOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-hyde-park');
    expect(startNode).toBe(62);
    const others = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(others).not.toContain(startNode);
    expect(rides).toHaveLength(4);
    expect(
      rides.every((ride) => ride.kind === 'taxi' && ride.direction !== 'east' && !others.includes(ride.targetNodeId))
    ).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 79, kind: 'taxi' }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_chinatown_%s_leavesTheGatewayAndAllThreeTaxisClear',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-chinatown');
    expect(startNode).toBe(70);
    const occupied = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(occupied).not.toContain(startNode);
    expect(rides).toHaveLength(3);
    expect(
      rides.every((ride) => ride.kind === 'taxi' && ride.direction !== 'west' && !occupied.includes(ride.targetNodeId))
    ).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 87, kind: 'taxi' }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_museum_%s_keepsTheHallClearAndAllFourRidesOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-natural-history-museum');
    expect(startNode).toBe(93);
    const occupied = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(occupied).not.toContain(startNode);
    expect(rides).toHaveLength(4);
    expect(rides.every((ride) => ride.direction !== 'north' && !occupied.includes(ride.targetNodeId))).toBe(true);
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 79, kind: 'underground' }));
    expect(rides).toContainEqual(expect.objectContaining({ targetNodeId: 94, kind: 'bus' }));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_nottingHill_%s_keepsTheMarketClearAndAllFourTaxisOpen',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-notting-hill');
    expect(startNode).toBe(59);
    const occupied = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    const rides = getConnections(startNode, true);
    expect(occupied).not.toContain(startNode);
    expect(rides).toHaveLength(4);
    expect(
      rides.every((ride) => ride.kind === 'taxi' && ride.direction !== 'east' && !occupied.includes(ride.targetNodeId))
    ).toBe(true);
    expect(rides.map((ride) => ride.targetNodeId)).toEqual(expect.arrayContaining([45, 58, 75, 76]));
  }
);

it.each(['detective1', 'detective2', 'culprit'] as const)('mockSession_battersea_%s_keepsBothTaxisClear', (role) => {
  const { startNode } = initializeMockSession(role, 'Player', 'mock-battersea');
  expect(startNode).toBe(192);
  const occupied = useGameStateStore
    .getState()
    .players.filter((player) => player.role !== role)
    .map((player) => player.position);
  expect([191, 192, 194].every((node) => !occupied.includes(node))).toBe(true);
  const routes = getConnections(startNode, true);
  expect(routes).toHaveLength(2);
  expect(routes).toContainEqual(expect.objectContaining({ kind: 'taxi', targetNodeId: 191, direction: 'west' }));
  expect(routes).toContainEqual(expect.objectContaining({ kind: 'taxi', targetNodeId: 194, direction: 'east' }));
});

it.each(['detective1', 'detective2', 'culprit'] as const)(
  'mockSession_somersetHouse_%s_keepsTheCourtAndThreeTaxiExitsClear',
  (role) => {
    const { startNode } = initializeMockSession(role, 'Player', 'mock-somerset-house');
    expect(startNode).toBe(104);
    const occupied = useGameStateStore
      .getState()
      .players.filter((player) => player.role !== role)
      .map((player) => player.position);
    expect([86, 88, 104, 116].every((node) => !occupied.includes(node))).toBe(true);
    const routes = getConnections(startNode, true);
    expect(routes.map((route) => route.targetNodeId).sort((a, b) => a - b)).toEqual([86, 88, 116]);
    expect(routes.every((route) => route.kind === 'taxi' && route.direction !== 'west')).toBe(true);
  }
);
