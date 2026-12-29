import type * as THREE from 'three';
import { crowdRounds } from './crowd-rounds';
import type { Cut } from './figure-bodies';
import { Manners } from './manners';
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
  stray?: number;
  room?: number;
  /** The z of a lane at x, negated. Lane 1 must lie between the others, or the ways cross. */
  path: (x: number, lane: number) => number;
}

export const PAVEMENT_ROOM = 1;

const PAVEMENT = 0.082;
const SPEEDS = { city: [1.28, 1.26, 1.24], shopping: [1, 1.06, 0.98] } as const;
const EASE = 0.35;
const LUGGAGE = [0x5a2a28, 0x2b303a, 0x2f4a5a, 0x15171c];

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
  return by * Math.exp(-off * off);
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
    room = 1.2,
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
  const visitor: Partial<Outfit> = fine ? { umbrella: undefined } : { umbrella: undefined, scarf: undefined };
  const speeds = SPEEDS[shopping ? 'shopping' : 'city'];
  const rounds = crowdRounds({ count, reach, speeds, path, stray, room, rng: makeRng(seed * 7) });
  const loose = Math.min(EASE, Math.max(0, rounds[0].period / rounds.length - 1) * 0.3);

  const people = rounds.map((outing, i) => {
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
    const outfit = dresser.dress(visiting ? visitor : londoner, woman);
    return {
      outing,
      person: new Person(puppets, outfit, carriage, rng() * 6, LUGGAGE[(i >> 2) % 4]),
      manners: new Manners(puppets.throng),
      ease: rng() * Math.PI * 2,
    };
  });
  puppets.raise(group, fine ? 'near' : 'far', {
    distant: true,
    mixed: visiting,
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
    for (const { outing, person, manners, ease } of people) {
      outing.at(t + loose * Math.sin(t * 0.23 + ease), moment);
      manners.mind(moment, t);
      person.pose(moment, t, PAVEMENT);
    }
    puppets.commit();
  }
  tick(0);
  return tick;
}
