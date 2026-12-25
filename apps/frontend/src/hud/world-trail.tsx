import './world-trail.css';
import type { Move } from '@yard/shared-utils';
import { memo, useMemo } from 'react';
import { at } from '../board/geometry';
import { type DetectiveTrail, detectiveTrails } from '../core/detective-trails';
import { type KeepsakeKind, keepsakeFor } from '../core/keepsake';
import type { ThemeName } from '../core/theme-registry';
import { Icon, ticketIcon } from './icons';
import { PLAYER_COLOR } from './tokens';

/** Whole trails would bury the board by round ten. */
const STARS_KEPT = 6;
const STICKERS_KEPT = 2;
const CELLS_KEPT = 4;
const STICKER_AT = { x: 18, y: 16, fan: 8 };
const TILTS = [-14, 9, -5, 16, -10];

/** A four-pointed star, its waist a fifth of its reach. */
export function sparkle(reach: number): string {
  const waist = reach * 0.2;
  return `M0 ${-reach}L${waist} ${-waist}L${reach} 0L${waist} ${waist}L0 ${reach}L${-waist} ${waist}L${-reach} 0L${-waist} ${-waist}Z`;
}

const STAR = sparkle(32);

/** Standing on a corner. */
export const hexagon = (reach: number) =>
  `M${Array.from({ length: 6 }, (_, i) => {
    const turn = ((i + 0.5) / 6) * Math.PI * 2;
    return `${(Math.cos(turn) * reach).toFixed(2)} ${(Math.sin(turn) * reach).toFixed(2)}`;
  }).join('L')}Z`;

const CELL = hexagon(24);
const CELL_RIM = hexagon(17);

interface TrailsProps {
  trails: readonly DetectiveTrail[];
  latest: number;
}

function Stars({ trails, latest }: TrailsProps) {
  return (
    <g className="star-chart">
      {trails.map(({ role, stops }) => {
        const kept = stops.slice(-STARS_KEPT);
        const fade = (i: number) => 0.3 + (0.7 * (i + 1)) / kept.length;
        return (
          <g key={role} data-role={role} style={{ color: PLAYER_COLOR[role] }}>
            {kept.slice(1).map(({ node, turn }, i) => {
              const ends = { x1: at(kept[i].node).x, y1: at(kept[i].node).y, x2: at(node).x, y2: at(node).y };
              return (
                <g key={turn} opacity={fade(i + 1)}>
                  <line className="star-line star-line--halo" {...ends} />
                  <line className="star-line" {...ends} />
                </g>
              );
            })}
            {kept.map(({ node, turn }, i) => (
              <g key={turn} transform={`translate(${at(node).x} ${at(node).y})`} opacity={fade(i)}>
                <path className={turn === latest ? 'star-point star-new' : 'star-point'} d={STAR} />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

function Stickers({ trails, latest, theme }: TrailsProps & { theme: ThemeName }) {
  const stuck = trails
    .flatMap(({ role, stops }) => stops.slice(-STICKERS_KEPT).map((stop) => ({ role, ...stop })))
    .sort((a, b) => a.turn - b.turn);
  return (
    <g className="sticker-trail">
      {stuck.map(({ role, node, ride, turn }, i) => {
        const under = stuck.slice(0, i).filter((other) => other.node === node).length;
        const x = at(node).x + STICKER_AT.x + under * STICKER_AT.fan;
        return (
          <g
            key={turn}
            data-role={role}
            transform={`translate(${x} ${at(node).y + STICKER_AT.y}) rotate(${TILTS[turn % TILTS.length]})`}
          >
            <g className={turn === latest ? 'sticker-new' : undefined}>
              <rect className="sticker-back" x={-13} y={-13} width={26} height={26} rx={8} />
              <rect x={-10.5} y={-10.5} width={21} height={21} rx={6} fill={PLAYER_COLOR[role]} />
              <g transform="translate(-8.5 -8.5)" color="#fff">
                <Icon name={ticketIcon(ride, theme)} size={17} />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Cells of the arena that a hunter has set off, still glowing. */
function Cells({ trails, latest }: TrailsProps) {
  return (
    <g className="cell-trail">
      {trails.map(({ role, stops }) => {
        const kept = stops.slice(-CELLS_KEPT);
        return (
          <g key={role} data-role={role} style={{ color: PLAYER_COLOR[role] }}>
            {kept.map(({ node, turn }, i) => (
              <g
                key={turn}
                transform={`translate(${at(node).x} ${at(node).y})`}
                opacity={0.25 + (0.75 * (i + 1)) / kept.length}
              >
                <g className={turn === latest ? 'cell-new' : undefined}>
                  <path className="cell" d={CELL} />
                  <path className="cell-rim" d={CELL_RIM} />
                </g>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

function Trails({ kind, moves, theme }: { kind: KeepsakeKind; moves: readonly Move[]; theme: ThemeName }) {
  const trails = useMemo(() => detectiveTrails(moves), [moves]);
  const latest = Math.max(-1, ...trails.map(({ stops }) => stops.at(-1)?.turn ?? -1));
  if (kind === 'score') return <Cells trails={trails} latest={latest} />;
  return kind === 'chart' ? (
    <Stars trails={trails} latest={latest} />
  ) : (
    <Stickers trails={trails} latest={latest} theme={theme} />
  );
}

/** What the detectives leave behind them on the night map: stars, stickers or glowing cells. */
export const WorldTrail = memo(function WorldTrail({ moves, theme }: { moves: readonly Move[]; theme: ThemeName }) {
  const kind = keepsakeFor(theme);
  return kind && <Trails kind={kind} moves={moves} theme={theme} />;
});
