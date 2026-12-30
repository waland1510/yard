import { FULL_GAME, initialPlayers, type RoleType } from '@yard/shared-utils';
import { visiblePlayers } from './visible-players';

const hidden = [1, 2, 3, 4].map((position) => ({ role: 'culprit', type: 'taxi', position }) as const);
const seesHim = (viewer: RoleType, over?: boolean) =>
  visiblePlayers(initialPlayers, viewer, hidden, FULL_GAME, over).some(({ role }) => role === 'culprit');

it('visiblePlayers_onAHiddenRound_keepsMrXFromTheDetectivesUntilTheGameIsOver', () => {
  expect(seesHim('detective1')).toBe(false);
  expect(seesHim('culprit')).toBe(true);
  expect(seesHim('detective1', true)).toBe(true);
});
