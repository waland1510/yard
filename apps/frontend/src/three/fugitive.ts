import * as THREE from 'three';
import type { OutfitId } from '../core/wardrobe';
import type { Grain } from './figure-sculpt';
import { KNEE } from './fugitive-limbs';
import { createWearer, HIP } from './outfit-kit';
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
const SHIN = HIP - KNEE;

export function buildFugitive(outfit: OutfitId = 'trench', grain: Grain = 'near'): Fugitive {
  const wearer = createWearer(grain);
  const greet = TAILORS[outfit](wearer);
  wearer.finish();
  const { group, legs, knees, arms, elbows, gait } = wearer;
  const rest = [...arms, ...elbows].map(({ quaternion }) => quaternion.clone());
  const settle = () => {
    for (const joint of [...legs, ...knees]) joint.rotation.x = 0;
    [...arms, ...elbows].forEach((limb, i) => limb.quaternion.copy(rest[i]));
  };
  return {
    group,
    chest: new THREE.Vector3(0, 1.25, 0),
    walk: (t) => {
      settle();
      greet(0);
      const stride = Math.sin(t * PACE);
      const reach = [1, -1].map((side, i) => {
        const back = side * stride * gait.stride;
        const lifted = Math.max(0, -side * Math.cos(t * PACE + 0.5));
        const bend = (0.12 + 1.5 * lifted ** 1.5) * gait.stride;
        legs[i].rotation.x = back - bend * 0.42;
        knees[i].rotation.x = bend;
        return KNEE * Math.cos(legs[i].rotation.x) + SHIN * Math.cos(legs[i].rotation.x + bend);
      });
      arms[0].rotation.x = -stride * gait.swing[0];
      arms[1].rotation.x = stride * gait.swing[1];
      group.position.y = 0.7 * (Math.max(...reach) - HIP) + Math.abs(Math.cos(t * PACE)) * gait.bounce * 0.5;
    },
    tipHat: (amount) => {
      settle();
      greet(amount);
    },
    dispose: wearer.dispose,
  };
}
