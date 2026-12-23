import {
  channelFor,
  FULL_GAME,
  type GameState,
  initialPlayers,
  type RoleType,
  themes,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';

export interface CreateGameOptions {
  aiRoles?: string[];
}

const SEATS = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const;

/** Starting stops in seat order, as someone else's game dealt them. Null unless a real game could have. */
export function readStarts(stops: readonly number[]): StartingPositions | null {
  const possible = stops.length === SEATS.length && new Set(stops).size === SEATS.length;
  if (!possible || !stops.every((stop) => VALID_STARTING_NODES.includes(stop))) return null;
  return Object.fromEntries(SEATS.map((seat, i) => [seat, stops[i]])) as StartingPositions;
}

export function createGameState(
  themeName = 'classic',
  startingPositions = getStartingPositions(),
  rules = FULL_GAME
): GameState {
  const channel = channelFor(Math.random().toString(36).substring(7), rules);
  const theme = themes[themeName] ?? themes.classic;

  return {
    channel,
    players: initialPlayers.map((player, index) => {
      const isCulprit = player.role === 'culprit';
      const character = isCulprit ? theme.characters.culprit : theme.characters.detectives[index];

      return {
        ...player,
        ...rules.tickets[isCulprit ? 'culprit' : 'detective'],
        position: startingPositions[player.role],
        previousPosition: startingPositions[player.role],
        isAI: false,
        characterName: character.name,
        characterImage: character.image,
      };
    }),
    currentTurn: 'culprit',
    moves: [],
    isDoubleMove: false,
    status: 'active',
  };
}

type StartingPositions = Record<RoleType, number>;

const getStartingPositions = (): StartingPositions => {
  const shuffled = [...VALID_STARTING_NODES].sort(() => Math.random() - 0.5);

  return {
    culprit: shuffled[0],
    detective1: shuffled[1],
    detective2: shuffled[2],
    detective3: shuffled[3],
    detective4: shuffled[4],
    detective5: shuffled[5],
  };
};

export { getStartingPositions };
