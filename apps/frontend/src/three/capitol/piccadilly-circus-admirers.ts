import { roses } from '../panem-roses';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Painter, StreetAtlas } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import { type WigStyle, wig } from './piccadilly-circus-wigs';

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#c9983a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#14161b';
  ctx.fillRect(7, 7, w - 14, h - 14);
  for (const layer of [ctx, glow]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = '#ffd98a';
    layer.font = `700 ${h * 0.24}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('THE ARCHER', w / 2, h * 0.28, w * 0.86);
    layer.fillStyle = '#fff3dc';
    layer.font = `800 ${h * 0.3}px "Gill Sans", "Trebuchet MS", sans-serif`;
    layer.fillText('She is not aiming at you.', w / 2, h * 0.67, w * 0.92);
  }
};

const LOOK = { skin: 0xdca583, hairstyle: 'none', shoes: 0x1c1b1e, shirt: 0xf7f3ea } as const;

interface Fan {
  at: Point;
  yaw: number;
  look: Omit<StillLook, keyof typeof LOOK>;
  pose: Partial<StillPose>;
  hair: WigStyle;
}

const STANDING: StillPose = {
  hips: 0.93,
  feet: [
    [0.11, 0.08, 0.03],
    [-0.11, 0.08, -0.03],
  ],
  hands: [
    [0.25, 0.9, 0.06],
    [-0.25, 0.9, 0.06],
  ],
};

const FANS: readonly Fan[] = [
  {
    at: [-2.6, 0.055, -12.55],
    yaw: 2.45,
    look: { cut: 'gown', coat: 0x9a2455, legs: 0x9a2455, hair: 0x2fc1b2, trim: 0xf0c45a },
    pose: {
      lean: -0.16,
      nod: -0.5,
      hands: [
        [0.42, 1.86, 0.2],
        [-0.4, 1.9, 0.2],
      ],
    },
    hair: 'tower',
  },
  {
    at: [2.55, 0.055, -12.62],
    yaw: -2.62,
    look: { cut: 'tails', coat: 0xd9962a, legs: 0x3a2450, hair: 0xb48be4, trim: 0xfaf5e8 },
    pose: {
      hips: 0.6,
      nod: -0.62,
      feet: [
        [0.13, 0.08, 0.26],
        [-0.12, 0.1, -0.36],
      ],
      hands: [
        [0.1, 1.06, 0.34],
        [-0.08, 1.06, 0.34],
      ],
    },
    hair: 'horn',
  },
];

/** They have been here since breakfast, and brought flowers. */
export function admirers(kit: StreetKit, atlas: StreetAtlas) {
  for (const { at, yaw, look, pose, hair } of FANS)
    kit.at(...at, yaw, () => {
      const { hips = STANDING.hips } = pose;
      const { body, head } = stillFigure({ ...LOOK, ...look }, { ...STANDING, ...pose }, kit.fine ? 'near' : 'far');
      for (const part of [body, ...head]) {
        kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
        part.dispose();
      }
      const curls = wig(hair, kit.fine ? 'near' : 'far');
      kit.shape(
        curls,
        'solid',
        look.hair,
        [0, hips + 0.6, pose.lean ? -0.1 : 0],
        [1, 1, 1],
        [(pose.nod ?? 0) + 0.06, 0, 0]
      );
      curls.dispose();
      if (hips < 0.7) roses(kit, [0, hips + 0.52, 0.42], 0.3);
    });
  const sign = atlas.cell('plaque', 520, 150, plaque);
  kit.at(0, 0.055, -11.74, 0, () => {
    kit.box('trim', 0x9a7430, [0, 0, 0], [3.02, 0.07, 0.36]);
    kit.box('trim', 0xc9983a, [0, 0.07, 0], [2.92, 0.05, 0.18]);
    kit.box('trim', 0xc9983a, [0, 0.12, 0], [2.88, 0.9, 0.07]);
    kit.pane(sign, 0, 0.16, 0.04, 2.8, 0.82);
    kit.at(0, 0, 0, Math.PI, () => kit.pane(sign, 0, 0.16, 0.04, 2.8, 0.82));
  });
}
