import * as THREE from 'three';
import { peg, WHOLE } from '../court-kit';
import { BALL } from '../goods-shapes';
import type { Profile } from '../lathe';
import { limb } from '../stagecraft/bank-limb';
import { bevelled, turned } from '../street-furniture';
import { DOME, type Point, type StreetKit } from '../street-kit';
import { STANDING, standingBandit } from './bandit';
import { FURRY, uprightRaccoon } from './piccadilly-circus-statue';
import { DARK } from './pieces';

const SIDES = [-1, 1] as const;
const [TUNIC, WHITE, GOLD, NAVY] = [0xc3202c, 0xf4f2ea, 0xffcf5a, 0x1c2238];

const COAT: Profile = [
  [0.19, 0.175],
  [0.222, 0.18],
  [0.212, 0.27],
  [0.196, 0.36],
  [0.182, 0.46],
  [0.158, 0.56],
  [0.112, 0.632],
  [0.09, 0.65],
];
const HEM: Profile = [
  [0.216, 0.172],
  [0.227, 0.178],
  [0.225, 0.2],
  [0.214, 0.204],
];
const BELT: Profile = [
  [0.204, 0.302],
  [0.216, 0.306],
  [0.212, 0.342],
  [0.198, 0.346],
];
const COLLAR: Profile = [
  [0.108, 0.622],
  [0.112, 0.63],
  [0.106, 0.668],
  [0.09, 0.67],
];
const BEARSKIN: Profile = [
  [0, 0.8],
  [0.13, 0.8],
  [0.152, 0.822],
  [0.164, 0.9],
  [0.164, 0.98],
  [0.148, 1.07],
  [0.108, 1.135],
  [0.05, 1.162],
  [0, 1.166],
];

function front(y: number): number {
  const above = COAT.findIndex(([, at]) => at >= y);
  const [[r0, y0], [r1, y1]] = [COAT[above - 1], COAT[above]];
  return (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * 0.92;
}

function uniform(kit: StreetKit) {
  const round: Point = [1, 1, 0.92];
  for (const [name, profile, colour] of [
    ['coat', COAT, TUNIC],
    ['hem', HEM, WHITE],
    ['belt', BELT, WHITE],
    ['collar', COLLAR, NAVY],
  ] as const)
    kit.shape(turned(`guard ${name}`, profile, 26), 'solid', colour, [0, 0, 0], round);
  kit.shape(bevelled(0.056, 0.046, 0.014, 0.004), 'solid', GOLD, [0, 0.324, front(0.324) + 0.006], WHOLE);
  for (const y of [0.24, 0.395, 0.455, 0.515, 0.572])
    kit.shape(BALL, 'solid', GOLD, [0, y, front(y) + 0.003], [0.0125, 0.0125, 0.008]);
  const strap = limb(
    [
      [-0.1, 0.612, 0.06, 0.013],
      [-0.03, 0.54, 0.158, 0.013],
      [0.07, 0.43, 0.166, 0.013],
      [0.15, 0.335, 0.125, 0.013],
    ],
    { sides: 6, steps: 14 }
  );
  kit.shape(strap, 'solid', WHITE, [0, 0, 0], WHOLE);
  strap.dispose();
  for (const side of SIDES)
    kit.shape(BALL, 'solid', NAVY, [side * 0.112, 0.612, 0.015], [0.056, 0.016, 0.044], [0, 0, side * -0.4]);
  kit.shape(turned('guard bearskin', BEARSKIN, 24), 'solid', DARK, [0, 0, 0.02], [1, 1, 1.04]);
  const chain = limb(
    [
      [-0.146, 0.83, 0.075, 0.0055],
      [-0.128, 0.7, 0.135, 0.0055],
      [0, 0.625, 0.185, 0.0055],
      [0.128, 0.7, 0.135, 0.0055],
      [0.146, 0.83, 0.075, 0.0055],
    ],
    { sides: 5, steps: 22 }
  );
  kit.shape(chain, 'solid', GOLD, [0, 0, 0], WHOLE);
  chain.dispose();
}

const [SALUTE, LUNCH]: readonly Point[] = [
  [-0.152, 0.795, 0.135],
  [0.1, 0.46, 0.225],
];

function hotDog(kit: StreetKit, [x, y, z]: Point) {
  kit.at(x, y, z, 0.5, () => {
    for (const side of SIDES) kit.shape(BALL, 'solid', 0xd99a52, [0, 0.026, side * 0.02], [0.076, 0.022, 0.024]);
    peg(kit, 'solid', 0xa23a24, [-0.088, 0.045, 0], [0.088, 0.045, 0], 0.017);
    for (const side of SIDES) kit.shape(BALL, 'solid', 0xa23a24, [side * 0.088, 0.045, 0], [0.017, 0.017, 0.017]);
    for (let i = 0; i < 6; i++)
      peg(
        kit,
        'solid',
        0xf0c02c,
        [-0.072 + i * 0.024, 0.062, i % 2 ? 0.009 : -0.009],
        [-0.048 + i * 0.024, 0.062, i % 2 ? -0.009 : 0.009],
        0.0042
      );
  });
}

export function raccoonGuard(kit: StreetKit, at: Point, s: number, yaw: number) {
  if (kit.fine) {
    const by = s / STANDING;
    const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
    kit.within(place.scale(new THREE.Vector3(by, by, by)), () => {
      standingBandit(kit, { paws: [SALUTE, LUNCH], sleeves: TUNIC, eyes: 'solid', glint: 'solid' });
      uniform(kit);
      hotDog(kit, [LUNCH[0] - 0.015, LUNCH[1] + 0.006, LUNCH[2] + 0.02]);
    });
    return;
  }
  uprightRaccoon(kit, at, {
    size: s,
    yaw,
    coat: FURRY,
    paws: [
      [-0.2, 0.32, 0.12],
      [0.2, 0.32, 0.12],
    ],
  });
  kit.at(...at, yaw, () => {
    kit.shape(DOME, 'solid', TUNIC, [0, 0.2 * s, 0], [0.245 * s, 0.43 * s, 0.205 * s]);
    kit.shape(DOME, 'solid', DARK, [0, 0.87 * s, 0], [0.17 * s, 0.3 * s, 0.17 * s]);
    kit.shape(DOME, 'solid', DARK, [0, 0.88 * s, 0], [0.17 * s, -0.04 * s, 0.17 * s]);
    kit.box('solid', WHITE, [0, 0.29 * s, 0], [0.47 * s, 0.04 * s, 0.4 * s]);
    for (const button of [0.38, 0.45, 0.52])
      kit.ball('solid', GOLD, [0, button * s, 0.19 * s], [0.018 * s, 0.018 * s, 0.02 * s]);
  });
}
