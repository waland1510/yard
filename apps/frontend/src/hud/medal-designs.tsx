import type { ReactNode } from 'react';

export type Metal = 'gold' | 'silver' | 'copper';

export interface MedalDesign {
  metal: Metal;
  /** Stripes from the left edge to the right. */
  ribbon: readonly string[];
  /** The metal silhouette. */
  shape: string;
  /** The sunk part that holds the enamel. */
  field: string;
  /** Enamel at the top and at the bottom. */
  enamel: readonly [string, string];
  /** Metal parts that stick out from behind the badge. */
  fittings?: ReactNode;
  /** Decoration on the metal rim. */
  rim?: ReactNode;
  /** The picture, kept inside the field. */
  scene: ReactNode;
  /** Whatever refuses to stay inside the frame. */
  over?: ReactNode;
}

const INK = '#17142b';
const BARE = { stroke: 'none' } as const;
const LINE = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const THIN = { ...LINE, stroke: INK, strokeWidth: 1.6 } as const;

const SHOE = 'M-4-3H4V1L11 3Q14 6 12 9H-4Z';

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

const around = (count: number, radius: number, cx = 50, cy = 50) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { x: +(cx + radius * Math.cos(angle)).toFixed(1), y: +(cy + radius * Math.sin(angle)).toFixed(1) };
  });

function star(points: number, outer: number, inner: number): string {
  const tips = around(points, outer);
  const turn = Math.PI / points;
  const dips = tips.map((_, i) => {
    const angle = (i / points) * Math.PI * 2 - Math.PI / 2 + turn;
    return `${(50 + inner * Math.cos(angle)).toFixed(1)} ${(50 + inner * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${tips.map(({ x, y }, i) => `${x} ${y}L${dips[i]}`).join('L')}Z`;
}

function stamp(): string {
  const [holes, step, bite] = [7, 12, 3];
  const side = (dx: number, dy: number) => {
    const flat = (step - bite * 2) / 2;
    const run = `l${dx * flat} ${dy * flat}a${bite} ${bite} 0 0 0 ${dx * bite * 2} ${dy * bite * 2}l${dx * flat} ${dy * flat}`;
    return run.repeat(holes);
  };
  return `M8 12${side(1, 0)}${side(0, 1)}${side(-1, 0)}${side(0, -1)}Z`;
}

function Ticks({ count, radius, cy, color }: { count: number; radius: number; cy: number; color: string }) {
  const inner = around(count, radius - 4, 50, cy);
  return (
    <path
      {...LINE}
      stroke={color}
      strokeWidth="1.6"
      d={around(count, radius, 50, cy)
        .map(({ x, y }, i) => `M${x} ${y}L${inner[i].x} ${inner[i].y}`)
        .join('')}
    />
  );
}

function Rogue({ look, band, startled = false }: { look: number; band: string; startled?: boolean }) {
  const eye = startled ? 3.5 : 2.7;
  return (
    <>
      <path fill={INK} d="M-15 22Q-13 11 0 11Q13 11 15 22Z" />
      <circle fill="#f6cfa6" cx="0" cy="3" r="9.6" />
      <path fill={INK} {...BARE} d="M-9.8 1Q-9-4 0-3.6Q9-4 9.8 1Q8 5.6 3.6 4.6L0 3.2L-3.6 4.6Q-8 5.6-9.8 1Z" />
      <circle fill="#fff" {...BARE} cx="-4" cy="0.4" r={eye} />
      <circle fill="#fff" {...BARE} cx="4" cy="0.4" r={eye} />
      <circle fill={INK} {...BARE} cx={-4 + look} cy="0.5" r="1.4" />
      <circle fill={INK} {...BARE} cx={4 + look} cy="0.5" r="1.4" />
      <path fill={INK} d="M-8-6L-9-20Q0-22.5 9-20L8-6Z" />
      <path fill={band} {...BARE} d="M-7.7-10.5Q0-8.5 7.7-10.5L7.5-6.5Q0-4.5-7.5-6.5Z" />
      <path fill={INK} d="M-14-7Q0-3 14-7Q13-3.4 0-2.8Q-13-3.4-14-7Z" />
    </>
  );
}

function Glove({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <path fill={INK} d="M-5 9L5 9L7 24L-7 24Z" />
      <path
        fill="#fff"
        stroke={INK}
        strokeWidth="1"
        d="M-5 8V-6a1.7 1.7 0 0 1 3.4 0V-9a1.7 1.7 0 0 1 3.4 0v1a1.7 1.7 0 0 1 3.3 0v5l2.7-2a1.7 1.7 0 0 1 2 2.8L5 3V8Z"
      />
      <ellipse {...LINE} stroke={INK} strokeWidth="5" cx="0" cy="11" rx="6.5" ry="2.6" />
      <ellipse {...LINE} stroke="#dfe8f2" strokeWidth="3" cx="0" cy="11" rx="6.5" ry="2.6" />
    </g>
  );
}

function Peeper({ y, mouth }: { y: number; mouth: string }) {
  return (
    <g transform={`translate(50 ${y})`}>
      <path fill="#3a2415" d="M0-9.5C7-7 9-3 8.5 1C8 6 4 9 0 10C-4 9-8 6-8.5 1C-9-3-7-7 0-9.5Z" />
      <circle fill="#f6cfa6" {...BARE} cx="0" cy="0.5" r="6.8" />
      <circle fill="#fff" {...BARE} cx="-2.7" cy="-1" r="2.1" />
      <circle fill="#fff" {...BARE} cx="2.7" cy="-1" r="2.1" />
      <circle fill={INK} {...BARE} cx="-2.7" cy="-1.7" r="1.1" />
      <circle fill={INK} {...BARE} cx="2.7" cy="-1.7" r="1.1" />
      <path {...LINE} stroke={INK} strokeWidth="1.2" d={mouth} />
    </g>
  );
}

const DESIGNS = new Map<string, MedalDesign>([
  [
    'gone-by-morning',
    {
      metal: 'gold',
      ribbon: ['#2b2f77', '#8a3f8f', '#f0637a', '#ffb648', '#ffe08a'],
      shape: star(20, 48.5, 41),
      field: circle(50, 50, 37),
      enamel: ['#3c2f86', '#ff9a5a'],
      scene: (
        <>
          <path
            fill="#ffcf6b"
            fillOpacity="0.45"
            {...BARE}
            d="M60 58L30 6H44ZM60 58L58 4H72ZM60 58L84 12L94 24ZM60 58L98 40V54ZM60 58L4 14L14 4ZM60 58L2 34V46Z"
          />
          <circle fill="#ffd95c" cx="60" cy="55" r="22" />
          <ellipse fill="#ff9d6e" {...BARE} cx="47" cy="60" rx="3.5" ry="2.4" />
          <ellipse fill="#ff9d6e" {...BARE} cx="72" cy="60" rx="3.5" ry="2.4" />
          <ellipse fill="#fff" {...BARE} cx="52.5" cy="52" rx="4.2" ry="5" />
          <ellipse fill="#fff" {...BARE} cx="66" cy="52" rx="4.2" ry="5" />
          <circle fill={INK} {...BARE} cx="50.3" cy="53" r="2.3" />
          <circle fill={INK} {...BARE} cx="63.8" cy="53" r="2.3" />
          <path
            {...LINE}
            stroke="#a2521b"
            strokeWidth="2"
            d="M48 44.5Q52 42.5 56 44.5M62 41.5Q66 37 71 40.5M55 62.5Q58 61 61 63"
          />
          <path fill="#221d4d" d="M0 73H20V69H45V74H54V77H72V73H77V65H81V73H100V100H0Z" />
          <path fill="#ffd95c" {...BARE} d="M41 79h4v5h-4zM48 79h4v5h-4zM66 80h4v5h-4zM30 76h4v5h-4z" />
          <g transform="translate(3 0)">
            <path {...LINE} stroke={INK} strokeWidth="3" d="M29 58L24 67.5H20.5M33 58L37 63L36 68H32.5M29 48L20 53" />
            <path fill={INK} d="M26 46Q30.5 43 35 46.5L38 60Q31 63 25 60Z" />
            <circle fill="#f6cfa6" cx="29.5" cy="41.5" r="4.4" />
            <path fill={INK} d="M23.5 39.5Q29.5 41.5 36.5 38.5L35.5 37.5L34 29.5L26 30.5L26 38.5Z" />
            <rect fill="#c4502e" x="14" y="53" width="11.5" height="8.5" rx="1.5" />
            <circle fill={INK} {...BARE} cx="27.4" cy="41.6" r="1" />
          </g>
        </>
      ),
    },
  ],
  [
    'close-shave',
    {
      metal: 'silver',
      ribbon: ['#d8332f', '#fff', '#2c56b5', '#fff', '#d8332f', '#fff', '#2c56b5'],
      shape: circle(50, 50, 46.5),
      field: circle(50, 50, 35.5),
      enamel: ['#a9e0dc', '#e9fbf3'],
      rim: (
        <>
          <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeWidth="7" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="#d8332f" strokeWidth="7" strokeDasharray="8.05 24.15" />
          <circle
            cx="50"
            cy="50"
            r="41"
            fill="none"
            stroke="#2c56b5"
            strokeWidth="7"
            strokeDasharray="8.05 24.15"
            strokeDashoffset="-16.1"
          />
        </>
      ),
      scene: (
        <>
          <circle fill="#fff" fillOpacity="0.6" {...BARE} cx="26" cy="38" r="5" />
          <circle fill="#fff" fillOpacity="0.6" {...BARE} cx="34" cy="29" r="3" />
          <circle fill="#fff" fillOpacity="0.6" {...BARE} cx="21" cy="48" r="2.5" />
          <g transform="translate(6 10) scale(0.86)">
            <path
              fill="#4a2413"
              d="M50 58C44 50 33 51 29.5 58C27 63 21.5 63 18 56.5C16.5 70 31 77 42 71C46 69 49 66 50 63.5C51 66 54 69 58 71C61 72.5 64.5 73.2 67.5 73L63.5 53.5C58.5 51.5 53.5 53.5 50 58Z"
            />
            <path
              {...LINE}
              stroke="#a9653a"
              strokeWidth="1.5"
              d="M26 65.5Q36 68 45 60.5M29 70Q38 71 45 65M56 61Q59 66 64 67.5"
            />
            <path
              fill="#4a2413"
              transform="translate(5 5) rotate(26 74 62)"
              d="M70 54C73 62 78.5 62 82 56C83 65 78 71 70.5 72.5L66.5 54Z"
            />
          </g>
          <path fill="#c22f2a" d="M29 25Q50 14 72 24Q77 27 74 31Q71 33 67 31Q50 24 32 32Z" />
          <path {...LINE} stroke="#ff9a86" strokeWidth="1.4" d="M37 24.5Q53 18.5 69 25.5" />
          <g transform="translate(30 28.5) rotate(37)">
            <path fill="#f3f8fb" stroke="#51657a" d="M-9-2L2-4H35Q39-4 39 1V7H7L2 2L-8 2Z" />
            <path {...LINE} stroke="#9db4c6" strokeWidth="1.5" d="M9 3.5H36" />
            <circle fill="#f3cf73" stroke="#51657a" strokeWidth="0.8" cx="0" cy="-0.5" r="2" />
          </g>
          <path {...LINE} stroke="#51657a" strokeWidth="1.6" d="M70 52l5-4M73 57l6-1M66 47l2-6" />
        </>
      ),
    },
  ],
  [
    'ghost',
    {
      metal: 'silver',
      ribbon: ['#0f2b3d', '#8fdccf', '#0f2b3d', '#0f2b3d', '#8fdccf', '#0f2b3d'],
      shape: 'M50 3C74 9 89 27 89 51V86Q89 97 78 97H22Q11 97 11 86V51C11 27 26 9 50 3Z',
      field: 'M50 11C69 17 82 32 82 52V84Q82 90 76 90H24Q18 90 18 84V52C18 32 31 17 50 11Z',
      enamel: ['#0c2338', '#2f8a90'],
      scene: (
        <>
          <circle fill="#fff3c0" {...BARE} fillOpacity="0.18" cx="50" cy="42" r="30" />
          <circle fill="#fdf1bd" cx="50" cy="42" r="21" />
          <path fill="#bfe9df" fillOpacity="0.55" {...BARE} d="M10 80Q24 72 38 79T66 78T94 79V100H10Z" />
          <path fill="#a86a35" d="M35 58C27 62 25 70 26 79L33 80C33 73 35 69 39 66Z" />
          <path fill="#d59a55" d="M36 56L45 52H55L64 56Q67 68 68 80Q59 77 50 81Q41 77 32 80Q33 68 36 56Z" />
          <path fill="#a86a35" d="M62 55C72 55 77 48 76 38L69 37C69 43 67 46 62 47Z" />
          <ellipse fill="#0a1826" cx="50" cy="52.5" rx="8.5" ry="3.4" />
          <path fill="#eab873" d="M41 51L37 57L46 66L50 57ZM59 51L63 57L54 66L50 57Z" />
          <path {...LINE} stroke="#7a4a20" strokeWidth="3" d="M34 71Q50 74 66 71" />
          <circle fill="#5b3414" {...BARE} cx="46" cy="69" r="1.2" />
          <circle fill="#5b3414" {...BARE} cx="46" cy="76" r="1.2" />
          <circle fill="#cfeef0" fillOpacity="0.75" stroke={INK} strokeWidth="1.7" cx="44.5" cy="42" r="4.6" />
          <circle fill="#cfeef0" fillOpacity="0.75" stroke={INK} strokeWidth="1.7" cx="56" cy="42" r="4.6" />
          <path {...THIN} d="M49 41.5Q50.3 40.5 51.5 41.5" />
          <g transform="rotate(13 58 30)">
            <path fill="#2b2440" d="M40 30Q41 16 51 17Q61 16 62 30Z" />
            <path fill="#c33a3a" {...BARE} d="M40.6 27Q51 30 61.5 27V30.5H40.3Z" />
            <path fill="#2b2440" d="M33 30Q51 34 69 30Q68 34.5 51 35Q34 34.5 33 30Z" />
          </g>
          <path fill="#fff" stroke={INK} strokeWidth="1" d="M68.5 38.5Q67 33 70 32Q76 30.5 77 35L76.5 39Z" />
          <path fill="#2b2440" d="M31 87Q32 83 38 83.5L45 84V88H31ZM55 88V84L62 83.5Q68 83 69 87V88Z" />
        </>
      ),
    },
  ],
  [
    'double-trouble',
    {
      metal: 'gold',
      ribbon: ['#c22c35', '#c22c35', '#ffe9b0', '#1f55b0', '#1f55b0'],
      shape: 'M50 34.4A28 28 0 1 0 50 73.6A28 28 0 1 0 50 34.4Z',
      field: `${circle(28.5, 54, 21.5)}${circle(71.5, 54, 21.5)}`,
      enamel: ['#ef6a55', '#b81f33'],
      fittings: (
        <>
          <path d="M46 5L22 21L27 28L50 13L73 28L78 21L54 5Z" />
          <rect x="21" y="18" width="16" height="10" rx="2.5" />
          <rect x="63" y="18" width="16" height="10" rx="2.5" />
        </>
      ),
      scene: (
        <>
          <circle fill="#2a69c9" {...BARE} cx="71.5" cy="54" r="22" />
          <circle fill="#5fa3ee" {...BARE} fillOpacity="0.5" cx="71.5" cy="46" r="13" />
          <circle fill="#ffb08c" {...BARE} fillOpacity="0.5" cx="28.5" cy="46" r="13" />
          <g transform="translate(28.5 57) scale(0.92)">
            <Rogue look={1.3} band="#e23b3b" />
            <path {...LINE} stroke={INK} strokeWidth="1.3" d="M-2.5 8Q1 10 4 7.5" />
          </g>
          <g transform="translate(71.5 57) scale(0.92)">
            <Rogue look={-1.3} band="#3f8cf0" />
            <path
              fill="#d9772b"
              stroke="#6b3010"
              strokeWidth="0.9"
              d="M0 5.5Q-4 3.5-6 7Q-7.5 9-9.5 7Q-8.5 12-3.5 11Q-1 10.5 0 9Q1 10.5 3.5 11Q8.5 12 9.5 7Q7.5 9 6 7Q4 3.5 0 5.5Z"
            />
          </g>
        </>
      ),
    },
  ],
  [
    'river-rat',
    {
      metal: 'gold',
      ribbon: ['#123a6b', '#fff', '#123a6b', '#fff', '#123a6b', '#fff', '#123a6b'],
      shape: circle(50, 50, 47),
      field: circle(50, 50, 33),
      enamel: ['#14265c', '#3a86b4'],
      rim: (
        <>
          <circle cx="50" cy="50" r="40" fill="none" stroke="#fff8ea" strokeWidth="11" />
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="#dc3b32"
            strokeWidth="11"
            strokeDasharray="31.4"
            strokeDashoffset="-15.7"
          />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#6b2a12" strokeOpacity="0.22" strokeWidth="3" />
        </>
      ),
      scene: (
        <>
          <circle fill="#fff2b8" cx="74" cy="32" r="6.5" />
          <path fill="#1d5f8f" {...BARE} d="M10 64H90V90H10Z" />
          <path fill="#fff2b8" fillOpacity="0.5" {...BARE} d="M68 66h12v1.6H68zM71 69.5h8v1.6h-8z" />
          <path {...LINE} stroke="#f0a0a0" strokeWidth="3" d="M37 62C24 63 21 52 27 44" />
          <path fill="#fff" stroke={INK} strokeWidth="0.9" d="M27 45L20 30Q26 33 30 28Q34 32 38 29Q36 38 28 44Z" />
          <path fill="#8d97a8" d="M35 66C33 52 39 46 48 46C58 46 62 55 61 66Z" />
          <path fill="#c5cbd6" {...BARE} d="M48 65C47 56 50 51 55 51C59 53 60.5 59 60 65Z" />
          <circle fill="#8d97a8" cx="43" cy="37" r="6.5" />
          <circle fill="#f0a0a0" {...BARE} cx="43" cy="37" r="3.6" />
          <path
            fill="#a3acbb"
            d="M43 48C39 38 48 31 57 34C65 37 71 42 74 45C71 51 60 54 51 53C47 52.5 44.5 51 43 48Z"
          />
          <circle fill="#f2808a" {...BARE} cx="74" cy="45" r="2.9" />
          <circle fill="#fff" {...BARE} cx="59" cy="41.5" r="3.2" />
          <circle fill={INK} {...BARE} cx="60" cy="41.5" r="1.9" />
          <path {...LINE} stroke={INK} strokeWidth="0.9" d="M66 47L76 51M65 49L73 55M61 51Q65 52 67 50" />
          <path fill="#fff" d="M43 32Q41 22 53 21.5Q66 22 63 33Q53 28 43 32Z" />
          <path fill="#17356b" d="M43 33Q53 27.5 63.5 33.5L69 37Q62 38 56 35Q49 33 43.5 36Z" />
          <circle fill="#f3cf73" {...BARE} cx="54" cy="27" r="1.9" />
          <path fill="#a4552a" d="M20 63Q50 68 82 62L73 79H30Z" />
          <path {...LINE} stroke="#e3a164" strokeWidth="1.5" d="M25 69.5Q50 73.5 76 69" />
          <path fill="#7fc6e0" d="M10 76Q16 71 22 75T35 75T48 75T61 75T74 75T90 74V92H10Z" />
        </>
      ),
    },
  ],
  [
    'grand-tour',
    {
      metal: 'gold',
      ribbon: ['#e8416a', '#fff3d2', '#23a1a8', '#fff3d2', '#e8416a'],
      shape: circle(50, 50, 40),
      field: circle(50, 50, 33),
      enamel: ['#3f8fe0', '#c9f1f5'],
      fittings: <path d="M28 82L16 99H26L36 88ZM72 82L84 99H74L64 88Z" />,
      scene: (
        <>
          <path
            fill="#fff"
            fillOpacity="0.85"
            {...BARE}
            d="M18 40q2-6 8-4q4-6 9 0q6 0 5 5H18zM66 30q2-5 7-3q5-3 7 3q4 1 3 4H66z"
          />
          <path {...LINE} stroke="#5b2a12" strokeWidth="3.4" d="M42 29V24Q42 21 45 21H55Q58 21 58 24V29" />
          <path fill="#1a1230" d="M25 36H75V56H25Z" />
          <ellipse fill="#fff" {...BARE} cx="42" cy="44.5" rx="5.2" ry="4.9" />
          <ellipse fill="#fff" {...BARE} cx="58" cy="44.5" rx="5.2" ry="4.9" />
          <circle fill={INK} {...BARE} cx="44" cy="45" r="2.5" />
          <circle fill={INK} {...BARE} cx="60" cy="45" r="2.5" />
          <path fill="#c96a33" d="M24 40V33Q24 28 29 28H71Q76 28 76 33V40Q50 37 24 40Z" />
          <path fill="#c96a33" d="M24 50Q50 47 76 50V72Q76 77 71 77H29Q24 77 24 72Z" />
          <path
            fill="#7a3516"
            {...BARE}
            d="M24 70V72Q24 77 29 77H32Q31 71 24 70ZM76 70V72Q76 77 71 77H68Q69 71 76 70Z"
          />
          <circle fill="#fff" cx="36" cy="61" r="6.5" />
          <circle {...LINE} stroke="#d8332f" strokeWidth="2.2" cx="36" cy="61" r="3.5" />
          <path fill="#2c56b5" {...BARE} d="M29.5 60h13v2.2h-13z" />
          <path fill="#ffd44f" transform="rotate(-9 52 64)" d="M46 69V60L49.5 63.5L52.5 58L55.5 63.5L59 60V69Z" />
          <path
            fill="#f46a9b"
            transform="rotate(12 67 60)"
            d="M67 66C60 61 61 55.5 64.5 55.5Q66.5 55.5 67 57.5Q67.5 55.5 69.5 55.5C73 55.5 74 61 67 66Z"
          />
        </>
      ),
      over: around(10, 42.5).map(({ x, y }, i) => (
        <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
          <circle r="6" fill={['#e8416a', '#ffc93f', '#23a1a8', '#f47b3a', '#7a5bd0'][i % 5]} />
          <path fill="#fff" fillOpacity="0.85" {...BARE} d="M-3.8-1.2a4 4 0 0 1 7.6 0z" />
        </g>
      )),
    },
  ],
  [
    'gotcha',
    {
      metal: 'silver',
      ribbon: ['#10265e', '#10265e', '#e9eef7', '#10265e', '#10265e'],
      shape: star(8, 49, 39),
      field: circle(50, 50, 34),
      enamel: ['#2f7be8', '#12307c'],
      rim: (
        <path
          {...LINE}
          stroke="#41506b"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          d={around(8, 46)
            .map(({ x, y }) => `M50 50L${x} ${y}`)
            .join('')}
        />
      ),
      scene: (
        <>
          <path
            fill="#8fc3ff"
            fillOpacity="0.4"
            {...BARE}
            d="M50 50L38 10H62ZM50 50L82 22L92 40ZM50 50L18 22L8 40ZM50 50L92 62L84 80ZM50 50L8 62L16 80Z"
          />
          <g transform="translate(50 56) scale(1.25)">
            <Rogue look={0} band="#e23b3b" startled />
            <ellipse fill="#7a2a22" {...BARE} cx="0" cy="8.6" rx="2.1" ry="2.5" />
          </g>
          <g transform="translate(25.5 53)">
            <Glove flip />
          </g>
          <g transform="translate(74.5 53)">
            <Glove />
          </g>
          <path {...LINE} stroke={INK} strokeWidth="5" d="M31 67Q50 86 69 67" />
          <path {...LINE} stroke="#dfe8f2" strokeWidth="3.2" strokeDasharray="2.6 4" d="M31 67Q50 86 69 67" />
        </>
      ),
    },
  ],
  [
    'team-effort',
    {
      metal: 'gold',
      ribbon: ['#0f5b46', '#f3d27a', '#0f5b46', '#f3d27a', '#0f5b46'],
      shape: 'M50 4C62 10 76 12 91 10C94 50 85 81 50 98C15 81 6 50 9 10C24 12 38 10 50 4Z',
      field: 'M50 12C61 17 73 19 84 18C86 50 78 75 50 89.5C22 75 14 50 16 18C27 19 39 17 50 12Z',
      enamel: ['#33b184', '#0b4f3c'],
      scene: (
        <>
          <path
            fill="#d7f5d0"
            fillOpacity="0.22"
            {...BARE}
            d="M50 50L40 0H60ZM50 50L100 14V40ZM50 50L0 14V40ZM50 50L100 60V84ZM50 50L0 60V84Z"
          />
          <path
            fill="#b9803f"
            d="M38 43C28 45 23 53 22 64L30 66C31 59 34 56 39 55ZM62 43C72 45 77 53 78 64L70 66C69 59 66 56 61 55Z"
          />
          <circle fill="#f6cfa6" cx="25.5" cy="67" r="3.6" />
          <circle fill="#f6cfa6" cx="74.5" cy="67" r="3.6" />
          <path fill="#dca45c" d="M39 41Q50 37 61 41Q66 62 69 92H31Q34 62 39 41Z" />
          <path {...LINE} stroke="#8a5a26" strokeWidth="1.3" d="M50 44V92" />
          <Peeper y={56} mouth="M-2.5 4.5H2.5" />
          <Peeper y={75} mouth="M-3 4.5L-1.5 3.5L0 4.5L1.5 3.5L3 4.5" />
          <path fill="#eebd7a" d="M50 46L40 39L36 45L45 50ZM50 46L60 39L64 45L55 50Z" />
          <circle fill="#f6cfa6" cx="50" cy="35" r="8.5" />
          <circle fill="#fff" {...BARE} cx="46.7" cy="34" r="2.3" />
          <circle fill="#fff" {...BARE} cx="53.3" cy="34" r="2.3" />
          <circle fill={INK} {...BARE} cx="47.2" cy="34.2" r="1.3" />
          <circle fill={INK} {...BARE} cx="52.8" cy="34.2" r="1.3" />
          <path fill="#6b3010" {...BARE} d="M50 37.5Q46 36 43.5 40.5Q48 42 50 40Q52 42 56.5 40.5Q54 36 50 37.5Z" />
          <path fill="#173a86" d="M40 29C40 17 44 13 50 13S60 17 60 29Q50 31.5 40 29Z" />
          <path fill="#173a86" d="M37 29.5Q50 33.5 63 29.5Q62 26.5 60 27Q50 29.5 40 27Q38 26.5 37 29.5Z" />
          <path fill="#e9eef7" {...BARE} d="M50 17l1.5 3.3 3.5.4-2.6 2.4.7 3.5-3.1-1.8-3.1 1.8.7-3.5-2.6-2.4 3.5-.4z" />
        </>
      ),
    },
  ],
  [
    'quick-work',
    {
      metal: 'copper',
      ribbon: ['#ffce3a', '#17142b', '#ffce3a', '#17142b', '#ffce3a', '#17142b', '#ffce3a'],
      shape: circle(50, 55, 42.5),
      field: circle(50, 55, 35),
      enamel: ['#ffe27a', '#f79a1e'],
      fittings: (
        <>
          <rect x="44" y="6" width="12" height="12" rx="2" />
          <rect x="39" y="4" width="22" height="7" rx="2.5" />
          <rect x="44" y="6" width="12" height="10" rx="2" transform="rotate(42 50 55)" />
          <rect x="44" y="6" width="12" height="10" rx="2" transform="rotate(-42 50 55)" />
        </>
      ),
      scene: (
        <>
          <Ticks count={12} radius={33} cy={55} color="#8a3a10" />
          <ellipse fill="#c9dcef" cx="50" cy="80" rx="25" ry="4.5" />
          <path {...LINE} stroke="#2c56b5" strokeWidth="7" d="M66 62C79 59 79 72 63 73" />
          <path {...LINE} stroke="#fff" strokeWidth="4" d="M66 62C79 59 79 72 63 73" />
          <path fill="#fff" stroke="#2c56b5" d="M29 58H70C70 73 63 80 49.5 80S29 73 29 58Z" />
          <path fill="#2c56b5" {...BARE} d="M31 66Q50 71 68.5 66L67.5 69.5Q50 74.5 32 69.5Z" />
          <ellipse fill="#9c4a1a" stroke="#2c56b5" cx="49.5" cy="58" rx="20.5" ry="4.5" />
          <path fill="#e5342b" stroke="#fff6d8" strokeWidth="1.8" d="M56 22L37 43H47.5L42 59L62 37H52L60 22Z" />
          <path {...LINE} stroke="#fff6d8" strokeWidth="2.4" d="M30 50Q26 45 30 41T30 33M69 51Q73 46 69 42T69 34" />
        </>
      ),
    },
  ],
  [
    'eleventh-hour',
    {
      metal: 'gold',
      ribbon: ['#4a2f96', '#b79cf0', '#4a2f96', '#b79cf0', '#4a2f96'],
      shape: circle(50, 57, 37),
      field: circle(50, 57, 30.5),
      enamel: ['#fffaf0', '#f4dfb4'],
      fittings: (
        <>
          <path d="M26 84L17 97L25 99L35 90ZM74 84L83 97L75 99L65 90Z" />
          <path d="M10 34C8 20 22 10 34 17Z" />
          <path d="M90 34C92 20 78 10 66 17Z" />
          <path d="M19 28L25 34L29 30L23 24ZM81 28L75 34L71 30L77 24Z" />
        </>
      ),
      scene: (
        <>
          <Ticks count={12} radius={28.5} cy={57} color="#4a2f96" />
          <ellipse fill="#f7a08e" fillOpacity="0.7" {...BARE} cx="33" cy="67" rx="5" ry="3.2" />
          <ellipse fill="#f7a08e" fillOpacity="0.7" {...BARE} cx="67" cy="67" rx="5" ry="3.2" />
          <path {...LINE} stroke={INK} strokeWidth="2.2" d="M31 58Q36.5 63 42 58" />
          <circle fill="#fff" stroke={INK} strokeWidth="1.5" cx="63.5" cy="57" r="5.6" />
          <circle fill={INK} {...BARE} cx="63" cy="58.5" r="2.6" />
          <path fill="#cbb6f2" stroke={INK} strokeWidth="1.5" d="M57.9 57A5.6 5.6 0 0 1 69.1 57Q63.5 55 57.9 57Z" />
          <path {...LINE} stroke="#d8332f" strokeWidth="3.6" d="M50 62L41 46.5" />
          <path {...LINE} stroke={INK} strokeWidth="2.4" d="M50 62V37" />
          <circle fill="#f3cf73" stroke={INK} strokeWidth="1.2" cx="50" cy="62" r="3" />
          <ellipse fill="#8c2636" stroke={INK} strokeWidth="1.3" cx="50" cy="75" rx="5" ry="6" />
          <ellipse fill="#f2808a" {...BARE} cx="50" cy="78.3" rx="3.2" ry="2.3" />
        </>
      ),
      over: (
        <>
          <path fill="#5a3bb4" d="M22 34C28 14 48 4 66 9C84 14 94 30 93 53C87 46 81 40 76 36C60 26 38 26 22 34Z" />
          <path
            fill="#ffd75e"
            {...BARE}
            d="M44 13l1.5 3.2 3.5.4-2.6 2.4.7 3.5-3.1-1.8-3.1 1.8.7-3.5-2.6-2.4 3.5-.4zM66 15l1.2 2.5 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3zM82 27l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.2-2 1.2.4-2.3-1.7-1.6 2.3-.3z"
          />
          <path fill="#fff" d="M19 35Q19 29 25 28Q50 18 76 31Q81 34 78 39Q75 42 71 40Q50 29 27 38Q20 40 19 35Z" />
          <circle fill="#fff" cx="92.5" cy="55" r="6" />
        </>
      ),
    },
  ],
  [
    'hot-on-the-trail',
    {
      metal: 'copper',
      ribbon: ['#a51d14', '#f26a1b', '#ffd24a', '#f26a1b', '#a51d14'],
      shape:
        'M50 1C54 15 71 21 78 37C82 33 82.5 28 81 22C93 35 98 51 93 67C88 87 70 98 50 98C30 98 12 87 7 67C2 50 9 36 20 25C20 33 23 37 27 39C28 23 45 17 50 1Z',
      field:
        'M51 15C55 25 68 31 74.5 45C80 44 84 41 85.5 37C89 47 89 57 86.5 65C82 82 67 91 50 91C33 91 18 82 13.5 65C11 55 13 46 17 40C20 44 25 46 32 46C32 32 47 27 51 15Z',
      enamel: ['#ffd23f', '#dd2a1b'],
      scene: (
        <>
          <path
            fill="#ffe98a"
            fillOpacity="0.75"
            {...BARE}
            d="M50 26C54 36 70 42 76 60C82 80 66 92 50 92S18 80 24 60C28 46 46 40 50 26Z"
          />
          <path
            fill="#6e3217"
            d="M35 51C22 50 18 66 22 80C24 87 32 85 34 78L39 62ZM65 51C78 50 82 66 78 80C76 87 68 85 66 78L61 62Z"
          />
          <path fill="#c97c3d" d="M34 54C35 44 65 44 66 54C68 66 66 76 61 82C56 88 44 88 39 82C34 76 32 66 34 54Z" />
          <path fill="#f3c795" {...BARE} d="M50 63C62 63 66 72 62 79Q58 85 50 80Q42 85 38 79C34 72 38 63 50 63Z" />
          <path fill="#f2697a" stroke={INK} strokeWidth="1" d="M46 81Q50 79 54 81V86Q50 91 46 86Z" />
          <path {...LINE} stroke={INK} strokeWidth="1.5" d="M50 72V78M50 78Q45 83 41 78M50 78Q55 83 59 78" />
          <circle fill="#ff3b1f" fillOpacity="0.28" {...BARE} cx="50" cy="69" r="12" />
          <ellipse fill="#ff4326" stroke="#7d130b" strokeWidth="1.2" cx="50" cy="69" rx="7" ry="5" />
          <ellipse fill="#ffe2a8" {...BARE} cx="47.5" cy="67" rx="2.3" ry="1.4" />
          <ellipse fill="#fff" {...BARE} cx="42" cy="60" rx="4" ry="3.8" />
          <ellipse fill="#fff" {...BARE} cx="58" cy="60" rx="4" ry="3.8" />
          <circle fill={INK} {...BARE} cx="43" cy="61.3" r="2.1" />
          <circle fill={INK} {...BARE} cx="57" cy="61.3" r="2.1" />
          <path
            fill="#a65c28"
            {...BARE}
            d="M37.5 60Q39 55 46.5 57.5L46 59.5Q41 58 37.5 60ZM62.5 60Q61 55 53.5 57.5L54 59.5Q59 58 62.5 60Z"
          />
          <path fill="#7d8c4a" d="M33 53C33 39 42 35 50 35S67 39 67 53Q50 47 33 53Z" />
          <path
            {...LINE}
            stroke="#4d5a2a"
            strokeWidth="1.2"
            d="M42 37Q39 43 39 50M50 35V48.5M58 37Q61 43 61 50M35 45Q50 39 65 45"
          />
          <path fill="#93a35a" d="M29 55Q33 48 50 48Q67 48 71 55Q60 53 50 53T29 55Z" />
          <path fill="#a51d14" d="M50 35L43 31V39ZM50 35L57 31V39Z" />
        </>
      ),
    },
  ],
  [
    'picture-postcard',
    {
      metal: 'gold',
      ribbon: ['#2c56b5', '#fff', '#d8332f', '#fff', '#2c56b5'],
      shape: stamp(),
      field: 'M18 22H82V86H18Z',
      enamel: ['#58b7ea', '#fff0c4'],
      scene: (
        <>
          <path fill="#fff" fillOpacity="0.85" {...BARE} d="M56 34q2-6 8-4q4-5 9 0q6 0 5 5H56z" />
          <path fill="#3f97c9" {...BARE} d="M10 72H90V90H10Z" />
          <path {...LINE} stroke="#2a6fae" strokeWidth="1.8" d="M14 52Q22 64 28 46M42 44Q52 68 62 44" />
          <path fill="#e7cfa0" d="M26 74V42L28 38V32L31 27L34 32L37 32L40 27L43 32V38L45 42V74Z" />
          <path fill="#e7cfa0" d="M61 74V42L63 38V32L66 27L69 32L72 32L75 27L78 32V38L80 42V74Z" />
          <path fill="#3f7fc0" d="M44 41H62V45H44Z" />
          <path fill="#7a5a36" {...BARE} d="M31 47h3.5v7H31zM37 47h3.5v7H37zM31 57h3.5v6H31zM37 57h3.5v6H37z" />
          <path fill="#d8332f" d="M14 66H84V71H14Z" />
          <path fill="#7f8bb3" d="M52 90C50 78 50 70 54 63C49 52 57 43 67 44C78 45 81 54 80 62C88 70 92 78 92 92Z" />
          <path fill="#3aa58c" {...BARE} d="M53.5 65Q66 71 80.5 63Q83 67 84 70Q66 79 51.5 72Q52 68 53.5 65Z" />
          <path fill="#8a55b5" {...BARE} d="M51.5 72Q66 79 84 70L86 74Q66 85 51 77Z" />
          <path fill="#f2a53a" stroke="#7a3d0d" strokeWidth="1.1" d="M54 53L41 58.5L54.5 61.5Z" />
          <ellipse fill="#fff" {...BARE} cx="53.8" cy="53" rx="2.6" ry="2" />
          <circle fill="#ff8a1f" stroke={INK} strokeWidth="1.3" cx="64.5" cy="54.5" r="5.2" />
          <circle fill={INK} {...BARE} cx="63" cy="54.5" r="2.5" />
          <circle fill="#fff" {...BARE} cx="62.3" cy="53.6" r="0.9" />
          <g {...LINE} stroke="#2b2440" strokeOpacity="0.6" strokeWidth="1.2">
            <circle cx="24" cy="29" r="9" fill="none" />
            <path fill="none" d="M33 25q3-2.5 6 0t6 0 6 0 6 0M33 29.5q3-2.5 6 0t6 0 6 0 6 0" />
          </g>
        </>
      ),
    },
  ],
  [
    'sharp-eye',
    {
      metal: 'gold',
      ribbon: ['#d8332f', '#fff', '#2c56b5', '#ffd75e', '#2c56b5', '#fff', '#d8332f'],
      shape: circle(47, 43, 38),
      field: circle(47, 43, 31.5),
      enamel: ['#ffd9b5', '#ee9f73'],
      fittings: <path d="M69 71L75 65L83 73L77 79Z" />,
      scene: (
        <>
          <path fill="#6b3010" d="M21 27Q40 10 68 20Q72 22 70 26Q46 20 25 33Q20 32 21 27Z" />
          <path fill="#fff" stroke={INK} strokeWidth="2" d="M16 47Q46 16 79 46Q48 73 16 47Z" />
          <circle fill="#d8332f" {...BARE} cx="48" cy="46" r="14.5" />
          <circle fill="#fff" {...BARE} cx="48" cy="46" r="11" />
          <circle fill="#2c7be0" {...BARE} cx="48" cy="46" r="7.8" />
          <circle fill={INK} {...BARE} cx="48" cy="46" r="4.2" />
          <circle fill="#fff" {...BARE} cx="51" cy="42" r="2.5" />
          <path fill="#ee9f73" {...BARE} d="M14 47Q46 14 81 46L78 41Q48 20 17 42Z" />
          <path
            {...LINE}
            stroke={INK}
            strokeWidth="2.4"
            d="M16 47Q46 16 79 46M22 39L18 35M30 33.5L27 28.5M66 34L69 29.5M74 40L78 36"
          />
          <path {...LINE} stroke="#b05f3a" strokeWidth="1.6" d="M26 62Q46 74 68 61" />
        </>
      ),
      over: (
        <>
          <path fill="#7a2f1a" d="M76 78L82 72L98 89Q100 93 97 96Q93 99 90 96Z" />
          <path {...LINE} stroke="#d98a5b" strokeWidth="1.8" d="M83 77L94 89" />
        </>
      ),
    },
  ],
  [
    'on-the-case',
    {
      metal: 'gold',
      ribbon: ['#d8332f', '#fff3d2', '#d8332f', '#fff3d2', '#d8332f'],
      shape: 'M19 10H81Q91 10 91 20V64Q91 74 81 74H19Q9 74 9 64V20Q9 10 19 10Z',
      field: 'M20 16H80Q85 16 85 21V63Q85 68 80 68H20Q15 68 15 63V21Q15 16 20 16Z',
      enamel: ['#fffdf6', '#f1e2bd'],
      fittings: (
        <>
          <path {...LINE} stroke="#fff3d2" strokeWidth="8" d="M38 72L31 85L18 82M61 72L74 80L70 91" />
          <path {...LINE} stroke="#2c56b5" strokeWidth="5.5" d="M38 72L31 85L18 82M61 72L74 80L70 91" />
          <path fill="#e23b32" stroke="#fff3d2" d={SHOE} transform="translate(17 82) rotate(78)" />
          <path fill="#e23b32" stroke="#fff3d2" d={SHOE} transform="translate(70 90)" />
        </>
      ),
      scene: (
        <>
          <path fill="#e23b32" d="M10 10H90V34Q50 37 10 34Z" />
          <ellipse fill="#fff" {...BARE} cx="41" cy="27" rx="6" ry="6.3" />
          <ellipse fill="#fff" {...BARE} cx="59" cy="27" rx="6" ry="6.3" />
          <circle fill={INK} {...BARE} cx="43.5" cy="28" r="2.9" />
          <circle fill={INK} {...BARE} cx="61.5" cy="28" r="2.9" />
          <path {...LINE} stroke={INK} strokeWidth="2.6" d="M34 19L46 22.5M66 19L54 22.5" />
          <path
            {...LINE}
            stroke="#173a86"
            strokeWidth="6.5"
            d="M42 43.5Q50 38 55.5 43Q58 49 49 51.5Q60 52 57.5 59Q51 66 42 60"
          />
          <path {...LINE} stroke="#d8332f" strokeWidth="2.6" d="M21 46l3 3.5 5-7M21 57l3 3.5 5-7" />
          <path {...LINE} stroke="#b9a77c" strokeWidth="2" d="M70 44H78M70 50.5H78M70 57H74" />
          <path fill="#d9c797" d="M85 57L74 68H85Z" />
        </>
      ),
      over: (
        <>
          <path fill="none" stroke="#17142b" strokeWidth="6" strokeLinecap="round" d="M28 7V18M72 7V18" />
          <path fill="none" stroke="#e9eef7" strokeWidth="3.5" strokeLinecap="round" d="M28 7V18M72 7V18" />
        </>
      ),
    },
  ],
]);

const UNKNOWN: MedalDesign = {
  metal: 'silver',
  ribbon: ['#4a5166', '#c3c8d4', '#4a5166'],
  shape: circle(50, 50, 46.5),
  field: circle(50, 50, 37),
  enamel: ['#7c86a3', '#3b435a'],
  scene: <path fill="#e9eef7" d={star(5, 24, 10)} />,
};

export const hasDesign = (id: string): boolean => DESIGNS.has(id);

export const designFor = (id: string): MedalDesign => DESIGNS.get(id) ?? UNKNOWN;
