import './order-complete.css';
import type { Move, RoleType } from '@yard/shared-utils';
import { CARDS_PER_GAME } from '@yard/shared-utils';
import { useEffect, useMemo, useState } from 'react';
import type { ChaseStory } from '../core/chase-story';
import { playWaxStamp } from '../core/orders-sound';
import type { ThemeName } from '../core/theme-registry';
import { weekOn } from '../core/weekly-calendar';
import { caseworkFor, type Order, ordersDone, ordersFor } from '../core/weekly-orders';
import { sealFor } from '../core/weekly-seals';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useWeeklyStore, weekFile } from '../stores/weekly-store';
import { ShareSeal } from './share-seal';
import { WaxSeal } from './wax-seal';

const STAMP_LANDS_MS = 1750;

export interface OrderNews {
  week: number;
  /** The orders this game carried out, each with its place in the week's count. */
  done: readonly { order: Order; count: number }[];
  total: number;
}

/** Remembers, while a game is on, the two things its end can't tell: the week it began in and which cards were found. */
export function useOrderWatch(): void {
  const channel = useGameStateStore((s) => s.channel);
  const active = useGameStateStore((s) => s.status === 'active');
  useEffect(() => {
    if (!channel || !active) return;
    const { noteGame, noteCardFound } = useWeeklyStore.getState();
    noteGame(channel);
    return useCallingCardStore.subscribe(({ found }, before) => {
      if (found.length > before.found.length) noteCardFound(channel);
    });
  }, [channel, active]);
}

/** A game begun on Sunday night still counts for the letter it was played for. */
function weekOfGame(began: number | undefined): number {
  const now = weekOn(new Date());
  return began === now - 1 ? began : now;
}

interface FinishedGame {
  channel: string;
  story: ChaseStory | null;
  moves: readonly Move[];
  role: RoleType | null;
  theme: ThemeName;
  /** The career already holds this game, so its ending is being looked at again. */
  seenBefore: boolean;
}

/** Files what the finished game did for the week's orders. Null when it did nothing. */
export function useOrderNews({ channel, story, moves, role, theme, seenBefore }: FinishedGame): OrderNews | null {
  const [{ week, before, cards }] = useState(() => {
    const desk = useWeeklyStore.getState();
    const note = desk.games.find((game) => game.channel === channel);
    const week = weekOfGame(note?.week);
    const played = CARDS_PER_GAME - (useCallingCardStore.getState().left ?? CARDS_PER_GAME);
    return { week, before: weekFile(desk, week).done, cards: { played, found: note?.cardsFound ?? 0 } };
  });
  const credited = useMemo(() => {
    if (!story || !role) return [];
    return ordersDone(week, caseworkFor(story, moves, role, theme, cards)).filter(({ id }) =>
      before[id] === undefined ? !seenBefore : before[id] === channel
    );
  }, [story, role, week, moves, theme, cards, before, seenBefore, channel]);
  useEffect(() => {
    const ids = credited.map(({ id }) => id);
    useWeeklyStore.getState().carryOut(week, channel, ids);
  }, [week, channel, credited]);
  return useMemo(() => {
    if (credited.length === 0) return null;
    const orders = ordersFor(week);
    const others = orders.filter(
      ({ id }) => before[id] !== undefined && !credited.some((order) => order.id === id)
    ).length;
    return {
      week,
      done: credited.map((order, i) => ({ order, count: others + i + 1 })),
      total: orders.length,
    };
  }, [credited, week, before]);
}

export function OrderComplete({ news }: { news: OrderNews }) {
  const { week, done, total } = news;
  const last = done.at(-1)?.count === total;
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return playWaxStamp(STAMP_LANDS_MS, last);
  }, [last]);
  return (
    <>
      <span className="order-pressed" aria-hidden="true">
        <WaxSeal week={week} />
        <span>{last ? 'All orders done' : 'Order done'}</span>
      </span>
      <section className="order-news" aria-label="Sealed orders">
        <ul>
          {done.map(({ order, count }) => (
            <li key={order.id}>
              <WaxSeal week={week} />
              <span>
                <strong>
                  {order.name}
                  <em>
                    {count} of {total} orders done
                  </em>
                </strong>
                <span>{order.praise}</span>
              </span>
            </li>
          ))}
        </ul>
        {last && (
          <div className="order-week">
            <p>You’ve earned {sealFor(week).name}. It’s in your file.</p>
            <ShareSeal week={week} className="order-share" />
          </div>
        )}
      </section>
    </>
  );
}
