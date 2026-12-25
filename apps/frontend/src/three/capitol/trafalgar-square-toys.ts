import * as THREE from 'three';
import { CONE, FINE_RING, RING } from '../front-shapes';
import { modelled } from '../modelled';
import { lit, type Point, type StreetKit } from '../street-kit';
import { person } from './trafalgar-square-people';
import { eye, orb, pressed, put, type Station, TIN } from './trafalgar-square-tin';

const stripes =
  (count: number, ...tones: number[]) =>
  (along: number) =>
    tones[Math.floor(along * count) % tones.length];

function bulbs(kit: StreetKit, spots: readonly Point[], size = 0.085) {
  spots.forEach((at, i) => {
    kit.bud('solid', lit(i % 2 ? 0xffc46a : 0xfff0c4, 4.5), at, size, i);
  });
}

const EARS = new THREE.SphereGeometry(1, 18, 10);

/** Every toy faces z and stands on y = 0; its wheels and its key are drawn by whoever moves it. */
export const elephant = (fine: boolean) =>
  modelled((kit) => {
    const grain = fine ? ([30, 32] as const) : ([14, 16] as const);
    const hide: Station[] = [
      [2.3, -2.02, 0.05, 0.05],
      [2.28, -1.9, 0.62, 0.66],
      [2.22, -1.2, 1.04, 1.1],
      [2.2, -0.2, 1.14, 1.18],
      [2.3, 0.8, 1.02, 1.08],
      [2.5, 1.5, 0.7, 0.78],
      [2.55, 1.75, 0.05, 0.05],
    ];
    put(
      kit,
      pressed(hide, grain, (along, turn) => {
        const side = Math.min(turn, 1 - turn);
        if (along > 0.3 && along < 0.68 && side < 0.29) return side > 0.255 ? TIN.saffron : TIN.coral;
        if (side > 0.36) return TIN.cream;
        return Math.floor(along * 15) % 5 === 4 ? TIN.saffron : TIN.teal;
      })
    );
    for (const side of [-1, 1])
      for (const z of [-1.25, 0.95]) {
        kit.post('solid', TIN.teal, [side * 0.62, 0.55, z], 0.36, 1.2);
        kit.post('solid', TIN.saffron, [side * 0.62, 0.62, z], 0.39, 0.14);
      }
    orb(kit, fine, TIN.teal, [0, 2.95, 1.95], [0.78, 0.82, 0.78]);
    kit.shape(FINE_RING, 'solid', TIN.saffron, [0, 2.75, 1.5], [0.86, 0.86, 1], [0.35, 0, 0]);
    put(
      kit,
      pressed(
        [
          [2.85, 2.45, 0.34, 0.34],
          [2.35, 2.85, 0.27, 0.27],
          [2.2, 3.3, 0.22, 0.22],
          [2.6, 3.72, 0.19, 0.19],
          [3.3, 3.78, 0.17, 0.17],
          [3.75, 3.62, 0.2, 0.2],
          [3.9, 3.55, 0.25, 0.25],
        ],
        fine ? [22, 14] : [10, 8],
        stripes(fine ? 22 : 10, TIN.teal, TIN.teal, TIN.saffron)
      )
    );
    for (const side of [-1, 1]) {
      kit.shape(EARS, 'solid', TIN.deep, [side * 1.12, 2.95, 1.55], [0.82, 0.98, 0.1], [0, side * -0.75, side * 0.12]);
      kit.shape(EARS, 'solid', TIN.coral, [side * 1.16, 2.92, 1.62], [0.6, 0.74, 0.09], [0, side * -0.75, side * 0.12]);
      kit.shape(CONE, 'solid', TIN.cream, [side * 0.42, 2.42, 2.45], [0.13, 0.85, 0.13], [1.25, 0, 0]);
    }
    eye(kit, fine, [0.68, 3.12, 2.32], 0.17);
    kit.box('solid', TIN.gold, [0, 3.34, -0.25], [1.5, 0.16, 1.6]);
    for (const [x, z] of [
      [-0.66, 0.42],
      [0.66, 0.42],
      [-0.66, -0.92],
      [0.66, -0.92],
    ])
      kit.rod('solid', TIN.gold, [x, 3.4, z], [x, 5.35, z], 0.04);
    person(kit, fine, {}, {}, [0, 3.48, -0.2]);
    const gores = fine ? 16 : 8;
    const roof = new THREE.ConeGeometry(1.25, 0.95, gores, 1, true, 0, (Math.PI * 2) / gores).translate(0, 0.47, 0);
    for (let i = 0; i < gores; i++)
      kit.shape(
        roof,
        'solid',
        i % 2 ? TIN.cream : TIN.coral,
        [0, 5.3, -0.25],
        [1, 1, 1],
        [0, (i / gores) * Math.PI * 2, 0]
      );
    roof.dispose();
    orb(kit, fine, TIN.gold, [0, 6.3, -0.25], [0.13, 0.17, 0.13]);
    bulbs(
      kit,
      Array.from({ length: gores }, (_, i) => {
        const turn = (i / gores) * Math.PI * 2;
        return [Math.sin(turn) * 1.25, 5.27, -0.25 + Math.cos(turn) * 1.25] as const;
      })
    );
  });

export const rooster = (fine: boolean) =>
  modelled((kit) => {
    kit.box('solid', TIN.coral, [0, 0.72, -0.3], [1.7, 0.2, 3.9]);
    kit.box('solid', TIN.gold, [0, 0.9, -0.3], [1.8, 0.07, 4]);
    for (const side of [-1, 1]) {
      kit.rod('solid', TIN.saffron, [side * 0.34, 0.95, 0.15], [side * 0.36, 2, -0.05], 0.09);
      for (const lean of [-0.4, 0, 0.4])
        kit.rod('solid', TIN.saffron, [side * 0.34, 1, 0.15], [side * 0.34 + lean * 0.5, 0.98, 0.6], 0.055);
    }
    const plume = [TIN.coral, TIN.saffron, TIN.cream];
    const grain = fine ? ([28, 28] as const) : ([14, 14] as const);
    put(
      kit,
      pressed(
        [
          [2.95, -1.55, 0.05, 0.05],
          [2.8, -1.3, 0.4, 0.42],
          [2.55, -0.6, 0.86, 0.86],
          [2.5, 0.1, 0.92, 0.95],
          [2.85, 0.75, 0.74, 0.74],
          [3.5, 1.02, 0.5, 0.5],
          [4.15, 1.05, 0.36, 0.36],
          [4.55, 1.12, 0.34, 0.36],
          [4.82, 1.18, 0.04, 0.05],
        ],
        grain,
        (along, turn) => {
          if (along > 0.86) return TIN.coral;
          const [row, column] = [Math.floor(along * grain[0]), Math.floor(turn * grain[1])];
          if (along > 0.5) return plume[(row + (column % 2)) % plume.length];
          return along < 0.12 || (row % 4 === 0 && column % 2) ? TIN.saffron : TIN.navy;
        }
      )
    );
    kit.shape(CONE, 'solid', TIN.saffron, [0, 4.5, 1.4], [0.16, 0.5, 0.14], [1.75, 0, 0]);
    for (const [y, z, size] of [
      [4.92, 1.38, 0.2],
      [5.05, 1.12, 0.25],
      [4.94, 0.86, 0.22],
    ])
      orb(kit, fine, TIN.coral, [0, y, z], [0.08, size, size * 0.72]);
    for (const side of [-1, 1]) orb(kit, fine, TIN.coral, [side * 0.09, 4.12, 1.46], [0.07, 0.24, 0.12]);
    eye(kit, fine, [0.31, 4.6, 1.26], 0.12);
    const wing = [TIN.teal, TIN.saffron, TIN.deep];
    for (const side of [-1, 1])
      wing.forEach((tone, i) => {
        orb(
          kit,
          fine,
          tone,
          [side * (0.86 + i * 0.05), 2.62 - i * 0.02, -0.12 - i * 0.12],
          [0.12, 0.62 - i * 0.15, 0.95 - i * 0.18],
          [0.32, 0, 0]
        );
      });
    const feathers = fine ? 9 : 5;
    for (let i = 0; i < feathers; i++) {
      const share = i / (feathers - 1);
      const [rise, reach] = [2.35 - share * 1.75, 1.35 + Math.sin(share * Math.PI) * 0.55 + share * 0.45];
      const tone = [TIN.teal, TIN.coral, TIN.saffron][i % 3];
      put(
        kit,
        pressed(
          [
            [2.85, -1.15, 0.06, 0.14],
            [2.95 + rise * 0.6, -1.4 - reach * 0.2, 0.08, 0.2],
            [2.95 + rise, -1.4 - reach * 0.75, 0.09, 0.24],
            [2.85 + rise * 0.72, -1.4 - reach * 1.35, 0.08, 0.22],
            [2.6 + rise * 0.3, -1.4 - reach * 1.55, 0.03, 0.05],
          ],
          fine ? [16, 8] : [7, 5],
          (along) => (along > 0.8 ? TIN.cream : tone)
        ),
        [((i % 3) - 1) * 0.26, 0, 0]
      );
    }
    bulbs(
      kit,
      Array.from({ length: fine ? 22 : 10 }, (_, i) => {
        const [half, count] = [i % 2 ? 1 : -1, fine ? 10 : 4];
        return [half * 0.92, 0.82, 1.6 - (Math.floor(i / 2) / count) * 3.8] as const;
      })
    );
  });

const WHORLS = 2.35;

export const snail = (fine: boolean) =>
  modelled((kit) => {
    put(
      kit,
      pressed(
        [
          [0.72, -2.9, 0.05, 0.03],
          [0.8, -2.2, 0.52, 0.2],
          [0.95, -0.8, 0.8, 0.42],
          [0.98, 0.6, 0.76, 0.46],
          [1.2, 1.6, 0.56, 0.52],
          [1.9, 2.2, 0.42, 0.42],
          [2.55, 2.42, 0.46, 0.44],
          [2.85, 2.62, 0.06, 0.06],
        ],
        fine ? [26, 20] : [12, 10],
        (along, turn) => {
          const side = Math.min(turn, 1 - turn);
          if (side > 0.36) return TIN.coral;
          return Math.floor(along * 26) % 6 === 0 ? TIN.saffron : TIN.cream;
        }
      )
    );
    const shell = Array.from({ length: 24 }, (_, i): Station => {
      const share = i / 23;
      const turn = share * WHORLS * Math.PI * 2 + 0.9;
      const out = 1.28 * (1 - share) ** 1.15 + 0.02;
      const thick = 0.1 + 0.66 * (1 - share) ** 1.1;
      return [2.72 - Math.cos(turn) * out, -0.55 + Math.sin(turn) * out, thick * (1.12 + share * 0.9), thick];
    });
    const tones = [TIN.navy, TIN.navy, TIN.saffron, TIN.teal, TIN.teal, TIN.cream];
    put(
      kit,
      pressed(shell, fine ? [60, 16] : [28, 9], (along) => tones[Math.floor(along ** 0.8 * 36) % tones.length])
    );
    for (const side of [-1, 1]) {
      kit.shape(FINE_RING, 'solid', TIN.gold, [side * 0.78, 2.72, -0.55], [0.42, 0.42, 0.8], [0, Math.PI / 2, 0]);
      kit.rod('solid', TIN.cream, [side * 0.2, 2.75, 2.45], [side * 0.34, 3.5, 2.62], 0.07);
      orb(kit, fine, 0xfffaf0, [side * 0.36, 3.62, 2.66], [0.2, 0.2, 0.2]);
      orb(kit, fine, TIN.ink, [side * 0.36, 3.62, 2.8], [0.1, 0.12, 0.08]);
      kit.shape(RING, 'solid', TIN.navy, [side * 0.36, 3.62, 2.72], [0.21, 0.21, 0.9]);
      kit.rod('solid', TIN.coral, [side * 0.1, 2.38, 2.84], [side * 0.26, 2.48, 2.74], 0.035);
    }
    kit.rod('solid', TIN.navy, [-0.17, 3.62, 2.74], [0.17, 3.62, 2.74], 0.035);
    kit.box('solid', TIN.coral, [0, 3.98, -0.62], [0.9, 0.12, 0.9]);
    person(
      kit,
      fine,
      {
        coat: TIN.cream,
        legs: TIN.navy,
        trim: TIN.coral,
        skin: 0x7b4a30,
        hairstyle: 'none',
        hat: { kind: 'helmet', colour: TIN.coral },
      },
      {
        hips: 0.42,
        lean: 0.5,
        nod: -0.4,
        feet: [
          [0.24, 0.1, 0.42],
          [-0.24, 0.1, 0.42],
        ],
        hands: [
          [0.16, 0.72, 0.7],
          [-0.16, 0.72, 0.7],
        ],
      },
      [0, 4.02, -0.65]
    );
    bulbs(
      kit,
      Array.from({ length: fine ? 26 : 12 }, (_, i) => {
        const [y, z, wide] = shell[Math.floor((i >> 1) * (fine ? 1.05 : 2.2))];
        return [(i % 2 ? 1 : -1) * wide * 1.02, y, z] as const;
      }),
      0.075
    );
  });
