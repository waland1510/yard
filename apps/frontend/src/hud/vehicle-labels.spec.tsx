// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import * as THREE from 'three';
import { useGameStateStore } from '../stores/game-state-store';
import { useManhuntStore } from '../stores/manhunt-store';
import type { VehicleHandle } from '../three/vehicles';
import type { World } from '../three/world';
import { VehicleLabels } from './vehicle-labels';

const taxiTo = (targetNodeId: number): VehicleHandle => ({
  group: new THREE.Group(),
  kind: 'taxi',
  targetNodeId,
  hitMesh: new THREE.Mesh(),
  setHover: () => undefined,
  hovered: false,
  rideOffsetY: 0,
  rideForwardLocal: new THREE.Vector3(0, 0, 1),
});
const TAXIS = [taxiTo(14), taxiTo(23)];
const WORLD = { addTick: () => () => undefined } as Partial<World> as World;
const TICKETS = { taxi: 5, bus: 5, underground: 5, secret: 0 };
const IN_THE_WAY = new Map<number, RoleType>([[23, 'detective2']]);
const SQUAD = [
  { id: 1, role: 'detective1', position: 13, username: 'Ada' },
  { id: 2, role: 'detective2', position: 23, username: 'Bram' },
] as Player[];

const signs = () => screen.getAllByRole('button');
const rename = (role: RoleType, username: string) =>
  act(() => useGameStateStore.getState().patchPlayer(role, { username }));

afterEach(() => useGameStateStore.getState().reset());

it('vehicleLabels_whenSomebodyIsRenamed_changeOnlyForADetectiveInTheWay', () => {
  useGameStateStore.setState({ players: SQUAD, theme: 'classic' });
  render(
    <VehicleLabels
      world={WORLD}
      sceneVersion={1}
      getVehicles={() => TAXIS}
      hidden={false}
      tickets={TICKETS}
      blocked={IN_THE_WAY}
      secretArmed={false}
      specials={false}
      prompt="keys"
    />
  );
  const before = signs();
  expect(before.map((sign) => sign.getAttribute('aria-label')?.includes('Bram is standing there'))).toEqual([
    false,
    true,
  ]);

  rename('detective1', 'Ace');
  expect(before.every((sign) => sign.isConnected)).toBe(true);

  rename('detective2', 'Nell');
  expect(signs()[1].getAttribute('aria-label')).toContain('Nell is standing there');
});

describe('inside a vehicle', () => {
  const ticks: (() => void)[] = [];
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const world = {
    camera,
    addTick: (tick: () => void) => {
      ticks.push(tick);
      return () => undefined;
    },
  } as Partial<World> as World;
  const parked = (vehicle: VehicleHandle, z: number, extra: Partial<VehicleHandle> = {}) => {
    const group = new THREE.Group();
    group.position.set(0, 0, z);
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 9));
    group.add(hitMesh);
    group.updateMatrixWorld(true);
    return { ...vehicle, group, hitMesh, ...extra };
  };
  const roof = new THREE.Box3(new THREE.Vector3(-2, 0, -5), new THREE.Vector3(2, 4, 5));
  const bus = parked(taxiTo(14), 0, { kind: 'bus', entrance: { way: () => [], inside: () => [], roof } });
  const ring = parked(taxiTo(14), 0, { entrance: { way: () => [], inside: () => [] } });
  const taxiAhead = parked(taxiTo(23), 20);

  const stand = (z: number) => {
    camera.position.set(0, 1.7, z);
    camera.lookAt(0, 1.7, 50);
    camera.updateMatrixWorld(true);
    for (const tick of ticks) tick();
  };
  let marked: VehicleHandle | null = null;
  const show = (prompt: 'keys' | 'tap', around: VehicleHandle = bus, specials = false) => {
    ticks.length = 0;
    useGameStateStore.setState({ players: SQUAD, theme: 'classic' });
    render(
      <VehicleLabels
        world={world}
        sceneVersion={1}
        getVehicles={() => [around, taxiAhead]}
        hidden={false}
        tickets={TICKETS}
        blocked={new Map()}
        secretArmed={false}
        specials={specials}
        prompt={prompt}
        getMarked={() => marked}
        onVehicleClick={() => undefined}
      />
    );
    return signs();
  };
  afterEach(() => {
    marked = null;
    vi.restoreAllMocks();
  });
  const shown = (all: readonly HTMLElement[]) => all.map((sign) => sign.dataset.shown === 'true');

  it('vehicleLabels_onAShortPhone_useTheSpaceBetweenTheTurnAndTheActualTicketRow', () => {
    vi.stubGlobal('innerWidth', 568);
    vi.stubGlobal('innerHeight', 320);
    const top = document.createElement('div');
    const tickets = document.createElement('div');
    top.className = 'hud-top';
    tickets.className = 'hud-specials';
    top.getBoundingClientRect = () => new DOMRect(120, 16, 290, 91);
    tickets.getBoundingClientRect = () => new DOMRect(155, 172, 260, 44);
    document.body.append(top, tickets);
    try {
      const [sign] = show('tap', parked(taxiTo(14), 20, { hovered: true }), true);
      Object.defineProperties(sign, { offsetWidth: { value: 310 }, offsetHeight: { value: 44 } });
      stand(0);
      expect(sign.dataset.shown).toBe('true');
      const [, down] = sign.style.transform.match(/, ([\d.]+)px/) ?? [];
      expect(Number(down) - sign.offsetHeight).toBeGreaterThan(top.getBoundingClientRect().bottom);
      expect(Number(down)).toBeLessThan(tickets.getBoundingClientRect().top);
    } finally {
      top.remove();
      tickets.remove();
      vi.unstubAllGlobals();
    }
  });

  it('vehicleLabels_insideAVehicle_showItsOwnInTheMiddleAndNoOther', () => {
    const all = show('keys');
    stand(0);
    expect(shown(all)).toEqual([true, false]);
    expect(all[0].style.transform).toContain(`translate(${innerWidth / 2}px`);
    stand(-20);
    expect(shown(all)).toEqual([true, true]);
  });

  it('vehicleLabels_insideSomethingOpen_showWhateverIsLookedAt', () => {
    const standing = { ...ring, hovered: true };
    const all = show('keys', standing);
    stand(0);
    expect(shown(all)).toEqual([true, false]);
    standing.hovered = false;
    stand(0);
    expect(shown(all)[1]).toBe(true);
  });

  it.each([
    ['beside', 20, 9],
    ['behind', -4, 2],
  ])('vehicleLabels_ofWhatIsAimedAtWithItsMiddle_%s_theView_areInViewAllTheSame', (_, z, x) => {
    const aimed = parked(taxiTo(14), z);
    aimed.group.position.x = x * 3;
    const all = show('keys', aimed);
    stand(0);
    expect(shown(all)[0]).toBe(false);
    aimed.hovered = true;
    stand(0);
    expect(shown(all)[0]).toBe(true);
    const [, across] = all[0].style.transform.match(/translate\((-?[\d.]+)px/) ?? [];
    expect(Math.abs(Number(across) / innerWidth - 0.5)).toBeLessThan(0.35);
  });

  it('vehicleLabels_insideAVehicle_sayThatOneCanWalkOut', () => {
    const [own, other] = show('keys');
    stand(0);
    expect([own, other].map(({ dataset }) => dataset.within)).toEqual(['true', undefined]);
    expect(own.textContent).toContain('Walk out');
    stand(-20);
    expect(own.dataset.within).toBe('false');
  });

  it('vehicleLabels_onceTheCardAboardWasRead_shrinkItUntilOneBoardsAgain', () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const [own] = show('keys');
    stand(0);
    clock.mockReturnValue(5900);
    stand(0);
    expect(own.dataset.read).toBe('false');
    clock.mockReturnValue(6100);
    stand(0);
    expect(own.dataset.read).toBe('true');
    expect(own.style.transform).toContain(`translate(${innerWidth / 2}px`);
    stand(-20);
    expect(own.dataset.read).toBe('false');
    stand(0);
    expect(own.dataset.read).toBe('false');
  });

  it('vehicleLabels_markedInTheListOfMoves_doNotPromiseThatEBoards', () => {
    const [, ahead] = show('keys');
    stand(-20);
    expect(ahead.dataset.marked).not.toBe('true');
    marked = taxiAhead;
    stand(-20);
    expect(ahead.dataset.marked).toBe('true');
    marked = null;
    stand(-20);
    expect(ahead.dataset.marked).toBe('false');
  });

  it('vehicleLabels_ofManyVehiclesInOneDirection_doNotPileUp', () => {
    ticks.length = 0;
    useGameStateStore.setState({ players: SQUAD, theme: 'classic' });
    const queue = Array.from({ length: 12 }, (__, i) => parked(taxiTo(14), 10 + i * 4));
    render(
      <VehicleLabels
        world={world}
        sceneVersion={1}
        getVehicles={() => queue}
        hidden={false}
        tickets={TICKETS}
        blocked={new Map()}
        secretArmed={false}
        specials={false}
        prompt="keys"
        onVehicleClick={() => undefined}
      />
    );
    for (const sign of signs())
      Object.defineProperties(sign, { offsetWidth: { value: 200 }, offsetHeight: { value: 40 } });
    stand(0);
    const near = shown(signs());
    expect(near.slice(0, 5)).toEqual([true, true, true, true, true]);
    expect(near.filter(Boolean).length).toBeLessThan(7);
    queue[11].hovered = true;
    stand(0);
    expect(shown(signs())[11]).toBe(true);
  });

  it('vehicleLabels_ofSomethingTall_hangAboveItsRoof', () => {
    const [tower, car] = [parked(taxiTo(14), 20), parked(taxiTo(14), 20)];
    tower.hitMesh.geometry = new THREE.BoxGeometry(3, 19, 3);
    const heights = [tower, car].map((vehicle) => {
      show('keys', vehicle);
      stand(0);
      const [, down] = signs()[0].style.transform.match(/, (-?[\d.]+)px/) ?? [];
      cleanup();
      return Number(down);
    });
    const onScreen = (y: number) => (0.5 - new THREE.Vector3(0, y, 20).project(camera).y / 2) * innerHeight;
    expect(heights[0]).toBeLessThan(onScreen(9.5));
    expect(heights[1]).toBeCloseTo(onScreen(3.2), 0);
  });

  it('vehicleLabels_whileTheChaseWarnsTheRunner_makeRoomForItsWords', () => {
    show('keys');
    act(() => useManhuntStore.setState({ closeCall: { round: 3, kicker: '', headline: '', line: '' } }));
    stand(0);
    expect(shown(signs())).toEqual([false, false]);
    act(() => useManhuntStore.getState().settle());
    stand(0);
    expect(shown(signs())).toEqual([true, false]);
  });

  it.each([
    ['keys', /or click to set off/],
    ['tap', /Tap to set off/],
  ] as const)('vehicleLabels_%s_sayHowToSetOff', (prompt, words) => {
    const [sign] = show(prompt);
    expect(sign.textContent).toMatch(words);
  });
});
