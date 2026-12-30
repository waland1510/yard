// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Move, Player, RoleType } from '@yard/shared-utils';
import { at } from '../board/geometry';
import { getTheme } from '../core/theme-registry';
import { type Connection, getConnections } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { NightMap } from './night-map';

const player = (role: RoleType, position: number) =>
  ({ id: position, role, position, username: role, taxiTickets: 5, busTickets: 5, undergroundTickets: 5 }) as Player;
const CONNECTIONS: readonly Connection[] = [
  { kind: 'taxi', targetNodeId: 23, direction: 'south', slotIndex: 0 },
  { kind: 'underground', targetNodeId: 67, direction: 'south', slotIndex: 1 },
];
const onConnectionClick = vi.fn();
const culpritMoves = (path: readonly number[]) =>
  path.map((position) => ({ role: 'culprit', position, type: 'taxi' })) as unknown as Move[];

function board({
  hiding = 150,
  tickets = { taxi: 3, bus: 1, underground: 0, secret: 0 },
  moveCount = 4,
  guards = [] as [number, RoleType][],
  viewerRole = 'detective1' as RoleType,
  standing = 13,
  detective = player('detective1', 13),
} = {}) {
  return (
    <NightMap
      currentNodeId={standing}
      connections={CONNECTIONS}
      interactive
      viewerRole={viewerRole}
      players={[player('culprit', hiding), detective]}
      culpritMoveCount={moveCount}
      tickets={tickets}
      blocked={new Map(guards)}
      secretArmed={false}
      isReplay={false}
      googleFailed
      onConnectionClick={onConnectionClick}
    />
  );
}
const stage = () => document.querySelector('.map-stage') as HTMLElement;
const stopNamed = (text: RegExp) => screen.getByText(text, { selector: '.night-stop title' }).closest('g') as Element;

describe('NightMap', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMatchMedia();
    onConnectionClick.mockReset();
    Element.prototype.setPointerCapture = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      }
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(600);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(450);
    useGameStateStore.setState({ moves: culpritMoves([67, 52, 86, 150]), status: 'active', theme: 'classic' });
    useRunnerStore.setState({ heatmapEnabled: false });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('nightMap_whereverMrXHides_looksTheSameToADetective', () => {
    const view = render(board({ hiding: 150 }));
    const before = view.container.innerHTML;
    cleanup();
    useGameStateStore.setState({ moves: culpritMoves([1, 9, 86, 199]) });
    expect(render(board({ hiding: 199 })).container.innerHTML).toBe(before);
    expect(screen.getByText('round 3')).toBeTruthy();
    expect(screen.queryByText('round 4')).toBeNull();
  });

  it('nightMap_hoverAndTapInspectTheSeatWithoutMovingAndKeepTicketCountsLive', () => {
    const detective = { ...player('detective1', 13), username: 'Ada', taxiTickets: 1, busTickets: 0 };
    useGameStateStore.setState({
      currentTurn: 'detective1',
      moves: [{ role: 'detective1', type: 'bus', position: 13 }],
    });
    const view = render(board({ detective }));
    const face = screen.getByRole('button', { name: /Ada, Baker Street/ });
    fireEvent.pointerEnter(face, { pointerType: 'mouse' });
    expect(document.querySelector('.player-card')?.textContent).toContain('Baker Street #13');
    expect(screen.getByText('TURN')).toBeTruthy();
    expect(screen.getByText('Last ticket')).toBeTruthy();
    expect(document.querySelector('.player-fares [data-low=true]')?.textContent).toBe('1');
    expect(document.querySelector('.player-fares [data-empty=true]')?.textContent).toBe('0');
    fireEvent.pointerLeave(face);
    expect(document.querySelector('.player-card')).toBeNull();
    const finger = { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 100 };
    fireEvent.pointerDown(face, finger);
    fireEvent.pointerUp(document.querySelector('.night-map') as Element, finger);
    fireEvent.pointerLeave(face);
    expect(document.querySelector('.player-card[data-pinned=true]')).toBeTruthy();
    view.rerender(board({ detective: { ...detective, taxiTickets: 0 } }));
    expect(document.querySelectorAll('.player-fares [data-empty=true]')).toHaveLength(2);
    fireEvent.pointerDown(document.body);
    expect(document.querySelector('.player-card')).toBeNull();
    expect(onConnectionClick).not.toHaveBeenCalled();
  });

  it('nightMap_pinnedFugitiveUsesThePublicStopAndDisappearsOnTheNextHiddenMove', () => {
    const moves = culpritMoves([67, 52, 86]);
    moves[2].secret = true;
    useGameStateStore.setState({ moves });
    const view = render(board({ moveCount: 3, hiding: 150 }));
    const face = document.querySelector('.night-player button') as Element;
    fireEvent.click(face);
    const card = document.querySelector('.player-card');
    expect(card?.textContent).toContain('#86');
    expect(card?.textContent).not.toContain('#150');
    expect(card?.querySelector('footer')?.textContent).toMatch(/secret/i);
    expect(card?.querySelectorAll('.player-fares span')).toHaveLength(5);
    act(() => useGameStateStore.setState({ moves: culpritMoves([67, 52, 86, 150]) }));
    view.rerender(board());
    expect(document.querySelector('.player-card')).toBeNull();
    act(() => useGameStateStore.setState({ moves }));
    expect(document.querySelector('.player-card')).toBeNull();
  });

  it('nightMap_pointingAtAStopInReach_bringsItsRoadToLife', () => {
    render(board());
    expect(document.querySelectorAll('.route-spark')).toHaveLength(1);
    const stop = stopNamed(/^Cliffhanger Hill #23/);
    fireEvent.pointerEnter(stop);
    expect(document.querySelector('.route-glow--taxi')).toBeTruthy();
    expect(document.querySelector('.route-ride .ride--taxi')).toBeTruthy();
    fireEvent.pointerLeave(stop);
    expect(document.querySelector('.route-glow')).toBeNull();
  });

  it('nightMap_pointingAtAStreet_namesOnlyThatOne', () => {
    render(board());
    expect(screen.queryByText('Cliffhanger Hill')).toBeNull();
    const stop = stopNamed(/^Cliffhanger Hill #23/);
    fireEvent.pointerEnter(stop);
    expect(screen.getByText('Cliffhanger Hill')).toBeTruthy();
    fireEvent.pointerLeave(stop);
    expect(screen.queryByText('Cliffhanger Hill')).toBeNull();
  });

  it('nightMap_pointingAtAStopWithoutATicket_staysQuiet', () => {
    render(board());
    fireEvent.pointerEnter(stopNamed(/^Oxford Circus\s/));
    expect(document.querySelector('.route-glow')).toBeNull();
  });

  const spot = (node: number) => document.querySelector(`.stop-spot[data-stop="${node}"]`) as Element;
  const onwardEnds = () =>
    [...document.querySelectorAll<SVGElement>('.onward-end')].map(({ dataset }) => Number(dataset.stop)).sort();
  const neighbours = (node: number, ferries = false) =>
    [...new Set(getConnections(node, ferries).map(({ targetNodeId }) => targetNodeId))].sort();
  const press = (node: number, pointerType: 'touch' | 'mouse', ms: number) => {
    const svg = screen.getByLabelText('Map of London at night');
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 600, height: 450 } as DOMRect);
    const [left, top, width] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    const { x, y } = at(node);
    const finger = {
      pointerId: 1,
      pointerType,
      clientX: ((x - left) / width) * 600,
      clientY: ((y - top) / width) * 600,
    };
    const surface = document.querySelector('.night-map') as Element;
    fireEvent.pointerDown(surface, finger);
    act(() => void vi.advanceTimersByTime(ms));
    fireEvent.pointerUp(surface, finger);
  };

  it.each([
    ['inReach', () => stopNamed(/^Oxford Circus\s/), 67],
    ['outOfReach', () => spot(140), 140],
  ])('nightMap_pointingAtAStop%s_lightsEveryRoadOnFromIt', (_, target, node) => {
    render(board());
    fireEvent.pointerEnter(target());
    expect(onwardEnds()).toEqual(neighbours(node));
    expect(document.querySelectorAll('.onward-roads line')).toHaveLength(getConnections(node).length);
    fireEvent.pointerLeave(target());
    expect(document.querySelector('.onward')).toBeNull();
  });

  it.each([
    ['MrX', 'culprit', true],
    ['aDetective', 'detective1', false],
  ] as const)('nightMap_pointingAtAPierAs%s_showsFerriesOnlyToMrX', (_, viewerRole, ferries) => {
    render(board({ viewerRole }));
    fireEvent.pointerEnter(spot(157));
    expect(onwardEnds()).toEqual(neighbours(157, ferries));
    expect(document.querySelector('.onward .night-route--river') !== null).toBe(ferries);
  });

  it('nightMap_holdingAFingerOnAStopInReach_showsItsRoadsAndNeverRides', () => {
    render(board());
    press(23, 'touch', 600);
    expect(onConnectionClick).not.toHaveBeenCalled();
    expect(onwardEnds()).toEqual(neighbours(23));
    press(23, 'touch', 50);
    expect(onConnectionClick).toHaveBeenCalledWith(CONNECTIONS[0]);
  });

  it('nightMap_slowMouseClickOnAStopInReach_stillRides', () => {
    render(board());
    press(23, 'mouse', 600);
    expect(onConnectionClick).toHaveBeenCalledWith(CONNECTIONS[0]);
  });

  it('nightMap_tappingAStopOutOfReach_keepsItsRoadsLitUntilTappedAgain', () => {
    render(board());
    press(140, 'touch', 50);
    expect(onwardEnds()).toEqual(neighbours(140));
    press(140, 'touch', 50);
    expect(document.querySelector('.onward')).toBeNull();
    expect(onConnectionClick).not.toHaveBeenCalled();
  });

  it('nightMap_tappingTheNeighbourOfAStopInReach_doesNotRideThere', () => {
    render(board());
    press(36, 'touch', 50);
    expect(onConnectionClick).not.toHaveBeenCalled();
    expect(onwardEnds()).toEqual(neighbours(36));
  });

  it('nightMap_onceThePlayerMoves_forgetsTheRoadsItShowed', () => {
    const view = render(board());
    press(140, 'touch', 50);
    fireEvent.pointerEnter(stopNamed(/^Cliffhanger Hill #23/));
    view.rerender(board({ standing: 23 }));
    expect(document.querySelector('.onward')).toBeNull();
  });

  it('nightMap_whileDragged_slidesThePictureWithoutDrawingItAgain', () => {
    render(board());
    const surface = document.querySelector('.night-map') as Element;
    const sheets = [...stage().querySelectorAll(':scope > svg')];
    const views = () => sheets.map((sheet) => sheet.getAttribute('viewBox'));
    const before = views();
    expect(before[0]).toBe(before[1]);
    const at = (x: number) => ({ pointerId: 1, clientX: x, clientY: 50 });
    fireEvent.pointerDown(surface, at(50));
    fireEvent.pointerMove(surface, at(90));
    expect(stage().dataset.moving).toBe('true');
    expect(stage().style.transform).toContain('translate(40px');
    expect(views()).toEqual(before);
    fireEvent.pointerUp(surface, at(90));
    act(() => void vi.advanceTimersByTime(300));
    expect(stage().dataset.moving).toBeUndefined();
    expect(stage().style.transform).toContain('translate(40px');
    expect(views()).toEqual(before);
    expect(onConnectionClick).not.toHaveBeenCalled();
  });

  it('nightMap_zoomed_drawsTheBoardAfreshOnceItSettles', () => {
    render(board());
    const sheets = [...stage().querySelectorAll(':scope > svg')];
    const width = () => sheets.map((sheet) => Number(sheet.getAttribute('viewBox')?.split(' ')[2]));
    const [before] = width();
    fireEvent.wheel(document.querySelector('.night-map') as Element, { deltaY: -200, clientX: 0, clientY: 0 });
    expect(width()).toEqual([before, before]);
    act(() => void vi.advanceTimersByTime(300));
    expect(width()[0]).toBeLessThan(before * 0.8);
    expect(width()[1]).toBe(width()[0]);
    expect(stage().style.transform).toBe('');
    expect(stage().dataset.moving).toBeUndefined();
  });

  it('nightMap_tappedRightAfterADrag_stillFindsTheStopUnderTheFinger', () => {
    render(board());
    const surface = document.querySelector('.night-map') as Element;
    const svg = screen.getByLabelText('Map of London at night');
    let slid = 0;
    vi.spyOn(svg, 'getBoundingClientRect').mockImplementation(
      () => ({ left: slid, top: 0, width: 600, height: 450 }) as DOMRect
    );
    const [left, top, width] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    const onScreen = { x: ((600 - left) / width) * 600, y: ((150 - top) / width) * 600 };
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 130, clientY: 100 });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 130, clientY: 100 });
    slid = 30;
    const tap = { pointerId: 2, clientX: onScreen.x + 30, clientY: onScreen.y };
    fireEvent.pointerDown(surface, tap);
    fireEvent.pointerUp(surface, tap);
    expect(onConnectionClick).toHaveBeenCalledWith(CONNECTIONS[0]);
  });

  it('nightMap_whereADetectiveStands_isBarredAndATapStillAsksForIt', () => {
    render(board({ guards: [[23, 'detective4']] }));
    const { name } = getTheme('classic').characters.detectives[3];
    const stop = stopNamed(new RegExp(`${name} is standing there`));
    expect(stop.getAttribute('data-blocked')).toBe('true');
    expect(stop.getAttribute('data-open')).toBe('false');

    const svg = screen.getByLabelText('Map of London at night');
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 600, height: 450 } as DOMRect);
    const [left, top, width] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    const { x, y } = at(23);
    const tap = { pointerId: 1, clientX: ((x - left) / width) * 600, clientY: ((y - top) / width) * 600 };
    const surface = document.querySelector('.night-map') as Element;
    fireEvent.pointerDown(surface, tap);
    fireEvent.pointerUp(surface, tap);
    expect(onConnectionClick).toHaveBeenCalledWith(CONNECTIONS[0]);
  });
});
