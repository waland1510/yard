import './touch-guide.css';
import type { ReactNode } from 'react';
import { nodeDisplayName } from '../core/map-data';
import { getTheme } from '../core/theme-registry';
import type { TourLeg, TourStep } from '../core/tour-walk';
import { Icon, ticketIcon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';

const {
  tour: { walk: t },
  table: { pills, system },
} = wording();

interface TouchGuideProps {
  step: TourStep;
  leg: TourLeg | null;
  riding: boolean;
  aboard: boolean;
  early: boolean;
  done: boolean;
  onBoard: () => void;
  onSkip: () => void;
  onLeave: () => void;
  children: ReactNode;
}

/** An animated fingertip shows the gesture without covering the part of the scene that accepts it. */
function Gesture({ action }: { action: 'look' | 'walk' | 'tap' | 'done' }) {
  return (
    <span className="tour-gesture" data-action={action} aria-hidden="true">
      {action === 'done' ? (
        <Icon name="check" size={26} />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 52 52"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {action === 'look' && <path d="M6 26h40M13 19l-7 7 7 7M39 19l7 7-7 7" />}
          {action === 'walk' && <path d="M26 39V9m-7 7 7-7 7 7" />}
          {action === 'tap' && <circle className="tour-ripple" cx="26" cy="26" r="16" />}
          <circle className="tour-finger" cx="26" cy="26" r="7" fill="currentColor" stroke="#2c1c0d" />
        </svg>
      )}
    </span>
  );
}

function direction(step: TourStep, early: boolean, aboard: boolean) {
  if (early) return { ...t.early, gesture: 'tap' } as const;
  if (aboard) return { title: t.out.title, says: t.touch.out, gesture: 'walk' } as const;
  const hint = t.steps[step];
  const says = step === 'lamps' || step === 'end' ? hint.says : t.touch[step];
  return { title: hint.title, says, gesture: step === 'walk' || step === 'look' ? step : 'tap' } as const;
}

function Directions({
  step,
  leg,
  early,
  aboard,
  done,
  onBoard,
}: Pick<TouchGuideProps, 'step' | 'leg' | 'early' | 'aboard' | 'done' | 'onBoard'>) {
  const { title, says, gesture } = direction(step, early, aboard);
  const toggle = useRunnerStore((s) => s.toggleSurface);
  return (
    <>
      <div className="tour-direction" role="status" key={title}>
        {step !== 'end' && <Gesture action={done ? 'done' : gesture} />}
        <div>
          <h2>{title}</h2>
          <p>{says}</p>
        </div>
      </div>
      {!done &&
        (early || step === 'map' ? (
          <button type="button" className="tour-action" onClick={toggle}>
            <Icon name={early ? 'streetLamp' : 'map'} size={22} />
            {early ? pills.toStreet : pills.toMap}
          </button>
        ) : (
          leg?.ride === step && (
            <button type="button" className="tour-action" onClick={onBoard}>
              <Icon name={ticketIcon(leg.ride, 'classic')} size={24} />
              {getTheme('classic').transportation[leg.ride]}
              <Icon name="arrowRight" size={15} />
              {nodeDisplayName(leg.to, 'classic')}
            </button>
          )
        ))}
    </>
  );
}

export function TouchGuide({ children, riding, onSkip, onLeave, ...directions }: TouchGuideProps) {
  const { step, leg } = directions;
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  return (
    <aside className="touch-guide" aria-label={t.guide} data-step={step} data-riding={riding}>
      {step !== 'end' && (
        <header>
          <button type="button" aria-label={system.mute} aria-pressed={muted} onClick={() => setMuted(!muted)}>
            <Icon name={muted ? 'speakerOff' : 'speaker'} size={20} />
          </button>
          {children}
          <button type="button" className="tour-skip" onClick={onSkip}>
            {riding ? pills.skipRide : t.skip}
            <Icon name="chevronRight" size={16} />
          </button>
          <button type="button" aria-label={t.leave} onClick={onLeave}>
            <Icon name="close" size={20} />
          </button>
        </header>
      )}
      {riding && leg ? (
        <div className="tour-en-route" role="status">
          <Icon name={ticketIcon(leg.ride, 'classic')} size={22} />
          {nodeDisplayName(leg.to, 'classic')}
        </div>
      ) : (
        <Directions {...directions} />
      )}
      {step === 'end' && children}
    </aside>
  );
}
