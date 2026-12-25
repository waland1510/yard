import { aiUsername, cleanName, isAIName, isNobodys, type Player, type RoleType } from '@yard/shared-utils';
import { typedNames } from '../core/cast';
import { describeRename } from '../core/move-feed';
import { type NameProblem, nameProblem, typedNickname } from '../core/naming';
import { notifications } from '../core/notification-service';
import { getTheme } from '../core/theme-registry';
import { getWebSocketClient } from '../net/websocket-singleton';
import { type GameStateStore, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';

/** Everybody names themselves, and anybody may name a detective that nobody plays. */
export const canRename = (seat: Player, myRole: RoleType | null, seated: ReadonlySet<string>): boolean =>
  !!myRole && (seat.role === myRole || (seat.role !== 'culprit' && isNobodys(seat) && !seated.has(seat.role)));

export const isOffline = ({ connection }: Pick<GameStateStore, 'connection'>): boolean =>
  connection === 'connecting' || connection === 'disconnected';

/** Also changes the address and "Continue game", or a reload would bring the old name back. */
function goBy(name: string): void {
  const { lastGamePath, setLastGamePath, setName } = useRunnerStore.getState();
  setName(name);
  getWebSocketClient().rename(name);
  const url = new URL(window.location.href);
  if (!url.searchParams.has('name')) return;
  url.searchParams.set('name', name);
  window.history.replaceState(window.history.state, '', url);
  if (lastGamePath.split('?')[0] !== url.pathname) return;
  // A phone that comes back with its old pairing code waits for the other screen for ever.
  url.searchParams.delete('pair');
  setLastGamePath(url.pathname + url.search);
}

/** Changes the name for everybody at the table, or says why it can't. Nothing typed gives a detective their own name back. */
export function renameSeat(role: RoleType, typed: string): NameProblem | null {
  const { players, patchPlayer, theme: world } = useGameStateStore.getState();
  const { myRole, nameSquad } = useRunnerStore.getState();
  const theme = getTheme(world);
  const mine = role === myRole;
  const name = mine ? cleanName(typed) : typedNickname(typed, role, theme);
  const problem = mine && !name ? 'empty' : nameProblem(name, role, typedNames(players), theme);
  if (problem) return problem;

  const client = getWebSocketClient();
  // Your own name comes along when you rejoin, except on a paired phone. Of an AI's, nobody would ever hear.
  if (mine ? !client.isCompanionReady() : isOffline(useGameStateStore.getState())) return 'offline';
  if (mine) {
    patchPlayer(role, { username: name });
    goBy(name);
  } else {
    patchPlayer(role, { username: aiUsername(role, name) });
    nameSquad(world, { [role]: name });
  }
  client.send('nameSeat', { role, username: name });
  return null;
}

/** Takes in a new name from the server, which may be your own from another of your devices. */
export function hearName(role: RoleType, username: string): void {
  const { players, patchPlayer, theme } = useGameStateStore.getState();
  if (players.find((player) => player.role === role)?.username === username) return;
  patchPlayer(role, { username });
  if (role === useRunnerStore.getState().myRole && !isAIName(username)) goBy(username);
  const news = describeRename(role, players, useGameStateStore.getState().players, getTheme(theme));
  if (news) notifications.push(news.kind, news.message);
}
