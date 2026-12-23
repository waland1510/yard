import './sealed-orders.css';
import type { GameLength, RoleType } from '@yard/shared-utils';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { playLetterUnfold, playSealBreak } from '../core/orders-sound';
import type { ThemeName } from '../core/theme-registry';
import { weekDates } from '../core/weekly-calendar';
import { addressedTo, openingFor, postscriptFor, signOffFor } from '../core/weekly-letter';
import { type Order, type OrderSide, ordersFor } from '../core/weekly-orders';
import { sealFor } from '../core/weekly-seals';
import { ShareSeal } from '../hud/share-seal';
import { WaxSeal } from '../hud/wax-seal';
import { ordersCarriedOut, useWeeklyStore, weekFile } from '../stores/weekly-store';
import { CHIEF } from '../training/chief-lines';
import { ChiefPortrait } from '../training/chief-portrait';
import { isNewcomer } from '../training/first-case-record';
import { Envelope } from './envelope';
import { useThisWeek } from './use-this-week';

const LETTER_OUT_MS = 1580;

type OnPlay = (role: RoleType, world?: ThemeName, length?: GameLength) => void;

const ROLE_FOR: Record<OrderSide, () => RoleType> = {
  fugitive: () => 'culprit',
  detective: () => 'detective1',
  either: () => (Math.random() < 0.5 ? 'culprit' : 'detective1'),
};

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An envelope beside the title. A newcomer has a first case to take before anyone writes to them. */
export function SealedOrders({ onPlay }: { onPlay: OnPlay }) {
  const [newcomer] = useState(isNewcomer);
  const { week, days } = useThisWeek();
  const { opened, done } = useWeeklyStore((s) => weekFile(s, week));
  const [reading, setReading] = useState(false);
  if (newcomer) return null;

  const orders = ordersFor(week);
  const finished = orders.filter(({ id }) => done[id] !== undefined).length;
  const complete = finished === orders.length;
  const news = !opened ? 'New this week' : complete ? 'All done' : `${finished} of ${orders.length} done`;
  return (
    <>
      <button
        type="button"
        className="orders-envelope"
        data-fresh={!opened}
        onClick={() => setReading(true)}
        aria-haspopup="dialog"
      >
        <Envelope week={week} state={!opened ? 'sealed' : complete ? 'stamped' : 'opened'} />
        <span className="orders-envelopeText">
          <strong>Sealed orders</strong>
          <span>{news}</span>
        </span>
      </button>
      {reading && <OrdersDialog week={week} days={days} onPlay={onPlay} onClose={() => setReading(false)} />}
    </>
  );
}

interface OrdersDialogProps {
  week: number;
  days: number;
  onPlay: OnPlay;
  onClose: () => void;
}

function OrdersDialog({ week, days, onPlay, onClose }: OrdersDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const silence = useRef<(() => void) | null>(null);
  const [stage, setStage] = useState<'sealed' | 'breaking' | 'letter'>(() =>
    weekFile(useWeeklyStore.getState(), week).opened ? 'letter' : 'sealed'
  );
  const [unfolded] = useState(stage === 'letter');

  useEffect(() => {
    ref.current?.showModal();
    if (unfolded && !prefersStillness()) silence.current = playLetterUnfold();
    return () => silence.current?.();
  }, [unfolded]);

  const breakSeal = () => {
    useWeeklyStore.getState().openLetter(week);
    if (prefersStillness()) {
      setStage('letter');
      return;
    }
    silence.current = playSealBreak();
    setStage('breaking');
  };
  useEffect(() => {
    if (stage !== 'breaking') return;
    const timer = window.setTimeout(() => setStage('letter'), LETTER_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const close = useCallback(() => ref.current?.close(), []);
  return (
    <dialog ref={ref} className="orders" data-stage={stage} aria-label="Sealed orders" onClose={onClose}>
      {stage === 'letter' ? (
        <OrdersLetter week={week} days={days} onPlay={onPlay} onClose={close} />
      ) : (
        <div className="orders-post">
          <button
            type="button"
            className="orders-break"
            disabled={stage === 'breaking'}
            onClick={breakSeal}
            aria-label="Break the seal"
          >
            <Envelope week={week} state={stage} />
          </button>
          <p aria-hidden="true">Break the seal</p>
          <button type="button" className="orders-later" onClick={close}>
            Leave it for later
          </button>
        </div>
      )}
    </dialog>
  );
}

const PLAY_AS: Record<OrderSide, string> = {
  fugitive: 'Play as Mr. X',
  detective: 'Play as a detective',
  either: 'Play on either side',
};

function OrdersLetter({ week, days, onPlay, onClose }: OrdersDialogProps) {
  const file = useWeeklyStore((s) => weekFile(s, week));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const orders = ordersFor(week);
  const complete = ordersCarriedOut(file, week) === orders.length;
  const opening = complete ? signOffFor(week) : openingFor(week);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);
  return (
    <article className="orders-letter" data-complete={complete}>
      <header>
        <div>
          <p>From {CHIEF}</p>
          <h2 ref={headingRef} tabIndex={-1}>
            Your orders
          </h2>
          <p>
            Week {week}: {weekDates(week)}
          </p>
        </div>
        <span className="orders-stamp">
          <ChiefPortrait line={opening} />
        </span>
        <button type="button" className="orders-close" onClick={onClose} aria-label="Put the letter away">
          ✕
        </button>
      </header>
      <p className="orders-opening">{opening}</p>
      <ol className="orders-list">
        {orders.map((order, i) => (
          <OrderLine
            key={order.id}
            order={order}
            week={week}
            number={i + 1}
            done={file.done[order.id] !== undefined}
            onPlay={onPlay}
          />
        ))}
      </ol>
      {complete ? (
        <div className="orders-finale">
          <WaxSeal week={week} className="orders-award" />
          <div>
            <p>
              You’ve earned <strong>{sealFor(week).name}</strong>. It’s in your file.
            </p>
            <ShareSeal week={week} className="orders-share" />
          </div>
        </div>
      ) : (
        <p className="orders-postscript">{postscriptFor(week)}</p>
      )}
      <footer>
        <span className="orders-signature">Mudge</span>
        <span>
          {complete ? 'New orders ' : ''}
          {days === 1 ? (complete ? 'tomorrow' : 'Last day') : complete ? `in ${days} days` : `${days} days left`}
        </span>
      </footer>
    </article>
  );
}

interface OrderLineProps {
  order: Order;
  week: number;
  number: number;
  done: boolean;
  onPlay: OnPlay;
}

function OrderLine({ order, week, number, done, onPlay }: OrderLineProps) {
  const { side, task, praise, world, length } = order;
  return (
    <li data-done={done} style={{ '--line': number } as CSSProperties}>
      <span className="orders-mark">{done ? <WaxSeal week={week} /> : <span aria-hidden="true">{number}</span>}</span>
      <div>
        <span className="orders-side">
          {addressedTo(side)}
          {done && <b>Done</b>}
        </span>
        <p>{task}</p>
        {done && <q>{praise}</q>}
      </div>
      {!done && (
        <button
          type="button"
          onClick={() => onPlay(ROLE_FOR[side](), world, length)}
          aria-label={`${PLAY_AS[side]}: ${order.name}`}
        >
          Play
        </button>
      )}
    </li>
  );
}
