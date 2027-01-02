import type { CaseOutcome } from '../core/career';
import type { careerHighlights } from '../core/career-awards';
import { rankFor } from '../core/career-ranks';
import { wording } from '../i18n/wording';
import { CareerPin, PinButton, pinLabel } from './career-pin';

const t = wording().career.honors;
const career = wording().endgame.career;
const { file } = wording().setup;

interface HighlightsProps {
  news: NonNullable<ReturnType<typeof careerHighlights>>;
  /** The newspaper has its own full promotion card. */
  summary?: CaseOutcome;
}

export function CareerHighlights({ news: { theme, pins, records }, summary }: HighlightsProps) {
  if (!summary && !pins.length && !records.length) return null;
  return (
    <div className="career-highlights">
      {summary && (
        <strong>
          {career.gained(summary.record.points)} · {summary.promoted && `${career.promoted} · `}
          {rankFor(summary.record.side, summary.after.rank, summary.record.theme).title}
        </strong>
      )}
      {pins.map((id) => (
        <div key={id} className="pin-news">
          <CareerPin id={id} size={32} />
          <span>
            {t.unlocked} · <b>{pinLabel(id).name}</b>
          </span>
          <PinButton id={id} />
        </div>
      ))}
      {records.length > 0 && (
        <div>
          <b>
            {t.record} · {theme ? wording().wardrobe.room.world(theme) : t.allWorlds}
          </b>
          {records.map(({ key, value }) => (
            <div key={key}>
              {key === 'highScore' ? t.highScore : file.stats[key]} ·{' '}
              {key === 'quickestCapture' || key === 'longestRun' ? file.rounds(value) : value}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
