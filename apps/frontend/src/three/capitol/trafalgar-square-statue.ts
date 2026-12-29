import * as THREE from 'three';
import { CONE, DRUM, FINE_RING, flatUv, made, type Quad } from '../front-shapes';
import type { Steps } from '../in-turns';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { type Cast, clay, type Field, type Limb, type Lump, sculpt, sculptAhead } from '../sculpture';
import { lit, type Point, type StreetKit } from '../street-kit';
import { TIN } from './trafalgar-square-tin';

const COLUMN: Point = [0, 17.34, -26];
const TALL = 2.75;
const GILT = 0xe6b04a;

type Part = Lump | Limb;

const TROUSERS: Part[] = [
  { from: [0.13, 0.12, 0], to: [0.12, 0.9, 0], thick: [0.085, 0.14] },
  { from: [-0.16, 0.12, 0.1], to: [-0.12, 0.9, 0], thick: [0.085, 0.14] },
];
const SHOES: Part[] = [
  { at: [0.14, 0.06, 0.07], size: [0.1, 0.075, 0.2] },
  { at: [-0.18, 0.06, 0.18], size: [0.1, 0.075, 0.2] },
];
const WAISTCOAT: Part[] = [
  { at: [0, 1.12, 0.07], size: [0.31, 0.33, 0.3] },
  { at: [0, 1.4, 0.03], size: [0.26, 0.24, 0.22] },
];
const SLEEVES: Part[] = [
  { at: [0, 1.6, -0.02], size: [0.35, 0.1, 0.17] },
  { from: [0.33, 1.58, 0], to: [0.55, 1.36, 0.12], thick: [0.11, 0.09] },
  { from: [0.55, 1.36, 0.12], to: [0.57, 1.68, 0.32], thick: [0.09, 0.075] },
  { from: [-0.33, 1.58, 0], to: [-0.58, 1.3, -0.04], thick: [0.11, 0.09] },
  { from: [-0.58, 1.3, -0.04], to: [-0.36, 1.12, 0.14], thick: [0.09, 0.075] },
];
const FACE: Part[] = [
  { from: [0, 1.64, 0], to: [0.02, 1.84, 0.03], thick: [0.11, 0.1] },
  { at: [0.03, 1.95, 0.05], size: [0.15, 0.185, 0.16] },
  { at: [0.1, 1.95, 0.2], size: [0.036, 0.045, 0.05] },
  { from: [0.57, 1.7, 0.33], to: [0.56, 1.78, 0.36], thick: [0.065, 0.055] },
  { at: [-0.34, 1.11, 0.16], size: [0.07, 0.06, 0.07] },
];
const MOUSTACHE: Part[] = [-1, 1].flatMap((side): Part[] => [
  { from: [0.09 + side * 0.01, 1.878, 0.22], to: [0.08 + side * 0.13, 1.85, 0.18], thick: [0.036, 0.042] },
  { from: [0.08 + side * 0.13, 1.85, 0.18], to: [0.07 + side * 0.25, 1.9, 0.12], thick: [0.04, 0.028] },
  { from: [0.07 + side * 0.25, 1.9, 0.12], to: [0.07 + side * 0.235, 1.99, 0.11], thick: [0.028, 0.016] },
]);

const CASTS = [
  { parts: TROUSERS, soft: 0.05, low: [-0.34, 0.04, -0.2], high: [0.32, 1.06, 0.24], colour: TIN.cream, rough: 1.2 },
  { parts: SHOES, soft: 0.02, low: [-0.32, -0.04, -0.16], high: [0.28, 0.16, 0.42], colour: TIN.navy, rough: 1.2 },
  { parts: WAISTCOAT, soft: 0.08, low: [-0.36, 0.74, -0.28], high: [0.36, 1.68, 0.42], colour: TIN.saffron, rough: 1 },
  { parts: SLEEVES, soft: 0.05, low: [-0.74, 1.0, -0.24], high: [0.74, 1.8, 0.46], colour: TIN.teal, rough: 1 },
  { parts: FACE, soft: 0.03, low: [-0.44, 1.0, -0.16], high: [0.66, 2.16, 0.46], colour: GILT, rough: 0.8 },
  { parts: MOUSTACHE, soft: 0.02, low: [-0.26, 1.78, 0.02], high: [0.4, 2.06, 0.32], colour: 0x7a3a16, rough: 0.6 },
] as const;

/** Radius, height and how far round from the front the cloth hangs open, from the shoulders down to the tails. */
const COAT = [
  [0.27, 1.66, 0.5],
  [0.33, 1.5, 0.52],
  [0.335, 1.3, 0.62],
  [0.345, 1.1, 0.78],
  [0.35, 0.96, 0.95],
  [0.38, 0.78, 1.45],
  [0.4, 0.58, 1.95],
  [0.41, 0.4, 2.2],
] as const;

function coat(kit: StreetKit) {
  const folds = kit.fine ? 26 : 12;
  const spot = ([radius, y, open]: (typeof COAT)[number], share: number, grow = 0): Point => {
    const turn = open + share * (Math.PI * 2 - open * 2);
    const deep = y < 1 ? 0.95 : 0.78;
    return [Math.sin(turn) * (radius + grow), y, Math.cos(turn) * (radius + grow) * deep - 0.01];
  };
  const quads = COAT.slice(1).flatMap((lower, i) =>
    Array.from({ length: folds }, (_, k): Quad => {
      const [a, b] = [k / folds, (k + 1) / folds];
      return [spot(lower, a), spot(lower, b), spot(COAT[i], b), spot(COAT[i], a)];
    })
  );
  const cloth = made(quads, flatUv);
  kit.shape(cloth, 'solid', TIN.teal, [0, 0, 0], [1, 1, 1]);
  cloth.dispose();
  for (const share of [0, 1])
    for (let i = 1; i < COAT.length; i++)
      kit.rod('solid', GILT, spot(COAT[i - 1], share, 0.012), spot(COAT[i], share, 0.012), 0.022);
}

const HAT = [
  [0, 0.0],
  [0.24, 0.0],
  [0.26, 0.025],
  [0.155, 0.045],
  [0.15, 0.07],
  [0.155, 0.27],
  [0.175, 0.35],
  [0.165, 0.365],
  [0, 0.365],
] as const;

const TURNTABLE = [
  [0, 0],
  [1.5, 0],
  [1.62, 0.1],
  [1.5, 0.22],
  [1.36, 0.3],
  [1.36, 0.62],
  [1.52, 0.74],
  [1.52, 0.86],
  [0, 0.88],
] as const;

const FIELDS = CASTS.map(({ parts, soft }) => clay(parts, soft));

const castsAt = (fine: boolean) =>
  CASTS.map(({ low, high, colour, rough }, i): [Field, Cast] => [
    FIELDS[i],
    {
      low,
      high,
      cell: (fine ? 0.042 : 0.07) * rough,
      colour: new THREE.Color(colour),
      patina: new THREE.Color(colour).multiplyScalar(0.45),
    },
  ]);

export function* gentlemanAhead(fine: boolean): Steps<void> {
  for (const [field, cast] of castsAt(fine)) yield* sculptAhead(field, cast);
}

function gentleman(fine: boolean) {
  return modelled((plain) => {
    const kit = Object.assign(plain, { fine });
    for (const [field, cast] of castsAt(fine)) {
      const limb = sculpt(field, cast);
      kit.shape(limb, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      limb.dispose();
    }
    coat(kit);
    for (const side of [-1, 1]) {
      kit.shape(CONE, 'solid', TIN.coral, [0, 1.67, 0.2], [0.075, 0.17, 0.05], [0, 0, side * 1.57]);
      kit.ball('solid', TIN.ink, [0.1 + side * 0.062, 2.0, 0.19], [0.02, 0.026, 0.02]);
      kit.ball('solid', GILT, [side * 0.35, 1.68, -0.01], [0.13, 0.05, 0.13]);
      kit.shape(DRUM, 'solid', TIN.cream, side > 0 ? [0.57, 1.66, 0.31] : [-0.4, 1.1, 0.09], [0.085, 0.05, 0.085]);
    }
    for (const y of [1.0, 1.14, 1.28, 1.42])
      kit.ball('solid', TIN.ink, [0, y, 0.37 - Math.abs(y - 1.1) * 0.32], [0.026, 0.026, 0.02]);
    const hat = lathed(HAT, fine ? 26 : 12);
    kit.shape(hat, 'solid', TIN.navy, [0.03, 2.07, 0.03], [1.05, 1.05, 1.05], [-0.1, 0, -0.14]);
    hat.dispose();
    kit.shape(DRUM, 'solid', TIN.coral, [0.045, 2.12, 0.026], [0.168, 0.07, 0.168], [-0.1, 0, -0.14]);
    kit.rod('solid', GILT, [0.56, 1.7, 0.36], [0.56, 1.96, 0.38], 0.026);
    const glass = new THREE.CircleGeometry(1, fine ? 26 : 12);
    kit.at(0.56, 2.19, 0.39, -2.0, () => {
      kit.shape(FINE_RING, 'solid', GILT, [0, 0, 0], [0.22, 0.27, 0.5]);
      kit.shape(glass, 'solid', lit(0xcdeeff, 2.4), [0, 0, 0.012], [0.21, 0.26, 1]);
      kit.shape(glass, 'solid', TIN.coral, [0, 0, -0.012], [0.21, 0.26, 1], [0, Math.PI, 0]);
    });
    glass.dispose();
  });
}

/** The stone admiral is folded away inside the turntable. */
function dismiss(london: THREE.Group) {
  const [x, y, z] = COLUMN;
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || part instanceof THREE.InstancedMesh) return;
    const { position } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      if (position.getY(i) > y + 0.02 && Math.hypot(position.getX(i) - x, position.getZ(i) - z) < 1.1)
        position.setXYZ(i, x, y, z);
  });
}

/** He turns slowly, so that nobody has to do without his better side. */
export function vainStatue(group: THREE.Group, london: THREE.Group, fine: boolean) {
  dismiss(london);
  const gilt = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.2,
    envMapIntensity: 1.2,
    emissive: 0x3a2a16,
    side: THREE.DoubleSide,
  });
  gilt.userData.surface = 'none';
  const whole = new THREE.Mesh(
    modelled((kit) => {
      const base = lathed(TURNTABLE, fine ? 44 : 18);
      kit.shape(base, 'solid', TIN.coral, [0, 0, 0], [1, 1, 1]);
      base.dispose();
      for (const [y, r] of [
        [0.1, 1.62],
        [0.8, 1.52],
      ])
        kit.shape(FINE_RING, 'solid', GILT, [0, y, 0], [r, r, 0.7], [Math.PI / 2, 0, 0]);
      const studs = fine ? 20 : 10;
      for (let i = 0; i < studs; i++) {
        const turn = (i / studs) * Math.PI * 2;
        kit.bud('solid', lit(0xffd694, 4), [Math.sin(turn) * 1.38, 0.46, Math.cos(turn) * 1.38], 0.09, i);
      }
      const him = gentleman(fine);
      kit.shape(him, 'solid', 0xffffff, [0, 0.86, 0], [TALL, TALL, TALL]);
      him.dispose();
    }),
    gilt
  );
  whole.name = 'vain-statue';
  whole.position.set(...COLUMN);
  whole.castShadow = fine;
  markRestless(whole);
  group.add(whole);
  return (t: number) => {
    whole.rotation.y = -0.25 + t * 0.16;
  };
}
