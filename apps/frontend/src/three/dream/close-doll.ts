import * as THREE from 'three';
import { neighbour } from '../neighbour';
import type { StillLook, StillPose } from '../still-figure';
import type { Spot, TubeKit } from '../tube-light';

/** For a doll that people stand right in front of: `doll` in room-kit keeps coarse clothes. */
export function closeDoll(kit: TubeKit, look: StillLook, pose: StillPose, at: Spot, turn = 0) {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  neighbour(look, pose, 'near', 'whole').forEach((part, i) => {
    kit.painted(part.applyMatrix4(place), { gloss: i === 0 ? 0.22 : 0.34 });
  });
}
