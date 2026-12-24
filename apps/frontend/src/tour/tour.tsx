import './tour.css';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { picture, SCENES, TALL } from './scenes';

const t = wording().tour;

const SCENE_MS = 6500;

interface TourProps {
  /** Set while the tour fills a wait: whether the game has arrived yet. */
  game?: 'waking' | 'ready';
  onPlay?: () => void;
  onLeave: () => void;
  leaveLabel: string;
  /** What to offer once the last scene is over. Without it the tour starts again. */
  finale?: ReactNode;
  startAt?: number;
  /** Called on every change of scene. */
  onScene?: (scene: number) => void;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Tour({ game, onPlay, onLeave, leaveLabel, finale, startAt = 0, onScene }: TourProps) {
  const [at, setAt] = useState(startAt % SCENES.length);
  const [still] = useState(prefersStill);
  const [paused, setPaused] = useState(still);
  const [browsing, setBrowsing] = useState(false);
  const [over, setOver] = useState(false);
  const rootRef = useRef<HTMLDialogElement>(null);
  const scene = SCENES[at];
  const upNext = SCENES[(at + 1) % SCENES.length];
  const last = at === SCENES.length - 1;

  useEffect(() => {
    const root = rootRef.current;
    root?.showModal();
    root?.focus();
    return () => root?.close();
  }, []);

  const show = (scene: number) => {
    const next = (scene + SCENES.length) % SCENES.length;
    setOver(false);
    setAt(next);
    onScene?.(next);
  };
  const browse = (step: 1 | -1) => {
    setBrowsing(true);
    if (step === 1 && last && finale) setOver(true);
    else if (step === 1 || at > 0) show(at + step);
  };
  const finishScene = () => {
    // Nobody is pulled out of a scene they chose to look at.
    if (game === 'ready' && !browsing) onPlay?.();
    else if (last && finale) setOver(true);
    else show(at + 1);
  };
  const press = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') browse(1);
    else if (event.key === 'ArrowLeft') browse(-1);
    else return;
    event.preventDefault();
  };

  return (
    <dialog
      ref={rootRef}
      className="tour"
      aria-label={t.label}
      tabIndex={-1}
      data-paused={paused || over}
      style={{ '--scene': `${SCENE_MS}ms` } as CSSProperties}
      onKeyDown={press}
      onCancel={(event) => {
        event.preventDefault();
        onLeave();
      }}
    >
      <div className="tour-stage" key={scene.id} aria-hidden="true">
        {scene.pictures.map((name, i) => (
          <picture
            key={name}
            style={
              { '--delay': `${(i * SCENE_MS) / scene.pictures.length}ms`, '--drift': i % 2 ? -1 : 1 } as CSSProperties
            }
          >
            <source media={TALL} srcSet={picture(name, 'tall')} />
            <img src={picture(name, 'wide')} alt="" />
          </picture>
        ))}
      </div>
      <div className="tour-preload" aria-hidden="true">
        {upNext.pictures.map((name) => (
          <picture key={name}>
            <source media={TALL} srcSet={picture(name, 'tall')} />
            <img src={picture(name, 'wide')} alt="" />
          </picture>
        ))}
      </div>
      <button type="button" className="tour-tap" tabIndex={-1} aria-hidden="true" onClick={() => browse(-1)} />
      <button
        type="button"
        className="tour-tap"
        data-forward
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => browse(1)}
      />

      <header className="tour-top">
        <div className="tour-progress" aria-hidden="true">
          {SCENES.map(({ id }, i) => (
            <span key={id} data-state={i < at || over ? 'seen' : i === at ? 'now' : 'ahead'}>
              {i === at && !over && !still && <i key={at} onAnimationEnd={finishScene} />}
            </span>
          ))}
        </div>
        {game && (
          <p className="tour-wait" role="status" data-ready={game === 'ready'}>
            {game === 'ready' ? t.ready : t.waking}
          </p>
        )}
        <button type="button" className="tour-leave" onClick={onLeave}>
          {leaveLabel}
        </button>
      </header>

      <div className="tour-words">
        {over ? (
          <>
            <h2>{t.over}</h2>
            <div className="tour-finale">{finale}</div>
          </>
        ) : (
          <div key={scene.id} aria-live={browsing || still ? 'polite' : 'off'}>
            <h2>{scene.title}</h2>
            <p>{scene.says}</p>
          </div>
        )}
        <div className="tour-controls">
          <button
            type="button"
            aria-label={t.previous}
            disabled={at === 0 && !over}
            onClick={() => (over ? show(at) : browse(-1))}
          >
            <Icon name="chevronLeft" size={20} />
          </button>
          {!still && !over && (
            <button type="button" aria-label={paused ? t.carryOn : t.pause} onClick={() => setPaused(!paused)}>
              <Icon name={paused ? 'play' : 'pause'} size={20} />
            </button>
          )}
          {!over && (
            <button type="button" aria-label={t.next} onClick={() => browse(1)}>
              <Icon name="chevronRight" size={20} />
            </button>
          )}
          {game === 'ready' && (
            <button type="button" className="tour-play" onClick={onPlay}>
              {t.playNow}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
