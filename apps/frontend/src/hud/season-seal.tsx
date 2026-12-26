import type { ReactNode } from 'react';
import { SEASONS, type Season } from '../core/seasons';
import { LINE, WaxDrop } from './wax-seal';

const around = (count: number, draw: (angle: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => draw((i * 360) / count));

const EMBLEMS: Record<Season, ReactNode> = {
  winter: around(6, (angle) => (
    <path
      key={angle}
      {...LINE}
      strokeWidth="3.4"
      d="M50 50V27M50 37l-6-5.5M50 37l6-5.5M50 44l-4.5-4M50 44l4.5-4"
      transform={`rotate(${angle} 50 50)`}
    />
  )),
  spring: (
    <>
      {around(5, (angle) => (
        <path
          key={angle}
          d="M50 46.5c-9-3-10.5-13-5-19.5l5 3.5 5-3.5c5.5 6.5 4 16.5-5 19.5z"
          transform={`rotate(${angle} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="2.6" />
    </>
  ),
  summer: (
    <>
      <circle cx="50" cy="50" r="10.5" />
      {around(10, (angle) => (
        <path key={angle} d="M46.6 35.5L50 25.5l3.4 10z" transform={`rotate(${angle} 50 50)`} />
      ))}
    </>
  ),
  autumn: (
    <>
      <path d="M50 26l4.6 8.4 5.2-2.6-1.6 10.4 6.2-5.6 1.4 4.6 7.4-1-3.4 7.2 4.2 3-10.6 7.4 1.4 4.8L50 60.4l-14.8 2.2 1.4-4.8L26 50.4l4.2-3-3.4-7.2 7.4 1 1.4-4.6 6.2 5.6-1.6-10.4 5.2 2.6z" />
      <path {...LINE} strokeWidth="3" d="M50 59v14.5" />
    </>
  ),
};

const WAX: Record<Season, readonly [string, string, string]> = {
  winter: ['#8cc4ea', '#3a7bb0', '#1d466e'],
  spring: ['#f7a6c1', '#cf557f', '#882b4f'],
  summer: ['#ffd46c', '#d9951c', '#8c5909'],
  autumn: ['#f0935b', '#c04e1c', '#77290a'],
};

export function SeasonSeal({ season, year = 0, className }: { season: Season; year?: number; className?: string }) {
  return (
    <WaxDrop wax={WAX[season]} drip={year * SEASONS.length + SEASONS.indexOf(season)} className={className}>
      {EMBLEMS[season]}
    </WaxDrop>
  );
}
