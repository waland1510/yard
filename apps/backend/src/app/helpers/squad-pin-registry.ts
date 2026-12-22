import { GAME_GRAPH, placePin, type RoleType, type SquadPin } from '@yard/shared-utils';

const GAME_LIFETIME_MS = 24 * 60 * 60_000;

export class SquadPinRegistry {
  private readonly boards = new Map<string, { pins: SquadPin[]; touchedAt: number }>();

  pins(channel: string): readonly SquadPin[] {
    return this.boards.get(channel)?.pins ?? [];
  }

  /** `node` comes straight from a client; leaving it out takes the pin down. */
  place(channel: string, role: RoleType, node: unknown, now: number): boolean {
    const stop = node ?? null;
    if (stop !== null && (typeof stop !== 'number' || !GAME_GRAPH.has(stop))) return false;
    for (const [key, { touchedAt }] of this.boards) {
      if (now - touchedAt > GAME_LIFETIME_MS) this.boards.delete(key);
    }
    this.boards.set(channel, { pins: placePin(this.pins(channel), role, stop), touchedAt: now });
    return true;
  }

  /** False when there was nothing to take down. */
  clear(channel: string): boolean {
    const had = this.pins(channel).length > 0;
    this.boards.delete(channel);
    return had;
  }
}
