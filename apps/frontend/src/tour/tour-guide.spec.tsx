// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import * as THREE from 'three';
import { TOUR_LEGS, type TourStep, tourState, VISITOR } from '../core/tour-walk';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { useTourStore } from '../stores/tour-store';
import type { VehicleHandle } from '../three/vehicles';
import type { World } from '../three/world';
import { TourGuide } from './tour-guide';
import { TourWelcome } from './tour-welcome';

vi.mock('../net/rest-client', async (load) => ({ ...(await load<object>()), isServerAwake: vi.fn(async () => true) }));

const { walk: t, startPlaying, tab } = wording().tour;
const [taxiLeg, busLeg] = TOUR_LEGS;
const TICKED_MS = 1000;

const vehicle = (kind: VehicleHandle['kind'], targetNodeId: number, x: number, z: number) => {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const within = new THREE.Box3(new THREE.Vector3(-1, 0, -2), new THREE.Vector3(1, 3, 2));
  const way = () => [new THREE.Vector3(2, 1.6, 0), new THREE.Vector3(1, 1.6, 0)];
  return {
    group,
    kind,
    targetNodeId,
    hitMesh: new THREE.Mesh(),
    entrance: { way, inside: way, within },
  } as Partial<VehicleHandle> as VehicleHandle;
};
const TAXI = vehicle('taxi', taxiLeg.to, 0, -20);
const BUS = vehicle('bus', busLeg.to, 0, -30);

const Address = () => <output>{useLocation().pathname}</output>;

const onWander = vi.fn();

function guide({
  step = 'look' as TourStep,
  isOut = true,
  aimed = null as VehicleHandle | null,
  touch = undefined as { board: (vehicle: VehicleHandle) => void; ride: AbortController | null } | undefined,
} = {}) {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9);
  camera.position.set(0, 1.7, 0);
  const ticks = new Set<Parameters<World['addTick']>[0]>();
  const world = {
    camera,
    addTick: (tick) => {
      ticks.add(tick);
      return () => ticks.delete(tick);
    },
  } as Partial<World> as World;
  const frame = () =>
    act(() => {
      camera.updateMatrixWorld();
      // The marker learns of a new goal one frame later.
      for (const tick of [...ticks, ...ticks]) tick(0.016, 0, 0.016);
    });
  useGameStateStore.getState().applyServerState(tourState('Val'));
  useRunnerStore.getState().stageSurface('fpv');
  useTourStore.setState({ step });
  const { unmount } = render(
    <MemoryRouter initialEntries={['/tour']}>
      <TourGuide
        world={world}
        getVehicles={() => [TAXI, BUS]}
        getAimed={() => aimed}
        isOut={isOut}
        touch={touch}
        onWander={onWander}
      />
      <Address />
    </MemoryRouter>
  );
  frame();
  return { camera, frame, unmount, sign: () => document.querySelector<HTMLElement>('.waypoint') };
}

const heading = () => screen.getByRole('heading').textContent;
const step = () => useTourStore.getState().step;
const tick = () => act(() => vi.advanceTimersByTime(TICKED_MS));
const press = (key: string, target: Element = document.body) => fireEvent.keyDown(target, { key });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  useTourStore.getState().leave();
  useRunnerStore.getState().stageSurface(null);
  useJourneyStore.setState({ journey: null });
  useGameStateStore.getState().reset();
});

describe('the steps', () => {
  it('tourGuide_onceTheVisitorHasLookedAround_asksThemToWalk', () => {
    const { camera, frame } = guide();
    expect(heading()).toBe(t.steps.look.title);
    camera.rotation.y = 0.2;
    frame();
    tick();
    expect(step()).toBe('look');
    camera.rotation.y = 1;
    frame();
    tick();
    expect(heading()).toBe(t.steps.walk.title);
    camera.position.z = -5;
    frame();
    tick();
    expect(heading()).toBe(t.steps.taxi.title);
  });

  it('tourGuide_beforeTheVisitorIsInTheStreet_countsNothing', () => {
    const { camera, frame } = guide({ isOut: false });
    camera.rotation.y = 2;
    frame();
    tick();
    expect(step()).toBe('look');
  });

  it('tourGuide_onArrival_goesOnWithTheNextRide', () => {
    guide({ step: 'taxi' });
    act(() => useGameStateStore.getState().setPosition(VISITOR, taxiLeg.to));
    expect(heading()).toBe(t.steps.bus.title);
  });

  it('tourGuide_onTheMap_asksForTheLampsAndThenSaysGoodbye', () => {
    guide({ step: 'map' });
    act(() => useRunnerStore.getState().toggleSurface());
    tick();
    expect(heading()).toBe(t.steps.lamps.title);
    act(() => useRunnerStore.getState().setHeatmapEnabled(true));
    tick();
    expect(heading()).toBe(t.steps.end.title);
    fireEvent.click(screen.getByRole('button', { name: startPlaying }));
    expect(screen.getByText('/')).toBeTruthy();
  });

  it('tourGuide_theMapOpenedTooEarly_saysWhereTheGuideWaits', () => {
    guide({ step: 'taxi' });
    act(() => useRunnerStore.getState().toggleSurface());
    expect(heading()).toBe(t.early.title);
    expect(step()).toBe('taxi');
  });

  it('tourGuide_duringARide_talksAboutTheRide', () => {
    guide({ step: 'taxi' });
    act(() => useJourneyStore.setState({ journey: { ride: 'taxi' } as never }));
    expect(heading()).toBe(t.riding.taxi.title);
  });

  it('tourGuide_whoeverWantsToKeepWalking_isLeftAloneInTheStreet', () => {
    guide({ step: 'end' });
    act(() => useRunnerStore.getState().stageSurface('map'));
    fireEvent.click(screen.getByRole('button', { name: t.wander }));
    expect(step()).toBeNull();
    expect(useRunnerStore.getState().stagedSurface).toBe('fpv');
    expect(onWander).toHaveBeenCalledTimes(1);
  });

  it('tourGuide_closed_putsTheTitleAndTheLampsBack', () => {
    document.title = 'Yard';
    const { unmount } = guide({ step: 'lamps' });
    expect(document.title).toBe(tab);
    act(() => useRunnerStore.getState().setHeatmapEnabled(true));
    unmount();
    expect(document.title).toBe('Yard');
    expect(useRunnerStore.getState().heatmapEnabled).toBe(false);
  });
});

describe('skipping', () => {
  it('tourGuide_skippingTheMapAndTheSearch_showsBothAllTheSame', () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    guide({ step: 'map' });
    const skip = () => {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(t.skip) }));
      act(() => vi.runAllTimers());
    };
    skip();
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('map');
    expect(useTourStore.getState().step).toBe('lamps');
    skip();
    expect(useRunnerStore.getState().heatmapEnabled).toBe(true);
    expect(useTourStore.getState().step).toBe('end');
  });

  it('tourGuide_onN_skipsTheStep', () => {
    guide();
    press('n');
    expect(step()).toBe('walk');
  });

  it('tourGuide_nTypedIntoAField_skipsNothing', () => {
    guide();
    const field = document.body.appendChild(document.createElement('input'));
    press('n', field);
    field.remove();
    expect(step()).toBe('look');
  });

  it('tourGuide_skippingARideNotTakenYet_putsTheVisitorDownWhereItLeads', () => {
    guide({ step: 'taxi' });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.skip) }));
    const visitor = useGameStateStore.getState().players.find(({ role }) => role === VISITOR);
    expect(visitor?.position).toBe(taxiLeg.to);
    expect(step()).toBe('bus');
  });

  it('tourGuide_skippingDuringARide_onlyCutsTheRideShort', () => {
    guide({ step: 'taxi' });
    const controller = new AbortController();
    act(() => useJourneyStore.setState({ journey: { ride: 'taxi', controller } as never }));
    press('n');
    expect(controller.signal.aborted).toBe(true);
    expect(step()).toBe('taxi');
  });
});

describe('the marker', () => {
  it('waypoint_theTaxiAhead_isMarkedWithItsDistance', () => {
    const { sign } = guide({ step: 'taxi' });
    expect(sign()?.dataset).toMatchObject({ shown: 'true', aside: '' });
    expect(sign()?.textContent).toBe(t.away(20));
  });

  it.each([
    ['left', -Math.PI / 2],
    ['right', Math.PI / 2],
  ])('waypoint_theTaxiOnThe %s_pointsThere', (side, turned) => {
    const { camera, frame, sign } = guide({ step: 'taxi' });
    camera.rotation.y = turned;
    frame();
    expect(sign()?.dataset.aside).toBe(side);
  });

  it('waypoint_onceTheTaxiCanBeBoarded_leavesTheWordToItsOwnSign', () => {
    expect(guide({ step: 'taxi', aimed: TAXI }).sign()?.dataset.shown).toBe('false');
  });

  it('waypoint_stillInsideTheTaxi_leadsOutBeforeItLeadsToTheBus', () => {
    const { camera, frame, sign } = guide({ step: 'bus' });
    camera.position.z = -20;
    frame();
    expect(heading()).toBe(t.out.title);
    expect(sign()?.textContent).toBe(t.away(1));
    camera.position.z = -10;
    frame();
    expect(heading()).toBe(t.steps.bus.title);
    expect(sign()?.textContent).toBe(t.away(20));
  });
});

describe('TourWelcome', () => {
  it('tourWelcome_eachButton_doesWhatItSays', () => {
    const [onBegin, onPictures, onLeave] = [vi.fn(), vi.fn(), vi.fn()];
    render(<TourWelcome onBegin={onBegin} onPictures={onPictures} onLeave={onLeave} />);
    expect(document.activeElement?.textContent).toContain(t.begin);
    fireEvent.click(screen.getByRole('button', { name: t.begin }));
    fireEvent.click(screen.getByRole('button', { name: t.pictures }));
    expect([onBegin, onPictures, onLeave].map((spy) => spy.mock.calls.length)).toEqual([1, 1, 0]);
  });
});

describe('the touch tour', () => {
  const touch = { board: vi.fn(), ride: null };

  it('tourGuide_onTouch_showsTheGestureAndWaitsForIt', () => {
    const { camera, frame } = guide({ touch });
    expect(screen.getByText(t.touch.look)).toBeTruthy();
    expect(document.querySelector('kbd')).toBeNull();
    const gesture = () => document.querySelector<HTMLElement>('.tour-gesture')?.dataset.action;
    expect(gesture()).toBe('look');
    camera.rotation.y = 1;
    frame();
    expect(gesture()).toBe('done');
    tick();
    expect(gesture()).toBe('walk');
    expect(screen.getByText(t.touch.walk)).toBeTruthy();
    camera.position.z = -5;
    frame();
    tick();
    expect(gesture()).toBe('tap');
    expect(screen.getByText(t.touch.taxi)).toBeTruthy();
  });

  it('tourGuide_onTouch_keepsTheMarkerAndBoardsOnlyTheSignedTaxi', () => {
    const { sign } = guide({ step: 'taxi', aimed: TAXI, touch });
    expect(sign()?.dataset.shown).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Buckingham Palace/ }));
    expect(touch.board).toHaveBeenCalledWith(TAXI);
    expect(step()).toBe('taxi');
  });

  it.each(TOUR_LEGS)('tourGuide_duringTheTouchRideBy$ride_skipsOnlyToTheIntendedStop', ({ ride, to }) => {
    const controller = new AbortController();
    guide({ step: ride, touch });
    act(() => useJourneyStore.getState().board({ ride, role: VISITOR, destination: to, secret: false }, controller));
    expect(screen.queryByText(t.riding[ride].says)).toBeNull();
    expect(document.querySelector('kbd')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: wording().table.pills.skipRide }));
    expect(controller.signal.aborted).toBe(true);
    expect(step()).toBe(ride);
    act(() => {
      useJourneyStore.getState().finish();
      useGameStateStore.getState().setPosition(VISITOR, to);
    });
    expect(step()).toBe(TOUR_LEGS.find((leg) => leg.from === to)?.ride ?? 'map');
  });

  it('tourGuide_duringTheWalkToTheDoor_skipsTheRideWithoutSkippingTheNextStop', () => {
    const controller = new AbortController();
    guide({ step: 'taxi', touch: { ...touch, ride: controller } });
    fireEvent.click(screen.getByRole('button', { name: wording().table.pills.skipRide }));
    expect(controller.signal.aborted).toBe(true);
    expect(step()).toBe('taxi');
    expect(useGameStateStore.getState().players.find((p) => p.role === VISITOR)?.position).toBe(taxiLeg.from);
  });

  it('tourGuide_afterTheTube_opensTheMapAndFinishesOnTheLamps', () => {
    guide({ step: 'map', touch });
    fireEvent.click(screen.getByRole('button', { name: wording().table.pills.toMap }));
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('map');
    tick();
    expect(heading()).toBe(t.steps.lamps.title);
    act(() => useRunnerStore.getState().setHeatmapEnabled(true));
    tick();
    expect(heading()).toBe(t.steps.end.title);
    fireEvent.click(screen.getByRole('button', { name: t.wander }));
    expect(step()).toBeNull();
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('fpv');
  });
});
