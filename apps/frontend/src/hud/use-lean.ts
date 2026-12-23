import { type PointerEvent, useMemo } from 'react';

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

function level({ currentTarget }: PointerEvent<HTMLElement>) {
  currentTarget.style.removeProperty('--lean-x');
  currentTarget.style.removeProperty('--lean-y');
  delete currentTarget.dataset.leaning;
}

/** Leans whatever is inside towards the pointer or finger. Writes straight to the element, so nothing renders. */
export function useLean() {
  return useMemo(
    () => ({
      onPointerMove({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
        const { left, top, width, height } = currentTarget.getBoundingClientRect();
        if (!width || !height) return;
        currentTarget.dataset.leaning = 'true';
        currentTarget.style.setProperty('--lean-x', clamp(((clientX - left) / width) * 2 - 1).toFixed(3));
        currentTarget.style.setProperty('--lean-y', clamp(((clientY - top) / height) * 2 - 1).toFixed(3));
      },
      onPointerLeave: level,
      onPointerCancel: level,
    }),
    []
  );
}
