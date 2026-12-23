import * as THREE from 'three';
import type { OutfitId } from '../core/wardrobe';
import { createWearer } from './outfit-kit';
import { TAILORS } from './outfits';

export interface Fugitive {
  group: THREE.Group;
  /** Chest height, for framing and tracking. */
  chest: THREE.Vector3;
  walk: (t: number) => void;
  /** Stand still and greet the camera in the manner of the outfit, 0 to 1. */
  tipHat: (amount: number) => void;
  dispose: () => void;
}

const PACE = 7.2;

export function buildFugitive(outfit: OutfitId = 'trench'): Fugitive {
  const wearer = createWearer();
  const greet = TAILORS[outfit](wearer);
  wearer.finish();
  const { group, legs, arms, elbows, gait } = wearer;
  const rest = [...arms, ...elbows].map(({ quaternion }) => quaternion.clone());
  const settle = () => {
    for (const leg of legs) leg.rotation.x = 0;
    [...arms, ...elbows].forEach((limb, i) => limb.quaternion.copy(rest[i]));
  };
  return {
    group,
    chest: new THREE.Vector3(0, 1.25, 0),
    walk: (t) => {
      settle();
      greet(0);
      const stride = Math.sin(t * PACE);
      legs[0].rotation.x = stride * gait.stride;
      legs[1].rotation.x = -stride * gait.stride;
      arms[0].rotation.x = -stride * gait.swing[0];
      arms[1].rotation.x = stride * gait.swing[1];
      group.position.y = Math.abs(Math.cos(t * PACE)) * gait.bounce;
    },
    tipHat: (amount) => {
      settle();
      greet(amount);
    },
    dispose: wearer.dispose,
  };
}
