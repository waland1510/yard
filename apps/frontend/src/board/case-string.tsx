import { memo } from 'react';
import type { CaseSighting } from '../core/sightings';
import { wording } from '../i18n/wording';
import { at } from './geometry';
import type { Spot } from './pen';
import { pinSpot } from './stop-names';
import { tornPaper } from './torn-paper';

const t = wording().table.map;

const SAG = 0.07;
const TAG = tornPaper(42, 13, 8);

const pinAt = (node: number): Spot => {
  const [dx, dy] = pinSpot(node).pin;
  return [at(node).x + dx, at(node).y + dy];
};

export function threadPath(seen: readonly CaseSighting[]): string {
  return seen
    .slice(1)
    .map(({ node }, i) => {
      const [[ax, ay], [bx, by]] = [pinAt(seen[i].node), pinAt(node)];
      const sag = Math.hypot(bx - ax, by - ay) * SAG;
      return `M${ax} ${ay}Q${(ax + bx) / 2} ${((ay + by) / 2 + sag * 2).toFixed(1)} ${bx} ${by}`;
    })
    .join('');
}

export const CaseThread = memo(function CaseThread({ seen }: { seen: readonly CaseSighting[] }) {
  if (seen.length < 2) return null;
  const d = threadPath(seen);
  return (
    <g className="case-string">
      <path className="case-thread case-thread--shadow" d={d} transform="translate(1.5 2.5)" />
      <path className="case-thread" d={d} />
    </g>
  );
});

export const CasePins = memo(function CasePins({
  seen,
  untagged,
}: {
  seen: readonly CaseSighting[];
  untagged: number | null;
}) {
  return (
    <g className="case-string">
      {seen.map(({ node, round }, i) => {
        const [x, y] = pinAt(node);
        const { tag } = pinSpot(node);
        const again = seen.slice(0, i).filter((other) => other.node === node).length;
        return (
          <g key={round} transform={`translate(${x} ${y - again * 14})`}>
            {tag && round !== untagged && (
              <g className="case-tag" transform={`translate(${tag.join(' ')}) rotate(${round % 2 ? -7 : 5})`}>
                <path className="case-paper--shadow" d={TAG} transform="translate(1 1.6)" />
                <path className="case-paper" d={TAG} />
                <text x={-1} y={0.6}>
                  {t.tag(round)}
                </text>
              </g>
            )}
            <circle className="case-pin" r={3.6} />
            <circle className="case-pin-light" cx={-1.1} cy={-1.2} r={1} />
          </g>
        );
      })}
    </g>
  );
});
