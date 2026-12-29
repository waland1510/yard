import './touch-stick.css';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { wording } from '../i18n/wording';
import { Icon } from './icons';

const t = wording().table.street.thumb;

const REACH = 44;
const RUNNING = 0.92;

export interface Legs {
  steer: (ahead: number, aside: number) => void;
  jump: () => void;
  crouch: (low: boolean) => void;
}

interface TouchStickProps {
  getLegs: () => Legs | null;
  torchLit: boolean;
  onTorch: () => void;
}

function Stick({ getLegs }: Pick<TouchStickProps, 'getLegs'>) {
  const knobRef = useRef<HTMLSpanElement>(null);
  const holder = useRef<number | null>(null);
  const [running, setRunning] = useState(false);

  const push = (x: number, y: number) => {
    const far = Math.hypot(x, y) / REACH;
    const share = far > 1 ? 1 / far : 1;
    if (knobRef.current) knobRef.current.style.transform = `translate(${x * share}px, ${y * share}px)`;
    getLegs()?.steer((-y * share) / REACH, (x * share) / REACH);
    setRunning(Math.min(1, far) > RUNNING && y < 0);
  };
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (holder.current !== event.pointerId) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    push(event.clientX - left - width / 2, event.clientY - top - height / 2);
  };
  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    if (holder.current !== event.pointerId) return;
    holder.current = null;
    push(0, 0);
  };
  useEffect(() => () => getLegs()?.steer(0, 0), [getLegs]);

  return (
    <div
      className="thumb-stick"
      role="img"
      aria-label={t.walk}
      data-running={running}
      onPointerDown={(event) => {
        if (holder.current !== null) return;
        holder.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={follow}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
    >
      <span ref={knobRef} />
    </div>
  );
}

export function TouchStick({ getLegs, torchLit, onTorch }: TouchStickProps) {
  const [low, setLow] = useState(false);
  useEffect(() => () => getLegs()?.crouch(false), [getLegs]);
  return (
    <div className="thumb-pad">
      <Stick getLegs={getLegs} />
      <div className="thumb-buttons">
        <button type="button" aria-label={t.torch} aria-pressed={torchLit} onClick={onTorch}>
          <Icon name="torch" size={24} />
        </button>
        <button
          type="button"
          aria-label={t.crouch}
          aria-pressed={low}
          onClick={() => {
            getLegs()?.crouch(!low);
            setLow(!low);
          }}
        >
          <Icon name="crouch" size={24} />
        </button>
        <button
          type="button"
          aria-label={t.jump}
          onPointerDown={() => getLegs()?.jump()}
          // `detail` is 0 from a keyboard or a screen reader, which send no pointerdown.
          onClick={({ detail }) => detail === 0 && getLegs()?.jump()}
        >
          <Icon name="jump" size={24} />
        </button>
      </div>
    </div>
  );
}
