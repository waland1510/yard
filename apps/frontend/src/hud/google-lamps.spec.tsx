// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FULL_GAME, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { isRevealRound } from '../core/map-data';
import type { BlockedStops } from '../core/move-validator';
import { whereabouts } from '../core/whereabouts';
import { getConnections } from '../game/connections';
import { ALL_NODE_IDS, coordsForNode } from '../game/london-coords';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { roomiestSpot } from './google-lamps';
import { MapSurface } from './map-surface';

vi.mock('@googlemaps/js-api-loader', () => ({
  setOptions: () => undefined,
  importLibrary: async () => google.maps,
}));

interface Coords {
  lat: number;
  lng: number;
}

const PX_PER_DEGREE = 9000;

function fakeMaps() {
  const drawn = new Set<object>();
  let made = 0;
  let listeners = 0;
  const fitted: Coords[][] = [];
  const panTo = vi.fn();
  const view = { inSight: true };
  const panes = { mapPane: document.createElement('div'), floatPane: document.createElement('div') };
  const listen = () => {
    listeners++;
    return { remove: () => void listeners-- };
  };
  class LatLng {
    constructor(private readonly at: Coords) {}
    toJSON = () => this.at;
    lat = () => this.at.lat;
    lng = () => this.at.lng;
  }
  class Shape {
    readonly title?: string;
    constructor(options: { map?: unknown; title?: string }) {
      made++;
      this.title = options.title;
      if (options.map) drawn.add(this);
    }
    addListener = listen;
    getPosition = () => null;
    setIcon = vi.fn();
    setOptions = vi.fn();
    setPosition = vi.fn();
    setRadius = vi.fn();
    setTitle = vi.fn();
    setZIndex = vi.fn();
    setMap(map: unknown) {
      if (map) drawn.add(this);
      else drawn.delete(this);
    }
  }
  const pixel = (at: LatLng) => ({ x: (at.lng() + 0.2) * PX_PER_DEGREE, y: (51.54 - at.lat()) * PX_PER_DEGREE });
  class OverlayView {
    onAdd = () => undefined;
    onRemove = () => undefined;
    draw = () => undefined;
    getPanes = () => panes;
    getProjection = () => ({ fromLatLngToDivPixel: pixel, fromLatLngToContainerPixel: pixel });
    setMap(map: unknown) {
      if (map) {
        drawn.add(this);
        queueMicrotask(() => {
          if (!drawn.has(this)) return;
          this.onAdd();
          this.draw();
        });
      } else if (drawn.delete(this)) this.onRemove();
    }
  }
  class LatLngBounds {
    points: Coords[] = [];
    extend(point: Coords) {
      this.points.push(point);
    }
    getCenter = () => new LatLng(this.points[0]);
  }
  class GoogleMap {
    constructor(private readonly div: HTMLElement) {
      div.append(panes.mapPane, panes.floatPane);
    }
    addListener = listen;
    fitBounds = ({ points }: LatLngBounds) => void fitted.push(points);
    getBounds = () => ({ contains: () => view.inSight });
    getCenter = () => undefined;
    getDiv = () => this.div;
    getZoom = () => 14;
    panTo = panTo;
    setZoom = vi.fn();
  }
  const maps = {
    Map: GoogleMap,
    Marker: Shape,
    Polyline: Shape,
    Circle: Shape,
    OverlayView,
    LatLng,
    LatLngBounds,
    Point: class {},
    Size: class {},
    event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
  };
  const titles = () => [...drawn].flatMap((shape) => (shape instanceof Shape && shape.title) || []).join();
  return { maps, panes, fitted, panTo, view, titles, made: () => made, left: () => ({ drawn: drawn.size, listeners }) };
}

const PLAYERS = [
  { id: 1, role: 'culprit', position: 50, taxiTickets: 9 },
  { id: 2, role: 'detective1', position: 13, taxiTickets: 9 },
] as Player[];
const his = (position: number, type: Move['type'] = 'taxi'): Move => ({ role: 'culprit', type, position });
const ours = (position: number): Move => ({ role: 'detective1', type: 'taxi', position });
/** Seen at Holborn on move three, then one taxi ride: 188 or 200. */
const ONE_ON = [ours(13), his(171), his(188), his(199), his(188)];
const REACHABLE = getConnections(13);
const NOBODY: BlockedStops = new Map();
const IN_THE_WAY: BlockedStops = new Map([[REACHABLE[0].targetNodeId, 'detective2']]);

// Shared, because the map view asks Google for its library only once.
const google_ = fakeMaps();

interface BoardProps {
  viewer?: RoleType;
  hidden?: boolean;
  blocked?: BlockedStops;
}
function Board({ viewer = 'detective1', hidden = false, blocked = NOBODY }: BoardProps) {
  const moves = useGameStateStore((s) => s.moves);
  return (
    <MapSurface
      currentNodeId={13}
      connections={REACHABLE}
      isMyTurn
      currentTurnRole="detective1"
      viewerRole={viewer}
      players={PLAYERS}
      culpritMoveCount={moves.filter(({ role }) => role === 'culprit').length}
      tickets={{ taxi: 1, bus: 1, underground: 1, secret: 0 }}
      blocked={blocked}
      secretArmed={false}
      hidden={hidden}
      onConnectionClick={() => undefined}
    />
  );
}

const settle = (ms = 50) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
async function open(props: BoardProps = {}) {
  const view = render(<Board {...props} />);
  await settle();
  return view;
}
const play = async (moves: Move[]) => {
  act(() => useGameStateStore.setState({ moves }));
  await settle();
};
const ask = () => screen.getByRole('button', { name: /Where is Mr\. X\?/ });
const lamps = () => google_.panes.mapPane.querySelectorAll('.suspect-lamp[data-lit="true"]').length;
const caption = () => screen.getByRole('status', { hidden: true }).textContent;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'stand-in');
  google_.fitted.length = 0;
  google_.view.inSight = true;
  vi.stubGlobal('google', { maps: google_.maps });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      disconnect = () => undefined;
    }
  );
  installMatchMedia();
  useGameStateStore.setState({ players: PLAYERS, moves: ONE_ON, theme: 'classic', status: 'active' });
  useRunnerStore.setState({ heatmapEnabled: false, mapChoice: 'google' });
});
afterEach(() => {
  cleanup();
  useGameStateStore.getState().reset();
  useRunnerStore.setState({ heatmapEnabled: false, mapChoice: 'auto' });
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('googleLamps_onceMrXIsCaught_goOut', async () => {
  useRunnerStore.getState().setHeatmapEnabled(true);
  await open();
  expect(lamps()).toBe(2);
  act(() => useGameStateStore.getState().setPosition('detective1', PLAYERS[0].position));
  await play([...ONE_ON, ours(200)]);
  expect(lamps()).toBe(0);
  expect(caption()).toBe('');
});

describe('googleMap', () => {
  const rename = async (role: RoleType, username: string) => {
    act(() => useGameStateStore.getState().patchPlayer(role, { username }));
    await settle();
  };
  beforeEach(() => {
    useGameStateStore.setState({ players: [...PLAYERS, { ...PLAYERS[1], id: 3, role: 'detective2' }] });
  });

  it('googleMap_whenTheDetectiveInTheWayIsRenamed_saysSoWhereThePlayerScrolledIt', async () => {
    const { rerender } = await open({ blocked: IN_THE_WAY });
    google_.view.inSight = false;
    await rename('detective2', 'Nell');
    expect(google_.titles()).toContain('Nell is standing there');
    expect(google_.panTo).not.toHaveBeenCalled();
    rerender(<Board blocked={IN_THE_WAY} />);
    await settle();
    expect(google_.panTo).toHaveBeenCalledTimes(1);
  });

  it('googleMap_whenADetectiveComesNear_stillFollowsThePlayer', async () => {
    const { rerender } = await open();
    google_.view.inSight = false;
    rerender(<Board blocked={IN_THE_WAY} />);
    await settle();
    expect(google_.panTo).toHaveBeenCalledTimes(1);
  });

  it('googleMap_whenSomebodyElseIsRenamed_isNotDrawnAgain', async () => {
    await open({ blocked: IN_THE_WAY });
    const before = google_.made();
    await rename('culprit', 'Nell');
    expect(google_.made()).toBe(before);
  });
});

describe('googleLamps', () => {
  it('googleLamps_whenADetectiveAsks_lightEveryPossibleStopAndClearAway', async () => {
    await open();
    const before = google_.left();
    expect(lamps()).toBe(0);

    fireEvent.click(ask());
    await settle();
    const possible = whereabouts(ONE_ON, PLAYERS, FULL_GAME).size;
    expect(possible).toBeGreaterThan(1);
    expect(lamps()).toBe(possible);
    expect(ask().textContent).toContain(`${possible} stops`);
    expect(google_.panes.floatPane.textContent).toBe('Seen here, 1 round ago');

    fireEvent.click(ask());
    await settle();
    expect(google_.left()).toEqual(before);
    expect(google_.panes.mapPane.childElementCount + google_.panes.floatPane.childElementCount).toBe(0);
  });

  it('googleLamps_placedOverTheBoard_lineUpWithGooglesStops', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    await open();
    const board = google_.panes.mapPane.querySelector('.google-board');
    const [a, , , d, e, f] = (board?.getAttribute('transform')?.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    const circles = [...google_.panes.mapPane.querySelectorAll('.suspect-lamp')];
    expect(circles).toHaveLength(ALL_NODE_IDS.length);
    circles.forEach((circle, i) => {
      const { lat, lng } = coordsForNode(ALL_NODE_IDS[i]);
      expect(Number(circle.getAttribute('cx')) * a + e).toBeCloseTo((lng + 0.2) * PX_PER_DEGREE, 3);
      expect(Number(circle.getAttribute('cy')) * d + f).toBeCloseTo((51.54 - lat) * PX_PER_DEGREE, 3);
    });
  });

  it('googleLamps_whenTheMapIsSwitched_keepTheirSetting', async () => {
    await open();
    fireEvent.click(ask());
    act(() => useRunnerStore.getState().setMapChoice('night'));
    await settle();
    expect(ask().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(ask());
    act(() => useRunnerStore.getState().setMapChoice('google'));
    await settle();
    expect(ask().getAttribute('aria-pressed')).toBe('false');
    expect(lamps()).toBe(0);
  });

  it('googleLamps_whenTheMapGoesAway_leaveNothingBehind', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    const { unmount } = await open();
    expect(google_.panes.mapPane.childElementCount).toBe(1);
    unmount();
    expect(google_.panes.mapPane.childElementCount + google_.panes.floatPane.childElementCount).toBe(0);
  });

  it('googleLamps_forMrX_showTheSearchInWordsMeantForHim', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    await open({ viewer: 'culprit' });
    expect(screen.queryByRole('button', { name: /Where is/ })).toBeNull();
    expect(screen.getByRole('button', { name: /What they know\s*2 stops/ })).toBeTruthy();
    expect(screen.getByText('After your move')).toBeTruthy();
    expect(lamps()).toBe(2);
    await play([...ONE_ON, ours(200)]);
    expect(lamps()).toBe(1);
    expect(caption()).toBe('Nowhere left to hideThey know you’re at Lost Biscuit Row #188');
  });

  it('googleLamps_whenHiddenPositionsChange_drawTheSame', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    const draw = async (moves: Move[]) => {
      useGameStateStore.setState({ moves: moves.slice(0, -1) });
      const { container, unmount } = await open();
      await play(moves);
      const picture = container.innerHTML;
      unmount();
      return picture;
    };
    let round = 0;
    const moves = [...ONE_ON, ours(200), his(173), ours(160)];
    const masked = moves.map((move) =>
      move.role === 'culprit' && !isRevealRound(++round, FULL_GAME) ? { ...move, position: 77 } : move
    );
    expect(masked).not.toEqual(moves);
    const picture = await draw(moves);
    expect(picture).toContain('Seen here, 2 rounds ago');
    expect(await draw(masked)).toBe(picture);
  });

  it('netCaption_onTheGoogleMap_announcesTheNetClosing', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    await open();
    expect(caption()).toBe('');
    await play([...ONE_ON, ours(200)]);
    expect(caption()).toBe('Nowhere left to hideMr. X must be at Lost Biscuit Row #188');
    expect(google_.panes.mapPane.querySelector('.net-ring')).toBeTruthy();
    await settle(8000);
    expect(google_.panes.mapPane.querySelector('.net-ring')).toBeNull();
  });

  it('netCaption_whenARideCoversTheGoogleMap_waitsForItsReturn', async () => {
    useRunnerStore.getState().setHeatmapEnabled(true);
    const view = await open();
    view.rerender(<Board hidden />);
    await settle();
    await play([...ONE_ON, ours(200)]);
    await settle(20_000);
    expect(caption()).toBe('');
    view.rerender(<Board />);
    await settle();
    expect(caption()).toContain('Nowhere left to hide');
  });
});

describe('googleMapFraming', () => {
  const framed = () => google_.fitted.at(-1) ?? [];
  const reach = [13, ...REACHABLE.map(({ targetNodeId }) => targetNodeId)].map(coordsForNode);

  it('googleMap_onAPhone_opensOnTheStopsInReachWithTheKeyFolded', async () => {
    installMatchMedia(true);
    await open();
    expect(framed()).toEqual(expect.arrayContaining(reach));
    expect(framed().length).toBeLessThan(ALL_NODE_IDS.length / 2);
    expect(screen.getByText('Map key').closest('details')?.open).toBe(false);
  });

  it('googleMap_onAPhoneWithTheLampsOn_framesThemToo', async () => {
    installMatchMedia(true);
    await open();
    fireEvent.click(ask());
    await settle();
    const wanted = [...whereabouts(ONE_ON, PLAYERS, FULL_GAME), 199].map(coordsForNode);
    expect(framed()).toEqual(expect.arrayContaining([...reach, ...wanted]));
  });

  it('googleMap_onADesktop_opensOnTheWholeBoardWithTheKeyFolded', async () => {
    await open();
    expect(framed()).toHaveLength(ALL_NODE_IDS.length);
    expect(screen.getByText('Map key').closest('details')?.open).toBe(false);
  });
});

describe('roomiestSpot', () => {
  const view = { x: 0, y: 0, width: 400, height: 400 };
  const size = { width: 160, height: 26 };

  it('roomiestSpot_withAStopAbove_goesElsewhere', () => {
    const stop = { x: 200, y: 200 };
    const open_ = roomiestSpot(stop, size, [], view);
    expect(open_).toEqual({ x: 0, y: -48 });
    const crowded = roomiestSpot(stop, size, [{ x: 200, y: 153, width: 40, height: 40, weight: 1 }], view);
    expect(crowded).not.toEqual(open_);
  });

  it('roomiestSpot_atTheEdge_staysInView', () => {
    const spot = roomiestSpot({ x: 5, y: 5 }, size, [], view);
    expect(5 + spot.x - size.width / 2).toBeGreaterThanOrEqual(0);
    expect(5 + spot.y - size.height / 2).toBeGreaterThanOrEqual(0);
  });
});
