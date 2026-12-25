import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';
import { TIN } from './trafalgar-square-tin';

const WAVING: StillPose = {
  hips: 0.93,
  nod: -0.08,
  feet: [
    [0.13, 0.08, 0.04],
    [-0.13, 0.08, -0.02],
  ],
  hands: [
    [0.42, 1.86, 0.12],
    [-0.36, 1.05, 0.22],
  ],
};
const RIDER: StillLook = {
  skin: 0xc58a63,
  hair: 0x3a2418,
  hairstyle: 'curls',
  cut: 'coat',
  coat: TIN.coral,
  legs: TIN.cream,
  shoes: TIN.ink,
  shirt: TIN.cream,
  trim: TIN.saffron,
};

export function person(
  kit: StreetKit,
  fine: boolean,
  look: Partial<StillLook>,
  pose: Partial<StillPose>,
  [x, y, z]: Point,
  yaw = 0,
  size = 1
) {
  const { body, head } = stillFigure({ ...RIDER, ...look }, { ...WAVING, ...pose }, fine ? 'near' : 'far');
  kit.at(x, y, z, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [size, size, size]);
      part.dispose();
    }
  });
}
