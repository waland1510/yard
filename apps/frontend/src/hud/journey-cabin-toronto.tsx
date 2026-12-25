const FUR = '#8b8f98';
const MASK = '#24262c';
const PALE = '#eceae2';

function RaccoonBack() {
  return (
    <>
      <path d="M-26 118q-78-10-70-78" stroke={FUR} strokeWidth="30" strokeLinecap="round" fill="none" />
      <path
        d="M-26 118q-78-10-70-78"
        stroke={MASK}
        strokeWidth="30"
        strokeDasharray="15 17"
        strokeDashoffset="-22"
        fill="none"
      />
      <path d="M-58 150q-8-104 58-104t58 104z" fill={FUR} />
      <g className="raccoon-head">
        {[-34, 34].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-32" r="17" fill={FUR} />
            <circle cx={x} cy="-30" r="10" fill={MASK} />
          </g>
        ))}
        <ellipse cy="8" rx="52" ry="44" fill={FUR} />
      </g>
    </>
  );
}

const DONUTS = [
  { x: 552, y: 236, icing: '#f08bb4' },
  { x: 594, y: 232, icing: '#6b3f24' },
  { x: 636, y: 236, icing: '#f6e7c4' },
];

function Basket() {
  return (
    <>
      <path d="M528 236V166h138v70z" fill="#f3d0bf" stroke="#d99c84" strokeWidth="4" />
      {DONUTS.map(({ x, y, icing }) => (
        <ellipse key={x} cx={x} cy={y} rx="15" ry="11" fill="none" stroke={icing} strokeWidth="13" />
      ))}
      <g transform="translate(436 174)">
        <RaccoonBack />
      </g>
      <path d="M356 250h330l-30 170H386z" fill="#d9992a" />
      <path
        d="M364 288h314M371 326h300M378 364h286M400 250l14 170M446 250l8 170M494 250v170M548 250v170M596 250l-8 170M642 250l-14 170"
        stroke="#9a6414"
        strokeWidth="7"
      />
      <path d="M350 250h342" stroke="#f0b544" strokeWidth="18" strokeLinecap="round" />
    </>
  );
}

const MITTENS = [
  { side: 'left', colour: '#b3262a' },
  { side: 'right', colour: '#2f6f8f' },
] as const;

export function Handlebars() {
  return (
    <svg aria-hidden="true" className="bike-bars" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice">
      <Basket />
      <path d="M500 420V318" stroke="#1b8389" strokeWidth="34" />
      <path d="M128 372q40-60 150-52 120 10 222 0 102 10 222 0 110-8 150 52" className="bike-bar" />
      <rect x="474" y="296" width="52" height="42" rx="12" fill="#23292e" />
      <path d="M640 306a36 34 0 0 1 72 0z" fill="#e2b84e" />
      <path d="M632 306h88" stroke="#c3c9cc" strokeWidth="9" strokeLinecap="round" />
      <circle cx="676" cy="268" r="8" fill="#c3c9cc" />
      {MITTENS.map(({ side, colour }) => (
        <g key={side} transform={side === 'left' ? undefined : 'matrix(-1 0 0 1 1000 0)'}>
          <path d="M60 440l44-60 66 40-20 40z" fill="#46566b" />
          <path d="M84 402l34-46 62 42-26 44z" fill={PALE} />
          <path d="M112 366q18-60 74-62 52 4 40 48-14 44-64 54z" fill={colour} />
          <path d="M190 392q42 6 52-22 0-20-24-16z" fill={colour} />
        </g>
      ))}
    </svg>
  );
}

export function DashRaccoon() {
  return (
    <svg aria-hidden="true" className="dash-raccoon" viewBox="-110 -60 220 214">
      <ellipse cy="148" rx="66" ry="13" fill="#17191c" />
      <path d="M-46 142q-6-90 46-90t46 90q-46 14-92 0z" fill={FUR} />
      <path d="M44 128q56-6 44-66" stroke={FUR} strokeWidth="24" strokeLinecap="round" fill="none" />
      <path d="M44 128q56-6 44-66" stroke={MASK} strokeWidth="24" strokeDasharray="12 14" fill="none" />
      <g className="raccoon-head">
        {[-32, 32].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-30" r="16" fill={FUR} />
            <circle cx={x} cy="-28" r="9" fill={MASK} />
          </g>
        ))}
        <ellipse cy="10" rx="50" ry="43" fill={FUR} />
        <path d="M-46 4q46-20 92 0-4 28-26 24-20-8-40 0-22 4-26-24z" fill={MASK} />
        <ellipse cy="30" rx="21" ry="17" fill={PALE} />
        <ellipse cy="22" rx="8" ry="6" fill={MASK} />
        {[-22, 22].map((x) => (
          <circle key={x} cx={x} cy="11" r="7" fill="#fff" />
        ))}
      </g>
    </svg>
  );
}

export function FrontSeat() {
  return (
    <>
      <div className="front-window" />
      <div className="front-seat" data-side="left" />
      <div className="front-seat" data-side="right" />
      <div className="train-pole" data-side="left" />
      <div className="train-pole" data-side="right" />
      <svg aria-hidden="true" className="front-raccoon" viewBox="-130 -60 240 212">
        <path d="M46 84q34-6 40-54" stroke={FUR} strokeWidth="22" strokeLinecap="round" fill="none" />
        <path d="M82 26l-7-14m12 11v-16m5 18l8-13" stroke={MASK} strokeWidth="8" strokeLinecap="round" />
        <RaccoonBack />
      </svg>
    </>
  );
}
