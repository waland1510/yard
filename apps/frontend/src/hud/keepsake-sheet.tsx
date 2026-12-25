import type { Player } from '@yard/shared-utils';
import type { ReactNode, Ref } from 'react';
import type { ChaseStory } from '../core/chase-story';
import type { Theme } from '../core/theme-registry';

export const PAGE = { width: 800, height: 1000 };
export const SERIF = "Georgia, 'Times New Roman', serif";
export const SANS = "'Inter Tight', Inter, -apple-system, 'Segoe UI', sans-serif";

export interface SheetProps {
  story: ChaseStory;
  players: readonly Player[];
  theme: Theme;
  date: Date;
  ref?: Ref<SVGSVGElement>;
}

export function Page({ label, ref, children }: { label: string; ref?: Ref<SVGSVGElement>; children: ReactNode }) {
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      role="img"
      aria-label={label}
    >
      {children}
    </svg>
  );
}
