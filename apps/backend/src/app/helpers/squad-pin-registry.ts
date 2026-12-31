import { GAME_GRAPH, placePin, type RoleType, type SquadPin } from '@yard/shared-utils';

const GAME_LIFETIME_MS = 24 * 60 * 60_000;

export interface SquadPinBoard {
  pins: SquadPin[];
  touchedAt: number;
}

export class SquadPinRegistry {
  private readonly boards = new Map<string, SquadPinBoard>();

  pins(channel: string): readonly SquadPin[] {
    return this.boards.get(channel)?.pins ?? [];
  }

  snapshot(channel: string): SquadPinBoard | undefined {
    const board = this.boards.get(channel);
    if (!board || board.pins.length === 0) return undefined;
    return {
      pins: board.pins.map((pin) => ({ ...pin })),
      touchedAt: board.touchedAt,
    };
  }

  restore(channel: string, board: SquadPinBoard): void {
    if (board.pins.length === 0) {
      this.boards.delete(channel);
      return;
    }
    this.boards.set(channel, {
      pins: board.pins.map((pin) => ({ ...pin })),
      touchedAt: board.touchedAt,
    });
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
