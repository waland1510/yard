import './icons.css';
import type { ReactNode } from 'react';
import { DEFAULT_THEME, type ThemeName } from '../core/theme-registry';
import type { TransportKind } from '../game/connections';

const TINT = { fill: 'currentColor', fillOpacity: 0.22 } as const;
const SOLID = { fill: 'currentColor', stroke: 'none' } as const;

const GLYPHS = {
  cab: (
    <>
      <path
        {...TINT}
        d="M4.4 17.8H3a1 1 0 0 1-1-1v-4.4c0-4 2-6 5.4-6H11c2.6 0 3.8 1.4 4.9 5.2l3.5.6c1.9.3 2.6 1.3 2.6 2.9v1.7a1 1 0 0 1-1 1h-1.1M9.6 17.8h5.1"
      />
      <path {...SOLID} d="M4.7 11.8c.1-2.1.9-3 2.6-3h.9v3zM9.8 8.8h1c1.3 0 1.9.9 2.6 3H9.8z" />
      <rect {...SOLID} x="6.8" y="2.8" width="5.2" height="2.7" rx="0.8" />
      <circle {...SOLID} cx="19.5" cy="14.7" r="1.05" />
      <circle cx="7" cy="18.1" r="2.3" />
      <circle cx="17.3" cy="18.1" r="2.3" />
    </>
  ),
  bus: (
    <>
      <path
        {...TINT}
        d="M4.4 18.5h-.8a1 1 0 0 1-1-1V4.6a2 2 0 0 1 2-2h13.6c1.5 0 2.4.8 2.6 2.3l.6 6v6.6a1 1 0 0 1-1 1h-.6M9.2 18.5h5.5"
      />
      <path
        {...SOLID}
        d="M4.9 5.1h3.7v3.4H4.9zM9.8 5.1h3.7v3.4H9.8zM14.7 5.1h3.4l.4 3.4h-3.8zM9 12.8h4.6v2.7H9zM15.8 12.8h3.3v2.7h-3.3z"
      />
      <path d="M2.6 10.7h18.6M6.2 10.7v5" />
      <circle cx="6.8" cy="18.9" r="2.2" />
      <circle cx="17.2" cy="18.9" r="2.2" />
    </>
  ),
  tube: (
    <>
      <circle cx="12" cy="12" r="9.8" />
      <path {...TINT} d="M6.8 17.3v-6.2c0-3 1.8-4.9 5.2-4.9s5.2 1.9 5.2 4.9v6.2z" />
      <path {...SOLID} d="M8.9 9.2h6.2v3.5H8.9z" />
      <path d="M8.3 20.6l1.3-3.3M15.7 20.6l-1.3-3.3" />
      <circle {...SOLID} cx="9.5" cy="14.9" r="1" />
      <circle {...SOLID} cx="14.5" cy="14.9" r="1" />
    </>
  ),
  ferry: (
    <>
      <path {...TINT} d="M2.2 13.3h19.6l-1.9 4.3H4.7z" />
      <path {...TINT} d="M4.8 13.3V8.7h11l2.7 4.6" />
      <path {...SOLID} d="M7.8 3.9h3.8v4.2H7.8zM6.6 10.3h2.2v1.7H6.6zM10 10.3h2.2v1.7H10zM13.4 10.3h1.9l1 1.7h-2.9z" />
      <path d="M13.9 4.7c.9-1.2 1.7.2 2.7-.7.7-.6.8-1.2 1.9-1.3" />
      <path d="M2 20.8c1.7 0 1.7-1 3.3-1s1.7 1 3.4 1 1.7-1 3.3-1 1.7 1 3.4 1 1.6-1 3.3-1 1.6 1 3.3 1" />
    </>
  ),
  secret: (
    <>
      <path {...TINT} d="M2.2 6.2h19.6v3.7a2.2 2.2 0 0 0 0 4.2v3.7H2.2v-3.7a2.2 2.2 0 0 0 0-4.2z" />
      <circle {...SOLID} cx="12" cy="10.7" r="2.1" />
      <path {...SOLID} d="M11.1 11.5h1.8l1.1 4.1h-4z" />
      <path d="M6.6 8.8v.6M6.6 11.7v.6M6.6 14.6v.6M17.4 8.8v.6M17.4 11.7v.6M17.4 14.6v.6" />
    </>
  ),
  double: (
    <>
      <path
        {...TINT}
        d="M7.2 6.6c2.3 0 3.6 2.2 3.4 5-.1 1.4-.4 2.5-.5 3.6l-4.9.5c-.3-1.2-1-2.3-1.3-3.8-.5-2.9.9-5.3 3.3-5.3zM5.5 18l4.5-.5c.2 2.5-.5 3.7-2 3.9s-2.4-1-2.5-3.4z"
      />
      <path
        {...TINT}
        d="M16.8 2.6c-2.3 0-3.6 2.2-3.4 5 .1 1.4.4 2.5.5 3.6l4.9.5c.3-1.2 1-2.3 1.3-3.8.5-2.9-.9-5.3-3.3-5.3zM18.5 14l-4.5-.5c-.2 2.5.5 3.7 2 3.9s2.4-1 2.5-3.4z"
      />
    </>
  ),
  card: (
    <g transform="rotate(-8 12 12)">
      <rect {...TINT} x="2.3" y="4.6" width="19.4" height="14.8" rx="1.6" />
      <path {...SOLID} d="M7.9 11.7c.2-2.9.8-4.9 2-4.9.8 0 1.2.6 2.1.6s1.3-.6 2.1-.6c1.2 0 1.8 2 2 4.9z" />
      <path d="M5.9 12.6h12.2M8.5 16.2h7" />
    </g>
  ),
  apparate: (
    <>
      <path {...TINT} d="M12 6.6c4.9 0 8.2 1.1 8.2 2.7S16.9 12 12 12s-8.2-1.1-8.2-2.7S7.1 6.6 12 6.6z" />
      <path d="M5.4 12.7c.6 1.4 3 2.3 6.6 2.3 3.3 0 5.6-.7 6.4-1.9M8 16.5c.5 1 2 1.6 4.1 1.6 1.9 0 3.3-.5 3.9-1.3M10.5 19.6c.6 1 1.9 1.3 1.5 2.6" />
      <path
        {...SOLID}
        d="M5.2.9l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3L2 4.1l2.3-.9zM17.9 1.7l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"
      />
    </>
  ),
  knightBus: (
    <>
      <path
        {...TINT}
        d="M6.2 19.6h-1a1 1 0 0 1-1-1V3a2 2 0 0 1 2-2h10.5c1.4 0 2.2.7 2.4 2.1l.7 9v6.5a1 1 0 0 1-1 1h-.6M10.4 19.6h3.5"
      />
      <path
        {...SOLID}
        d="M6.5 3.3h4.3v2.2H6.5zM12.2 3.3h4.6l.2 2.2h-4.8zM6.5 8.9h4.3v2.2H6.5zM12.2 8.9h5l.2 2.2h-5.2zM6.5 14.5h4.3v2.2H6.5zM14 14.5h3.6v2.2H14z"
      />
      <path d="M4.2 7.2h15.2M4.2 12.8h15.6" />
      <circle cx="8.3" cy="20" r="2.1" />
      <circle cx="16" cy="20" r="2.1" />
    </>
  ),
  floo: (
    <>
      <path d="M2.2 5.6V3h19.6v2.6zM4 5.6v15.2M20 5.6v15.2M2.2 20.8h19.6" />
      <path
        {...TINT}
        d="M12.3 8c.4 2.6 4.1 4 4.1 7.9 0 2.9-1.9 4.9-4.4 4.9s-4.4-1.9-4.4-4.5c0-2 1-3.1 1.8-4.3.4 1 .8 1.5 1.5 1.9.3-2-.1-4 1.4-5.9z"
      />
      <path {...SOLID} d="M12.1 14.9c.3 1.2 1.7 1.7 1.7 3.3 0 1.2-.8 2-1.8 2s-1.8-.8-1.8-1.9c0-1.5 1.5-2 1.9-3.4z" />
    </>
  ),
  portkey: (
    <>
      <path
        {...TINT}
        d="M5.6 6.2h7.2l-.4 5.3c1.2 1.5 3.2 1.9 5.6 2.4 2.1.5 3.2 1.6 3.2 3.5H4.6c.2-3.9 1.4-7.4 1-11.2z"
      />
      <path d="M4.6 17.4v2.8h5.2v-1h11.4v-1.8M12.6 9h-2.4M12.4 11.6H10" />
      <path {...SOLID} d="M18 2.6l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" />
    </>
  ),
  cloak: (
    <>
      <path
        {...TINT}
        fillRule="evenodd"
        d="M12 2.2c4.3 0 6.3 3 6.3 6.5 0 1.5-.4 2.7-1 3.6 2.4 1.7 3.5 4.9 3.7 8.9H3c.2-4 1.3-7.2 3.7-8.9-.6-.9-1-2.1-1-3.6 0-3.5 2-6.5 6.3-6.5zM12 5.6c-2.2 0-3.2 1.5-3.2 3.5 0 2.2 1.5 3.9 3.2 3.9s3.2-1.7 3.2-3.9c0-2-1-3.5-3.2-3.5z"
      />
      <path d="M12 13v2.2M12 18.2v.1M8 17.2l-.8 4M16 17.2l.8 4" />
    </>
  ),
  timeTurner: (
    <>
      <circle cx="12" cy="13.2" r="9" />
      <path
        {...TINT}
        d="M8.3 8.2h7.4c0 2.8-1.6 3.7-2.7 5 1.1 1.3 2.7 2.2 2.7 5H8.3c0-2.8 1.6-3.7 2.7-5-1.1-1.3-2.7-2.2-2.7-5z"
      />
      <path {...SOLID} d="M9.2 18.2c.3-1.7 1.6-2.2 2.8-2.2s2.5.5 2.8 2.2z" />
      <path d="M9.8 1.6L12 4.2l2.2-2.6" />
    </>
  ),
  convertible: (
    <>
      <path
        {...TINT}
        d="M4.3 17.5H3a1 1 0 0 1-1-1c0-3.3.7-5.3 2.4-5.8h10.2l4.8 1c1.9.4 2.6 1.4 2.6 3.2v1.6a1 1 0 0 1-1 1h-1M9.6 17.5h5.1"
      />
      <path d="M12 5.7l3.4 5" />
      <path
        {...SOLID}
        d="M5.7 10.2c-.1-2.2.3-3.2 1.3-3.2.9 0 1.5.9 1.8 3.2zM12 16.1c-1.5-.9-2.2-1.7-2.2-2.6 0-1.4 1.6-1.7 2.2-.5.6-1.2 2.2-.9 2.2.5 0 .9-.7 1.7-2.2 2.6z"
      />
      <circle {...SOLID} cx="19.5" cy="14.4" r="1" />
      <circle cx="7" cy="17.9" r="2.3" />
      <circle cx="17.3" cy="17.9" r="2.3" />
    </>
  ),
  camper: (
    <>
      <path
        {...TINT}
        d="M4.3 17.9H3a1 1 0 0 1-1-1V5.8a2 2 0 0 1 2-2h13.5c1.9 0 3.5 1.4 3.5 3.4 0 1.1-.7 1.7-1.7 1.7h-1.1l1.7 3.8c1.5.3 2.1 1.2 2.1 2.7v1.5a1 1 0 0 1-1 1h-1.1M9.5 17.9h5.2"
      />
      <path {...SOLID} d="M4.7 6.7h5.2v3.9H4.7zM13 9.9h3.7l1.2 2.7H13z" />
      <path d="M2 13.3h8.6M16.5 6.5h1.2" />
      <circle cx="6.9" cy="18.2" r="2.3" />
      <circle cx="17.2" cy="18.2" r="2.3" />
    </>
  ),
  slide: (
    <>
      <path d="M3.2 21.2V5.8M8.4 21.2V9.8M3.2 12.3h5.2M3.2 16.4h5.2" />
      <path {...TINT} d="M3.2 5.8h5.2c4.9 0 4.2 11 9.3 11h4.1v4h-4.9c-7.5 0-5.9-11-10.1-11H3.2z" />
      <path
        {...SOLID}
        d="M17.3 8.6c-1.9-1.2-2.7-2.2-2.7-3.3 0-1.7 2-2.2 2.7-.7.7-1.5 2.7-1 2.7.7 0 1.1-.8 2.1-2.7 3.3z"
      />
    </>
  ),
  yacht: (
    <>
      <path {...TINT} d="M1.8 13.6h20.6c-1.4 2.7-3.2 4.2-5.6 4.2H4.5c-1.5 0-2.4-1.7-2.7-4.2z" />
      <path {...TINT} d="M4.2 13.6l.8-3.9h9.2l4.3 3.9" />
      <path d="M6.7 9.7l.8-3h4.6l2.1 3M7.2 11.7h6.2M9.2 6.7V2.8" />
      <path {...SOLID} d="M9.2 2.2l4.2 1.5-4.2 1.5z" />
      <path d="M2 20.9c1.7 0 1.7-1 3.3-1s1.7 1 3.4 1 1.7-1 3.3-1 1.7 1 3.4 1 1.6-1 3.3-1 1.6 1 3.3 1" />
    </>
  ),
  chariot: (
    <>
      <path {...TINT} d="M2 13.6V10c4.6.2 7.2-1.5 8.3-7.4.2-1 1.2-1.4 2.2-1 2.5 1.1 3.2 7.7 1.3 12z" />
      <path d="M13.8 12.4L22.2 9.8M21.2 7.4l1.4 4.7" />
      <circle cx="7.6" cy="17" r="4.9" />
      <path d="M7.6 12.1v9.8M2.7 17h9.8M4.1 13.5l7 7M11.1 13.5l-7 7" strokeWidth={1.1} />
    </>
  ),
  bulletTrain: (
    <>
      <path {...TINT} d="M1.8 16.2V9.4c0-1 .8-1.8 1.8-1.8h8.6c4.6 0 8.3 2.6 9.9 6.6.4 1-.3 2-1.4 2z" />
      <path {...SOLID} d="M13.4 9.8c2.3.3 4.2 1.4 5.5 3.1h-5.5zM4.2 9.9h2.9v2.4H4.2zM8.6 9.9h2.9v2.4H8.6z" />
      <path d="M1.6 19.4h20.8M5 16.2v3.2M17 16.2v3.2" />
    </>
  ),
  hovercraft: (
    <>
      <path {...TINT} d="M3 11.6c0-2.3 1.6-3.8 4.2-3.8h7.2c3.2 0 5.6 1.5 6.8 3.8l.8 1.6H2.4z" />
      <path {...TINT} d="M2 13.2h20c0 2-1.6 3.4-3.8 3.4H5.8C3.6 16.6 2 15.2 2 13.2z" />
      <path {...SOLID} d="M13.2 9.4h2c1.2 0 2.2.6 2.9 1.9h-4.9z" />
      <path d="M5.6 7.8V4.2M3.4 4.2h4.4M4 19.6h3M9.5 19.6h5M17 19.6h3" />
    </>
  ),
  tridentBoat: (
    <>
      <path {...TINT} d="M2 13.2h20c-.9 2.9-2.7 4.6-5.4 4.6H7.4c-2.7 0-4.5-1.7-5.4-4.6z" />
      <path d="M12 13.2V2.4M8.2 3.2v2.2c0 2.1 1.5 3.3 3.8 3.3s3.8-1.2 3.8-3.3V3.2" />
      <path {...SOLID} d="M12 .7l1.7 2.7h-3.4zM8.2 1.3l1.5 2.5H6.7zM15.8 1.3l1.5 2.5h-3z" />
      <path d="M2 20.9c1.7 0 1.7-1 3.3-1s1.7 1 3.4 1 1.7-1 3.3-1 1.7 1 3.4 1 1.6-1 3.3-1 1.6 1 3.3 1" />
    </>
  ),
  parachute: (
    <>
      <path
        {...TINT}
        d="M2.2 10.2C2.5 5.3 6.6 2.2 12 2.2s9.5 3.1 9.8 8c-1.6-1.3-3.4-1.3-4.9 0-1.5-1.3-3.3-1.3-4.9 0-1.6-1.3-3.4-1.3-4.9 0-1.5-1.3-3.3-1.3-4.9 0z"
      />
      <path d="M2.2 10.2l7.2 6M21.8 10.2l-7.2 6M12 10.2v4.6" />
      <rect {...TINT} x="8.4" y="15.6" width="7.2" height="6.2" rx="1.2" />
      <path {...SOLID} d="M11.2 15.6h1.6v6.2h-1.6z" />
    </>
  ),
  flameCards: (
    <>
      <path d="M7.2 5.4l-3.7 1a1.6 1.6 0 0 0-1.1 2l3 11.2a1.6 1.6 0 0 0 1.9 1.1l1.5-.4" />
      <rect {...TINT} x="8.6" y="2.6" width="12.8" height="18.8" rx="1.8" />
      <path
        {...SOLID}
        d="M15.2 6c.5 2.5 3.7 3.7 3.7 7.3 0 2.7-1.7 4.5-3.9 4.5s-3.9-1.7-3.9-4.2c0-1.8.9-2.8 1.7-3.9.3.9.7 1.4 1.3 1.7.3-1.8-.1-3.6 1.1-5.4z"
      />
    </>
  ),
  cityBike: (
    <>
      <circle {...TINT} cx="5.6" cy="15.8" r="3.9" />
      <circle {...TINT} cx="18.4" cy="15.8" r="3.9" />
      <path d="M5.6 15.8l4-7.2h5.8l3 7.2M9.6 8.6l2.7 7.2 3.1-7.2M12.3 15.8H5.6M8 6.4h3M15.4 8.6l-.9-3.2h2.7" />
    </>
  ),
  streetcar: (
    <>
      <path {...TINT} d="M4.6 18.4V9.2a2.6 2.6 0 0 1 2.6-2.6h9.6a2.6 2.6 0 0 1 2.6 2.6v9.2z" />
      <path d="M4.6 13.6h14.8M9.4 6.6v7M14.6 6.6v7M11 6.6l5.4-4.2M5.4 21.4h13.2" />
      <circle {...SOLID} cx="8" cy="16.2" r="1" />
      <circle {...SOLID} cx="16" cy="16.2" r="1" />
    </>
  ),
  subwayCar: (
    <>
      <path {...TINT} d="M5.4 17.6V6.2a2.4 2.4 0 0 1 2.4-2.4h8.4a2.4 2.4 0 0 1 2.4 2.4v11.4z" />
      <path d="M10 17.6V7.4h4v10.2M7.4 21l1.6-3.4M16.6 21L15 17.6M9.4 5.6h5.2" />
      <circle {...SOLID} cx="7.7" cy="14.8" r=".9" />
      <circle {...SOLID} cx="16.3" cy="14.8" r=".9" />
    </>
  ),
  islandFerry: (
    <>
      <path {...TINT} d="M2.8 14.4h18.4l-2 4.4H4.8z" />
      <path d="M5.4 14.4v-3.8h13.2v3.8M7.8 10.6V7.4h8.4v3.2M12 7.4V3.6M12 3.6l3.2 1.1L12 5.8M2.6 21.4c1.6-1 3.1-1 4.7 0s3.1 1 4.7 0 3.1-1 4.7 0 3.1 1 4.7 0" />
    </>
  ),
  shuttleBus: (
    <>
      <path {...TINT} d="M2.8 17.4V8a2 2 0 0 1 2-2h12.8a3 3 0 0 1 2.9 2.2l.7 4.4v4.8z" />
      <path d="M9.9 9.7a2.1 2.1 0 1 1 3 1.9c-.7.3-.9.7-.9 1.4" />
      <circle {...SOLID} cx="12" cy="14.9" r=".8" />
      <circle cx="7" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </>
  ),
  streetcarPair: (
    <>
      <path d="M8 6.8V5.6a1.8 1.8 0 0 1 1.8-1.8h9a1.8 1.8 0 0 1 1.8 1.8v8.6a1 1 0 0 1-1 1h-1.2" />
      <path {...TINT} d="M3.4 18.8V9.6a2 2 0 0 1 2-2h9.4a2 2 0 0 1 2 2v9.2z" />
      <path d="M3.4 14h13.4M7.8 7.6V14M12.4 7.6V14M4.4 21.4h11.4" />
    </>
  ),
  shades: (
    <>
      <path {...TINT} d="M1.6 7.2c3.2-.2 6.5.2 9 1.5.3 5-1.3 8.1-4.6 8.1-3 0-4.3-2.6-4.4-9.6z" />
      <path {...TINT} d="M22.4 7.2c-3.2-.2-6.5.2-9 1.5-.3 5 1.3 8.1 4.6 8.1 3 0 4.3-2.6 4.4-9.6z" />
      <path d="M10.6 9.5c.9-.6 1.9-.6 2.8 0M4.6 10.2l-.3 2.3M16.6 10.5l-.4 2" />
    </>
  ),
  heel: (
    <>
      <path
        {...TINT}
        d="M7.8 5.4c2.6 1 3.8 3.2 5.5 5.9 1.6 2.5 3.7 3.8 6.3 4.2 1.6.3 2.4 1.3 2.4 2.7h-6.6c-3.6 0-5.1-2.3-7.1-5.2-.4 1.7-.5 3.4-.5 6.9H6.6c.2-4.8-.5-7.3-.2-10.3.2-1.9.6-3.1 1.4-4.2z"
      />
      <path d="M1.8 8.4h1.9M1.8 12.2h2.3M1.8 16h2.5" />
    </>
  ),
  streetLamp: (
    <>
      <path {...TINT} d="M8.2 6.3h7.6l-1.5 6.5H9.7z" />
      <path d="M7.6 6.3L12 2.9l4.4 3.4M12 1.6v1.3M12 12.8v8.4M8.6 21.2h6.8M9.2 15.6h5.6" />
      <circle {...SOLID} cx="12" cy="9.3" r="1.3" />
      <path d="M4.7 8.5H3.2M20.8 8.5h-1.5M5.3 12.3l-1.2.8M18.7 12.3l1.2.8" />
    </>
  ),
  map: (
    <>
      <path {...TINT} d="M2.4 6.2l6.2-2.5 6.8 2.5 6.2-2.5v14.1l-6.2 2.5-6.8-2.5-6.2 2.5z" />
      <path d="M8.6 3.7v14.1M15.4 6.2v14.1" />
    </>
  ),
  moon: (
    <>
      <path {...TINT} d="M20.3 14.8A9 9 0 1 1 10.2 2.9a7.3 7.3 0 0 0 10.1 11.9z" />
      <path {...SOLID} d="M17.3 3l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" />
    </>
  ),
  eye: (
    <>
      <path {...TINT} d="M1.8 12.4C4.5 8.3 8 6.2 12 6.2s7.5 2.1 10.2 6.2c-2.7 3.9-6.2 5.9-10.2 5.9s-7.5-2-10.2-5.9z" />
      <circle {...SOLID} cx="12" cy="12.2" r="3" />
    </>
  ),
  stops: (
    <>
      <path d="M7.2 15.9l2.7-6M13.7 9.3l3 4M8.7 18.1l6.4-1.2" />
      <circle {...TINT} cx="6" cy="18.5" r="2.7" />
      <circle {...TINT} cx="11.3" cy="6.7" r="2.7" />
      <circle {...TINT} cx="18.1" cy="16.2" r="2.7" />
    </>
  ),
  pint: (
    <>
      <path {...TINT} d="M4.8 9.4l1.1 11.2h9l1.1-11.2" />
      <path d="M15.9 11h2.3a2.4 2.4 0 0 1 2.4 2.5v1.5a2.5 2.5 0 0 1-2.5 2.5h-2.8M8.7 12.9l.4 4.3M12.1 12.9l-.3 4.3" />
      <path d="M5.5 9.4a2.7 2.7 0 0 1 .3-5.3c.9-1.7 3-2 4.3-.9 1.3-1 3.3-.6 4 .9a2.7 2.7 0 0 1 1.2 5.3z" />
    </>
  ),
  place: (
    <>
      <path {...TINT} d="M12 21.8c-4.5-4.9-6.8-8.5-6.8-12a6.8 6.8 0 0 1 13.6 0c0 3.5-2.3 7.1-6.8 12z" />
      <circle {...SOLID} cx="12" cy="9.7" r="2.3" />
    </>
  ),
  pin: (
    <g transform="rotate(32 12 12)">
      <path {...TINT} d="M8.4 2.8h7.2v2.4l-1.2.9.4 4.6c1.8.8 2.8 2.1 3 3.9H6.2c.2-1.8 1.2-3.1 3-3.9l.4-4.6-1.2-.9z" />
      <path d="M12 14.6v7.2" />
    </g>
  ),
  torch: (
    <g transform="rotate(-40 12 12)">
      <path {...TINT} d="M1.6 10h9.2l3.8-2.5v9L10.8 14H1.6z" />
      <path d="M5 12h1.8M17.5 12h4.2M17.3 7.6l3.3-1.9M17.3 16.4l3.3 1.9" />
    </g>
  ),
  shoe: (
    <>
      <path
        {...TINT}
        d="M2.6 8.2c2.1.9 3.9.6 5.4-1l1-1.1 4.2 5.1c1.2 1.4 2.8 2 4.8 2.3 2.2.3 3.4 1.3 3.4 3.3v.7H2.6z"
      />
      <path d="M2.6 17.5h18.8M11 8.6L9.4 10M12.9 10.9l-1.6 1.4" />
    </>
  ),
  jump: (
    <>
      <path d="M12 15.6V3.4M6.8 8.4L12 3.2l5.2 5.2" />
      <path d="M4.6 20.6h14.8" />
    </>
  ),
  crouch: (
    <>
      <path d="M12 3.4v10.2M6.8 8.6l5.2 5.2 5.2-5.2" />
      <path d="M4.6 20.6h14.8" />
    </>
  ),
  phone: (
    <>
      <rect {...TINT} x="6" y="2.200" width="12" height="19.600" rx="2.400" />
      <path d="M10.5 18.8h3" />
    </>
  ),
  link: (
    <path d="M10 14.2a4.3 4.3 0 0 0 6.2.3l3.2-3.2a4.3 4.3 0 0 0-6.1-6.1l-1.6 1.6M14 9.8a4.3 4.3 0 0 0-6.2-.3l-3.2 3.2a4.3 4.3 0 0 0 6.1 6.1l1.6-1.6" />
  ),
  sparkle: <path {...TINT} d="M12 2.4l2.5 7.1 7.1 2.5-7.1 2.5-2.5 7.1-2.5-7.1L2.4 12l7.1-2.5z" />,
  camera: (
    <>
      <rect {...TINT} x="2" y="6" width="13.600" height="12" rx="2.400" />
      <path {...TINT} d="M15.6 10.7l6.2-3.3v9.2l-6.2-3.3z" />
    </>
  ),
  cameraOff: (
    <>
      <path d="M8.6 6h4.6a2.4 2.4 0 0 1 2.4 2.4v2.3l6.2-3.3v9.2l-4-2.1M15 17.3c-.4.4-1 .7-1.8.7H4.4A2.4 2.4 0 0 1 2 15.6V8.4c0-.9.5-1.7 1.2-2.1M3 2.6L21 21" />
    </>
  ),
  mic: (
    <>
      <rect {...TINT} x="8.600" y="2.200" width="6.800" height="11.600" rx="3.400" />
      <path d="M4.9 11.2a7.1 7.1 0 0 0 14.2 0M12 18.3v3.5M8.6 21.8h6.8" />
    </>
  ),
  micOff: (
    <path d="M15.4 9V5.6a3.4 3.4 0 0 0-6.5-1.4M8.6 8.3v2.1a3.4 3.4 0 0 0 5.2 2.9M4.9 11.2a7.1 7.1 0 0 0 11.5 5.5M19.1 11.2c0 .9-.2 1.8-.5 2.6M12 18.3v3.5M8.6 21.8h6.8M3 2.6L21 21" />
  ),
  book: (
    <>
      <path
        {...TINT}
        d="M12 6.3C10.4 4.8 7.8 4.2 3 4.2v14.6c4.8 0 7.4.6 9 2.1 1.6-1.5 4.2-2.1 9-2.1V4.2c-4.8 0-7.4.6-9 2.1z"
      />
      <path d="M12 6.3v14.6" />
    </>
  ),
  speaker: (
    <>
      <path {...TINT} d="M3 9.3v5.4h3.8l5 4.3V5l-5 4.3z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.2 6.3a8.3 8.3 0 0 1 0 11.4" />
    </>
  ),
  speakerOff: (
    <>
      <path {...TINT} d="M3 9.3v5.4h3.8l5 4.3V5l-5 4.3z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  sliders: (
    <>
      <path d="M3 6.4h9.2M18 6.4h3M3 12h2.4M11.2 12H21M3 17.6h9.8M18.6 17.6H21" />
      <circle {...TINT} cx="15.1" cy="6.4" r="2.9" />
      <circle {...TINT} cx="8.3" cy="12" r="2.9" />
      <circle {...TINT} cx="15.7" cy="17.6" r="2.9" />
    </>
  ),
  note: (
    <>
      <path d="M9.4 17.6V5.4l10.4-2.2v12" />
      <path {...SOLID} d="M9.4 5.4l10.4-2.2v3.4L9.4 8.8z" />
      <ellipse {...TINT} cx="6.6" cy="17.8" rx="3" ry="2.5" />
      <ellipse {...TINT} cx="17" cy="15.4" rx="3" ry="2.5" />
    </>
  ),
  speech: (
    <>
      <path
        {...TINT}
        d="M4.6 3.6h14.8a2.2 2.2 0 0 1 2.2 2.2v8.4a2.2 2.2 0 0 1-2.2 2.2h-7.2l-5 4.4v-4.4H4.6a2.2 2.2 0 0 1-2.2-2.2V5.8a2.2 2.2 0 0 1 2.2-2.2z"
      />
      <path d="M7.2 8.2h9.6M7.2 11.8h6" />
    </>
  ),
  door: (
    <>
      <path {...TINT} d="M4.2 3.2l8.4-1.4v20.4l-8.4-1.4z" />
      <path d="M12.6 4h4.2a1.4 1.4 0 0 1 1.4 1.4v2.2M12.6 20h4.2a1.4 1.4 0 0 0 1.4-1.4v-2.2M15.6 12h6M19.2 9.4l2.6 2.6-2.6 2.6" />
      <circle {...SOLID} cx="10" cy="12.2" r="1.1" />
    </>
  ),
  handcuffs: (
    <>
      <circle cx="6.2" cy="16.2" r="4.3" />
      <circle cx="17.8" cy="16.2" r="4.3" />
      <path {...SOLID} d="M5 8.9l4.1 1-.7 3-4.1-1zM19 8.9l-4.1 1 .7 3 4.1-1z" />
      <path d="M7.7 9.2c.3-3.4 2-5.3 4.3-5.3s4 1.9 4.3 5.3" strokeDasharray="1.8 2.5" />
    </>
  ),
  info: (
    <>
      <circle {...TINT} cx="12" cy="12" r="9.6" />
      <path d="M12 11.2v5.4" />
      <circle {...SOLID} cx="12" cy="7.5" r="1.2" />
    </>
  ),
  alert: (
    <>
      <path {...TINT} d="M12 3L22 20.4H2z" />
      <path d="M12 9.4v4.8" />
      <circle {...SOLID} cx="12" cy="17.3" r="1.1" />
    </>
  ),
  flag: (
    <>
      <path {...TINT} d="M5 3.6c4.7-2 8.7 2.4 14.2.4v9.6c-5.5 2-9.5-2.4-14.2-.4z" />
      <path d="M5 2.2v19.6" />
    </>
  ),
  leaf: (
    <>
      <path {...TINT} d="M20.4 3.6c.9 8.9-2.6 15-9.2 15-3.8 0-6.3-2.6-6.3-6 0-5.6 6.2-6.9 15.5-9z" />
      <path d="M3.6 20.8c2.2-5.2 5.6-8.6 10.2-10.7" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
    </>
  ),
  pencil: (
    <>
      <path {...TINT} d="M3.8 20.2l1.1-4.9L16 4.2a2.1 2.1 0 0 1 3 0l.8.8a2.1 2.1 0 0 1 0 3L8.7 19.1z" />
      <path d="M13.8 6.4l3.8 3.8" />
    </>
  ),
  die: (
    <>
      <rect {...TINT} x="3.4" y="3.4" width="17.2" height="17.2" rx="3.8" />
      <circle {...SOLID} cx="8.2" cy="8.2" r="1.4" />
      <circle {...SOLID} cx="15.8" cy="8.2" r="1.4" />
      <circle {...SOLID} cx="12" cy="12" r="1.4" />
      <circle {...SOLID} cx="8.2" cy="15.8" r="1.4" />
      <circle {...SOLID} cx="15.8" cy="15.8" r="1.4" />
    </>
  ),
  check: <path d="M4 12.8l5.3 5.3L20 6.8" />,
  close: <path d="M5.4 5.4l13.2 13.2M18.6 5.4L5.4 18.6" />,
  arrowLeft: <path d="M20.4 12H3.6M10 5.6L3.6 12l6.4 6.4" />,
  arrowRight: <path d="M3.6 12h16.8M14 5.6l6.4 6.4-6.4 6.4" />,
  arrowUpDown: <path d="M8 20.4V3.6M3.6 8L8 3.6 12.4 8M16 3.6v16.8M11.6 16l4.4 4.4 4.4-4.4" />,
  play: <path {...SOLID} d="M7.5 4.6v14.8a.8.8 0 0 0 1.2.7l11.6-7.4a.8.8 0 0 0 0-1.4L8.7 3.9a.8.8 0 0 0-1.2.7z" />,
  pause: <path {...SOLID} d="M6.5 4.5h3.6v15H6.5zM13.9 4.5h3.6v15h-3.6z" />,
  chevronLeft: <path d="M15.2 4.8L8 12l7.2 7.2" />,
  chevronRight: <path d="M8.8 4.8L16 12l-7.2 7.2" />,
  chevronDown: <path d="M4.8 8.8L12 16l7.2-7.2" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof GLYPHS;

export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

/** Always decorative: the button or label around it must carry the name. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="hud-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name]}
    </svg>
  );
}

export function IconLabel({ icon, size = 15, children }: { icon: IconName; size?: number; children: ReactNode }) {
  return (
    <span className="icon-label">
      <Icon name={icon} size={size} />
      {children}
    </span>
  );
}

export type TicketIconKind = TransportKind | 'secret' | 'double';

const TICKET_ICONS: Record<ThemeName, Record<TicketIconKind, IconName>> = {
  classic: { taxi: 'cab', bus: 'bus', underground: 'tube', river: 'ferry', secret: 'secret', double: 'double' },
  'harry-potter': {
    taxi: 'apparate',
    bus: 'knightBus',
    underground: 'floo',
    river: 'portkey',
    secret: 'cloak',
    double: 'timeTurner',
  },
  barbie: {
    taxi: 'convertible',
    bus: 'camper',
    underground: 'slide',
    river: 'yacht',
    secret: 'shades',
    double: 'heel',
  },
  'hunger-games': {
    taxi: 'chariot',
    bus: 'hovercraft',
    underground: 'bulletTrain',
    river: 'tridentBoat',
    secret: 'parachute',
    double: 'flameCards',
  },
  toronto: {
    taxi: 'cityBike',
    bus: 'streetcar',
    underground: 'subwayCar',
    river: 'islandFerry',
    secret: 'shuttleBus',
    double: 'streetcarPair',
  },
};

export function ticketIcon(kind: TicketIconKind, theme: string): IconName {
  return (TICKET_ICONS[theme as ThemeName] ?? TICKET_ICONS[DEFAULT_THEME])[kind];
}
