import './tour-walk.css';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { play } from '../core/audio-bus';
import { isOnLeg, TOUR_STEPS, type TourLeg, type TourRide, type TourStep, VISITOR } from '../core/tour-walk';
import { isTypingTarget, letterOf } from '../hud/typing-target';
import { wording } from '../i18n/wording';
import { isServerAwake } from '../net/rest-client';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { selectLeg, useTourStore } from '../stores/tour-store';
import { isInside } from '../three/vehicle-kit';
import type { VehicleHandle } from '../three/vehicles';
import type { World } from '../three/world';
import { TouchGuide } from './touch-guide';
import { type Goal, Waypoint } from './waypoint';

const {
  tour: { walk: t, tab, startPlaying, firstCase, today },
  settings: {
    help: { keys },
  },
} = wording();

const LOOKED_ROUND = 0.7;
const A_FEW_STEPS = 4;
const TICKED_MS = 800;
const SKIP_KEY = 'n';

const PRESS: Partial<Record<TourStep, readonly string[]>> = {
  walk: [keys.walk[0], keys.run[0]],
  taxi: [keys.use[0]],
  bus: [keys.use[0]],
  underground: [keys.use[0]],
  map: [keys.tab[0]],
};

const LISTED = TOUR_STEPS.filter((step) => step !== 'end');

const selectWhereabouts = (s: ReturnType<typeof useGameStateStore.getState>) =>
  s.players.find(({ role }) => role === VISITOR)?.position ?? null;

/** Whether the visitor has done what this step asks. The rides end by themselves, on arrival. */
function useDone(step: TourStep, world: World | null, isOut: boolean): boolean {
  const surface = useRunnerStore(selectActiveSurface);
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const [moved, setMoved] = useState<TourStep | null>(null);
  const isAsked = isOut && surface === 'fpv' && (step === 'look' || step === 'walk');

  useEffect(() => {
    if (!world || !isAsked) return;
    const { camera } = world;
    const from = camera.getWorldPosition(new THREE.Vector3());
    const facing = camera.getWorldDirection(new THREE.Vector3());
    const now = new THREE.Vector3();
    return world.addTick(() => {
      const isDone =
        step === 'look'
          ? camera.getWorldDirection(now).angleTo(facing) > LOOKED_ROUND
          : camera.getWorldPosition(now).distanceTo(from) > A_FEW_STEPS;
      if (isDone) setMoved(step);
    });
  }, [world, isAsked, step]);

  if (step === 'map') return surface === 'map';
  if (step === 'lamps') return searching;
  return moved === step;
}

/** Leads to the next vehicle, and out of the last one first. */
function useGoal(
  world: World | null,
  leg: TourLeg | null,
  getVehicles: () => readonly VehicleHandle[]
): [RefObject<Goal | null>, isAboard: boolean] {
  const goal = useRef<Goal | null>(null);
  const [isAboard, setIsAboard] = useState(false);

  useEffect(() => {
    if (!world || !leg) return;
    const eyes = new THREE.Vector3();
    const stop = world.addTick(() => {
      world.camera.getWorldPosition(eyes);
      const around = getVehicles();
      const next = around.find((vehicle) => isOnLeg(leg, vehicle));
      const last = around.find((vehicle) => isInside(vehicle, eyes));
      if (last && last !== next) goal.current = { vehicle: last, way: 'out' };
      else goal.current = next && !last ? { vehicle: next, way: 'in' } : null;
      setIsAboard(goal.current?.way === 'out');
    });
    return () => {
      stop();
      goal.current = null;
      setIsAboard(false);
    };
  }, [world, leg, getVehicles]);

  return [goal, isAboard];
}

interface TourGuideProps {
  world: World | null;
  getVehicles: () => readonly VehicleHandle[];
  getAimed: () => VehicleHandle | null;
  /** The visitor stands in the street, free to go. */
  isOut: boolean;
  onWander: () => void;
  touch?: { board: (vehicle: VehicleHandle) => void; ride: AbortController | null };
}

export function TourGuide({ world, getVehicles, getAimed, isOut, onWander, touch }: TourGuideProps) {
  const navigate = useNavigate();
  const step = useTourStore((s) => s.step) ?? 'end';
  const leg = useTourStore(selectLeg);
  const { finish, arrive, leave } = useTourStore.getState();
  const node = useGameStateStore(selectWhereabouts);
  const ride = useJourneyStore((s) => s.journey?.ride);
  const surface = useRunnerStore(selectActiveSurface);
  const activeRide = touch?.ride;
  const done = useDone(step, world, isOut && !ride && !activeRide);
  const isWalking = isOut && !ride && !activeRide && surface === 'fpv';
  const [goal, isAboard] = useGoal(world, isWalking && leg?.ride === step ? leg : null, getVehicles);

  useEffect(() => {
    void isServerAwake();
    const { heatmapEnabled, setHeatmapEnabled } = useRunnerStore.getState();
    setHeatmapEnabled(false);
    const before = document.title;
    document.title = tab;
    return () => {
      document.title = before;
      delete document.documentElement.dataset.tour;
      setHeatmapEnabled(heatmapEnabled);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.tour = step;
    if (step === 'end') document.exitPointerLock?.();
  }, [step]);

  useEffect(() => {
    if (node !== null) arrive(node);
  }, [node, arrive]);

  useEffect(() => {
    if (!done) return;
    play('ticket-spent');
    const timer = window.setTimeout(() => finish(step), TICKED_MS);
    return () => window.clearTimeout(timer);
  }, [done, step, finish]);

  const skip = useCallback(() => {
    const { journey } = useJourneyStore.getState();
    const controller = journey?.controller ?? activeRide;
    if (controller) controller.abort();
    else if (leg?.ride === step) useGameStateStore.getState().setPosition(VISITOR, leg.to);
    else if (step === 'map') useRunnerStore.getState().stageSurface('map');
    else if (step === 'lamps') useRunnerStore.getState().setHeatmapEnabled(true);
    else finish(step);
  }, [leg, step, finish, activeRide]);

  useEffect(() => {
    if (step === 'end') return;
    const onKey = (event: KeyboardEvent) => {
      if (letterOf(event) !== SKIP_KEY || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, skip]);

  const wander = () => {
    leave();
    useRunnerStore.getState().stageSurface('fpv');
    onWander();
  };

  const isEarly = surface === 'map' && leg !== null;
  const isRiding = ride !== undefined && ride in t.riding;
  const aside = isRiding ? t.riding[ride as TourRide] : isEarly ? t.early : isAboard ? t.out : null;
  const hint = aside ?? t.steps[step];
  const press = aside ? undefined : PRESS[step];

  const progress = (
    <ol aria-hidden="true">
      {LISTED.map((listed, index) => (
        <li
          key={listed}
          data-state={
            index < TOUR_STEPS.indexOf(step) || (done && listed === step) ? 'done' : listed === step ? 'now' : 'next'
          }
        />
      ))}
    </ol>
  );
  const finale = (
    <nav>
      <button type="button" data-primary onClick={() => navigate('/')}>
        {startPlaying}
      </button>
      <button type="button" onClick={() => navigate('/training')}>
        {firstCase}
      </button>
      <button type="button" onClick={() => navigate('/daily')}>
        {today}
      </button>
      <button type="button" onClick={wander}>
        {t.wander}
      </button>
    </nav>
  );
  const marker = world && isWalking && leg?.ride === step && (
    <Waypoint world={world} goal={goal} getAimed={getAimed} touch={!!touch} />
  );

  if (touch) {
    const board = () => {
      const vehicle = leg && getVehicles().find((v) => isOnLeg(leg, v));
      if (vehicle) touch.board(vehicle);
    };
    return (
      <>
        {marker}
        <TouchGuide
          step={step}
          leg={leg}
          early={isEarly}
          aboard={isAboard}
          riding={!!activeRide || isRiding}
          done={done}
          onBoard={board}
          onSkip={skip}
          onLeave={() => navigate('/')}
        >
          {step === 'end' ? finale : progress}
        </TouchGuide>
      </>
    );
  }
  return (
    <>
      {marker}
      <aside className="tour-guide hud-glass" aria-label={t.guide} data-surface={surface} data-step={step}>
        {step !== 'end' && progress}
        <div role="status" key={hint.title}>
          <h2>{hint.title}</h2>
          <p>{hint.says}</p>
          {press && (
            <p className="tour-press">
              {press.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </p>
          )}
        </div>
        {step === 'end' ? (
          finale
        ) : (
          <footer>
            <button type="button" aria-keyshortcuts="N" onClick={skip}>
              <kbd>N</kbd> {t.skip}
            </button>
            <button type="button" onClick={() => navigate('/')}>
              {t.leave}
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
