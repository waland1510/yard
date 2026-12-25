// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FULL_GAME, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { at, frameOf } from '../board/geometry';
import { isRevealRound } from '../core/map-data';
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

function Board({ viewer = 'detective1', hidden = false }: { viewer?: RoleType; hidden?: boolean }) {
  const moves = useGameStateStore((s) => s.moves);
  return (
    <NightMap
      currentNodeId={13}
      connections={[]}
      interactive
      viewerRole={viewer}
      players={PLAYERS}
      culpritMoveCount={moves.filter(({ role }) => role === 'culprit').length}
      tickets={{ taxi: 1, bus: 1, underground: 1, secret: 0 }}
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

  it('netClosing_forMrX_showsNothing', () => {
    render(<Board viewer="culprit" />);
    play([...ONE_ON, ours(200)]);
    expect(screen.queryByText(/Seen here/)).toBeNull();
    expect(caption()).toBe('');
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
