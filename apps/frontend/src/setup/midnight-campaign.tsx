import './midnight-campaign.css';
import { useEffect, useRef, useState } from 'react';
import { play } from '../core/audio-bus';
import { detectDeviceProfile, deviceTypeFromProfile, resolveQualityTier } from '../core/device-surface';
import { LENGTH_NAMES } from '../core/game-length';
import { LANDMARK_NAMES } from '../core/map-data';
import { type Chapter, chaptersCleared, MIDNIGHT } from '../core/midnight';
import { CareerPin, PinButton } from '../hud/career-pin';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';
import { Wardrobe } from './wardrobe';

const { midnight: t, setup } = wording();
const two = (n: number) => String(n).padStart(2, '0');

function EstablishingShot({ node }: { node: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!window.WebGL2RenderingContext || connection?.saveData) return;
    let left = false;
    let dispose: (() => void) | undefined;
    async function open() {
      try {
        const canvas = ref.current;
        if (!canvas || left) return;
        const { midnightScene } = await import('../three/midnight-scene');
        // The player may have skipped to another chapter while the renderer loaded.
        if (!left) {
          const quality = resolveQualityTier(
            useRunnerStore.getState().graphicsQuality,
            deviceTypeFromProfile(detectDeviceProfile())
          );
          dispose = midnightScene(
            canvas,
            node,
            quality,
            window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            () => setReady(true)
          );
        }
      } catch (error) {
        console.warn('Campaign scenery unavailable', error);
      }
    }
    const timer = window.setTimeout(open, 180);
    return () => {
      left = true;
      window.clearTimeout(timer);
      dispose?.();
    };
  }, [node]);
  return <canvas className="midnight-shot" ref={ref} data-ready={ready} />;
}

export function CampaignButton({ onClick }: { onClick: () => void }) {
  const cleared = useCareerStore((s) => chaptersCleared(s.games));
  return (
    <button className="midnight-link" type="button" onClick={onClick}>
      <Icon name="moon" size={26} />
      <span>
        <small>
          {t.campaign} · {cleared}/{MIDNIGHT.length}
        </small>
        {t.title}
      </span>
      <Icon name="chevronRight" />
    </button>
  );
}

export function useBriefing(initial?: number) {
  const cleared = useCareerStore((s) => chaptersCleared(s.games));
  const [number, select] = useState(() =>
    initial && initial <= cleared + 1 && MIDNIGHT[initial - 1] ? initial : Math.min(cleared + 1, MIDNIGHT.length)
  );
  return { chapter: MIDNIGHT[number - 1], select, cleared };
}

type Props = ReturnType<typeof useBriefing> & {
  onPlay: (chapter: Chapter) => void;
  onBack: () => void;
};

export function MidnightCampaign({ chapter, select, cleared, onPlay, onBack }: Props) {
  const { number } = chapter;
  const [dressing, dress] = useState(false);
  const copy = t.chapters[number - 1];
  const done = number <= cleared;
  const complete = cleared === MIDNIGHT.length;
  const undercover = chapter.role === 'culprit';
  return (
    <section className="midnight" aria-label={t.title}>
      <div className="midnight-backdrop" aria-hidden="true">
        {!dressing && <EstablishingShot key={number} node={chapter.node} />}
      </div>
      <div className="midnight-head">
        <button type="button" onClick={onBack}>
          <Icon name="arrowLeft" />
          {t.back}
        </button>
        <span>
          {complete ? t.solved : t.campaign} · {two(cleared)} / {two(MIDNIGHT.length)}
        </span>
      </div>
      <h1 data-setup-focus tabIndex={-1}>
        {t.title}
      </h1>
      <div className="midnight-strip">
        {MIDNIGHT.map((c) => {
          const locked = c.number > cleared + 1;
          return (
            <button
              key={c.number}
              type="button"
              aria-pressed={number === c.number}
              disabled={locked}
              aria-label={`${t.chapter} ${c.number} · ${locked ? t.locked : t.chapters[c.number - 1].name}`}
              onClick={() => {
                select(c.number);
                play('map-open');
              }}
            >
              {two(c.number)}
              {cleared >= c.number && <Icon name="check" size={12} />}
            </button>
          );
        })}
      </div>
      <article key={number} aria-live="polite">
        <div className="midnight-location">
          <span>{chapter.time}</span> {LANDMARK_NAMES[chapter.node]}
        </div>
        <h2>{copy.name}</h2>
        <p>{copy.brief}</p>
        <div className="midnight-order">
          <strong>
            {t.objective} {two(number)} · {undercover ? t.undercover : setup.file.detective}
          </strong>
          <p>
            {undercover ? t.escape : t.detective} {copy.limit}
          </p>
          <small>
            {LENGTH_NAMES[chapter.length]} · {setup.difficulty.names[chapter.difficulty]}
          </small>
        </div>
        {done && (
          <div className="midnight-clue">
            <b>
              {t.evidence} {two(number)}
            </b>{' '}
            {copy.clue}
          </div>
        )}
        <button className="midnight-play" type="button" onClick={() => onPlay(chapter)}>
          <Icon name="play" />
          {done ? t.replay : t.start}
        </button>
      </article>
      <details className="midnight-loot">
        <summary>
          {t.rewards} · {Number(cleared >= 2) + Number(cleared >= 5) + Number(complete)}/3
        </summary>
        {(['key', 'dial'] as const).map((id) => {
          const at = id === 'key' ? 2 : 5;
          return (
            <div key={id}>
              <CareerPin id={id} size={32} />
              <span>
                {id === 'key' ? t.pin1 : t.pin2}
                <small>
                  {t.chapter} {at}
                </small>
              </span>
              {cleared >= at ? <PinButton id={id} /> : t.locked}
            </div>
          );
        })}
        <div>
          <Icon name="shades" size={32} />
          <span>
            {t.coat.name}
            <small>{t.chapter} 8</small>
          </span>
          {complete ? (
            <button type="button" className="midnight-open" onClick={() => dress(true)}>
              {t.open}
            </button>
          ) : (
            t.locked
          )}
        </div>
      </details>
      {dressing && <Wardrobe onClose={() => dress(false)} />}
    </section>
  );
}
