import './training.css';
import type { RoleType } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { play } from '../core/audio-bus';
import { playStamp } from '../core/career-sound';
import { type ChaseScore, createChaseScore } from '../core/chase-score';
import { needsStillImages } from '../core/device-surface';
import { nodeDisplayName } from '../core/map-data';
import { speakOnRadio, warmUpRadioVoice } from '../core/radio-voice';
import { routeEffects } from '../core/sound-levels';
import { THEMES } from '../core/theme-registry';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { isServerAwake } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';
import { useWaitingRoom, WaitingRoom } from '../tour/waiting-room';
import { ChiefPortrait } from './chief-portrait';
import { CHAPTER, ROOKIE, type Scene, SIGHTING } from './first-case';
import { closeFirstCase } from './first-case-record';
import { startGame } from './start-game';
import { TrainingFilm } from './training-film';
import { TrainingMap } from './training-map';

const t = wording().training;
const scenes = {
  chase: { ...t.chase, icon: 'cab', next: 'departing' },
  clue: { ...t.clue, icon: 'torch', next: 'searching' },
  arrest: { ...t.arrest, icon: 'handcuffs', next: 'caught' },
} as const;

export function TrainingPage() {
  const [attempt, setAttempt] = useState(0);
  useEffect(routeEffects, []);
  useEffect(() => {
    warmUpRadioVoice();
    const before = document.title;
    document.title = t.title;
    return () => {
      document.title = before;
    };
  }, []);
  return <Case key={attempt} onAgain={() => setAttempt(attempt + 1)} />;
}

function Case({ onAgain }: { onAgain: () => void }) {
  const [scene, setScene] = useState<Scene>('chase');
  const [film, setFilm] = useState<'chase' | 'arrest' | null>(null);
  const [arrived, setArrived] = useState(false);
  const [searched, setSearched] = useState(0);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const muted = useRunnerStore((s) => s.muted);
  const setMuted = useRunnerStore((s) => s.setMuted);
  const score = useRef<ChaseScore | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const closed = scene === 'closed';
  const chapter = CHAPTER[scene];
  const ready = film === (scene === 'caught' ? 'arrest' : 'chase');
  const map = scene === 'clue' || scene === 'searching' || scene === 'arrest';
  const prompt = scene === 'chase' || scene === 'clue' || scene === 'arrest' ? scenes[scene] : null;
  const line =
    prompt?.line ?? (scene === 'searching' ? (searched ? t.oneClear : t.searching) : closed ? t.ending.says : null);
  const skipTo =
    scene === 'departing' ? 'clue' : scene === 'searching' ? 'arrest' : scene === 'caught' ? 'closed' : null;

  useEffect(() => () => score.current?.stop(), []);
  useEffect(() => {
    if (scene === 'chase' || !line || muted) return;
    return speakOnRadio(line);
  }, [scene, line, muted]);
  useEffect(() => {
    if (scene !== 'chase') heading.current?.focus({ preventScroll: true });
  }, [scene]);
  useEffect(() => {
    // A fallback image needs just a beat. Give slow 3D scenes a deadline and time their cuts from the first frame.
    const fallback = needsStillImages() ? 1300 : 4800;
    const timers: number[] = [];
    const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    switch (scene) {
      case 'departing':
        after(still ? 300 : ready ? 5500 : fallback, () => setScene('clue'));
        break;
      case 'clue':
        score.current?.setMood('street');
        after(still ? 0 : 180, () => setArrived(true));
        break;
      case 'searching':
        score.current?.setMood('danger');
        after(still ? 350 : 1300, () => {
          setSearched(1);
          play('ticket-spent');
        });
        after(still ? 800 : 3100, () => setScene('arrest'));
        break;
      case 'arrest':
        score.current?.setTension(1);
        play('reveal');
        break;
      case 'caught':
        score.current?.setMood('chase');
        if (ready) after(1450, () => score.current?.shutter());
        after(still ? 500 : ready ? 2800 : fallback, () => setScene('closed'));
        break;
      case 'closed':
        score.current?.slam();
        score.current?.setMood('finale');
        play('capture');
        playStamp(500);
        after(5200, () => {
          score.current?.stop();
          score.current = null;
        });
        break;
    }
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [scene, still, ready]);

  const advance = () => {
    if (!prompt) return;
    if (scene === 'chase') {
      score.current = createChaseScore();
      score.current.setMood('chase');
      play('map-open');
    }
    if (scene === 'clue') setArrived(true);
    if (scene === 'arrest') closeFirstCase();
    setScene(prompt.next);
  };

  return (
    <main className="training" data-scene={scene}>
      <header className="training-top">
        <Link to="/">
          <Icon name="torch" size={24} />
          {t.home}
        </Link>
        <button
          type="button"
          aria-label={muted ? t.sound.off : t.sound.on}
          aria-pressed={!muted}
          onClick={() => setMuted(!muted)}
        >
          <Icon name={muted ? 'speakerOff' : 'speaker'} size={20} />
        </button>
        {!closed && <Link to="/">{t.skip}</Link>}
      </header>
      {map ? (
        <TrainingMap
          arrived={arrived}
          checked={scene === 'arrest' ? 2 : searched}
          onArrest={scene === 'arrest' ? advance : undefined}
        />
      ) : closed ? (
        <div className="training-photo" aria-hidden="true">
          <img alt="" src={THEMES.classic.characters.culprit.image} />
          <span>{t.stamp}</span>
        </div>
      ) : (
        <TrainingFilm
          key={chapter}
          ready={ready}
          onReady={setFilm}
          arrest={scene === 'caught'}
          moving={scene === 'departing'}
          still={still}
        />
      )}
      {scene === 'chase' && (
        <div className="training-location">
          <Icon name="place" size={16} />
          {nodeDisplayName(SIGHTING, 'classic')}
        </div>
      )}
      {closed ? (
        <Ending headingRef={heading} onAgain={onAgain} />
      ) : (
        <section className="training-brief">
          <div className="training-progress">
            {t.title}
            <span>0{chapter} / 03</span>
            <i aria-hidden="true" data-chapter={chapter} />
          </div>
          <h1 ref={heading} tabIndex={-1}>
            {[t.chase.title, t.clue.title, t.arrest.title][chapter - 1]}
          </h1>
          {line && (
            <div className="training-chief">
              <ChiefPortrait key={line} line={line} />
              <p role="status">
                <strong>{t.chief}</strong>
                {line}
              </p>
            </div>
          )}
          {prompt && (
            <button type="button" className="training-go" onClick={advance}>
              <Icon name={prompt.icon} size={25} />
              {prompt.action}
              <Icon name="arrowRight" size={21} />
            </button>
          )}
          {skipTo && (
            <button className="training-next" type="button" onClick={() => setScene(skipTo)}>
              {t.skipScene}
              <Icon name="arrowRight" />
            </button>
          )}
        </section>
      )}
    </main>
  );
}
function Ending({
  headingRef,
  onAgain,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onAgain: () => void;
}) {
  const { ending } = t;
  const navigate = useNavigate();
  const [tips, setTips] = useState(true);
  const [seat, setSeat] = useState<RoleType | null>(null);
  const [refused, setRefused] = useState(false);
  const leaving = useRef<AbortController | null>(null);
  const room = useWaitingRoom(seat !== null);
  useEffect(() => {
    // Wakes the server before the player has chosen a side.
    void isServerAwake();
    return () => leaving.current?.abort();
  }, []);
  const begin = async (role: RoleType) => {
    const attempt = new AbortController();
    leaving.current = attempt;
    setSeat(role);
    setRefused(false);
    const address = await startGame(role, attempt.signal, tips);
    if (attempt.signal.aborted) return;
    if (address) {
      room.admit(() => navigate(address));
      return;
    }
    setSeat(null);
    setRefused(true);
  };
  return (
    <div className="training-ending">
      <div className="training-slip">
        <h1 ref={headingRef} tabIndex={-1}>
          {ending.title}
        </h1>
        <p className="training-says">{ending.says}</p>
      </div>
      <div className="training-actions">
        <label>
          <input
            type="checkbox"
            checked={tips}
            disabled={seat !== null}
            onChange={(event) => setTips(event.target.checked)}
          />
          {ending.tips}
        </label>
        <button type="button" className="training-go" disabled={seat !== null} onClick={() => begin(ROOKIE)}>
          {seat === ROOKIE ? ending.detective.busy : ending.detective.name}
          <small>{ending.detective.about}</small>
        </button>
        <button type="button" className="training-plain" disabled={seat !== null} onClick={() => begin('culprit')}>
          {seat === 'culprit' ? ending.fugitive.busy : ending.fugitive.name}
          <small>{ending.fugitive.about}</small>
        </button>
        {refused && <p role="alert">{ending.refused}</p>}
        <p>
          <button type="button" className="training-again" onClick={onAgain}>
            {ending.again}
          </button>
          <Link to="/">{ending.toTitle}</Link>
        </p>
      </div>
      <WaitingRoom
        room={room}
        leaveLabel={ending.back}
        onLeave={() => {
          leaving.current?.abort();
          setSeat(null);
        }}
      />
    </div>
  );
}
