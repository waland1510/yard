import './calm.css';
import { useEffect, useSyncExternalStore } from 'react';

const LOOK_PX = 18;
const REST_MS = 650;
const RIDE_REST_MS = 1800;

const isTouching = ({ pointerType, target }: PointerEvent) =>
  pointerType === 'touch' && target instanceof Element && target.closest('canvas, .thumb-pad') !== null;

/**
 * Lets everything marked `hud-quiet` step back while the player looks around the street or rides through it.
 * It comes back when they stop, or as soon as they reach for the pointer.
 */
export function useCalmStreet(onStreet: boolean, riding: boolean, onFoot = false): void {
  useEffect(() => {
    if (!onStreet && !riding) return;
    const root = document.documentElement;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer: number | undefined;
    let turned = 0;
    let lastX = 0;
    let lastY = 0;

    const step = (calm: 'looking' | 'riding' | null) => {
      if (calm) root.dataset.calm = calm;
      else delete root.dataset.calm;
    };
    const later = (calm: 'riding' | null, ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        turned = 0;
        step(calm);
      }, ms);
    };

    const onPointer = (event: PointerEvent) => {
      const locked = document.pointerLockElement !== null;
      if (riding) {
        if (locked || (onFoot && isTouching(event))) return;
        step(null);
        later('riding', RIDE_REST_MS);
        return;
      }
      if (still || !(locked || isTouching(event))) {
        turned = 0;
        window.clearTimeout(timer);
        step(null);
      } else if (locked || event.type === 'pointermove') {
        turned += locked
          ? Math.hypot(event.movementX, event.movementY)
          : Math.hypot(event.clientX - lastX, event.clientY - lastY);
        if (turned > LOOK_PX) step('looking');
        later(null, REST_MS);
      }
      lastX = event.clientX;
      lastY = event.clientY;
    };

    if (riding) step('riding');
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      step(null);
    };
  }, [onStreet, riding, onFoot]);
}

function subscribeLock(onChange: () => void): () => void {
  document.addEventListener('pointerlockchange', onChange);
  return () => document.removeEventListener('pointerlockchange', onChange);
}

/** Whether the street has the mouse, which leaves the keyboard as the only way to the controls. */
export const usePointerLocked = (): boolean =>
  useSyncExternalStore(
    subscribeLock,
    () => document.pointerLockElement != null,
    () => false
  );
