import './scenery.css';
import { type CSSProperties, memo } from 'react';
import { RIVER_PATH } from '../core/daily-case';
import { LANDMARK_NAMES } from '../core/map-data';
import { ALL_NODE_IDS } from '../game/london-coords';
import { wording } from '../i18n/wording';
import { makeRng } from '../three/rng';
import { at } from './geometry';
import { EYE_HUB, eyeWheel, WATERLOO_FOOT } from './landmark-art';
import { makePen, type Pen, type Spot, type Stroke, type Words } from './pen';
import { RiverName, THAMES } from './river';
import { bridge, compass, deer, drawTown, PARK_PATH, PARKS, scotlandYard, skyline, tallShip } from './scenery-art';
import { type Box, BRIDGES, boxOf, fillTown, placeLandmarks, SHEET } from './scenery-layout';
import { tornPaper } from './torn-paper';

export interface SceneryProps {
  motto: string;
  /** Leave the Eye's wheel to `CityLife`, which turns it. */
  wheelTurns?: boolean;
}

const SMALL_SCENES: readonly { foot: Spot; width: number; height: number; draw: (pen: Pen) => void }[] = [
  { foot: [592, 534], width: 116, height: 64, draw: scotlandYard },
  { foot: [1092, 566], width: 108, height: 64, draw: tallShip },
  { foot: [1050, 228], width: 60, height: 130, draw: skyline },
  { foot: [252, 474], width: 26, height: 30, draw: deer },
  { foot: [286, 480], width: 26, height: 30, draw: deer },
];
const TITLE: Box = { left: 1040, right: 1206, top: 722, bottom: 836 };
const COMPASS: Box = { left: 1132, right: 1206, top: 46, bottom: 132 };

const LANDMARKS = placeLandmarks(Object.keys(LANDMARK_NAMES).map(Number));
const boundsOf = (spots: readonly Spot[]): Box => ({
  left: Math.min(...spots.map(([x]) => x)),
  right: Math.max(...spots.map(([x]) => x)),
  top: Math.min(...spots.map(([, y]) => y)),
  bottom: Math.max(...spots.map(([, y]) => y)),
});
const TOWN = drawTown(
  fillTown([...LANDMARKS.map(boxOf), ...SMALL_SCENES.map(boxOf), TITLE, COMPASS], PARKS.map(boundsOf))
);

function drawn(seed: number, draw: (pen: Pen) => void): { strokes: Stroke[]; words: Words[] } {
  const pen = makePen(seed);
  draw(pen);
  return pen;
}
const LANDMARK_INK = LANDMARKS.map(({ node, foot, width, height, draw }) => ({
  node,
  foot,
  width,
  height,
  ink: drawn(node, draw),
}));
const SMALL_INK = SMALL_SCENES.map(({ foot, draw }, i) => ({ foot, ink: drawn(500 + i, draw) }));
const BRIDGE_INK = drawn(600, bridge);
const WHEEL_INK = drawn(601, eyeWheel);
const COMPASS_INK = drawn(602, compass);

const onRiver = (random: () => number, i: number, reach: number): Spot => {
  const [[ax, ay], [bx, by]] = [RIVER_PATH[i], RIVER_PATH[i + 1]];
  const length = Math.hypot(bx - ax, by - ay);
  const [t, off] = [random(), (random() - 0.5) * reach];
  return [ax + (bx - ax) * t - ((by - ay) / length) * off, ay + (by - ay) * t + ((bx - ax) / length) * off];
};
const REACHES = RIVER_PATH.slice(1).map(([x, y], i) => Math.hypot(x - RIVER_PATH[i][0], y - RIVER_PATH[i][1]));
const scatter = (seed: number, every: number, reach: number) => {
  const random = makeRng(seed);
  return REACHES.flatMap((length, i) =>
    Array.from({ length: Math.round(length / every) }, () => onRiver(random, i, reach))
  );
};
const RIPPLES = scatter(70, 22, 32)
  .map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}q2.6 -1.9 5.2 0t5.2 0`)
  .join('');
const GLINTS = scatter(71, 130, 26).filter(
  ([x, y]) => x > SHEET.left + 10 && x < SHEET.right - 20 && y < SHEET.bottom - 5
);
const EYE: Spot = [WATERLOO_FOOT[0] + EYE_HUB[0], WATERLOO_FOOT[1] + EYE_HUB[1]];
/** Night gathered around each stop, so nothing drawn behind a number competes with it. */
const HUSH = ALL_NODE_IDS.map((node) => `M${at(node).x} ${at(node).y}h0`).join('');

const HUSH_WIDTHS = [50, 44, 38, 32];

function Ink({ strokes, words = [] }: { strokes: readonly Stroke[]; words?: readonly Words[] }) {
  return (
    <>
      {strokes.map(({ tone, d }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a drawing's strokes never change
        <path key={i} className={`ink-${tone}`} d={d} />
      ))}
      {words.map(({ text, x, y, size }) => (
        <text key={text} className="ink-words" x={x} y={y} style={{ fontSize: size }}>
          {text}
        </text>
      ))}
    </>
  );
}

export default memo(function Scenery({ motto, wheelTurns = false }: SceneryProps) {
  const { left, top } = SHEET;
  const [width, height] = [SHEET.right - left, SHEET.bottom - top];
  return (
    <g className="scenery">
      <defs>
        <radialGradient id="scenery-sheet" cx="0.55" cy="0.35" r="0.75">
          <stop className="scenery-sheet-light" offset="0" />
          <stop className="scenery-sheet-dark" offset="1" />
        </radialGradient>
        <clipPath id="scenery-edge">
          <rect x={left} y={top} width={width} height={height} />
        </clipPath>
        <linearGradient id="ink-wall-fill" x2="0" y2="1">
          <stop className="ink-wall-top" offset="0" />
          <stop className="ink-wall-foot" offset="1" />
        </linearGradient>
        <linearGradient id="ink-face-fill" x2="0" y2="1">
          <stop className="ink-face-top" offset="0" />
          <stop className="ink-face-foot" offset="1" />
        </linearGradient>
        <radialGradient id="place-light">
          <stop className="place-light-heart" offset="0" />
          <stop className="place-light-edge" offset="1" />
        </radialGradient>
        <g id="scenery-bridge">
          <Ink {...BRIDGE_INK} />
        </g>
      </defs>
      <rect className="scenery-shadow" x={left - 5} y={top + 2} width={width + 10} height={height + 10} rx={4} />
      <rect fill="url(#scenery-sheet)" x={left} y={top} width={width} height={height} />
      <g clipPath="url(#scenery-edge)">
        <path className="scenery-park" d={PARK_PATH} />
        <path className="scenery-bank" d={THAMES} />
        <path className="scenery-river" d={THAMES} />
        <path className="scenery-current" d={THAMES} />
        <path className="scenery-ripple" d={RIPPLES} />
        <RiverName />
      </g>
      {BRIDGES.map(({ x, y, turn }) => (
        <use key={`${x}-${y}`} href="#scenery-bridge" transform={`translate(${x} ${y}) rotate(${turn})`} />
      ))}
      <g className="scenery-town">
        <Ink strokes={TOWN} />
      </g>
      <g className="scenery-places">
        {SMALL_INK.map(({ foot, ink }) => (
          <g key={foot.join()} transform={`translate(${foot.join(' ')})`}>
            <Ink {...ink} />
          </g>
        ))}
        {LANDMARK_INK.map(({ node, foot, width, height, ink }) => (
          <g key={node} transform={`translate(${foot.join(' ')})`} data-place={node}>
            <ellipse className="place-light" cy={height * -0.3} rx={width * 0.72} ry={height * 0.72} />
            <Ink {...ink} />
          </g>
        ))}
        {!wheelTurns && (
          <g transform={`translate(${EYE.join(' ')})`}>
            <Ink {...WHEEL_INK} />
          </g>
        )}
      </g>
      {HUSH_WIDTHS.map((width) => (
        <path key={width} className="scenery-hush" d={HUSH} strokeWidth={width} />
      ))}
      <g transform={`translate(${(COMPASS.left + COMPASS.right) / 2} 96)`}>
        <Ink {...COMPASS_INK} />
      </g>
      <g className="scenery-title" transform={`translate(${(TITLE.left + TITLE.right) / 2} 782) rotate(-2.5)`}>
        <path className="scenery-title-shadow" d={tornPaper(146, 82, 5)} transform="translate(2 3)" />
        <path className="scenery-paper" d={tornPaper(146, 82, 5)} />
        <path className="scenery-title-rule" d="M-61 -27H61M-61 26H61M-14 9H14" />
        <text className="scenery-title-name" y={1}>
          {wording().table.map.city}
        </text>
        <text className="scenery-title-motto" y={20}>
          {motto}
        </text>
        <g transform="translate(0 -37)">
          <path className="scenery-title-shadow" d="M0 1L7 9" />
          <circle className="scenery-pin" r={4.4} />
          <circle className="scenery-pin-light" cx={-1.3} cy={-1.4} r={1.2} />
        </g>
      </g>
      <path
        className="scenery-frame"
        d={`M${left + 4} ${top + 4}H${SHEET.right - 4}V${SHEET.bottom - 4}H${left + 4}ZM${left + 9} ${top + 9}H${SHEET.right - 9}V${SHEET.bottom - 9}H${left + 9}Z`}
      />
    </g>
  );
});

/** What moves in the drawing itself: the Eye, and the moon on the river. Belongs in the overlay. */
export const CityLife = memo(function CityLife() {
  return (
    <>
      {GLINTS.map(([x, y], i) => (
        <i
          key={x}
          className="river-glint"
          style={{ '--x1': x.toFixed(1), '--y1': y.toFixed(1), animationDelay: `${(i * 5) % 9}s` } as CSSProperties}
        />
      ))}
      <svg
        className="eye-place"
        viewBox="-40 -40 80 80"
        style={{ '--x1': EYE[0], '--y1': EYE[1] } as CSSProperties}
        aria-hidden="true"
      >
        <Ink {...WHEEL_INK} />
      </svg>
    </>
  );
});
