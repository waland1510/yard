import type { RoleType } from '@yard/shared-utils';
import { type CSSProperties, memo, useRef } from 'react';
import { CityGround, CityRoads, CityStops } from '../board/city';
import { at } from '../board/geometry';
import { type MapView, useMapView } from '../board/use-map-view';
import type { CaseStep } from '../core/case-review';
import { characterFor, type Theme } from '../core/theme-registry';
import type { Person } from '../i18n/facts';
import { wording } from '../i18n/wording';
import {
  ghostCorner,
  type Offset,
  PIECE_ASIDE,
  PIECE_AT,
  type ReviewMark,
  type ReviewRide,
} from './case-review-layout';
import { SuspectLamps } from './suspect-lamps';
import { PLAYER_COLOR } from './tokens';

const t = wording().endgame.reviewMap;

export interface CaseReviewMapProps {
  theme: Theme;
  names: ReadonlyMap<RoleType, string>;
  step: CaseStep;
  trail: readonly number[];
  rides: readonly ReviewRide[];
  mark: ReviewMark | null;
  frame: MapView;
  label: string;
  describedBy: string;
}

const place = (node: number): CSSProperties => ({ transform: `translate(${at(node).x}px, ${at(node).y}px)` });
const line = (stops: readonly number[]) =>
  stops.map((stop, i) => `${i ? 'L' : 'M'}${at(stop).x} ${at(stop).y}`).join('');
const ignoreTap = () => undefined;

export const CaseReviewMap = memo(function CaseReviewMap({
  theme,
  names,
  step,
  trail,
  rides,
  mark,
  frame,
  label,
  describedBy,
}: CaseReviewMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tapRef = useRef<(x: number, y: number, unitsPerPixel: number) => void>(ignoreTap);
  useMapView(svgRef, frame, tapRef);
  const fled = rides.find(({ role }) => role === 'culprit');

  return (
    <svg
      ref={svgRef}
      className="lamp-map review-map"
      role="img"
      aria-label={label}
      aria-describedby={describedBy}
      data-lamplit="true"
    >
      <defs>
        <clipPath id="review-face">
          <circle r={13} />
        </clipPath>
      </defs>
      <CityGround theme={theme.id} motto={t.motto} />
      <SuspectLamps possible={step.lit} />
      <CityRoads numbered />
      {rides.map(
        ({ role, from, to }) =>
          role !== 'culprit' && (
            <line
              key={role}
              className="review-ride"
              stroke={PLAYER_COLOR[role]}
              x1={at(from).x}
              y1={at(from).y}
              x2={at(to).x}
              y2={at(to).y}
            />
          )
      )}
      {trail.length > 1 && (
        <g className="review-trail">
          <path className="review-trail-edge" d={line(trail)} />
          <path className="review-trail-ink" d={line(trail)} />
        </g>
      )}
      {fled && (
        <g className="review-leg">
          <path className="review-trail-edge" d={line([fled.from, fled.to])} />
          <path className="review-trail-ink" d={line([fled.from, fled.to])} />
        </g>
      )}
      {mark && (
        <g className="review-mark" data-testid="review-mark">
          <path className="review-mark-edge" d={line([mark.from, mark.to])} />
          <path
            className="review-mark-ink"
            style={{ stroke: PLAYER_COLOR[mark.role] }}
            d={line([mark.from, mark.to])}
          />
        </g>
      )}
      <CityStops numbered />
      <g className="review-spot" style={place(step.hideout)}>
        <path className="review-spot-edge" d="M-12-12L12 12M12-12L-12 12" />
        <path className="review-spot-ink" d="M-12-12L12 12M12-12L-12 12" />
      </g>
      {mark?.ghost && (
        <Piece
          theme={theme}
          seat={mark.role}
          stop={mark.from}
          name={names.get(mark.role)}
          corner={ghostCorner(mark.from, step)}
          ghost
        />
      )}
      {[...step.detectives].map(([role, stop]) => (
        <Piece key={role} theme={theme} seat={role} stop={stop} name={names.get(role)} nearest={role === step.hunter} />
      ))}
      <Piece
        theme={theme}
        seat="culprit"
        stop={step.hideout}
        name={names.get('culprit')}
        corner={step.arrest ? PIECE_ASIDE : PIECE_AT}
      />
    </svg>
  );
});

interface PieceProps {
  theme: Theme;
  seat: RoleType;
  stop: number;
  name?: string;
  nearest?: boolean;
  corner?: Offset;
  /** Where this detective stood before moving on. */
  ghost?: boolean;
}

function Piece({ theme, seat, stop, name, nearest = false, corner = PIECE_AT, ghost = false }: PieceProps) {
  const character = characterFor(theme, seat);
  const who: Person = {
    role: seat,
    theme: theme.id,
    name: name ?? character.name,
    typed: name !== undefined && name !== character.name,
  };
  return (
    <g
      className="review-piece"
      data-seat={seat}
      data-nearest={nearest}
      data-ghost={ghost || undefined}
      style={place(stop)}
    >
      <title>{(ghost ? t.setOut : t.piece)(who, { node: stop, theme: theme.id })}</title>
      <g className="review-piece-body">
        <g transform={`translate(${corner.x} ${corner.y})`}>
          {nearest && <circle className="review-piece-ring" r={20} />}
          <circle r={16} fill={PLAYER_COLOR[seat]} />
          <image
            href={character.image}
            x={-13}
            y={-13}
            width={26}
            height={26}
            clipPath="url(#review-face)"
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
      </g>
    </g>
  );
}
