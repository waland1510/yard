import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Painter, StreetAtlas } from '../street-atlas';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { type WigStyle, wig } from './piccadilly-circus-wigs';

const WHOLE: Point = [1, 1, 1];
const PAVED = 0.055;
const SEAT = 0.515;
const GRIP = 0.27;
const BOARD = { w: 1.15, h: 0.72, foot: 2.06 } as const;

const placard =
  (text: string, field: string, ink: string): Painter =>
  (ctx, _glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.34}px "Trebuchet MS", sans-serif`;
    const lines = text.split('|');
    lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * 0.38), w * 0.88);
    });
  };

export interface Fan {
  at: Point;
  yaw: number;
  words: string;
  field: string;
  ink: string;
  look: Pick<StillLook, 'skin' | 'hair' | 'cut' | 'coat' | 'legs' | 'shoes' | 'shirt' | 'trim'>;
  hair: WigStyle;
  pose?: Pick<StillPose, 'lean' | 'glance' | 'nod' | 'turn'>;
}

const FANS: readonly Fan[] = [
  {
    at: [-9.4, PAVED, -16.96],
    yaw: 0.5,
    words: 'CATCH HIM,|KATNISS',
    field: '#f6c7d8',
    ink: '#6a1f4a',
    look: {
      skin: 0xe2b08f,
      hair: 0x2fc1b2,
      cut: 'dress',
      coat: 0xc2276d,
      legs: 0x3a2450,
      shoes: 0x1c1b1e,
      shirt: 0xf7f3ea,
      trim: 0xf0c45a,
    },
    hair: 'cloud',
    pose: { glance: -0.35, nod: -0.06 },
  },
  {
    at: [-5.4, SEAT, -16.68],
    yaw: 0.16,
    words: 'SIGN MY|WIG',
    field: '#ffe08a',
    ink: '#3a2650',
    look: {
      skin: 0x9a6242,
      hair: 0xf08a3a,
      cut: 'tails',
      coat: 0x4a3a9a,
      legs: 0x17120f,
      shoes: 0x120f0d,
      shirt: 0xfaf5e8,
      trim: 0xf0c45a,
    },
    hair: 'tower',
    pose: { glance: 0.3, nod: 0.12 },
  },
  {
    at: [6.5, SEAT, -16.62],
    yaw: -0.2,
    words: '12 IS THE|NEW 1',
    field: '#1c1b1e',
    ink: '#ff9a3c',
    look: {
      skin: 0x6f4630,
      hair: 0xe8455f,
      cut: 'waistcoat',
      coat: 0xe2603f,
      legs: 0x2b2632,
      shoes: 0x120f0d,
      shirt: 0xf7f3ea,
      trim: 0x1c1b1e,
    },
    hair: 'horn',
    pose: { glance: -0.25, nod: 0.1 },
  },
  {
    at: [9.4, PAVED, -16.96],
    yaw: -0.5,
    words: 'PEETA, BAKE|ME A CAKE',
    field: '#fff6e6',
    ink: '#b23a2c',
    look: {
      skin: 0xc98f6c,
      hair: 0xf2b8d0,
      cut: 'coat',
      coat: 0x2a8f7a,
      legs: 0xf2e6c8,
      shoes: 0x3a2430,
      shirt: 0xfaf5e8,
      trim: 0xf0c45a,
    },
    hair: 'tower',
    pose: { glance: 0.35, lean: 0.03 },
  },
];

const CHEERING: StillPose = {
  hips: 0.93,
  feet: [
    [0.12, 0.08, 0.06],
    [-0.12, 0.08, -0.05],
  ],
  hands: [
    [0.035, 1.42, GRIP - 0.035],
    [-0.035, 1.12, GRIP - 0.035],
  ],
};

export function fans(kit: StreetKit, atlas: StreetAtlas) {
  const grain = kit.fine ? 'near' : 'far';
  FANS.forEach(({ at, yaw, words, field, ink, look, hair, pose }, i) => {
    const rect = atlas.cell(`placard-${i}`, 240, 150, placard(words, field, ink));
    const { body, head } = stillFigure(
      { ...look, hairstyle: 'none', wig: (fine) => wig(hair, fine) },
      { ...CHEERING, ...pose },
      grain
    );
    kit.at(...at, yaw, () => {
      for (const part of [body, ...head]) {
        kit.shape(part, 'solid', 0xffffff, [0, 0, 0], WHOLE);
        part.dispose();
      }
      const { w, h, foot } = BOARD;
      kit.rod('trim', 0x8a6a44, [0, 0.98, GRIP], [0, foot + h * 0.86, GRIP], 0.019);
      for (const level of [0.2, 0.8]) kit.slab('trim', 0x8a6a44, [0, foot + h * level, GRIP + 0.012], [w, 0.05, 0.02]);
      kit.shape(bevelled(w + 0.05, h + 0.05, 0.02, 0.006), 'trim', 0xb89468, [0, foot + h / 2, GRIP + 0.032], WHOLE);
      kit.pane(rect, 0, foot, GRIP + 0.0435, w, h);
    });
  });
}
