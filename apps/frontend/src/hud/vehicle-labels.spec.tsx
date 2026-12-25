// @vitest-environment jsdom

import { act, render, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import * as THREE from 'three';
import { useGameStateStore } from '../stores/game-state-store';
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
