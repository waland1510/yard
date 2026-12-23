import { type CSSProperties, memo, type PointerEvent, type RefObject, useId, useRef, useState } from 'react';
import { CHART, REVIEW, type ReviewCopy } from '../core/case-review-copy';
import { type Theme, transportLabel } from '../core/theme-registry';
import { barHeight, columnAt, GAP_CAP, LAMP_CAP, type ReviewColumn } from './case-review-layout';
import { Icon, ticketIcon } from './icons';
import { TRANSPORT_CHIP } from './tokens';

export interface CaseReviewTimelineProps {
  columns: readonly ReviewColumn[];
  at: number;
  spots: readonly number[];
  theme: Theme;
  copy: ReviewCopy;
  /** While it plays the slider names the round only, so a screen reader is not cut off every step. */
  playing: boolean;
  sliderRef: RefObject<HTMLInputElement | null>;
  onSeek: (column: number) => void;
}

const DENSE_FROM = 15;

export const CaseReviewTimeline = memo(function CaseReviewTimeline({
  columns,
  at,
  spots,
  theme,
  copy,
  playing,
  sliderRef,
  onSeek,
}: CaseReviewTimelineProps) {
  const summary = useId();
  const dragging = useRef(false);
  const [peek, setPeek] = useState<{ column: number; at: number } | null>(null);
  // A peek ends with the round it was taken on, and does not come back with that round.
  if (peek && peek.at !== at) setPeek(null);
  const peeked = peek?.column ?? null;
  const shown = copy.rounds[peeked ?? at];
  const flags = columns.map((_, column) => spots.flatMap((spot, moment) => (spot === column ? [moment + 1] : [])));

  const over = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return columnAt(event.clientX, left, width, columns.length);
  };
  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    sliderRef.current?.focus({ preventScroll: true });
    dragging.current = true;
    setPeek(null);
    onSeek(over(event));
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const column = over(event);
    if (dragging.current) onSeek(column);
    else if (event.pointerType === 'mouse')
      setPeek((was) => (was?.column === column && was.at === at ? was : { column, at }));
  };
  const release = () => {
    dragging.current = false;
  };

  return (
    <section className="review-strip" aria-label={CHART.title}>
      <p className="review-readout" data-peeking={peeked !== null}>
        <span className="review-readout-round">{shown.name}</span>
        <span className="review-legend" data-series="lamps">
          {CHART.lamps} <b>{shown.lamps}</b>
        </span>
        <span className="review-legend" data-series="gap">
          {CHART.gap} <b>{shown.gap}</b>
        </span>
      </p>
      <div
        className="review-scrub"
        style={{ '--at': at, '--of': columns.length } as CSSProperties}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={() => setPeek(null)}
      >
        <ol className="review-ticks" aria-hidden="true" data-dense={columns.length >= DENSE_FROM}>
          {columns.map((column, index) => (
            <li
              key={column.round}
              className="review-tick"
              data-current={index === at}
              data-peeked={index === peeked || undefined}
              data-ahead={index > at}
              data-sighting={column.sighting}
              data-double={column.double ?? undefined}
            >
              <span className="review-flags">
                {flags[index].map((number) => (
                  <b key={number}>{number}</b>
                ))}
                {column.sighting && flags[index].length === 0 && <Icon name="eye" size={12} />}
              </span>
              <span
                className="review-ticket"
                style={column.ticket ? { color: TRANSPORT_CHIP[column.ticket].color } : undefined}
              >
                {column.ticket && <Icon name={ticketIcon(column.ticket, theme.id)} size={18} />}
                {column.double === 'first' && <small>×2</small>}
              </span>
              <span
                className="review-band"
                data-series="lamps"
                data-none={column.lamps === 0}
                data-over={column.lamps > LAMP_CAP}
              >
                <i style={{ '--h': barHeight(column.lamps, LAMP_CAP) } as CSSProperties} />
              </span>
              <span
                className="review-band"
                data-series="gap"
                data-none={!column.gap}
                data-over={(column.gap ?? 0) > GAP_CAP}
              >
                <i style={{ '--h': barHeight(column.gap, GAP_CAP) } as CSSProperties} />
              </span>
              <span className="review-number">{column.round > 0 ? column.round : ''}</span>
            </li>
          ))}
        </ol>
        <span className="review-playhead" aria-hidden="true" />
        <input
          ref={sliderRef}
          className="review-range"
          type="range"
          min={0}
          max={columns.length - 1}
          step={1}
          value={at}
          aria-label={REVIEW.round}
          aria-valuetext={playing ? copy.rounds[at].name : `${copy.rounds[at].name}. ${copy.rounds[at].text}`}
          aria-describedby={summary}
          onChange={(event) => onSeek(Number(event.target.value))}
        />
      </div>
      <p id={summary} className="visually-hidden">
        {copy.timeline}
      </p>
      <div className="visually-hidden">
        <table>
          <caption>{CHART.title}</caption>
          <thead>
            <tr>
              <th scope="col">{REVIEW.round}</th>
              <th scope="col">{REVIEW.ticket}</th>
              <th scope="col">{CHART.lamps}</th>
              <th scope="col">{CHART.gap}</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column, index) => (
              <tr key={column.round}>
                <th scope="row">{copy.rounds[index].name}</th>
                <td>
                  {column.ticket && transportLabel(theme, column.ticket)}
                  {column.double && `, ${transportLabel(theme, 'double')}`}
                </td>
                <td>{copy.rounds[index].lamps}</td>
                <td>{copy.rounds[index].gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
});
