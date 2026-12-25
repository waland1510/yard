import { type CompanionDevice, GAME_GRAPH, type Message, type MoveType, Role } from '@yard/shared-utils';

const ROLES = new Set<unknown>(Object.values(Role));
const RIDES = new Set<unknown>(['taxi', 'bus', 'underground', 'river'] satisfies MoveType[]);
const DEVICES = new Set<unknown>(['desktop', 'phone'] satisfies CompanionDevice[]);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isText = (value: unknown): value is string => typeof value === 'string';

/** What the server remembers about a page and tells the others at its table. */
const ABOUT_A_PAGE = {
  role: (value) => ROLES.has(value),
  currentRole: (value) => ROLES.has(value),
  username: isText,
  clientId: (value) => isText(value) && value.length <= 100,
  deviceType: (value) => DEVICES.has(value),
} satisfies Partial<Record<keyof Message['data'], (value: unknown) => boolean>>;

/** What no page would say about itself counts as left out. */
export function readMessage(raw: string): Message | null {
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(message) || !isText(message.type)) return null;
  const data = isRecord(message.data) ? message.data : {};
  for (const [field, makesSense] of Object.entries(ABOUT_A_PAGE)) {
    if (!makesSense(data[field])) delete data[field];
  }
  return { ...message, channel: isText(message.channel) ? message.channel : undefined, data } as Message;
}

/** Whether the move is allowed is for the pages to know. */
export function readMove({ role, type, position, secret, double }: Message['data']) {
  if (!role || !type || !RIDES.has(type) || position === undefined || !GAME_GRAPH.has(position)) return null;
  return { role, type, position, secret: secret === true, double: double === true };
}
