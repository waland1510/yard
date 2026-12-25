import './net-closing.css';
import type { GameRules, Move, Player } from '@yard/shared-utils';
import { type CSSProperties, memo, useEffect, useMemo, useState } from 'react';
import { at } from '../board/geometry';
import type { MapView } from '../board/use-map-view';
import { escapeRoutes, lastSeenLine, type Sighting } from '../core/last-seen';
import { LANDMARK_NAMES } from '../core/map-data';
import { type NetClosing, type NetWatch, netLine, type Ring, watchNet } from '../core/net-closing';
import { getTheme } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import type { Reader } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';

const t = wording().table.map;

const CLOSING_MS = 5200;
const CORNERED_MS = 7500;

/** The net closing around Mr. X, for as long as it is worth showing. Holds still while the map is hidden. */
export function useNetClosing(
  lit: ReadonlySet<number> | null,
  moves: readonly Move[],
  rules: GameRules,
  hidden: boolean
): NetClosing | null {
  const [watch, setWatch] = useState<NetWatch>({ lit, moves, closing: null });
  if (!hidden && (watch.lit !== lit || watch.moves !== moves)) setWatch(watchNet(watch, lit, moves, rules));

  const { closing } = watch;
  const running = closing !== null && !closing.over && !hidden;
  const id = closing?.id;
  const cornered = closing?.to === 1;
  useEffect(() => {
    if (!running || id === undefined) return;
    const end = () =>
      setWatch((now) => (now.closing?.id === id ? { ...now, closing: { ...now.closing, over: true } } : now));
    const timer = window.setTimeout(end, cornered ? CORNERED_MS : CLOSING_MS);
    return () => window.clearTimeout(timer);
  }, [running, id, cornered]);
  return closing;
}

const spread = ({ x, y, radius }: Ring) => `translate(${x}px, ${y}px) scale(${radius})`;

/** Night falls on everything outside the net as it draws in. */
export function NetRing({ closing }: { closing: NetClosing | null }) {
  if (!closing || closing.over) return null;
  const { id, to, ring } = closing;
  return (
    <g
      key={id}
      className="net-ring"
      data-cornered={to === 1}
      style={{ '--net-from': spread(ring.from), '--net-to': spread(ring.to) } as CSSProperties}
    >
      <path className="net-dark" fillRule="evenodd" d="M-99-99H99V99H-99ZM1 0A1 1 0 1 0-1 0A1 1 0 1 0 1 0Z" />
      <circle className="net-rope" r={1} />
    </g>
  );
}

interface NetCaptionProps {
  closing: NetClosing | null;
  lit: ReadonlySet<number> | null;
  reader: Reader;
}

export function NetCaption({ closing, lit, reader }: NetCaptionProps) {
  const themeId = useGameStateStore((s) => s.theme);
  const line = closing && lit ? netLine(closing, lit, getTheme(themeId), reader) : null;
  return (
    <div className="net-caption" data-reader={reader} role="status">
      {closing && line && (
        <div key={closing.runId} className="net-words" data-mood={line.mood} data-over={closing.over}>
          <p className="net-title">{line.title}</p>
          {line.detail && <p className="net-detail">{line.detail}</p>}
        </div>
      )}
    </div>
  );
}

/** Footsteps along every road he could have taken, fainter the longer ago he was seen. */
export const EscapeTrails = memo(function EscapeTrails({
  moves,
  players,
}: {
  moves: readonly Move[];
  players: readonly Player[];
}) {
  const rules = useGameStateStore(selectRules);
  const routes = useMemo(() => escapeRoutes(moves, players, rules), [moves, players, rules]);
  return routes.map((legs, i) => (
    <path
      // biome-ignore lint/suspicious/noArrayIndexKey: a leg's place in the chase is its identity
      key={i}
      className="escape-trail"
      style={{ opacity: 0.75 / (1 + i * 0.6) }}
      d={legs.map(({ from, to }) => `M${at(from).x} ${at(from).y}L${at(to).x} ${at(to).y}`).join('')}
    />
  ));
});

const LETTER_WIDTH = 0.46;
const LABEL_ROWS = [-34, 34, -50, 50];

interface LabelRoom {
  /** Stops the player can move to, which the label avoids above all. */
  inReach: ReadonlySet<number>;
  /** Stops with someone's portrait beside them. */
  standing: readonly number[];
  view: MapView;
}

/** Where in view the label hides the least, as an offset from its stop. */
export function labelSpot(node: number, width: number, height: number, { inReach, standing, view }: LabelRoom) {
  const { x, y } = at(node);
  const [left, right] = [view.x - (view.width - width) / 2, view.x + (view.width - width) / 2];
  const obstacles = [
    ...ALL_NODE_IDS.map((stop) => ({ ...at(stop), radius: 13, weight: inReach.has(stop) ? 100 : 1 })),
    ...ALL_NODE_IDS.filter((stop) => LANDMARK_NAMES[stop]).map((stop) => ({
      x: at(stop).x,
      y: at(stop).y + 25,
      radius: 8,
      weight: 1,
    })),
    ...standing.map((stop) => ({ x: at(stop).x + 15, y: at(stop).y - 17, radius: 17, weight: 3 })),
  ];
  const hidden = (spot: { x: number; y: number }) =>
    obstacles.reduce((sum, { x: ox, y: oy, radius, weight }) => {
      if (Math.abs(ox - x - spot.x) > width / 2 + radius) return sum;
      return sum + weight * Math.max(0, height / 2 + radius - Math.abs(oy - y - spot.y));
    }, 0);
  return LABEL_ROWS.flatMap((dy) => [0, width / 2, -width / 2].map((dx) => ({ x: dx, y: dy })))
    .map((spot) => ({ x: Math.min(right, Math.max(left, x + spot.x)) - x, y: spot.y }))
    .reduce((best, next) => (hidden(next) < hidden(best) ? next : best));
}

interface LastSeenMarkerProps {
  sighting: Sighting;
  room: LabelRoom;
  /** Board units per screen pixel, so the words stay readable on a phone. */
  textScale: number;
}

export function LastSeenMarker({ sighting, room, textScale }: LastSeenMarkerProps) {
  const themeId = useGameStateStore((s) => s.theme);
  const { node } = sighting;
  const line = lastSeenLine(sighting);
  const size = 14 * textScale;
  const spot = labelSpot(node, line.length * size * LETTER_WIDTH, size, room);
  return (
    <g className="last-seen" transform={`translate(${at(node).x} ${at(node).y})`}>
      <title>{t.lastSeenAt(sighting.roundsAgo, { node, theme: getTheme(themeId).id })}</title>
      <circle className="last-seen-glow" r={46} fill="url(#last-seen-glow)" />
      <path className="last-seen-frame" d="M-20-11V-20H-11M11-20H20V-11M20 11V20H11M-11 20H-20V11" />
      <text x={spot.x} y={spot.y} style={{ fontSize: size }}>
        {line}
      </text>
    </g>
  );
}
