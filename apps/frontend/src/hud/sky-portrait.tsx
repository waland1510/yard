import './confetti-cuts.css';
import './sky-portrait.css';
import type { CSSProperties } from 'react';
import { characterFor, getTheme, type Theme, type ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';

const captions = wording().table.sighting.portrait;

/** A police bulletin goes up without any. */
const SCRAPS: Record<ThemeName, number> = {
  classic: 0,
  'harry-potter': 22,
  barbie: 28,
  'hunger-games': 34,
  toronto: 0,
};

type Scrap = CSSProperties & Record<`--${string}`, string>;

/** Each scrap knows two ways to fly: up and across from a cannon in a lower corner, or straight out of the frame. */
function scraps({ id, palette }: Theme) {
  return Array.from({ length: SCRAPS[id] }, (_, n) => {
    const side = n % 2 ? 1 : -1;
    const turn = (n * 137.5 * Math.PI) / 180;
    const reach = 16 + ((n * 37) % 22);
    const style: Scrap = {
      background: palette.confetti[n % palette.confetti.length],
      '--side': `${side}`,
      '--x': `${side * (12 + ((n * 37) % 46))}vw`,
      '--y': `${-(38 + ((n * 53) % 50))}vh`,
      '--out-x': `${(Math.cos(turn) * reach).toFixed(1)}vmin`,
      '--out-y': `${(Math.sin(turn) * reach).toFixed(1)}vmin`,
      '--turn': `${side * (260 + ((n * 71) % 500))}deg`,
      animationDelay: `${((n * 29) % 260) / 1000}s`,
    };
    return { n, cut: palette.confettiCuts[n % palette.confettiCuts.length], style };
  });
}

/**
 * Whoever has just been seen, put up the way their world would do it: a police bulletin in London, a Ministry
 * notice, a magazine cover, a face in the sky between two confetti cannons, or the arrivals board.
 */
export function SkyPortrait({ themeId }: { themeId: ThemeName }) {
  const theme = getTheme(themeId);
  const { name, image } = characterFor(theme, 'culprit');
  return (
    <div className="sky" data-theme={themeId}>
      <figure className="sky-portrait">
        <div className="sky-face">
          <img src={image} alt="" />
        </div>
        <figcaption>
          <span className="sky-name">{name}</span>
          <span className="sky-caption">{captions[themeId]}</span>
        </figcaption>
      </figure>
      {scraps(theme).map(({ n, cut, style }) => (
        <i key={n} className="sky-scrap" data-cut={cut} style={style} aria-hidden="true" />
      ))}
    </div>
  );
}
