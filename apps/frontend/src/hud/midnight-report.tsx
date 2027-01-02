import './midnight-report.css';
import type { Move } from '@yard/shared-utils';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Chapter, chaptersCleared, MIDNIGHT, missionCount, withinLimit } from '../core/midnight';
import { isWorn, OUTFITS } from '../core/wardrobe';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { currentChapter } from '../stores/midnight-attempt';
import { useRunnerStore } from '../stores/runner-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import { Icon } from './icons';

const t = wording().midnight;

export function MissionReminder() {
  const channel = useGameStateStore((s) => s.channel);
  const theme = useGameStateStore((s) => s.theme);
  const moves = useGameStateStore((s) => s.moves);
  const role = useRunnerStore((s) => s.myRole);
  const chapter = useMemo(() => currentChapter(channel, role, theme), [channel, role, theme]);
  if (!chapter) return null;
  const copy = t.chapters[chapter.number - 1];
  const missed = !withinLimit(chapter, moves);
  return (
    <span className="midnight-reminder" data-missed={missed}>
      <Icon name="moon" size={15} />
      <b>
        {chapter.number}/{MIDNIGHT.length}
      </b>
      {missed ? (chapter.limit?.kind === 'round' ? t.late : t.exceeded) : copy.limit || t.detective}
      {chapter.limit && chapter.limit.max > 0 && (
        <b>
          {missionCount(chapter, moves)}/{chapter.limit.max}
        </b>
      )}
    </span>
  );
}

function Clockmaker() {
  const coat = OUTFITS.find((outfit) => outfit.id === 'midnight');
  const active = useWardrobeStore((s) => coat && isWorn(coat, s.worn));
  const wear = useWardrobeStore((s) => s.wear);
  const earned = useCareerStore((s) => chaptersCleared(s.games) === MIDNIGHT.length);
  if (!coat || !earned) return null;
  return (
    <button type="button" className="endgame-button" disabled={active} onClick={() => wear(coat)}>
      <Icon name="shades" />
      {t.coat.name} · {active ? wording().wardrobe.room.inUse : wording().endgame.wardrobe.wear}
    </button>
  );
}

function missionEnding(chapter: Chapter, cleared: boolean, moves: readonly Move[]) {
  const copy = t.chapters[chapter.number - 1];
  if (cleared) {
    const finale = chapter.number === MIDNIGHT.length;
    return {
      finale,
      headline: finale ? t.solved : t.secured,
      message: copy.clue,
      button: finale ? t.campaign : t.next,
      next: finale ? chapter.number : chapter.number + 1,
    };
  }
  const miss = chapter.limit?.kind === 'round' ? t.late : t.exceeded;
  const goal = chapter.role === 'culprit' ? t.escape : t.detective;
  return {
    finale: false,
    headline: t.failed,
    message: withinLimit(chapter, moves) ? goal : miss,
    button: t.retry,
    next: chapter.number,
  };
}

export function MidnightReport({
  chapter,
  cleared,
  moves,
}: {
  chapter: Chapter;
  cleared: boolean;
  moves: readonly Move[];
}) {
  const navigate = useNavigate();
  const { finale, next, headline, message, button } = missionEnding(chapter, cleared, moves);
  return (
    <section className="rematch midnight-report" data-cleared={cleared} aria-label={t.title}>
      <strong>
        {t.chapter} {chapter.number} · {headline}
      </strong>
      <div>
        {message} {!cleared && t.chapters[chapter.number - 1].limit}
      </div>
      {finale && <Clockmaker />}
      <button
        type="button"
        className="endgame-button endgame-button--primary"
        onClick={() => navigate('/', { state: { campaign: next } })}
      >
        {button}
        <Icon name="chevronRight" />
      </button>
      <button type="button" className="endgame-button" onClick={() => navigate('/')}>
        {t.back}
      </button>
    </section>
  );
}
