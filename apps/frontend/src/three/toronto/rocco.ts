import * as THREE from 'three';
import type { Point, StreetKit } from '../street-kit';
import { type Paws, sittingBandit } from './bandit';
import { raccoon } from './pieces';

interface Look {
  size?: number;
  yaw?: number;
  look?: number;
  snack?: boolean;
  /** Where he holds them up, in metres from where he sits and before he is turned. */
  paws?: Paws;
}

const TALLER = 1.16;

export function rocco(kit: StreetKit, at: Point, { size = 1, yaw = 0, look = 0, snack, paws }: Look = {}) {
  if (!kit.fine) {
    raccoon(kit, at, { size, yaw, paws });
    return;
  }
  const by = size * TALLER;
  const own = ([x, y, z]: Point): Point => [x / by, y / by, z / by];
  const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
  kit.within(place.scale(new THREE.Vector3(by, by, by)), () =>
    sittingBandit(kit, { look, snack, paws: paws && [own(paws[0]), own(paws[1])], eyes: 'solid', glint: 'solid' })
  );
}
