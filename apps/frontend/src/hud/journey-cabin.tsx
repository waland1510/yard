import { type CSSProperties, memo } from 'react';
import { wording } from '../i18n/wording';
import type { Journey } from '../stores/journey-store';
import { DashRaccoon, FrontSeat, Handlebars } from './journey-cabin-toronto';

const t = wording().table.cabin;

const BOATS: Partial<Record<Journey['theme'], string>> = {
  barbie: t.pinkBoat,
  'hunger-games': t.capitolBoat,
  toronto: 'SLOW GOOSE',
};

const styled = (properties: Record<string, string | number>) => properties as CSSProperties;

export const Cabin = memo(function Cabin({ journey, built }: { journey: Journey; built: boolean }) {
  const { ride, theme, hushed } = journey;
  const magic = theme === 'harry-potter' && ride !== 'bus';
  return (
    <div className="journey-cabin" aria-hidden="true">
      {magic || (theme === 'barbie' && ride === 'underground') ? (
        <Whirl ride={ride} theme={theme} />
      ) : built ? (
        ride === 'underground' && (
          <div className="train-header" data-bare="true">
            <LineMap place={journey.place} />
          </div>
        )
      ) : (
        <Drawn journey={journey} />
      )}
      {hushed && <Newspaper />}
    </div>
  );
});

function Drawn({ journey }: { journey: Journey }) {
  const { ride, theme, hushed, place } = journey;
  if (ride === 'bus') return <TopDeck journey={journey} />;
  if (ride === 'underground') return <Carriage place={place} front={theme === 'toronto'} />;
  if (ride === 'river') return <Deck name={BOATS[theme] ?? t.boat} />;
  return (
    <>
      <PassingLights />
      <Seat theme={theme} hushed={hushed} />
    </>
  );
}

function Seat({ theme, hushed }: Pick<Journey, 'theme' | 'hushed'>) {
  if (theme === 'hunger-games') return <Chariot />;
  if (theme === 'toronto') return <Handlebars />;
  return <Cab doll={theme === 'barbie'} hushed={hushed} />;
}

const LIGHTS = [
  { x: -46, y: -26, tint: '#ffca72' },
  { x: 48, y: -22, tint: '#ffca72' },
  { x: -52, y: 4, tint: '#fff2cf' },
  { x: 54, y: 7, tint: '#ff5a45' },
  { x: -38, y: -34, tint: '#ffb45a' },
  { x: 40, y: -36, tint: '#ffe2a6' },
  { x: 56, y: -8, tint: '#8fd2ff' },
  { x: -58, y: -10, tint: '#ff7a5c' },
];

function PassingLights() {
  return (
    <div className="journey-lights">
      {LIGHTS.map(({ x, y, tint }, i) => (
        <i
          key={`${x}:${y}`}
          style={styled({
            '--x': `${x}vw`,
            '--y': `${y}vh`,
            '--tint': tint,
            '--turn': `${Math.atan2(y, x)}rad`,
            '--late': `${i * -0.137}s`,
          })}
        />
      ))}
    </div>
  );
}

const SWEEP = { from: -1.32, to: 1.12, seconds: 0.9 };
const PIVOTS = [24, 60];

/** Scattered evenly, each knowing when the blade reaches it. */
const DROPS = Array.from({ length: 84 }, (_, i) => {
  const x = (i * 61.8034) % 100;
  const y = (i * 37.71 + (i % 5) * 3.1) % 100;
  const pivot = PIVOTS[x < 46 ? 0 : 1];
  const angle = Math.atan2((x - pivot) * 1.9, 108 - y);
  const reach = Math.min(1, Math.max(0, (angle - SWEEP.from) / (SWEEP.to - SWEEP.from)));
  return { x, y, size: 3 + ((i * i * 7) % 13) * 0.9, reach: reach * SWEEP.seconds - SWEEP.seconds * 2 };
});

function WetGlass() {
  return (
    <div className="journey-glass">
      {DROPS.map(({ x, y, size, reach }, i) => (
        <i
          key={x}
          style={styled({
            left: `${x}%`,
            top: `${y}%`,
            width: size,
            height: size * (1.1 + (i % 3) * 0.3),
            animationDelay: `${reach}s`,
          })}
        />
      ))}
      {PIVOTS.map((pivot) => (
        <b key={pivot} style={{ left: `${pivot}%` }} />
      ))}
    </div>
  );
}

function Cab({ doll, hushed }: { doll: boolean; hushed: boolean }) {
  return (
    <>
      {!doll && <WetGlass />}
      <div className="cab-pillar" data-side="left" />
      <div className="cab-pillar" data-side="right" />
      <div className="cab-roof" />
      <div className="cab-dash" />
      <Driver doll={doll} />
      {!doll && !hushed && <div className="cab-indicator" />}
      {!doll && (
        <div className="cab-licence">
          <b>163</b>
          <span>{t.licence}</span>
        </div>
      )}
      {!doll && (
        <div className="cab-meter">
          <span>{hushed ? t.offDuty : t.hired}</span>
          <div>
            <ol>
              {(hushed ? ['--.--'] : ['£3.80', '£4.20', '£4.60', '£5.00', '£5.40']).map((fare) => (
                <li key={fare}>{fare}</li>
              ))}
            </ol>
          </div>
        </div>
      )}
      <Mirror doll={doll} />
    </>
  );
}

function Mirror({ doll }: { doll: boolean }) {
  const skin = doll ? '#f6c9a8' : '#d99f7c';
  const brow = doll ? '#c98a3c' : '#8d8679';
  return (
    <svg aria-hidden="true" className="cab-mirror" viewBox="0 0 340 132">
      <defs>
        <clipPath id="cab-mirror-glass">
          <rect x="14" y="34" width="312" height="84" rx="26" />
        </clipPath>
        <linearGradient id="cab-mirror-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05070c" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#05070c" stopOpacity="0" />
          <stop offset="1" stopColor="#1b2a40" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path d="M160-60h20V0l5 32h-30l5-32z" className="cab-mirror-arm" />
      <rect x="4" y="24" width="332" height="104" rx="34" className="cab-mirror-frame" />
      <g clipPath="url(#cab-mirror-glass)">
        <rect width="340" height="132" fill={doll ? '#ffd3ea' : '#33506e'} />
        {doll ? (
          <>
            <path d="M30 132q-6-112 140-112t140 112z" fill="#ffd05a" />
            <path d="M74 132V74q20-36 96-36t96 36v58z" fill={skin} />
            <path d="M66 96q0-68 104-68t104 68q-24-44-92-46-68 2-116 46z" fill="#ffdf7e" />
          </>
        ) : (
          <>
            <path d="M62 132V60q0-40 108-40t108 40v72z" fill={skin} />
            <path d="M60 78q-14 24 0 54H40V60zM280 78q14 24 0 54h20V60z" fill="#8f8a80" />
            <path d="M44 34h252l-6 24q-120-20-240 0z" fill="#3b3a36" />
            <path d="M40 56q130-24 260 0l-8 12q-122-22-244 0z" fill="#23221f" />
          </>
        )}
        <path d="M160 92q10 28 0 40h22q-10-14-2-40z" fill="#000" opacity="0.13" />
        {[112, 228].map((x, i) => (
          <g key={x} className="cab-eye" data-side={i ? 'right' : 'left'} style={{ transformOrigin: `${x}px 94px` }}>
            <ellipse cx={x} cy="94" rx="27" ry={doll ? 15 : 12} fill="#fdf8ee" />
            <g className="cab-pupil">
              <circle cx={x} cy="94" r={doll ? 12 : 10} fill={doll ? '#3f8fd0' : '#5b7a4a'} />
              <circle cx={x} cy="94" r="5" fill="#111" />
              <circle cx={x + 4} cy="89" r="3" fill="#fff" />
            </g>
            <path d={`M${x - 29} 92q29-24 58 0-29-13-58 0z`} fill={doll ? '#ff7fbd' : '#b97f60'} />
            {doll && (
              <path
                d={`M${x - 30} 90l-8-9m14 3l-5-11m15 7l-1-12m16 12l3-12m10 16l8-10`}
                stroke="#3a2230"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            )}
          </g>
        ))}
        {[112, 228].map((x, i) => (
          <path
            key={x}
            className="cab-brow"
            data-side={i ? 'right' : 'left'}
            d={i ? `M${x - 26} 74q26-16 56 2` : `M${x + 26} 74q-26-16-56 2`}
            stroke={brow}
            strokeWidth={doll ? 5 : 9}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {!doll && (
          <path
            d="M70 92l-12-6m12 12l-13 3M270 92l12-6m-12 12l13 3M92 114q20 7 38 0M210 114q18 7 38 0"
            stroke="#a8714f"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        )}
        <rect width="340" height="132" fill="url(#cab-mirror-shade)" />
        <path d="M250 30l34 0-60 96h-30z" fill="#fff" opacity="0.1" />
      </g>
    </svg>
  );
}

function Driver({ doll }: { doll: boolean }) {
  return (
    <svg aria-hidden="true" className="cab-driver" viewBox="0 0 420 420">
      {doll ? (
        <>
          <path d="M24 420q0-120 122-140h128q122 20 122 140z" fill="#ff6fb5" />
          <path d="M176 292v-60h68v60q-34 22-68 0z" fill="#e8b592" />
          <ellipse cx="210" cy="158" rx="84" ry="96" fill="#ffd45e" />
          <path d="M210 76q70 10 78 96 10 90-34 190-26 30-54 4 40-120 10-206z" fill="#f4bb3c" />
          <path d="M178 112q32 16 66 0l8 22q-42 20-84 0z" fill="#ff3fa4" />
        </>
      ) : (
        <>
          <path d="M6 420q4-128 130-150h148q126 22 130 150z" fill="#1c222b" />
          <path d="M136 270q74 40 148 0l12 26q-86 48-172 0z" fill="#2c3542" />
          <path d="M164 282v-70h92v70q-46 28-92 0z" fill="#8b5f48" />
          <path d="M112 162q-18-4-16 22 4 26 24 24zM308 162q18-4 16 22-4 26-24 24z" fill="#9c6b51" />
          <path d="M112 128h196q8 116-98 118T112 128z" fill="#6d6a63" />
          <path d="M98 142q-10-92 112-94t112 94q-112-34-224 0z" fill="#46433b" />
          <path d="M98 142q112-34 224 0l2 16q-114-30-228 0z" fill="#2e2c27" />
          <path d="M210 48v68M140 62q-22 34-24 64M280 62q22 34 24 64" stroke="#5b574c" strokeWidth="4" fill="none" />
          <path d="M414 420q-4-128-130-150" stroke="#ffb765" strokeOpacity="0.45" strokeWidth="5" fill="none" />
          <path d="M322 142q4-60-52-84" stroke="#ffb765" strokeOpacity="0.4" strokeWidth="4" fill="none" />
        </>
      )}
    </svg>
  );
}

const TEAM = [
  { x: 410, side: 'left' },
  { x: 590, side: 'right' },
] as const;
const PLUME = [-40, -20, 0, 20, 40];

function Chariot() {
  return (
    <svg aria-hidden="true" className="chariot-team" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice">
      {TEAM.map(({ x, side }) => (
        <g key={side} className="chariot-horse" data-side={side}>
          <ellipse cx={x} cy="250" rx="62" ry="78" fill="#8a4a2a" />
          <path d={`M${x - 52} 215q52-26 104 0v50q-52 20-104 0z`} fill="#0f6b66" stroke="#e2b04c" strokeWidth="5" />
          <path d={`M${x - 22} 204q-6-72 22-114 28 42 22 114z`} fill="#7a3f24" />
          <path d={`M${x - 17} 98l3-24 12 18zM${x + 17} 98l-3-24-12 18z`} fill="#6b3620" />
          <path d={`M${x} 100v98`} stroke="#f0e6cf" strokeWidth="12" strokeDasharray="10 5" strokeLinecap="round" />
          {PLUME.map((turn, i) => (
            <path
              key={turn}
              d="M0 0q-9-34 0-64 9 30 0 64z"
              transform={`translate(${x} 86) rotate(${turn})`}
              fill={i % 2 ? '#f0a32e' : '#1d7a70'}
            />
          ))}
          <path
            d={`M${x - 14} 124L${side === 'left' ? 452 : 532} 400M${x + 14} 124L${side === 'left' ? 468 : 548} 400`}
            stroke="#3a2219"
            strokeWidth="4"
          />
        </g>
      ))}
      <path d="M-20 420V372Q500 250 1020 372V420z" fill="#0f6b66" />
      <path d="M-20 398Q500 278 1020 398" stroke="#0a4a46" strokeWidth="7" fill="none" />
      <path d="M-20 372Q500 250 1020 372" stroke="#e2b04c" strokeWidth="22" fill="none" />
    </svg>
  );
}

const ROUTES: Partial<Record<Journey['theme'], { day: readonly number[]; night: string }>> = {
  classic: { day: [9, 11, 14, 24, 38, 73, 88], night: 'N' },
  toronto: { day: [501], night: '301' },
};

function TopDeck({ journey: { theme, place, destination, hushed } }: { journey: Journey }) {
  const wizarding = theme === 'harry-potter';
  const routes = ROUTES[theme];
  return (
    <>
      <div className="deck-window">
        <PassingLights />
        {theme === 'classic' && <WetGlass />}
        <span className="deck-pillar" />
      </div>
      <div className="deck-bulbs">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="deck-blind">
        {routes && <b>{hushed ? routes.night : routes.day[destination % routes.day.length]}</b>}
        <span>{hushed ? t.notInService : place}</span>
      </div>
      <div className="deck-stopping">{wizarding ? t.brace : t.stopping}</div>
      <svg aria-hidden="true" className="deck-cord" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <path d="M0 8q125 26 250 0t250 0 250 0 250 0" />
      </svg>
      <div className="deck-rail" />
      {theme === 'toronto' && <DashRaccoon />}
    </>
  );
}

function Carriage({ place, front }: { place: string; front: boolean }) {
  return (
    <>
      {front ? <FrontSeat /> : <Doors />}
      <div className="train-header">
        <LineMap place={place} />
      </div>
    </>
  );
}

function Doors() {
  return (
    <>
      <div className="train-door" data-side="left">
        <span className="train-window" />
      </div>
      <div className="train-door" data-side="right">
        <span className="train-window" />
        <span className="train-sticker">{t.doors}</span>
      </div>
      <div className="train-pole" data-side="left" />
      <div className="train-pole" data-side="right" />
    </>
  );
}

function LineMap({ place }: { place: string }) {
  return (
    <div className="train-line">
      <i />
      <i />
      <i />
      <i data-next="true">
        <span>{place}</span>
      </i>
      <i />
      <em />
    </div>
  );
}

function Deck({ name }: { name: string }) {
  return (
    <>
      <div className="boat-mist" />
      <svg aria-hidden="true" className="boat-gulls" viewBox="0 0 400 200">
        {[
          [90, 92, 1],
          [214, 48, 0.62],
          [300, 104, 0.45],
        ].map(([x, y, size]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
            <g className="boat-gull">
              <path d="M-52-10Q-24-34 0 0 24-34 52-10 22-16 4 10h-8Q-22-16-52-10z" fill="#f4f2ea" />
              <path d="M-52-10q14-10 24-9l-6 5zM52-10q-14-10-24-9l6 5z" fill="#39414d" />
            </g>
          </g>
        ))}
      </svg>
      <div className="boat-lantern">
        <i />
      </div>
      <div className="boat-hull">
        <svg aria-hidden="true" className="boat-rail" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
          <g className="boat-paint">
            <path d="M0 178q800-54 1600 0v122H0z" />
          </g>
          <path d="M0 214q800-54 1600 0" className="boat-trim" />
          {[80, 330, 580, 1020, 1270, 1520].map((x) => {
            const top = 178 - 27 * (1 - ((x - 800) / 800) ** 2);
            return <rect key={x} x={x - 9} y={top - 92} width="18" height="100" rx="6" className="boat-post" />;
          })}
          <path d="M-20 92q820-54 1640 0" className="boat-handrail" />
          <path d="M-20 136q820-54 1640 0" className="boat-wire" />
          <g transform="translate(455 142) rotate(-4)" className="boat-ring">
            <circle r="74" />
            <circle r="74" className="boat-ring-bands" />
            <path id="boat-name" d="M-74 0a74 74 0 0 1 148 0" fill="none" stroke="none" />
            <text>
              <textPath href="#boat-name" startOffset="50%">
                {name}
              </textPath>
            </text>
          </g>
        </svg>
      </div>
    </>
  );
}

const SPARKS = Array.from({ length: 26 }, (_, i) => ({
  turn: (i * 137.5) % 360,
  late: -((i * 0.377) % 1.3),
  size: 3 + ((i * 5) % 7),
}));

function Whirl({ ride, theme }: Pick<Journey, 'ride' | 'theme'>) {
  return (
    <>
      <div className="whirl-ring" />
      <div className="whirl-ring" data-back="true" />
      <div className="whirl-sparks">
        {SPARKS.map(({ turn, late, size }) => (
          <i
            key={turn}
            style={styled({ '--turn': `${turn}deg`, width: size * 4, height: size, animationDelay: `${late}s` })}
          />
        ))}
      </div>
      {theme === 'harry-potter' && ride === 'underground' && <Hearth />}
      {theme === 'harry-potter' && ride === 'river' && <Boot />}
      {theme === 'barbie' && <Heels />}
    </>
  );
}

/** A row of tongues, each leaning a little and none the same height as its neighbour. */
function flames(base: number, tallest: number): string {
  const tongues = Array.from({ length: 14 }, (_, i) => {
    const height = tallest * (0.5 + ((i * 37) % 50) / 100);
    const lean = ((i * 13) % 30) - 15;
    return `c14 -${height * 0.1} ${14 + lean} -${height * 0.5} ${36 + lean} -${height} c4 ${height * 0.42} 26 ${height * 0.7} ${36 - lean} ${height}`;
  });
  return `M0 300V${base}${tongues.join('')}V300z`;
}

const FIRE = [
  { tint: '#0c7a35', path: flames(212, 205) },
  { tint: '#22c55e', path: flames(238, 150) },
  { tint: '#c4ffab', path: flames(268, 92) },
];

function Hearth() {
  return (
    <>
      <div className="hearth-stone" />
      <svg aria-hidden="true" className="hearth-fire" viewBox="0 0 1000 300" preserveAspectRatio="none">
        {FIRE.map(({ tint, path }) => (
          <path key={tint} fill={tint} d={path} />
        ))}
      </svg>
    </>
  );
}

function Boot() {
  return (
    <svg aria-hidden="true" className="whirl-prop" viewBox="0 0 420 330">
      <path d="M96 20q60-22 122 2l8 130q104 30 152 74 28 28 14 64H92q-18-110 4-270z" fill="#6b4426" />
      <path d="M96 20q60-22 122 2l2 26q-62-20-126 0z" fill="#8a5b35" />
      <path d="M84 290h312q6 34-14 34H96q-14 0-12-34z" fill="#2a1a10" />
      <path d="M226 152q104 30 152 74 20 20 18 44-70-70-172-62z" fill="#7d5130" />
      <path d="M140 88l84 14M138 124l88 10M140 160l92 6" stroke="#e8d7b0" strokeWidth="7" strokeLinecap="round" />
      <path d="M224 100q44-34 50 6t-46 30" stroke="#e8d7b0" strokeWidth="6" fill="none" />
      <path d="M116 212q18 14 40 8M308 246l24 20" stroke="#4a2d18" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Heels() {
  return (
    <svg aria-hidden="true" className="whirl-prop" viewBox="0 0 560 330">
      {[0, 270].map((x) => (
        <g key={x} transform={`translate(${x} 0) rotate(${x ? 5 : -5} 145 330)`}>
          <path d="M92 330q-6-120 28-190h50q34 70 28 190z" fill="#f3c3a2" />
          <path d="M84 214q-8-150 61-190 69 40 61 190-20 24-32-20-29-56-58 0-12 44-32 20z" fill="#ff2f92" />
          <path d="M108 122q8-60 37-80" stroke="#ffc2e0" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M145 96q-24-26-6-32 6-2 6 6 0-8 6-6 18 6-6 32z" fill="#ffe3f1" />
        </g>
      ))}
    </svg>
  );
}

function Newspaper() {
  return (
    <div className="journey-paper">
      <div>
        <strong>{t.headline}</strong>
        <span />
        <span />
        <span />
      </div>
      <div>
        <em>{t.story}</em>
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
