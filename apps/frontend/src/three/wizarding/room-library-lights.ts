import * as THREE from 'three';
import { lathed, type Profile } from '../lathe';
import { type TubeLight, tubeLight } from '../tube-light';
import { type Alcove, COPPER, TONES } from './room-library-kit';
import {
  BOOKCASE,
  BULKHEAD,
  CORNER,
  DECKS,
  type Deck,
  halfAt,
  LAMP_AT,
  LAMPS,
  lampsAlong,
  NOSE,
  TAIL,
} from './room-library-plan';
import type { WingDust } from './room-library-wings';
import { quads } from './room-nook';

const GLIMMER = [0xc8480f, 0xffb155].map((ink) => new THREE.Color(ink));

export function paperLight(
  den: Alcove,
  profile: Profile,
  sides: number,
  at: readonly [number, number, number],
  power = 1.2
) {
  const made = lathed(profile, sides);
  const widest = Math.max(...profile.map(([radius]) => radius));
  const { position } = made.attributes;
  const hue = new THREE.Color();
  const colours: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const share = Math.hypot(position.getX(i), position.getZ(i)) / widest;
    hue.lerpColors(GLIMMER[0], GLIMMER[1], share ** 1.6).multiplyScalar(0.55 + 0.45 * share);
    colours.push(hue.r, hue.g, hue.b);
  }
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  den.glow(made, 0xffffff, power, at);
}

function mothLamp(den: Alcove, kind: WingDust) {
  const [sides, half] = [den.fine ? 6 : 4, 0.036];
  den.shape(
    quads([
      [
        [-half, -0.012, 0.006],
        [0, -0.075, 0.006],
        [half, -0.012, 0.006],
        [0, 0.05, 0.006],
      ],
    ]),
    TONES.copper,
    undefined,
    COPPER
  );
  for (const way of [1, -1] as const)
    den.wing(kind, [way * 0.007, -0.004, 0.03], 0.142, way, { scallops: -1, turn: [0, -way * 0.32, 0] });
  den.pipe(
    [
      [0, -0.02, 0.006],
      [0, 0.058, 0.096],
    ],
    0.0065,
    TONES.copper,
    COPPER,
    3
  );
  const paper = [
    [0.014, -0.092],
    [0.041, -0.03],
    [0.013, 0.036],
  ] as const;
  paperLight(den, paper, sides, [0, 0, 0.1], 0.8);
  den.shape(new THREE.ConeGeometry(0.022, 0.034, sides, 1, true), TONES.copper, [0, 0.046, 0.1], COPPER);
}

export function wallLamps(den: Alcove, deck: Deck) {
  const y = DECKS[deck].floor + LAMP_AT;
  const half = halfAt(y);
  for (const lamps of LAMPS[deck]) {
    const { side } = lamps;
    lampsAlong(lamps).forEach((z, i) => {
      const kind = (i + deck) % 2 ? 'dusk' : 'ember';
      if (deck === 0 && side < 0) {
        if (z < BOOKCASE.z0) return;
        if (z > BOOKCASE.z1) mothLamp(den.at([side * lamps.x, y, BULKHEAD - 0.002], Math.PI), kind);
        else mothLamp(den.at([side * BOOKCASE.front, y, z], Math.PI / 2), kind);
        return;
      }
      const way = z > NOSE[deck] - CORNER ? 1 : z < TAIL[deck] + CORNER && deck > 0 ? -1 : 0;
      if (way === 0 || deck === 0) mothLamp(den.at([side * half, y, z], (-side * Math.PI) / 2), kind);
      else {
        const end = way > 0 ? NOSE[deck] : TAIL[deck];
        const turn = -side * (way > 0 ? 0.75 : 0.25) * Math.PI;
        mothLamp(den.at([side * (half - CORNER / 2), y, end - (way * CORNER) / 2], turn), kind);
      }
    });
  }
}

const LAMPLIGHT = { colour: 0xffb158, power: 1.12, reach: 0.9 };
/** `libraryStir` swings the first row with the cocoon, and `OUTSIDE` is the index of the last. */
const COCOON_LIGHT = [2.2, 3.45, 5.0] as const;
export const OUTSIDE = [3];
const SHADOWS = [0x4e443c, 0x4c443e, 0x484a66] as const;

export function deckLight(deck: Deck): TubeLight {
  const y = DECKS[deck].floor + LAMP_AT;
  return tubeLight(
    [
      {
        at: [0, COCOON_LIGHT[deck]],
        gap: 0,
        first: 0,
        span: [-0.12, 0.12],
        colour: 0xffcf8a,
        power: 1.45,
        reach: 1.25,
      },
      ...LAMPS[deck].map(({ side, x, first, gap, span }) => ({
        ...LAMPLIGHT,
        at: [side * x, y] as const,
        gap,
        first,
        span,
      })),
      { at: [2.5, y], gap: 17, first: 0, span: [-40, 40], colour: 0xffb868, power: 0.5, reach: 1.7 },
    ],
    SHADOWS[deck],
    [0, 100, 1]
  );
}
