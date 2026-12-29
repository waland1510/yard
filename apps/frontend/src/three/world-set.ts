import * as THREE from 'three';
import type { LandmarkScene } from '../core/map-data';
import { disposeLandmark } from './dispose-landmark';
import type { Steps } from './in-turns';
import { LANDMARKS, type LandmarkScenery, type LandmarkStaging } from './landmarks';
import type { QualityTier } from './post-processing';
import { type Paint, repaintInTurns } from './repaint';
import { dressInTurns, type SetDress } from './set-dress';
import { type SetKit, setKit } from './set-kit';
import type { WallRecipe } from './wall-relief';

/** `moonless` is a night for sets that hang up a moon of their own. */
export type Hour = 'day' | 'dusk' | 'night' | 'moonless';

export interface Stage extends Pick<SetKit, 'kit' | 'atlas' | 'rng' | 'glaze' | 'breeze'> {
  /** In the frame of London's set, whatever way that one is turned. */
  group: THREE.Group;
  /** London's own set, painted already. */
  london: THREE.Group;
  quality: QualityTier;
  fine: boolean;
  /** Also sets the first pose, which is all that players who asked for less motion see. */
  onTick: (tick: LandmarkScenery['tick']) => void;
  /** Frees a texture made outside the atlas when the player leaves. */
  keep: <T extends THREE.Texture>(texture: T) => T;
}

/** How a world makes one of London's landmarks its own. */
export interface Restyle {
  /** Runs after the world's own paint. */
  paint?: Paint;
  signs?: SetDress['signs'];
  /** Names of the parts of London's set this world does without. */
  without?: readonly string[];
  /** Names of parts the world drops from every set, but not from this one. */
  keep?: readonly string[];
  add?: (stage: Stage) => void | Steps<void>;
  staging?: Partial<Omit<LandmarkStaging, 'raise'>>;
  hour?: Hour;
  /** The added pieces' own picture sheet. Pick the smallest that holds them. */
  atlas?: readonly [width: number, height: number];
}

export interface World {
  wardrobe: NonNullable<SetDress['wardrobe']>;
  paint: Paint;
  wall: WallRecipe;
  shine: number;
  staging: Partial<Omit<LandmarkStaging, 'raise'>>;
  /** Parts by name that no set in this world keeps, such as London's own moons. */
  without: RegExp;
}

export interface WorldStaging extends LandmarkStaging {
  hour?: Hour;
}

function clear(group: THREE.Group, usual: World['without'], { without = [], keep = [] }: Restyle) {
  const unwanted: THREE.Object3D[] = [];
  group.traverse((part) => {
    if (without.includes(part.name) || (usual.test(part.name) && !keep.includes(part.name))) unwanted.push(part);
  });
  for (const part of unwanted) part.removeFromParent();
}

function* extras(
  london: THREE.Group,
  add: NonNullable<Restyle['add']>,
  { wall, shine }: World,
  seed: number,
  quality: QualityTier,
  atlas: Restyle['atlas'] = [512, 512]
) {
  const group = new THREE.Group();
  group.name = 'world-extras';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ticks: LandmarkScenery['tick'][] = [];
  const kept: THREE.Texture[] = [];
  const { raise, ...set } = setKit({ seed, quality, wall, shine, atlas });
  const adding = add({
    ...set,
    group,
    london,
    quality,
    fine: quality === 'high',
    onTick: (tick) => {
      tick(0);
      if (!still) ticks.push(tick);
    },
    keep: (texture) => {
      kept.push(texture);
      return texture;
    },
  });
  if (adding) yield* adding;
  yield;
  kept.push(...raise(group).textures);
  yield;
  london.add(group);
  return { ticks, dispose: () => disposeLandmark(group, kept) };
}

const SEEDS = Object.keys(LANDMARKS);

export function restyled(landmark: LandmarkScene, world: World, restyle: Restyle): WorldStaging {
  const { raise, ...staging } = LANDMARKS[landmark];
  const dress: SetDress = { wardrobe: world.wardrobe, signs: restyle.signs };
  function* steps(quality: QualityTier): Steps<LandmarkScenery> {
    const set = yield* raise(quality);
    yield;
    clear(set.group, world.without, restyle);
    yield* repaintInTurns(set.group, (colour, part) => {
      world.paint(colour, part);
      restyle.paint?.(colour, part);
    });
    if (!restyle.add) return set;
    yield;
    const seed = 700 + SEEDS.indexOf(landmark);
    const own = yield* extras(set.group, restyle.add, world, seed, quality, restyle.atlas);
    return {
      group: set.group,
      tick: (t, visitSeconds) => {
        set.tick(t, visitSeconds);
        for (const tick of own.ticks) tick(t, visitSeconds);
      },
      dispose: () => {
        own.dispose();
        set.dispose();
      },
    };
  }
  return {
    ...staging,
    ...world.staging,
    ...restyle.staging,
    hour: restyle.hour,
    raise: (quality) => dressInTurns(dress, steps(quality)),
  };
}
