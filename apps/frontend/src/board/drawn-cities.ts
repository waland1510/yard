import { LANDMARK_NAMES, landmarkNames } from '../core/map-data';
import { isInLondon, type ThemeName } from '../core/theme-registry';
import { ARTWORK } from './landmark-art';
import type { Pen, Spot } from './pen';
import { deer, scotlandYard, skyline, tallShip } from './scenery-art';
import type { CityDrawings } from './scenery-layout';
import { TORONTO_ARTWORK, TORONTO_SCENES } from './toronto-art';

export interface SmallScene {
  foot: Spot;
  width: number;
  height: number;
  draw: (pen: Pen) => void;
}

interface DrawnCity extends CityDrawings {
  /** Drawings of places that aren't stops. */
  scenes: readonly SmallScene[];
}

const LONDON: DrawnCity = {
  names: LANDMARK_NAMES,
  artwork: ARTWORK,
  scenes: [
    { foot: [592, 534], width: 116, height: 64, draw: scotlandYard },
    { foot: [1092, 566], width: 108, height: 64, draw: tallShip },
    { foot: [1050, 228], width: 60, height: 130, draw: skyline },
    { foot: [252, 474], width: 26, height: 30, draw: deer },
    { foot: [286, 480], width: 26, height: 30, draw: deer },
  ],
};

const TORONTO: DrawnCity = {
  names: landmarkNames('toronto'),
  artwork: TORONTO_ARTWORK,
  scenes: TORONTO_SCENES,
};

export const cityDrawn = (theme: ThemeName): DrawnCity => (isInLondon(theme) ? LONDON : TORONTO);
