// @vitest-environment jsdom

import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import { hearPins } from '../app/squad-pins';
import { KINGS_CROSS } from '../core/map-data';
import { notifications } from '../core/notification-service';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { PinButton, pinStop, useSquadPins } from './squad-pins';

const send = vi.hoisted(() => vi.fn());
vi.mock('../net/websocket-singleton', () => ({ getWebSocketClient: () => ({ send }) }));

const pins = () => useSquadPinStore.getState().pins;
const ADA = { id: 2, role: 'detective2', username: 'Ada', position: 5 } as Player;

beforeEach(() => {
  send.mockClear();
  notifications.clear();
  useRunnerStore.getState().setIdentity('detective1', 'Bram');
  useGameStateStore.setState({ players: [ADA], theme: 'classic', status: 'active' });
  useSquadPinStore.getState().enter('elsewhere');
  useSquadPinStore.getState().enter('game');
  useSquadPinStore.getState().share([]);
});
afterEach(cleanup);

describe('squadPins', () => {
  it('pinStop_onANewStop_movesYourPinAndTellsTheServer', () => {
    pinStop(67);
    pinStop(13);
    expect(pins()).toEqual([{ role: 'detective1', node: 13 }]);
    expect(send).toHaveBeenLastCalledWith('pinStop', { position: 13 });
  });

  it('pinStop_onYourOwnPin_takesItDown', () => {
    pinStop(67);
    pinStop(67);
    expect(pins()).toEqual([]);
    expect(send).toHaveBeenLastCalledWith('pinStop', {});
  });

  it('pinStop_asMrX_doesNothing', () => {
    useRunnerStore.getState().setIdentity('culprit', 'Edie');
    pinStop(67);
    expect(pins()).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it('hearPins_fromATeammate_saysWhoAndWhere', () => {
    hearPins([{ role: 'detective2', node: KINGS_CROSS }], 'detective2');
    expect(notifications.list().map(({ message }) => message)).toEqual(["📌 Ada thinks Mr. X is at King's Cross"]);
  });

  it('hearPins_forYourOwnPinOrWhenCatchingUp_staysQuiet', () => {
    hearPins([{ role: 'detective1', node: KINGS_CROSS }], 'detective1');
    hearPins([{ role: 'detective2', node: KINGS_CROSS }]);
    hearPins([], 'detective2');
    expect(notifications.list()).toHaveLength(0);
  });

  it('pinButton_whenPressed_armsTheNextTapUntilEscape', () => {
    render(<PinButton />);
    fireEvent.click(screen.getByRole('button', { name: /Pin a stop/ }));
    expect(useSquadPinStore.getState().placing).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useSquadPinStore.getState().placing).toBe(false);
  });

  it.each<[RoleType | null, boolean, boolean]>([
    ['detective1', false, true],
    ['culprit', false, false],
    [null, false, false],
    ['detective1', true, false],
  ])('useSquadPins_viewedAs%s_replay%s_shown%s', (role, isReplay, shown) => {
    const { result } = renderHook(() => useSquadPins(role, isReplay));
    expect(result.current !== null).toBe(shown);
  });
});
