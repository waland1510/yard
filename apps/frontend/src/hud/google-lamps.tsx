import './night-map.css';
import './google-lamps.css';
import type { Player, SquadPin } from '@yard/shared-utils';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { at } from '../board/geometry';
import { lastSeenLine, type Sighting } from '../core/last-seen';
import type { NetClosing } from '../core/net-closing';
import { ALL_NODE_IDS, coordsForNode, type LondonCoord } from '../game/london-coords';
import { NetRing } from './net-closing';
import { SuspectLamps } from './suspect-lamps';
import { SCREEN_MARGIN } from './tokens';

interface Spot {
  x: number;
  y: number;
}

interface Box extends Spot {
  width: number;
  height: number;
}

interface Obstacle extends Box {
  weight: number;
}

interface Projector {
  toPane: (coords: LondonCoord) => Spot;
  toScreen: (coords: LondonCoord) => Spot;
}

type MapRef = RefObject<google.maps.Map | null>;

const LAMP_UNITS = 36;
const [LAMP_MIN_PX, LAMP_MAX_PX] = [27, 58];

const reading = (node: number) => at(node).x + at(node).y;
const FIRST_STOP = ALL_NODE_IDS.reduce((a, b) => (reading(b) < reading(a) ? b : a));
const LAST_STOP = ALL_NODE_IDS.reduce((a, b) => (reading(b) > reading(a) ? b : a));

export function dockWidth(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-w')) || 0;
}

function useMapLayer(
  mapRef: MapRef,
  pane: 'mapPane' | 'floatPane',
  place: (layer: HTMLElement, projector: Projector) => void
): HTMLElement {
  const [layer] = useState(() => {
    const element = document.createElement('div');
    element.className = 'google-layer';
    return element;
  });
  const drawRef = useRef<() => void>(() => undefined);
  const placeRef = useRef(place);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const overlay = new google.maps.OverlayView();
    const draw = () => {
      const projection = overlay.getProjection();
      if (!projection) return;
      placeRef.current(layer, {
        toPane: (coords) => projection.fromLatLngToDivPixel(new google.maps.LatLng(coords)) ?? { x: 0, y: 0 },
        toScreen: (coords) => projection.fromLatLngToContainerPixel(new google.maps.LatLng(coords)) ?? { x: 0, y: 0 },
      });
    };
    overlay.onAdd = () => overlay.getPanes()?.[pane].append(layer);
    overlay.draw = draw;
    overlay.onRemove = () => layer.remove();
    overlay.setMap(map);
    drawRef.current = draw;
    return () => {
      drawRef.current = () => undefined;
      overlay.setMap(null);
    };
  }, [mapRef, pane, layer]);

  useLayoutEffect(() => {
    placeRef.current = place;
    drawRef.current();
  });
  return layer;
}

function placeBoard(layer: HTMLElement, { toPane }: Projector) {
  const [first, last] = [toPane(coordsForNode(FIRST_STOP)), toPane(coordsForNode(LAST_STOP))];
  const [from, to] = [at(FIRST_STOP), at(LAST_STOP)];
  const across = (last.x - first.x) / (to.x - from.x);
  const down = (last.y - first.y) / (to.y - from.y);
  const board = layer.querySelector<SVGGElement>('.google-board');
  if (!board || !(across > 0 && down > 0)) return;
  board.setAttribute(
    'transform',
    `matrix(${across} 0 0 ${down} ${first.x - from.x * across} ${first.y - from.y * down})`
  );
  const lamp = Math.min(LAMP_MAX_PX, Math.max(LAMP_MIN_PX, LAMP_UNITS * across)) / LAMP_UNITS;
  board.style.setProperty('--lamp-across', `${lamp / across}`);
  board.style.setProperty('--lamp-down', `${lamp / down}`);
}

interface GoogleLampsProps {
  mapRef: MapRef;
  lit: ReadonlySet<number>;
  closing: NetClosing | null;
}

export function GoogleLamps({ mapRef, lit, closing }: GoogleLampsProps) {
  const layer = useMapLayer(mapRef, 'mapPane', placeBoard);
  return createPortal(
    <svg className="google-lights" aria-hidden="true">
      <g className="google-board">
        <SuspectLamps possible={lit} dying={closing?.over ? undefined : closing?.dying} />
        <NetRing closing={closing} />
      </g>
    </svg>,
    layer
  );
}

const VIEW_MARGIN_PX = 12;
const FRAME_PX = 30;
const STEP_PX = 6;
const FURTHEST_ROW_PX = 126;
const TETHERED_BEYOND_PX = 70;
const ACROSS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
const PAINTED_OVER = 1000;

const disc = ({ x, y }: Spot, radius: number, weight: number): Obstacle => ({
  x,
  y,
  width: radius * 2,
  height: radius * 2,
  weight,
});

/** Where a label hides the least around its stop, in pixels from the stop and kept inside `view`. */
export function roomiestSpot(
  stop: Spot,
  { width, height }: { width: number; height: number },
  obstacles: readonly Obstacle[],
  view: Box
): Spot {
  const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
  const beside = width / 2 + FRAME_PX + 4;
  const above = height / 2 + FRAME_PX + 4;
  const itself = { ...stop, width: FRAME_PX * 2, height: FRAME_PX * 2, weight: PAINTED_OVER };
  const near = [...obstacles, itself].filter(
    ({ x, y, ...size }) =>
      Math.abs(x - stop.x) < beside + (width + size.width) / 2 &&
      Math.abs(y - stop.y) < FURTHEST_ROW_PX + (height + size.height) / 2
  );
  const cost = ({ x, y }: Spot) =>
    near.reduce(
      (sum, o) => {
        const wide = Math.min(1, ((width + o.width) / 2 - Math.abs(o.x - x)) / 10);
        const tall = Math.min(1, ((height + o.height) / 2 - Math.abs(o.y - y)) / 10);
        return wide > 0 && tall > 0 ? sum + o.weight * wide * tall : sum;
      },
      Math.hypot(x - stop.x, y - stop.y) / 200
    );
  const rows = Array.from({ length: (FURTHEST_ROW_PX * 2) / STEP_PX + 1 }, (_, i) => i * STEP_PX - FURTHEST_ROW_PX);
  const spots = rows
    .flatMap((y) => ACROSS.map((share) => ({ x: share * beside, y })))
    .filter(({ x, y }) => Math.abs(y) >= above || Math.abs(x) === beside)
    .map(({ x, y }) => ({
      x: within(stop.x + x, view.x + width / 2, view.x + view.width - width / 2),
      y: within(stop.y + y, view.y + height / 2, view.y + view.height - height / 2),
    }));
  const best = spots.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { x: best.x - stop.x, y: best.y - stop.y };
}

interface GoogleLastSeenProps {
  mapRef: MapRef;
  sighting: Sighting;
  inReach: readonly number[];
  standing: readonly Player[];
  portraitAt: (node: number) => LondonCoord;
  pins: readonly SquadPin[] | null;
  controlsRef: RefObject<HTMLElement | null>;
}

export function GoogleLastSeen({
  mapRef,
  sighting,
  inReach,
  standing,
  portraitAt,
  pins,
  controlsRef,
}: GoogleLastSeenProps) {
  const layer = useMapLayer(mapRef, 'floatPane', (element, { toPane, toScreen }) => {
    const mark = element.querySelector<HTMLElement>('.google-seen');
    const label = element.querySelector<HTMLElement>('.google-seen-label');
    const map = mapRef.current;
    if (!mark || !label || !map) return;
    const here = coordsForNode(sighting.node);
    const { x, y } = toPane(here);
    mark.style.transform = `translate(${x}px, ${y}px)`;
    const { clientWidth, clientHeight } = map.getDiv();
    const left = dockWidth() + SCREEN_MARGIN + VIEW_MARGIN_PX;
    const spot = roomiestSpot(
      toScreen(here),
      { width: label.offsetWidth, height: label.offsetHeight },
      [
        ...ALL_NODE_IDS.map((node) => disc(toScreen(coordsForNode(node)), 9, 1)),
        ...inReach.map((node) => disc(toScreen(coordsForNode(node)), 21, 40)),
        ...standing.map(({ position }) => disc(toScreen(portraitAt(position)), 20, 20)),
        ...(pins ?? []).map(({ node }) => {
          const stop = toScreen(coordsForNode(node));
          return disc({ x: stop.x, y: stop.y - 26 }, 23, 20);
        }),
        ...[...(controlsRef.current?.children ?? [])].map((control) => {
          const { left, top, width, height } = control.getBoundingClientRect();
          return {
            x: left + width / 2,
            y: top + height / 2,
            width: width + 12,
            height: height + 12,
            weight: PAINTED_OVER,
          };
        }),
      ],
      {
        x: left,
        y: VIEW_MARGIN_PX,
        width: clientWidth - left - VIEW_MARGIN_PX,
        height: clientHeight - VIEW_MARGIN_PX * 2,
      }
    );
    label.style.transform = `translate(-50%, -50%) translate(${spot.x}px, ${spot.y}px)`;
    const reach = Math.abs(spot.y);
    const start = FRAME_PX / Math.max(1, reach);
    element
      .querySelector('.google-seen-tether')
      ?.setAttribute('d', reach > TETHERED_BEYOND_PX ? `M${spot.x * start} ${spot.y * start}L${spot.x} ${spot.y}` : '');
  });
  return createPortal(
    <div className="google-seen">
      <svg viewBox="-32 -32 64 64" aria-hidden="true">
        <path d="M-26-14V-26H-14M14-26H26V-14M26 14V26H14M-14 26H-26V14" />
        <path d="M-26-14V-26H-14M14-26H26V-14M26 14V26H14M-14 26H-26V14" />
        <path className="google-seen-tether" />
      </svg>
      <p className="google-seen-label">{lastSeenLine(sighting)}</p>
    </div>,
    layer
  );
}

/** Whether the map is covered by a ride, which hides the element around it without unmounting. */
export function useCoveredByRide(ref: RefObject<HTMLElement | null>): boolean {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    // Not the computed style: with reduced motion that lags the change by a transition.
    const look = () => setCovered(host.style.visibility === 'hidden');
    look();
    const watcher = new MutationObserver(look);
    watcher.observe(host, { attributes: true, attributeFilter: ['style'] });
    return () => watcher.disconnect();
  }, [ref]);
  return covered;
}
