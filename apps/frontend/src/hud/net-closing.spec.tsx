// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FULL_GAME, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { at, frameOf } from '../board/geometry';
import { isRevealRound } from '../core/map-data';
import type { MoveTicketInventory } from '../core/move-validator';
import { whereabouts } from '../core/whereabouts';
import { getConnections } from '../game/connections';
import { ALL_NODE_IDS } from '../game/london-coords';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { labelSpot } from './net-closing';
import { NightMap } from './night-map';

const PLAYERS = [
  { id: 1, role: 'culprit', position: 50, taxiTickets: 9 },
  { id: 2, role: 'detective1', position: 13, taxiTickets: 9 },
] as Player[];
const his = (position: number, type: Move['type'] = 'taxi'): Move => ({ role: 'culprit', type, position });
const ours = (position: number): Move => ({ role: 'detective1', type: 'taxi', position });
/** Seen at Holborn on move three. */
const SEEN = [ours(13), his(171), his(188), his(199)];
/** From Holborn a taxi reaches 188 and 200. */
const ONE_ON = [...SEEN, his(188)];

interface BoardProps {
  viewer?: RoleType;
  hidden?: boolean;
  interactive?: boolean;
  tickets?: MoveTicketInventory;
}

const ONE_OF_EACH: MoveTicketInventory = { taxi: 1, bus: 1, underground: 1, secret: 0 };

function Board({ viewer = 'detective1', hidden = false, interactive = true, tickets = ONE_OF_EACH }: BoardProps) {
  const moves = useGameStateStore((s) => s.moves);
  const his = moves.filter(({ role }) => role === 'culprit').at(-1)?.position ?? PLAYERS[0].position;
  return (
    <NightMap
      currentNodeId={viewer === 'culprit' ? his : 13}
      connections={viewer === 'culprit' ? getConnections(his) : []}
      interactive={interactive}
      viewerRole={viewer}
      players={PLAYERS}
      culpritMoveCount={moves.filter(({ role }) => role === 'culprit').length}
      tickets={tickets}
      blocked={new Map()}
      secretArmed={false}
      isReplay={false}
      hidden={hidden}
      googleFailed={false}
      onConnectionClick={() => undefined}
    />
  );
}

const play = (moves: Move[]) => act(() => useGameStateStore.setState({ moves }));
const drawn = () => screen.queryByText(/^Mr\. X, /) !== null;
const caption = () => screen.getByRole('status').textContent;

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    }
  );
  useGameStateStore.setState({ players: PLAYERS, moves: ONE_ON, theme: 'classic', status: 'active' });
  useRunnerStore.getState().setHeatmapEnabled(true);
});
afterEach(() => {
  cleanup();
  useGameStateStore.getState().reset();
  useRunnerStore.getState().setHeatmapEnabled(false);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('netClosing', () => {
  it('lastSeenMarker_withTheLampsOn_saysHowLongAgo', () => {
    render(<Board />);
    expect(screen.getByText('Seen here, 1 round ago')).toBeTruthy();
    expect(screen.getByText('Seen here, 1 round ago: Holborn')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Where is/ }));
    expect(screen.queryByText(/Seen here/)).toBeNull();
  });

  it('lastSeenMarker_beforeHisFirstReveal_isAbsent', () => {
    useGameStateStore.setState({ moves: SEEN.slice(0, 3) });
    render(<Board />);
    expect(screen.queryByText(/Seen here/)).toBeNull();
  });

  it('netCaption_whenADetectiveRulesOutAStop_announcesItThenLeaves', () => {
    render(<Board />);
    expect(caption()).toBe('');
    play([...ONE_ON, ours(200)]);
    expect(caption()).toBe('Nowhere left to hideMr. X must be at Lost Biscuit Row #188');
    const words = screen.getByText('Nowhere left to hide').parentElement;
    expect(words?.dataset.over).toBe('false');
    act(() => void vi.advanceTimersByTime(8000));
    expect(words?.dataset.over).toBe('true');
  });

  it('netCaption_onceMrXIsCaught_namesNoOtherStop', () => {
    render(<Board />);
    act(() => {
      useGameStateStore.getState().setPosition('detective1', PLAYERS[0].position);
      useGameStateStore.setState({ moves: [...ONE_ON, ours(200)] });
    });
    expect(caption()).toBe('');
  });

  it('netCaption_withTheLampsOff_staysQuiet', () => {
    useRunnerStore.getState().setHeatmapEnabled(false);
    render(<Board />);
    play([...ONE_ON, ours(200)]);
    expect(caption()).toBe('');
  });

  it('netCaption_whenTheMapIsHiddenByARide_waitsForItsReturn', () => {
    const view = render(<Board />);
    view.rerender(<Board hidden />);
    play([...ONE_ON, ours(200)]);
    act(() => void vi.advanceTimersByTime(20_000));
    expect(caption()).toBe('');
    view.rerender(<Board />);
    expect(caption()).toContain('Nowhere left to hide');
  });

  it('netClosing_forMrX_showsTheSearchInWordsMeantForHim', () => {
    const { container } = render(<Board viewer="culprit" />);
    const lit = () => container.querySelectorAll('.suspect-lamp[data-lit="true"]').length;
    expect(screen.queryByRole('button', { name: /Where is/ })).toBeNull();
    expect(screen.getByRole('button', { name: /What they know\s*2 stops/ })).toBeTruthy();
    expect(lit()).toBe(2);
    expect(screen.getByText('Seen here, 1 round ago')).toBeTruthy();
    play([...ONE_ON, ours(200)]);
    expect(lit()).toBe(1);
    expect(caption()).toBe('Nowhere left to hideThey know you’re at Lost Biscuit Row #188');
  });

  it.each([
    ['onAPhone', true, '#188'],
    ['onAWideScreen', false, 'Lost Biscuit Row #188'],
  ])('suspectSearch_withOneStopLeft%s_namesItAsRoomAllows', (_, narrow, place) => {
    installMatchMedia(narrow);
    useGameStateStore.setState({ moves: [...ONE_ON, ours(200)] });
    render(<Board />);
    expect(screen.getByRole('button', { name: /Where is/ }).lastChild?.textContent).toBe(place);
  });

  it('searchForecast_onMrXsTurn_countsTheStopsEachTicketHeCanUseHereWouldLeave', () => {
    useGameStateStore.setState({ moves: SEEN });
    const searched = (type: Move['type'], secret = false) =>
      whereabouts([...SEEN, { ...his(1, type), secret }], PLAYERS, FULL_GAME).size;
    render(<Board viewer="culprit" tickets={{ taxi: 3, bus: 1, underground: 2, secret: 1 }} />);
    const chips = screen.getAllByRole('img').flatMap((chip) => chip.getAttribute('aria-label') ?? []);
    expect(chips.filter((label) => / stops?$/.test(label))).toEqual([
      `Taxi: ${searched('taxi')} stops`,
      `Bus: ${searched('bus')} stops`,
      `Secret: ${searched('taxi', true)} stops`,
    ]);
    expect(searched('taxi', true)).toBeGreaterThan(Math.max(searched('taxi'), searched('bus')));
  });

  it.each([
    ['toADetective', <Board key="d" />, ONE_ON],
    ['whileTheDetectivesMove', <Board key="w" viewer="culprit" interactive={false} />, ONE_ON],
    ['beforeAMoveThatShowsHim', <Board key="s" viewer="culprit" />, SEEN.slice(0, 3)],
  ])('searchForecast_%s_staysSilent', (_, board, moves) => {
    useGameStateStore.setState({ moves });
    render(board);
    expect(screen.queryByText('After your move')).toBeNull();
  });

  it('nightMap_whenHiddenPositionsChange_drawsTheSame', () => {
    const draw = (moves: Move[]) => {
      useGameStateStore.setState({ moves: moves.slice(0, -1) });
      const { container, unmount } = render(<Board />);
      play(moves);
      const drawn = container.innerHTML;
      unmount();
      return drawn;
    };
    let round = 0;
    const moves = [...ONE_ON, ours(200), his(173), ours(160)];
    const masked = moves.map((move) =>
      move.role === 'culprit' && !isRevealRound(++round, FULL_GAME) ? { ...move, position: 77 } : move
    );
    expect(masked).not.toEqual(moves);
    expect(draw(masked)).toBe(draw(moves));
  });

  it('labelSpot_besideStopsInReach_coversNoneOfThem', () => {
    const view = frameOf(ALL_NODE_IDS, 0);
    const [width, height] = [110, 14];
    for (const node of ALL_NODE_IDS) {
      const inReach = new Set([node, ...getConnections(node).map(({ targetNodeId }) => targetNodeId)]);
      const spot = labelSpot(node, width, height, { inReach, standing: [node], view });
      const covered = [...inReach].filter(
        (stop) =>
          Math.abs(at(stop).x - at(node).x - spot.x) < width / 2 &&
          Math.abs(at(stop).y - at(node).y - spot.y) < height / 2
      );
      expect(covered).toEqual([]);
      expect(Math.abs(at(node).x + spot.x - view.x)).toBeLessThanOrEqual((view.width - width) / 2);
    }
  });
});

describe('NightMap', () => {
  it.each([
    ['ab12c', [3, 8, 13, 18, 24]],
    ['quick-ab12c', [2, 4, 7, 10, 12]],
  ])('nightMap_inGame %s_drawsMrXForDetectivesOnItsSightingRoundsAlone', (channel, reveals) => {
    useGameStateStore.setState({ channel, moves: [] });
    useRunnerStore.getState().setHeatmapEnabled(false);
    render(<Board />);
    const shown = Array.from({ length: 24 }, (_, i) => i + 1).filter((round) => {
      play(Array.from({ length: round }, () => his(50)));
      return drawn();
    });
    expect(shown).toEqual(reveals);
    useGameStateStore.setState({ channel: '' });
  });
});
