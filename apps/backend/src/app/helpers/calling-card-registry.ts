import { CARDS_PER_GAME, cleanTaunt, type FoundCard, type RoleType } from '@yard/shared-utils';

const GAME_LIFETIME_MS = 24 * 60 * 60_000;

type HiddenCard = Omit<FoundCard, 'finder'>;

export interface CallingCardDeck {
  left: number;
  hidden: HiddenCard[];
  touchedAt: number;
}

/** Keeps Mr. X's cards on the server until a detective reaches them, because every client
 *  receives everything that is broadcast. */
export class CallingCardRegistry {
  private readonly decks = new Map<string, CallingCardDeck>();

  left(channel: string): number {
    return this.decks.get(channel)?.left ?? CARDS_PER_GAME;
  }

  snapshot(channel: string): CallingCardDeck | undefined {
    const deck = this.decks.get(channel);
    if (!deck) return undefined;
    return {
      left: deck.left,
      touchedAt: deck.touchedAt,
      hidden: deck.hidden.map((card) => ({ ...card })),
    };
  }

  restore(channel: string, deck: CallingCardDeck): void {
    this.decks.set(channel, {
      left: deck.left,
      touchedAt: deck.touchedAt,
      hidden: deck.hidden.map((card) => ({ ...card })),
    });
  }

  leave(channel: string, card: { text: unknown; node: number; round: number }, now: number): boolean {
    const text = cleanTaunt(card.text);
    if (!text || this.left(channel) === 0) return false;
    for (const [key, { touchedAt }] of this.decks) {
      if (now - touchedAt > GAME_LIFETIME_MS) this.decks.delete(key);
    }
    const deck = this.decks.get(channel) ?? { left: CARDS_PER_GAME, hidden: [], touchedAt: now };
    deck.left -= 1;
    deck.touchedAt = now;
    deck.hidden.push({ text, node: card.node, round: card.round });
    this.decks.set(channel, deck);
    return true;
  }

  pickUp(channel: string, node: number, finder: RoleType): FoundCard[] {
    const deck = this.decks.get(channel);
    if (!deck) return [];
    const found = deck.hidden.filter((card) => card.node === node);
    deck.hidden = deck.hidden.filter((card) => card.node !== node);
    return found.map((card) => ({ ...card, finder }));
  }
}
