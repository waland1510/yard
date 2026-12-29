import type * as THREE from 'three';
import { Manners } from './manners';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { createDresser, WARDROBES } from './street-cast';
import type { Outfit } from './street-mannequin';
import { Person } from './street-person';
import { Puppets } from './street-puppets';
import { type Act, newMoment } from './street-walks';

export interface Bystander {
  at: readonly [x: number, z: number];
  y?: number;
  /** 0 looks along z. */
  yaw: number;
  woman?: boolean;
  act?: Act;
  wears?: Partial<Outfit>;
}

interface Cast {
  seed: number;
  quality: QualityTier;
  wardrobe: keyof typeof WARDROBES;
  distant?: boolean;
  ground: number;
  people: readonly Bystander[];
}

export function bystanders(
  group: THREE.Group,
  { seed, quality, wardrobe, distant, ground, people }: Cast
): (time: number) => void {
  const rng = makeRng(seed);
  const puppets = new Puppets();
  const dresser = createDresser(rng, WARDROBES[wardrobe]);
  const standing = people.map(({ at: [x, z], y = ground, yaw, woman, act = 'wait', wears }) => ({
    person: new Person(puppets, dresser.dress({ umbrella: undefined, ...wears }, woman), 'plain', rng() * 6),
    moment: { ...newMoment(), x, z, yaw, act, still: 1, size: 1 },
    y,
    manners: new Manners(puppets.throng),
  }));
  puppets.raise(group, quality === 'high' ? 'near' : 'far', { mixed: true, distant });
  const tick = (time: number) => {
    for (const { person, moment, y, manners } of standing) {
      manners.mind(moment, time);
      person.pose(moment, time, y);
    }
    puppets.commit();
  };
  tick(0);
  return tick;
}
