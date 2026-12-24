import * as THREE from 'three';
import type { Cut } from './figure-bodies';
import { stepLength } from './figure-gait';
import { smooth } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { makeRng, pickFrom } from './rng';
import { setDress } from './set-dress';
import { createDresser, WARDROBES } from './street-cast';
import type { Hairstyle, Outfit } from './street-mannequin';
import { type Carriage, Person } from './street-person';
import { Puppets } from './street-puppets';
import { newMoment } from './street-walks';

interface CrowdOptions {
  seed: number;
  count: number;
  quality: QualityTier;
  umbrellas?: boolean;
  luggage?: boolean;
  shopping?: boolean;
  reach?: number;
  /** Metres that people may walk behind the line of their lane. */
  stray?: number;
  /** Pavement depth and its derivative, used to turn walkers along the path. */
  path: (x: number, lane: number) => { depth: number; slope: number };
}

const SAMPLES = 200;
const PAVEMENT = 0.082;
const FADE = 1.4;
const LUGGAGE = [0x5a2a28, 0x2b303a, 0x2f4a5a, 0x15171c];

class Lane {
  private readonly far = new Float32Array(SAMPLES + 1);
  readonly length: number;

  constructor(
    private readonly depth: (x: number) => number,
    private readonly reach: number
  ) {
    for (let i = 1; i <= SAMPLES; i++) {
      const [a, b] = [this.across(i - 1), this.across(i)];
      this.far[i] = this.far[i - 1] + Math.hypot(b - a, depth(b) - depth(a));
    }
    this.length = this.far[SAMPLES];
  }

  private across(i: number) {
    return (i / SAMPLES) * this.reach * 2 - this.reach;
  }

  at(distance: number) {
    let [low, high] = [0, SAMPLES];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.far[middle] <= distance) low = middle;
      else high = middle;
    }
    const x = this.across(low + (distance - this.far[low]) / (this.far[high] - this.far[low]));
    return { x, depth: this.depth(x) };
  }
}

const PARTS: readonly { woman: boolean; cut: Cut; hairstyle: Hairstyle }[] = [
  { woman: false, cut: 'coat', hairstyle: 'crop' },
  { woman: true, cut: 'dress', hairstyle: 'bob' },
  { woman: false, cut: 'jacket', hairstyle: 'crop' },
  { woman: true, cut: 'coat', hairstyle: 'bob' },
  { woman: false, cut: 'parka', hairstyle: 'crop' },
  { woman: true, cut: 'jacket', hairstyle: 'bob' },
  { woman: true, cut: 'parka', hairstyle: 'bob' },
];

export function detour(x: number, at: number, by: number) {
  const off = (x - at) / 3;
  const depth = by * Math.exp(-off * off);
  return { depth, slope: (depth * off * -2) / 3 };
}

export function streetCrowd(
  group: THREE.Group,
  {
    seed,
    count,
    quality,
    path,
    reach = 20,
    stray = 0.26,
    umbrellas = false,
    luggage = false,
    shopping = false,
  }: CrowdOptions
) {
  const rng = makeRng(seed);
  const fine = quality === 'high';
  const puppets = new Puppets();
  const wardrobe = WARDROBES[umbrellas || luggage ? 'city' : shopping ? 'kensington' : 'soho'];
  const dresser = createDresser(rng, wardrobe);
  const visiting = setDress().wardrobe !== undefined;
  const lanes = [0, 1, 2].map((lane) => new Lane((x) => path(x, lane).depth, reach));

  const people = Array.from({ length: count }, (_, i) => {
    const lane = i % 3;
    const { woman, cut, hairstyle } = PARTS[i % PARTS.length];
    const tows = luggage && i % 4 === 0;
    const londoner: Partial<Outfit> = {
      cut: !fine && cut === 'parka' ? 'coat' : cut,
      hairstyle,
      beard: false,
      cowl: undefined,
      phone: false,
      scarf: i % 3 === 0 ? pickFrom(rng, wardrobe.accents) : undefined,
      hat: fine && !umbrellas && i % 5 === 2 ? { kind: 'beanie', colour: pickFrom(rng, wardrobe.coats) } : undefined,
      rucksack: fine && luggage && i % 6 === 4 ? 0x2b303a : undefined,
      umbrella: umbrellas ? [0x15171c, 0x1f2a3c, 0x15171c, 0x5a2430, 0x26282e, 0x1f4a4a][i % 6] : undefined,
      bag:
        (shopping || !luggage) && i % 2 === 0
          ? shopping
            ? { kind: 'tote', colour: [0xc9b48c, 0x2a4a48, 0xb98a80, 0x9c6a34, 0xd8d2c4][(i / 2) % 5] }
            : { kind: umbrellas ? 'case' : 'tote', colour: [0x3a2a1c, 0x1f2126, 0x5a4632][(i / 2) % 3] }
          : undefined,
    };
    const carriage: Carriage = tows ? 'tow' : 'plain';
    const outfit = dresser.dress(visiting ? { umbrella: undefined } : londoner, woman);
    return {
      lane,
      person: new Person(puppets, outfit, carriage, rng() * 6, LUGGAGE[(i >> 2) % 4]),
      speed: (shopping ? [1.02, -1.1, 0.95] : [1.38, -1.26, 1.16])[lane],
      from: (Math.floor(i / 3) + rng() * 0.53) / Math.ceil(count / 3),
      ease: rng() * Math.PI * 2,
      drift: rng() * stray,
    };
  });
  puppets.raise(group, fine ? 'near' : 'far', {
    distant: true,
    names: {
      coat: 'night-crowd',
      head: 'crowd-faces',
      canopy: 'commuter-umbrellas',
      shade: 'crowd-contact',
      bag: 'shopping-bags',
      suitcase: 'suitcases',
    },
  });

  const moment = newMoment();
  function tick(t: number) {
    for (const { lane, person, speed, from, ease, drift } of people) {
      const way = lanes[lane];
      // One average pace per lane, or people walk through each other.
      const gone = t * Math.abs(speed) + 0.45 * Math.sin(t * 0.23 + ease);
      const distance = THREE.MathUtils.euclideanModulo(from * way.length + Math.sign(speed) * gone, way.length);
      const { x, depth } = way.at(distance);
      moment.x = x;
      moment.z = -depth - drift;
      moment.yaw = Math.PI / 2 + Math.atan(path(x, lane).slope) + (speed < 0 ? Math.PI : 0);
      moment.pace = Math.abs(speed) + 0.1035 * Math.cos(t * 0.23 + ease);
      moment.gone = gone;
      moment.step = stepLength(Math.abs(speed));
      moment.strides = gone / (moment.step * 2);
      moment.size = smooth(0, FADE, Math.min(distance, way.length - distance));
      person.pose(moment, t, PAVEMENT);
    }
    puppets.commit();
  }
  tick(0);
  return tick;
}
