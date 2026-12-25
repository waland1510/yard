import type { Player, RoleType } from './shared-utils';

export const NAME_MAX_LENGTH = 32;

const AI_MARK = 'AI_';

/** Tidying takes many times the memory of the text, and anybody can send the server a huge one. */
const RAW_MAX_LENGTH = 1000;

/**
 * Joiners and tags stay, because emoji are built with them. What goes includes the noncharacters, which
 * no SVG may contain, and the stand-in for a pasted picture.
 */
const UNPRINTABLE =
  /(?!\s|\u200c|\u200d|[\u{e0020}-\u{e007f}])[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Noncharacter_Code_Point}\ufffc]/gu;
/** Characters that are drawn as nothing. The braille blank counts as a symbol, so it is listed by hand. */
const VISIBLE = /[^\p{M}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/u;

/**
 * A name as everyone will see it, or '' when there is nothing to see. The page and the server have to
 * agree to the letter, or each would keep correcting the other.
 */
export function cleanName(value: unknown): string {
  if (typeof value !== 'string') return '';
  const line = value.slice(0, RAW_MAX_LENGTH).replace(UNPRINTABLE, '').replace(/\s+/g, ' ').normalize('NFC').trim();
  const name = [...line.replace(/^(?:AI_\s*)+/, '')].slice(0, NAME_MAX_LENGTH).join('').trim();
  return VISIBLE.test(name) ? name : '';
}

/** A seat nobody sits at is called `AI_Biscuit`, or `AI_detective2` until somebody gives it a nickname. */
export const isAIName = (username: string | null | undefined): boolean => !!username?.startsWith(AI_MARK);

export const aiUsername = (role: RoleType, nickname?: unknown): string => `${AI_MARK}${cleanName(nickname) || role}`;

export function nicknameOf(role: RoleType, username: string | null | undefined): string | null {
  const nickname = isAIName(username) ? cleanName(username) : '';
  return nickname && nickname !== role ? nickname : null;
}

/** Whether the AI has this seat, or will have it unless somebody sits down first. */
export const isNobodys = ({ isAI, username }: Pick<Player, 'isAI' | 'username'>): boolean =>
  !!isAI || !username || isAIName(username);

/** For a username that may belong to a person or to an AI seat. */
export const cleanUsername = (value: string): string =>
  isAIName(value) ? `${AI_MARK}${cleanName(value)}` : cleanName(value);
