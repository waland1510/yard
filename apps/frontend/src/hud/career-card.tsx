import './career.css';
import type { RoleType } from '@yard/shared-utils';
import { type CSSProperties, useEffect, useState } from 'react';
import type { CareerSide, CaseOutcome, Standing } from '../core/career';
import { formatReward, issuerFor, rankFor, rewardFor } from '../core/career-ranks';
import { playRewardRising, playStamp } from '../core/career-sound';
import { characterPerson } from '../core/cast';
import { characterFor, getTheme, type ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';

const t = wording().endgame.career;

const STAMP_LANDS_MS = 1500;
const REWARD_STARTS_MS = 1300;
const REWARD_RISES_MS = 1500;
const LONG_REWARD = 14;
const CREST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i * Math.PI) / 8;
  const reach = i % 2 === 0 ? 20 : 12;
  return `${(20 + reach * Math.sin(angle)).toFixed(1)},${(20 - reach * Math.cos(angle)).toFixed(1)}`;
}).join(' ');

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface CareerNewsProps {
  outcome: CaseOutcome;
  seat: RoleType;
  name: string;
  theme: ThemeName;
}

/** What the finished game did for the player's career, beside the front page. */
export function CareerNews({ outcome, seat, name, theme }: CareerNewsProps) {
  const { record, before, after, promoted } = outcome;
  const progress = (
    <CareerProgress
      side={record.side}
      standing={after}
      gained={record.points}
      from={promoted ? 0 : before.progress}
      theme={theme}
      titled={!promoted}
    />
  );
  if (!promoted) return <section aria-label={t.label}>{progress}</section>;
  return (
    <section className="promotion" aria-label={t.promotion}>
      {record.side === 'detective' ? (
        <WarrantCard rank={after.rank} seat={seat} name={name} theme={theme} stamped />
      ) : (
        <WantedPoster rank={after.rank} raisedFrom={before.rank} theme={theme} />
      )}
      {progress}
    </section>
  );
}

interface CareerProgressProps {
  side: CareerSide;
  standing: Standing;
  theme?: ThemeName;
  /** Points from the game just finished; the total is shown when there is none. */
  gained?: number;
  from?: number;
  titled?: boolean;
}

export function CareerProgress({ side, standing, theme, gained, from, titled = false }: CareerProgressProps) {
  const { rank, toNext, progress, points } = standing;
  return (
    <div className="career-progress" data-side={side}>
      {titled && <strong>{rankFor(side, rank, theme).title}</strong>}
      <span className="career-bar" aria-hidden="true">
        <span style={{ '--to': progress, '--from': from ?? progress } as CSSProperties} />
      </span>
      <span className="career-points">
        <b>{gained === undefined ? t.points(points) : t.gained(gained)}</b>
        <span>{toNext === null ? t.top : t.toNext(toNext, rankFor(side, rank + 1, theme).title)}</span>
      </span>
    </div>
  );
}

interface WarrantCardProps {
  rank: number;
  seat: RoleType;
  name: string;
  theme?: ThemeName;
  stamped?: boolean;
}

export function WarrantCard({ rank, seat, name, theme = 'classic', stamped = false }: WarrantCardProps) {
  const { title, remark } = rankFor('detective', rank, theme);
  useEffect(() => {
    if (stamped && !prefersStillness()) return playStamp(STAMP_LANDS_MS);
  }, [stamped]);
  return (
    <div className="warrant">
      <div className="warrant-head">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <polygon points={CREST} />
          <circle cx="20" cy="20" r="7.5" />
        </svg>
        <span>
          <b>{issuerFor(theme)}</b>
          {t.warrantCard}
        </span>
      </div>
      <img src={characterFor(getTheme(theme), seat).image} alt="" />
      <div className="warrant-text">
        <strong>{title}</strong>
        <span className="warrant-name">{name}</span>
        <span>{remark}</span>
      </div>
      {stamped && <span className="warrant-stamp">{t.promoted}</span>}
    </div>
  );
}

interface WantedPosterProps {
  rank: number;
  /** The rank before the promotion: the reward climbs from there. */
  raisedFrom?: number;
  theme?: ThemeName;
}

export function WantedPoster({ rank, raisedFrom = rank, theme = 'classic' }: WantedPosterProps) {
  const { title, remark } = rankFor('fugitive', rank, theme);
  const world = getTheme(theme);
  const { image } = characterFor(world, 'culprit');
  return (
    <div className="wanted">
      <span className="wanted-head">{t.wanted}</span>
      <img src={image} alt="" />
      <div className="wanted-text">
        <span className="wanted-alias">{t.alias(characterPerson(world, 'culprit'))}</span>
        <strong>{title}</strong>
        <span>{remark}</span>
      </div>
      <span className="wanted-reward">
        {t.reward} <Reward from={rewardFor(raisedFrom)} to={rewardFor(rank)} theme={theme} />
      </span>
    </div>
  );
}

function Reward({ from, to, theme }: { from: number; to: number; theme: ThemeName }) {
  const [climbs] = useState(() => from !== to && !prefersStillness());
  const [shown, setShown] = useState(climbs ? from : to);
  useEffect(() => {
    if (!climbs) return;
    const silence = playRewardRising(REWARD_STARTS_MS, REWARD_RISES_MS);
    const start = performance.now() + REWARD_STARTS_MS;
    let frame = 0;
    const climb = (now: number) => {
      const share = Math.min(1, Math.max(0, (now - start) / REWARD_RISES_MS));
      setShown(Math.round(from + (to - from) * share ** 2));
      if (share < 1) frame = requestAnimationFrame(climb);
    };
    frame = requestAnimationFrame(climb);
    return () => {
      cancelAnimationFrame(frame);
      silence();
    };
  }, [climbs, from, to]);
  const final = formatReward(to, theme);
  return (
    <>
      <b aria-hidden="true" data-raised={from !== to} data-long={final.length > LONG_REWARD}>
        {formatReward(shown, theme)}
      </b>
      <span className="career-spoken">{final}</span>
    </>
  );
}
