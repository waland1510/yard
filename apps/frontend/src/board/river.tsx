import { RIVER_PATH } from '../core/daily-case';
import { wording } from '../i18n/wording';
import { smooth } from './geometry';

export const THAMES = smooth(RIVER_PATH);

export function RiverName() {
  return (
    <>
      <path id="thames" d={THAMES} fill="none" />
      <text className="lamp-river-name">
        <textPath href="#thames" startOffset="31.5%">
          {wording().table.map.river}
        </textPath>
      </text>
    </>
  );
}

export function BareRiver() {
  return (
    <>
      <path className="lamp-river" d={THAMES} />
      <path className="lamp-river-light" d={THAMES} />
      <RiverName />
    </>
  );
}
