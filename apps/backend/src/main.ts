import { setTimeout } from 'node:timers/promises';
import cors from '@fastify/cors';
import ws, { type WebSocket as WebSocketConnection } from '@fastify/websocket';
import {
  type AiDecisionComparison,
  aiUsername,
  type CompanionDevice,
  type CompanionResumeCredential,
  type CompanionSurface,
  cleanName,
  type Ending,
  type GameState,
  initialPlayers,
  isNobodys,
  knowsTheRules,
  type Message,
  type Move,
  nextStep,
  PairingRegistry,
  type Player,
  type RoleType,
  rulesFor,
  tauntsFor,
} from '@yard/shared-utils';
import { type FastifyError, fastify } from 'fastify';
import { app } from './app/app';
import { aiPin } from './app/helpers/ai-pin';
import { AIPlayerService } from './app/helpers/ai-player';
import { CallingCardRegistry } from './app/helpers/calling-card-registry';
import { CompanionResumeRegistry } from './app/helpers/companion-resume-registry';
import { addMove, hasActiveGame, type StoredGame, setSeat, updateGame } from './app/helpers/db-operations';
import { ENV } from './app/helpers/env';
import { isPreviewPage } from './app/helpers/preview-page';
import { readMessage, readMove } from './app/helpers/read-message';
import { SquadPinRegistry } from './app/helpers/squad-pin-registry';
import { tableStateStore } from './app/helpers/table-state-store';

const host = ENV.HOST;
const port = ENV.PORT;

const server = fastify({
  logger: true,
  routerOptions: { ignoreTrailingSlash: true },
  // Behind a hosting proxy request.ip would otherwise be the proxy, not the player.
  trustProxy: true,
});
server.setErrorHandler<FastifyError>((error, request, reply) => {
  const { statusCode = 500 } = error;
  if (statusCode >= 400 && statusCode < 500) {
    reply.send(error);
    return;
  }
  request.log.error({ err: error }, 'request failed');
  reply.code(500).send({ success: false, error: 'Internal Server Error' });
});
const aiService = new AIPlayerService();

// FRONTEND_URL stays the canonical prod origin; the localhost dev origin is added so the
// local frontend can talk to the backend without extra configuration.
const allowedOrigins = [ENV.FRONTEND_URL, ...ENV.ALLOWED_ORIGINS, 'http://localhost:4200'].filter(Boolean);
// Dev-permissive origin check: the canonical FRONTEND_URL plus any localhost port and any
// private-LAN address (10.x / 192.168.x / 172.16–31.x) on any port. The latter is what
// lets a phone on the same Wi-Fi reach the backend for companion pairing (#1) when the
// Vite dev server lands on an unexpected port (e.g. 4202).
const LAN_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;
server.register(cors, {
  origin: (origin, cb) => {
    // No Origin header → non-browser client / same-origin; allow.
    const isKnown = !origin || allowedOrigins.includes(origin) || LAN_ORIGIN.test(origin);
    if (isKnown || (ENV.IS_PULL_REQUEST && isPreviewPage(origin))) {
      cb(null, true);
      return;
    }
    cb(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

// Pages choose what a channel is called, and a plain {} already has a `constructor`.
const channels: Record<string, Set<WebSocket>> = Object.create(null);
// Per-channel member presence — which role each connection is using. Lets new joiners
// know who's already claimed a seat. Maintained on joinGame and on socket close.
// `clientId`/`deviceType`/`surface` (companion pairing, #1) distinguish two devices that
// share one role: a `map-primary` desktop and an `fpv-companion` phone.
const channelMembers: Record<
  string,
  Map<
    WebSocket,
    {
      role: RoleType;
      username: string;
      clientId?: string;
      deviceType?: CompanionDevice;
      surface?: CompanionSurface;
      peerClientId?: string;
      inCall?: boolean;
      mic?: boolean;
      cam?: boolean;
    }
  >
> = Object.create(null);

// Authoritative companion-pairing code registry (#1). Single-use, time-bounded codes.
const pairing = new PairingRegistry();
const companionResumes = new CompanionResumeRegistry();
const gameRevisions = new Map<string, number>();
const callingCards = new CallingCardRegistry();
const squadPins = new SquadPinRegistry();
const AI_TAUNT_CHANCE = 0.25;

const persistCards = (channel: string) => {
  void tableStateStore.save(channel, 'calling_cards', callingCards.snapshot(channel) ?? null);
};
const persistPins = (channel: string) => {
  void tableStateStore.save(channel, 'squad_pins', squadPins.snapshot(channel) ?? null);
};
const persistResumes = (channel: string) => {
  void tableStateStore.save(channel, 'companion_resumes', companionResumes.snapshot(channel));
};

function findByClientId(channel: string, clientId: string): WebSocket | null {
  const members = channelMembers[channel];
  if (!members) return null;
  for (const [ws, m] of members) {
    if (m.clientId === clientId) return ws;
  }
  return null;
}

function findPeerOf(channel: string, socket: WebSocket): WebSocket | null {
  const members = channelMembers[channel];
  const member = members?.get(socket);
  const peerId = member?.peerClientId;
  const peer = peerId ? findByClientId(channel, peerId) : null;
  return member?.clientId && peer && members?.get(peer)?.peerClientId === member.clientId ? peer : null;
}

function notifyPairLoss(channel: string, socket: WebSocket, reason?: 'unpaired'): void {
  const members = channelMembers[channel];
  const member = members?.get(socket);
  if (!member?.clientId) return;
  const peer = findPeerOf(channel, socket);
  member.surface = undefined;
  member.peerClientId = undefined;
  const peerMember = peer && members.get(peer);
  if (!peer || !peerMember) return;
  peerMember.surface = undefined;
  peerMember.peerClientId = undefined;
  if (peer.readyState === peer.OPEN) {
    peer.send(JSON.stringify({ type: 'paired', data: { reason } }));
  }
}

function removeSocket(channel: string, socket: WebSocket): void {
  channels[channel]?.delete(socket);
  channelMembers[channel]?.delete(socket);
  socket.close();
}

function unlinkPhone(channel: string, socket: WebSocket): void {
  const member = channelMembers[channel]?.get(socket);
  const phone = member?.surface === 'fpv-companion' ? socket : findPeerOf(channel, socket);
  notifyPairLoss(channel, socket, 'unpaired');
  if (phone) removeSocket(channel, phone);
}

function broadcastPresence(channel: string) {
  const members = channelMembers[channel];
  if (!members) return;
  broadcast(channel, {
    type: 'presence',
    data: {
      members: Array.from(members.values()),
    },
  });
}

// REST endpoint for clients that haven't WS-connected yet (e.g., the JoinOverlay)
server.get<{ Params: { channel: string } }>('/api/presence/:channel', async (request) => {
  const { channel } = request.params;
  const members = channelMembers[channel];
  return {
    members: Array.from(members?.values() ?? [], ({ role, username }) => ({ role, username })),
  };
});

server.register(app);
// Many times the longest message a page sends, which is the offer of a call.
server.register(ws, { options: { maxPayload: 256 * 1024 } });

const aiMoveInProgress = new Set<string>();

function dealCards(channel: string, socket: WebSocket): void {
  if (channelMembers[channel]?.get(socket)?.role !== 'culprit' || socket.readyState !== socket.OPEN) return;
  socket.send(JSON.stringify({ type: 'cardHand', data: { cardsLeft: callingCards.left(channel) } }));
}

/** Leaves a card at the stop Mr. X has just moved away from. `before` is the game before that move. */
function leaveCard(channel: string, before: Pick<GameState, 'players' | 'moves'>, text: string): void {
  const node = before.players.find((p) => p.role === 'culprit')?.position;
  if (node === undefined) return;
  const round = before.moves.filter((move) => move.role === 'culprit').length;
  if (!callingCards.leave(channel, { text, node, round }, Date.now())) return;
  persistCards(channel);
  for (const client of channels[channel] ?? []) dealCards(channel, client);
}

function announceCards(channel: string, role: RoleType, node: number): void {
  if (role === 'culprit') return;
  const found = callingCards.pickUp(channel, node, role);
  if (found.length === 0) return;
  persistCards(channel);
  for (const foundCard of found) {
    broadcast(channel, { type: 'cardFound', data: { foundCard } });
  }
}

function squadRole(channel: string, socket: WebSocket): RoleType | null {
  const role = channelMembers[channel]?.get(socket)?.role;
  return role?.startsWith('detective') ? role : null;
}

function sendPins(channel: string, socket: WebSocket, pinnedBy?: RoleType): void {
  if (!squadRole(channel, socket) || socket.readyState !== socket.OPEN) return;
  socket.send(JSON.stringify({ type: 'squadPins', data: { pins: squadPins.pins(channel), pinnedBy } }));
}

function sharePins(channel: string, pinnedBy?: RoleType): void {
  for (const client of channels[channel] ?? []) sendPins(channel, client, pinnedBy);
}

/** Once Mr. X has moved on, every guess is out of date. */
function retirePins(channel: string, mover: RoleType): void {
  if (mover === 'culprit' && squadPins.clear(channel)) {
    persistPins(channel);
    sharePins(channel);
  }
}

function pinForAI(channel: string, game: GameState, role: RoleType): void {
  const node = aiPin(game, role, squadPins.pins(channel));
  if (node !== null && squadPins.place(channel, role, node, Date.now())) {
    persistPins(channel);
    sharePins(channel, role);
  }
}

function aiTaunt(game: GameState): string | null {
  const hasMoved = game.moves.some((move) => move.role === 'culprit');
  if (!hasMoved || Math.random() >= AI_TAUNT_CHANCE) return null;
  const lines = tauntsFor(game.theme);
  return lines[Math.floor(Math.random() * lines.length)];
}

/** What happens next according to the move log. The stored currentTurn can lag behind it
 *  when the server stops between saving a move and advancing the turn. */
const whatNext = (game: GameState, passed?: RoleType) => nextStep(game, rulesFor(game.channel), passed);
const turnOf = (game: GameState): RoleType | null => whatNext(game).turn ?? null;

const REASONS: Record<Ending, string> = {
  caught: 'Culprit caught!',
  cornered: 'Mr. X is cornered',
  escaped: 'Mr. X escaped',
  stranded: 'No detective can move',
};

async function readGame(channel: string): Promise<StoredGame> {
  const game = await hasActiveGame(channel);
  if (!game) throw new Error('There is no such game');
  return game;
}

/** Ends the game, or hands the turn on. */
async function playOn(channel: string, game: StoredGame, passed?: RoleType): Promise<void> {
  const next = whatNext(game, passed);
  if (next.ending) {
    // Nobody stands on a cornered Mr. X, so a page can't work out for itself who made the arrest.
    const winner = next.ending === 'caught' ? 'detectives' : next.winner;
    broadcast(channel, { type: 'endGame', data: { winner, reason: REASONS[next.ending] } });
    await updateGame(game.id, { status: 'finished' });
    return;
  }
  awaitPlayer(channel, game, next.turn);
  if (next.turn !== game.currentTurn) await updateGame(game.id, { currentTurn: next.turn });
  await handleAIMove(next.turn, channel, game);
}

const RETRY_AFTER_MS = 500;
const RETRY_WITHIN_MS = 60_000;
const retrying = new Set<string>();
const failedInARow = new Map<string, number>();

/** Whoever was at work on the turn has given up, and nobody else would take it on. */
function tryAgain(channel: string, error: unknown): void {
  server.log.error({ err: error, channel }, 'the table tries again');
  if (retrying.has(channel)) return;
  retrying.add(channel);
  const failed = failedInARow.get(channel) ?? 0;
  failedInARow.set(channel, failed + 1);
  const resume = async () => {
    retrying.delete(channel);
    if (!channels[channel]?.size) return;
    const game = await readGame(channel);
    if (game.status !== 'active') return;
    const members = [...(channelMembers[channel]?.values() ?? [])];
    const seats = members.map(({ role, username }) => claimSeat(game.id, role, username));
    await Promise.all([...seats, freeNames(channel, game)]);
    broadcastPresence(channel);
    // A page may show a move that was never stored, or not have heard of one that was.
    await shareGame(channel);
    for (const client of channels[channel] ?? []) dealCards(channel, client);
    await playOn(channel, game);
  };
  const attempt = async () => {
    await resume().catch((failure) => tryAgain(channel, failure));
    if (!retrying.has(channel)) failedInARow.delete(channel);
  };
  globalThis.setTimeout(attempt, Math.min(RETRY_AFTER_MS * 2 ** failed, RETRY_WITHIN_MS));
}

/** How long a turn waits when nobody sits in its seat. Then the AI covers, or starts afresh if it was meant to play. */
const COVER_AFTER_MS = 20_000;
const coverTimers = new Map<string, { role: RoleType; moves: number; timer: NodeJS.Timeout }>();

function isSeated(channel: string, role: string): boolean {
  return [...(channelMembers[channel]?.values() ?? [])].some((member) => member.role === role);
}

function stopWaiting(channel: string): void {
  clearTimeout(coverTimers.get(channel)?.timer);
  coverTimers.delete(channel);
}

/** Who sits where, and under which name, is what the table says. It may not have been stored yet. */
function shareState(channel: string, game: GameState, only?: WebSocket): void {
  const members = [...(channelMembers[channel]?.values() ?? [])];
  const names = new Map(members.flatMap(({ role, username }) => (username ? [[role, username]] : [])));
  const players = game.players.map((player) => ({
    ...player,
    isAI: player.isAI && !isSeated(channel, player.role),
    username: names.get(player.role) ?? player.username,
  }));
  const news: Message = { type: 'updateGameState', data: { gameState: { ...game, players } } };
  if (!only) broadcast(channel, news);
  else if (only.readyState === only.OPEN) only.send(JSON.stringify(news));
}

async function shareGame(channel: string, only?: WebSocket, retries = 3): Promise<void> {
  const revision = gameRevisions.get(channel);
  const game = await readGame(channel);
  // The pages have heard something newer in the meantime, and this would undo it.
  if (retries > 0 && revision !== gameRevisions.get(channel)) return shareGame(channel, only, retries - 1);
  const { double } = game.moves[game.moves.length - 1] ?? {};
  shareState(channel, { ...game, currentTurn: turnOf(game) ?? game.currentTurn, isDoubleMove: !!double }, only);
}

const claimSeat = (id: number, role: RoleType, username?: string): Promise<boolean> =>
  setSeat(id, role, username ? { isAI: false, username } : { isAI: false });

/** Somebody who sits down while this is being stored may have claimed the seat first. */
async function leaveToAI(channel: string, id: number, role: RoleType): Promise<void> {
  await setSeat(id, role, { isAI: true });
  if (isSeated(channel, role)) await setSeat(id, role, { isAI: false });
}

/** Hands an absent player's seat to the AI, so one closed tab can't stop everyone's game. */
async function coverSeat(channel: string, role: RoleType): Promise<void> {
  if (!channels[channel]?.size || isSeated(channel, role)) return;
  const game = await readGame(channel);
  if (game.status !== 'active' || turnOf(game) !== role || isSeated(channel, role)) return;
  await leaveToAI(channel, game.id, role);
  await shareGame(channel);
  await playOn(channel, game);
}

function awaitPlayer(channel: string, game: GameState, role: RoleType): void {
  const waiting = coverTimers.get(channel);
  // `game` can be a turn old, and the wait for the next player may have begun.
  if (waiting && game.moves.length < waiting.moves) return;
  // Before the first move the friends are still gathering, and `fillSeats` starts the game.
  if (game.status !== 'active' || game.moves.length === 0 || isSeated(channel, role)) {
    stopWaiting(channel);
    return;
  }
  if (waiting?.role === role) return;
  stopWaiting(channel);
  const cover = () => {
    coverTimers.delete(channel);
    coverSeat(channel, role).catch((error) => tryAgain(channel, error));
  };
  const timer = globalThis.setTimeout(cover, COVER_AFTER_MS);
  coverTimers.set(channel, { role, moves: game.moves.length, timer });
}

/** Whoever changes seats takes their name along. With it on two seats, the table would call neither by it. */
async function freeNames(channel: string, { id, players }: StoredGame): Promise<boolean> {
  const people = new Set([...(channelMembers[channel]?.values() ?? [])].map((member) => member.username));
  const left = players.filter(({ role, username }) => username && people.has(username) && !isSeated(channel, role));
  if (left.length === 0) return false;
  await Promise.all(left.map(({ role, username }) => setSeat(id, role, { username: aiUsername(role) }, username)));
  return true;
}

/** Someone who sits down plays the seat themselves and under their own name, whoever was keeping it warm. */
async function takeSeat(channel: string, socket: WebSocket, game: StoredGame, role: RoleType, username?: string) {
  const news = await Promise.all([claimSeat(game.id, role, username), freeNames(channel, game)]);
  // What happened while they were sitting down has reached everybody but them.
  await shareGame(channel, news.some(Boolean) ? undefined : socket);
}

const lastStored = new Map<string, Promise<unknown>>();

/** A table's moves are stored one after the other, so that each is checked against the board it changes. */
async function inOrder<T>(channel: string, store: () => Promise<T>): Promise<T> {
  const storing = (lastStored.get(channel) ?? Promise.resolve()).then(store);
  const settled = storing.catch(() => undefined);
  lastStored.set(channel, settled);
  await settled;
  if (lastStored.get(channel) === settled) lastStored.delete(channel);
  return storing;
}

async function addToBoard(
  channel: string,
  game: StoredGame,
  move: Move & { role: RoleType },
  { taunt, aiDecision }: { taunt?: string | null; aiDecision?: AiDecisionComparison | null }
): Promise<StoredGame> {
  const { role, type, position, secret, double } = move;
  await addMove(game.id, role, type, position, secret, double);
  if (taunt) leaveCard(channel, game, taunt);

  const board = await readGame(channel);
  const next = whatNext(board);
  broadcast(channel, {
    type: 'makeMove',
    data: {
      ...move,
      after: game.moves.length,
      // The first half of a double leaves the turn as it is. Told so, older pages would offer a third move.
      ...(!(double && next.turn === 'culprit') && { currentTurn: next.turn ?? 'culprit' }),
      ...(aiDecision && { aiDecision }),
    },
  });

  if (next.ending !== 'caught') {
    announceCards(channel, role, position);
    retirePins(channel, role);
  }
  return board;
}

/** By the rules nobody moves more than once a round, and both halves of a double count as rounds. */
const isLogFull = ({ channel, moves }: GameState): boolean =>
  moves.length >= rulesFor(channel).rounds * initialPlayers.length;

/** Null when a player's move came too late, or was made on another board than the table's. */
async function takeMove(channel: string, socket: WebSocket, data: Message['data']): Promise<StoredGame | null> {
  const move = readMove(data);
  if (!move) return null;
  const game = await readGame(channel);
  if (game.status !== 'active' || isLogFull(game) || !channels[channel]?.has(socket)) return null;
  const last = game.moves.at(-1);
  // The number alone can't tell: another move may have taken the place of the first half of this double.
  const again = last?.role === move.role && !last.double;
  const stop = game.players.find((player) => player.role === move.role)?.position;
  const elsewhere = data.start !== undefined && data.start !== stop;
  if (data.after !== undefined && (again || elsewhere || data.after !== game.moves.length)) {
    await shareGame(channel, socket);
    dealCards(channel, socket);
    return null;
  }
  const isMrX = move.role === 'culprit' && channelMembers[channel]?.get(socket)?.role === 'culprit';
  return addToBoard(channel, game, move, { taunt: isMrX ? data.taunt : undefined });
}

/** Anyone at the table may name themselves, or a detective nobody sits at. */
async function nameSeat(channel: string, socket: WebSocket, role: unknown, typed: unknown): Promise<void> {
  const name = cleanName(typed);
  const members = channelMembers[channel];
  const me = members?.get(socket);
  if (!me) return;
  const mine = me.role === role;
  if (mine && name) {
    // Before anything is stored, so that `tryAgain` finds the new name if the database refuses this.
    for (const member of members.values()) {
      if (member.role === role && member.surface !== 'fpv-companion') member.username = name;
    }
  }

  const game = await readGame(channel);
  const seat = game.players.find((player) => player.role === role);
  if (!members.has(socket) || !seat) return;
  const nobodys = isNobodys(seat) && !isSeated(channel, seat.role);
  if (mine ? !name : seat.role === 'culprit' || !nobodys) {
    // The page has already shown the name it asked for.
    const username = (mine && me.username) || seat.username || aiUsername(seat.role);
    socket.send(JSON.stringify({ type: 'nameSeat', data: { role: seat.role, username } }));
    return;
  }

  const username = mine ? name : aiUsername(seat.role, name);
  await setSeat(game.id, seat.role, { username });
  const satDownMeanwhile = !mine && isSeated(channel, seat.role);
  if (satDownMeanwhile) return;
  broadcast(channel, { type: 'nameSeat', data: { role: seat.role, username } });
  if (mine) broadcastPresence(channel);
}

/** Starts the clock when the player who has just left is the one everybody is waiting for. */
async function noticeAbsence(channel: string): Promise<void> {
  const game = await readGame(channel);
  const turn = turnOf(game);
  if (turn) awaitPlayer(channel, game, turn);
  if (await freeNames(channel, game)) await shareGame(channel);
}

async function fillSeats(channel: string): Promise<void> {
  const game = await readGame(channel);
  if (game.status !== 'active' || game.moves.length > 0) return;
  const empty = game.players.filter(({ role, isAI }) => !isAI && !isSeated(channel, role));
  await Promise.all(empty.map(({ role }) => leaveToAI(channel, game.id, role)));
  await shareGame(channel);
  await playOn(channel, game);
}

/** Null when the turn has become somebody else's while the AI was thinking. */
async function takeAITurn(
  channel: string,
  role: RoleType,
  after: number,
  decision: { move: Move; comparison: AiDecisionComparison | null } | null
): Promise<{ game: StoredGame; passed?: RoleType } | null> {
  const game = await readGame(channel);
  // The move in between may have found this seat still thinking, and left the turn to it.
  if (game.moves.length !== after) return game.status === 'active' && turnOf(game) ? { game } : null;
  if (!channels[channel]?.size) return null;
  // A friend sat down while the AI was thinking, so the turn is theirs.
  const stillTheAis = game.players.find((p) => p.role === role)?.isAI;
  if (!stillTheAis || isSeated(channel, role)) return null;

  if (!decision) {
    server.log.warn({ role, channel }, 'ai-move-skipped: no legal move');
    const next = whatNext(game, role);
    if (next.turn) {
      await updateGame(game.id, { currentTurn: next.turn });
      shareState(channel, await readGame(channel));
    }
    return { game, passed: role };
  }

  const { move, comparison } = decision;
  if (comparison) server.log.info({ aiDecision: comparison }, 'ai-decision');
  if (move.position === undefined) return null;
  const taunt = role === 'culprit' ? aiTaunt(game) : null;
  const aiDecision = ENV.AI_DEBUG_BROADCAST ? comparison : null;
  const board = await addToBoard(channel, game, { ...move, role }, { taunt, aiDecision });
  if (whatNext(board).ending !== 'caught') pinForAI(channel, board, role);
  return { game: board };
}

async function handleAIMove(currentTurn: RoleType, currentChannel: string, { moves }: GameState) {
  const lockKey = `${currentChannel}:${currentTurn}`;
  if (aiMoveInProgress.has(lockKey)) return;
  aiMoveInProgress.add(lockKey);

  try {
    const game = await readGame(currentChannel);
    const deserted = !channels[currentChannel]?.size;
    // A move made since `moves` hands the turn on itself. Passing isn't a move, so the turn alone can't tell.
    const outdated = game.moves.length !== moves.length && turnOf(game) !== currentTurn;
    if (game.status !== 'active' || deserted || outdated) {
      aiMoveInProgress.delete(lockKey);
      return;
    }
    const nextPlayer = game.players.find((p) => p.role === currentTurn);
    if (nextPlayer?.isAI) {
      const isCulprit = nextPlayer.role === 'culprit';

      // The deliberate "AI thinking" beat runs concurrently with the decision so a
      // remote Jev call costs no extra wall-clock in the common case.
      const [decision] = await Promise.all([
        isCulprit
          ? aiService.calculateMove(game, nextPlayer as Player).then((move) => ({
              move,
              comparison: null,
            }))
          : aiService.calculateDetectiveDecision(game, nextPlayer as Player),
        setTimeout(2000),
      ]);

      const { length } = game.moves;
      const turn = await inOrder(currentChannel, () => takeAITurn(currentChannel, currentTurn, length, decision));
      aiMoveInProgress.delete(lockKey);
      if (turn) await playOn(currentChannel, turn.game, turn.passed);
    } else {
      aiMoveInProgress.delete(lockKey);
    }
  } catch (error) {
    aiMoveInProgress.delete(lockKey);
    tryAgain(currentChannel, error);
  }
}

const PULSE_MS = 15_000;

/**
 * A phone that loses its signal never says goodbye, and would hold its seat for good.
 * Asked with a message because Render's proxy doesn't pass WebSocket pings on.
 */
function keepPulse(connection: Pick<WebSocketConnection, 'send' | 'terminate'>) {
  let missed = 0;
  // Pages opened before this message existed never answer, and must stay connected.
  let answers = false;
  const ask = () => {
    if (answers && missed >= 2) {
      connection.terminate();
      return;
    }
    missed += 1;
    connection.send(JSON.stringify({ type: 'stillThere', data: {} }));
  };
  ask();
  const timer = setInterval(ask, PULSE_MS);
  return {
    answered: () => {
      answers = true;
      missed = 0;
    },
    stop: () => clearInterval(timer),
  };
}

server.register(async (fastify) => {
  fastify.get('/*', { websocket: true, exposeHeadRoute: false }, (connection /* WebSocket */) => {
    let currentChannel: string | null = null;
    const pulse = keepPulse(connection);
    let currentClientId: string | null = null;
    let resumeInProgress = false;
    let pendingResume: { token: string; phoneClientId: string } | undefined;
    let sittingDown: Promise<StoredGame | null> | null = null;
    const pairCodes: string[] = [];
    const socket = connection as unknown as WebSocket;

    function hostFor(channel: string, role: string, clientId: string): WebSocket | null {
      const hostSocket = findByClientId(channel, clientId);
      if (!hostSocket || hostSocket === socket || hostSocket.readyState !== hostSocket.OPEN) return null;
      const member = channelMembers[channel]?.get(hostSocket);
      return member?.role === role && member.surface !== 'fpv-companion' ? hostSocket : null;
    }

    function joinPhone(channel: string, role: RoleType, clientId: string, deviceType?: CompanionDevice): void {
      currentChannel = channel;
      currentClientId = clientId;
      channels[channel] ??= new Set();
      channels[channel].add(socket);
      channelMembers[channel] ??= new Map();
      channelMembers[channel].set(socket, { clientId, role, username: '', deviceType });
    }

    function pairPhone(channel: string, hostSocket: WebSocket, resume?: CompanionResumeCredential): void {
      const hostMember = channelMembers[channel]?.get(hostSocket);
      const phoneMember = channelMembers[channel]?.get(socket);
      if (!hostMember?.clientId || !phoneMember?.clientId) return;

      hostMember.surface = 'map-primary';
      hostMember.peerClientId = phoneMember.clientId;
      phoneMember.surface = 'fpv-companion';
      phoneMember.peerClientId = hostMember.clientId;
      connection.send(
        JSON.stringify({
          type: 'paired',
          data: {
            surface: phoneMember.surface,
            peerClientId: hostMember.clientId,
            peerSurface: hostMember.surface,
            role: phoneMember.role,
            resume,
          },
        })
      );
      hostSocket.send(
        JSON.stringify({
          type: 'paired',
          data: {
            surface: hostMember.surface,
            peerClientId: phoneMember.clientId,
            peerSurface: phoneMember.surface,
          },
        })
      );
      dealCards(channel, socket);
      sendPins(channel, socket);
      broadcastPresence(channel);
    }

    function pairError(reason: string): void {
      connection.send(JSON.stringify({ type: 'pairError', data: { reason } }));
    }

    const handleMessage = async (message: Buffer) => {
      // A page speaks as soon as it is connected, but can't be heard before it has its seat.
      while (sittingDown) await sittingDown;
      // Its goodbye has already been dealt with, so a seat it took now would never be given up.
      if (connection.readyState !== connection.OPEN) return;
      const parsedMessage = readMessage(message.toString());
      if (!parsedMessage) {
        server.log.warn({ channel: currentChannel }, 'ws: ignoring malformed message');
        return;
      }
      if (parsedMessage.type === 'stillHere') {
        pulse.answered();
        return;
      }
      if (resumeInProgress || (pendingResume && parsedMessage.type !== 'pairReady')) return;
      switch (parsedMessage.type) {
        case 'joinGame': {
          const { channel } = parsedMessage;
          const { role, rounds, clientId, deviceType } = parsedMessage.data;
          // A connection is only ever seen to leave the last table it joined.
          if (!channel || (currentChannel && currentChannel !== channel)) break;
          if (!role) {
            connection.send(JSON.stringify({ type: 'error', data: 'Nobody joins without a seat' }));
            break;
          }
          if (!knowsTheRules(channel, rounds)) {
            connection.send(JSON.stringify({ type: 'error', data: 'This page is older than the game. Reload it.' }));
            break;
          }

          sittingDown = hasActiveGame(channel).finally(() => {
            sittingDown = null;
          });
          const game = await sittingDown;
          if (connection.readyState !== connection.OPEN) break;
          if (!channels[channel]) {
            if (game?.status === 'active') {
              channels[channel] = new Set();
            } else {
              connection.send(
                JSON.stringify({
                  type: 'error',
                  data: 'Game not found',
                })
              );
              return;
            }
          }
          currentChannel = channel;
          channels[currentChannel].add(connection as unknown as WebSocket);

          // Track presence: which role this connection has claimed
          if (!channelMembers[currentChannel]) {
            channelMembers[currentChannel] = new Map();
          }
          const username = cleanName(parsedMessage.data.username);
          currentClientId = clientId ?? currentClientId;
          channelMembers[currentChannel].set(socket, { role, username, clientId, deviceType });

          dealCards(currentChannel, socket);
          sendPins(currentChannel, socket);

          broadcast(currentChannel, { type: 'joinGame', data: { username, role } });
          broadcastPresence(currentChannel);

          if (game?.status === 'active') {
            try {
              await takeSeat(currentChannel, socket, game, role, username);
              // Also resumes a turn that stalled mid-game (e.g. a server restart), or when the table emptied during the look-up.
              const board = await readGame(currentChannel);
              if (board.status === 'active') await playOn(currentChannel, board);
            } catch (error) {
              tryAgain(currentChannel, error);
              connection.send(
                JSON.stringify({
                  type: 'error',
                  data: 'AI move calculation failed',
                })
              );
            }
          } else if (game) {
            // What the page looked up itself may be from before the last move.
            shareState(currentChannel, game, socket);
          }
          break;
        }

        // Older pages announce an escape themselves. Obeying would close the channel before the last move
        // had been passed on.
        case 'endGame':
        case 'updateGameState':
          break;

        // Companion pairing (#1): the host (map-primary) requests a code for its role.
        case 'pairRequest': {
          if (!currentChannel) break;
          const me = channelMembers[currentChannel]?.get(connection as unknown as WebSocket);
          const hostClientId = parsedMessage.data.clientId;
          if (!me?.role || me.surface === 'fpv-companion' || !hostClientId) break;
          const holder = findByClientId(currentChannel, hostClientId);
          if (holder && holder !== socket) break;
          me.clientId = hostClientId;
          currentClientId = hostClientId;
          const { code, expiresAt } = pairing.issue({
            channel: currentChannel,
            role: me.role,
            hostClientId,
            now: Date.now(),
          });
          // Not only the latest: the dialog asks until it has a code, and shows the first one it hears.
          pairCodes.push(code);
          for (const old of pairCodes.splice(0, pairCodes.length - 10)) pairing.revoke(old);
          connection.send(JSON.stringify({ type: 'pairCode', data: { code, expiresAt } }));
          break;
        }

        // The companion (phone) redeems the code and joins the host's role as fpv-companion.
        case 'pairRedeem': {
          const { code, clientId: phoneClientId, deviceType } = parsedMessage.data;
          if (currentChannel || typeof code !== 'string' || typeof phoneClientId !== 'string' || !phoneClientId) break;
          const result = pairing.redeem({ code, now: Date.now() });
          if (!result.ok) {
            pairError(result.reason);
            break;
          }
          const { channel, hostClientId } = result;
          const role = result.role as RoleType;
          const hostSocket = hostFor(channel, role, hostClientId);
          if (!hostSocket || phoneClientId === hostClientId || findByClientId(channel, phoneClientId)) {
            pairError('host-unavailable');
            break;
          }
          unlinkPhone(channel, hostSocket);
          const resume = companionResumes.issue({ channel, role, hostClientId, phoneClientId }, Date.now());
          persistResumes(channel);
          joinPhone(channel, role, phoneClientId, deviceType);
          pairPhone(channel, hostSocket, resume);
          break;
        }

        case 'pairResume': {
          const { channel } = parsedMessage;
          const { resumeToken: token, clientId: phoneClientId, deviceType } = parsedMessage.data;
          if (currentChannel || !channel || typeof token !== 'string' || typeof phoneClientId !== 'string') break;
          const link = companionResumes.find(token, channel, phoneClientId, Date.now());
          if (!link) {
            pairError('resume-rejected');
            break;
          }

          if (!hostFor(channel, link.role, link.hostClientId)) {
            pairError('host-unavailable');
            break;
          }

          const revision = gameRevisions.get(channel);
          resumeInProgress = true;
          const game = await hasActiveGame(channel);
          resumeInProgress = false;
          if (connection.readyState !== connection.OPEN) break;
          if (companionResumes.find(token, channel, phoneClientId, Date.now()) !== link) {
            pairError('resume-rejected');
            break;
          }
          if (!game || !hostFor(channel, link.role, link.hostClientId)) {
            pairError('host-unavailable');
            break;
          }
          if (revision !== gameRevisions.get(channel)) {
            pairError('resume-retry');
            break;
          }

          // A phone can wake before the previous socket's close reaches the server.
          const previous = findByClientId(channel, phoneClientId);
          if (previous) {
            notifyPairLoss(channel, previous);
            if (previous.readyState === previous.OPEN) {
              previous.send(JSON.stringify({ type: 'pairError', data: { reason: 'superseded' } }));
            }
            removeSocket(channel, previous);
          }

          joinPhone(channel, link.role, phoneClientId, deviceType);
          pendingResume = { token, phoneClientId };
          // The desktop remains the sole mover until the phone applies this snapshot.
          connection.send(
            JSON.stringify({
              type: 'paired',
              data: {
                role: link.role,
                gameState: {
                  ...game,
                  currentTurn: turnOf(game) ?? game.currentTurn,
                  isDoubleMove: !!game.moves[game.moves.length - 1]?.double,
                },
              },
            })
          );
          break;
        }

        case 'pairReady': {
          if (!currentChannel || !pendingResume) break;
          const { token, phoneClientId } = pendingResume;
          const link = companionResumes.find(token, currentChannel, phoneClientId, Date.now());
          const hostSocket = link && hostFor(currentChannel, link.role, link.hostClientId);
          if (!hostSocket) {
            pairError(link ? 'host-unavailable' : 'resume-rejected');
            break;
          }
          pendingResume = undefined;
          pairPhone(currentChannel, hostSocket);
          break;
        }

        // Companion live coordination (#6/#12): forward transient relay + heartbeat to
        // the paired peer socket. These never touch GameState.
        case 'companionRelay':
        case 'companionPing':
        case 'companionPong': {
          if (!currentChannel || !currentClientId) break;
          const peer = findPeerOf(currentChannel, socket);
          if (peer && peer.readyState === peer.OPEN) {
            peer.send(JSON.stringify({ type: parsedMessage.type, data: parsedMessage.data }));
          }
          break;
        }

        // Explicit unpair (#12): clear both surfaces and tell the peer it's solo again.
        case 'pairUnlink': {
          if (!currentChannel || !currentClientId) break;
          companionResumes.revoke(currentChannel, currentClientId);
          persistResumes(currentChannel);
          unlinkPhone(currentChannel, socket);
          broadcastPresence(currentChannel);
          break;
        }

        case 'callState': {
          if (!currentChannel) break;
          const me = channelMembers[currentChannel]?.get(connection as unknown as WebSocket);
          if (!me) break;
          const { inCall, mic, cam } = parsedMessage.data;
          me.inCall = !!inCall;
          me.mic = !!inCall && !!mic;
          me.cam = !!inCall && !!cam;
          broadcastPresence(currentChannel);
          break;
        }

        case 'callSignal': {
          if (!currentChannel || !currentClientId) break;
          const { to, signal } = parsedMessage.data;
          if (!to || !signal) break;
          const target = findByClientId(currentChannel, to);
          if (target && target.readyState === target.OPEN) {
            target.send(JSON.stringify({ type: 'callSignal', data: { from: currentClientId, signal } }));
          }
          break;
        }

        case 'makeMove': {
          const channel = currentChannel;
          if (!channel || !channels[channel]?.has(socket)) break;
          const game = await inOrder(channel, () => takeMove(channel, socket, parsedMessage.data));
          if (game) await playOn(channel, game);
          break;
        }

        case 'pinStop': {
          const role = currentChannel && squadRole(currentChannel, socket);
          if (!currentChannel || !role) break;
          if (squadPins.place(currentChannel, role, parsedMessage.data.position, Date.now())) {
            persistPins(currentChannel);
            sharePins(currentChannel, role);
          }
          break;
        }

        case 'fillSeats':
          if (currentChannel && channelMembers[currentChannel]?.has(socket)) await fillSeats(currentChannel);
          break;

        case 'nameSeat':
          if (currentChannel) {
            await nameSeat(currentChannel, socket, parsedMessage.data.role, parsedMessage.data.username);
          }
          break;

        default:
          console.warn('Unknown message type:', parsedMessage.type);
      }
    };

    // An async listener's rejection is unhandled, and Node exits on unhandled rejections.
    connection.on('message', (message: Buffer) => {
      handleMessage(message).catch((error) => {
        if (currentChannel) {
          tryAgain(currentChannel, error);
          return;
        }
        server.log.error({ err: error }, 'ws: nobody could sit down');
        // A page whose connection is closed comes back by itself.
        connection.close();
      });
    });

    const leaveTable = () => {
      if (currentChannel && channels[currentChannel]) {
        notifyPairLoss(currentChannel, socket);
        channels[currentChannel].delete(socket);
        channelMembers[currentChannel]?.delete(socket);
        if (channels[currentChannel].size === 0) {
          delete channels[currentChannel];
          delete channelMembers[currentChannel];
          gameRevisions.delete(currentChannel);
          stopWaiting(currentChannel);
        } else {
          const channel = currentChannel;
          broadcastPresence(channel);
          noticeAbsence(channel).catch((error) => tryAgain(channel, error));
        }
      }
    };

    // Node also exits on whatever a listener throws.
    connection.on('close', () => {
      pulse.stop();
      try {
        leaveTable();
      } catch (error) {
        server.log.error({ err: error, channel: currentChannel }, 'ws: leaving the table failed');
      }
    });
  });
});

const broadcast = (channel: string, message: Message) => {
  const clients = channels[channel];
  if (clients) {
    if (['makeMove', 'updateGameState', 'nameSeat', 'endGame'].includes(message.type)) {
      gameRevisions.set(channel, (gameRevisions.get(channel) ?? 0) + 1);
    }
    for (const client of clients) {
      if (client.readyState === client.OPEN) {
        client.send(JSON.stringify(message));
      }
    }
  }
};

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    server.log.info({ signal }, 'shutting down');
    try {
      await server.close();
      process.exit(0);
    } catch (error) {
      server.log.error(error);
      process.exit(1);
    }
  });
}

void tableStateStore.hydrate({ callingCards, squadPins, companionResumes });

server.listen({ port, host }, (err, address) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }
  // biome-ignore lint/suspicious/noConsole: startup line read by humans in the dev terminal
  console.log(`Server listening at ${address}`);
});
