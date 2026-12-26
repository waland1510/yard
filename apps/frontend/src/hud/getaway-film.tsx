import './getaway-film.css';
import type { Player, RoleType } from '@yard/shared-utils';
import { useEffect, useMemo, useRef, useState } from 'react';
import { silenceLocationAudio, startLandmarkAmbience } from '../core/audio-bus';
import { characterPerson, personOf } from '../core/cast';
import { endingOf } from '../core/chase-ending';
import { type ChaseScore, createChaseScore } from '../core/chase-score';
import { type Beat, buildStoryboard, type ChaseStory } from '../core/chase-story';
import { nodeDisplayName } from '../core/map-data';
import type { Theme } from '../core/theme-registry';
import { hasSounds, loadSounds, needsMixing, startWorldAmbience } from '../core/world-ambience';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { currentLook } from '../stores/wardrobe-store';
import { hasCity, loadCity } from '../three/film-cities';
import { createGetawayFilm } from '../three/getaway-film';
import type { QualityTier } from '../three/post-processing';
import { hasWorld, loadWorld } from '../three/worlds';
import { PLAYER_COLOR } from './tokens';

interface GetawayFilmProps {
  story: ChaseStory;
  players: readonly Player[];
  theme: Theme;
  quality: QualityTier;
  onEnd: (still: HTMLCanvasElement | null, score: ChaseScore | null) => void;
}

const { film: t, verdict } = wording().endgame;

const DETECTIVE_COLORS: Partial<Record<RoleType, string>> = PLAYER_COLOR;

function scoreBeat(score: ChaseScore, beat: Beat, legs: number) {
  if (beat.kind === 'title') score.setMood('overture');
  else if (beat.kind === 'finale') score.setMood('finale');
  else if (beat.kind === 'cutaway') {
    score.setMood('street');
    score.shutter();
  } else {
    score.setMood(beat.closeCall ? 'danger' : 'chase');
    score.setTension(beat.leg / Math.max(1, legs - 1));
  }
}

/** The first mix of a street's sound takes up to 0.3 s and would stop the picture at its cut. */
function mixStreetSounds(storyboard: readonly Beat[]) {
  for (const beat of storyboard) {
    if (beat.kind !== 'cutaway') continue;
    const stop = startLandmarkAmbience(beat.landmark);
    silenceLocationAudio();
    stop?.();
  }
}

export function GetawayFilm({ story, players, theme, quality, onEnd }: GetawayFilmProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bracketRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef<() => void>(() => undefined);
  const [shot, setShot] = useState<{ beat: Beat; index: number } | null>(null);
  const storyboard = useMemo(() => buildStoryboard(story), [story]);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const firstQuality = useRef(quality);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const score = createChaseScore();
    let handedOver = false;
    let left = false;
    let stopAmbience: (() => void) | undefined;
    let film: ReturnType<typeof createGetawayFilm> | null = null;
    const finish = () => {
      if (handedOver) return;
      handedOver = true;
      onEndRef.current(film?.still() ?? null, score);
    };
    finishRef.current = finish;
    skipRef.current?.focus();

    const roll = () => {
      if (left || handedOver) return;
      try {
        film = createGetawayFilm({
          canvas,
          story,
          storyboard,
          themeId: theme.id,
          look: currentLook(useRunnerStore.getState().myRole, theme.id),
          quality: firstQuality.current,
          routeColor: theme.id === 'classic' ? '#ff3b26' : theme.palette.reveal,
          detectiveColors: DETECTIVE_COLORS,
          onBeat: (beat, index) => {
            setShot({ beat, index });
            scoreBeat(score, beat, story.legs.length);
            stopAmbience?.();
            stopAmbience = beat.kind === 'cutaway' ? startWorldAmbience(beat.landmark, theme.id) : undefined;
          },
          onSuspect: (at) => {
            const bracket = bracketRef.current;
            if (!bracket) return;
            bracket.style.opacity = at ? '1' : '0';
            if (at) bracket.style.transform = `translate(${at.x * 100}vw, ${at.y * 100}vh) translate(-50%, -50%)`;
          },
          onEnd: finish,
        });
        if (needsMixing(theme.id)) mixStreetSounds(storyboard);
      } catch (error) {
        console.error('Getaway film: could not start', error);
        finish();
      }
    };
    if ([hasWorld, hasCity, hasSounds].every((has) => has(theme.id))) roll();
    else void Promise.all([loadWorld, loadCity, loadSounds].map((load) => load(theme.id))).then(roll);

    return () => {
      left = true;
      stopAmbience?.();
      film?.dispose();
      if (!handedOver) score.stop();
    };
  }, [story, storyboard, theme]);

  return (
    <section className="getaway" aria-label={t.label}>
      <canvas ref={canvasRef} className="getaway-canvas" data-ready={shot !== null} />
      <div className="getaway-vignette" aria-hidden="true" />
      {shot && (
        <Caption key={shot.index} beat={shot.beat} index={shot.index} story={story} players={players} theme={theme} />
      )}
      <div ref={bracketRef} className="getaway-bracket" aria-hidden="true">
        <span>{t.suspect}</span>
      </div>
      <button ref={skipRef} type="button" className="getaway-skip" onClick={() => finishRef.current()}>
        {t.skip}
      </button>
    </section>
  );
}

interface CaptionProps {
  beat: Beat;
  index: number;
  story: ChaseStory;
  players: readonly Player[];
  theme: Theme;
}

function Caption({ beat, index, story, players, theme }: CaptionProps) {
  const fugitive = characterPerson(theme, 'culprit');
  if (beat.kind === 'title') {
    return (
      <div className="getaway-title">
        <p>{t.opening.kicker(endingOf(story, players, theme), fugitive)}</p>
        <h2>{t.opening.title}</h2>
        <p>{t.opening.route(fugitive)}</p>
      </div>
    );
  }
  if (beat.kind === 'finale') {
    const ending = endingOf(story, players, theme);
    return (
      <div className="getaway-title getaway-title--finale">
        <h2>{verdict.title(ending, fugitive)}</h2>
        <p>{t.finale.facts({ rounds: story.legs.length, miles: story.miles, ending })}</p>
      </div>
    );
  }
  const leg = story.legs[beat.leg];
  if (beat.kind === 'cutaway') {
    const minutes = 21 * 60 + leg.round * 11;
    const clock = `${Math.floor(minutes / 60) % 24}`.padStart(2, '0');
    return (
      <>
        <div className="getaway-flash" />
        <div className="getaway-camera">
          <span className="getaway-rec">{t.recording}</span>
          <span>{t.camera(String(leg.to).padStart(3, '0'), { node: leg.to, theme: theme.id })}</span>
          <span>
            {clock}:{String(minutes % 60).padStart(2, '0')}
          </span>
        </div>
      </>
    );
  }
  return (
    <>
      {index === 1 && <div className="getaway-flash getaway-flash--dark" />}
      <div className="getaway-leg">
        <span className="getaway-round">{t.round(leg.round)}</span>
        <strong>{nodeDisplayName(leg.to, theme.id)}</strong>
        <span>{t.ride(theme.id, leg.transport, leg.secret)}</span>
      </div>
      {beat.closeCall && leg.hunter && leg.gap && (
        <div className="getaway-close">
          <strong>{t.close(leg.gap)}</strong>
          <span>{t.unaware(personOf(leg.hunter, players, theme))}</span>
        </div>
      )}
    </>
  );
}
