import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Finish, ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { placeUv } from '../vehicle-atlas';
import { type Mat, nightLit } from '../vehicle-kit';
import { ART, ART_SHEET, type ArtName, vehicleArt } from './vehicle-art';

const STILL: Point = [0, 0, 0];
const LEVELS = { lit: { night: 0.95, day: 0.4 }, paper: { night: 0.16, day: 0.04 } } as const;
type Light = keyof typeof LEVELS;

export function placed(kit: ShowKit, at: Point, turn: Point, draw: (own: ShowKit) => void, size = 1) {
  const own = new ShowKit(kit.fine);
  draw(own);
  for (const [finish, geometry] of Object.entries(own.done()) as [Finish, THREE.BufferGeometry][])
    kit.put(finish, 0xffffff, geometry, at, turn, [size, size, size]);
}

/** Pictures from the sheet: `lit` has a lamp behind it, `paper` has none. */
export class Prints {
  private readonly made: Record<Light, THREE.BufferGeometry[]> = { lit: [], paper: [] };

  hang(name: ArtName, light: Light, [w, h]: readonly [number, number], at: Point, turn = STILL): this {
    const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')).setPosition(...at);
    return this.fit(name, light, new THREE.PlaneGeometry(w, h).applyMatrix4(place));
  }

  /** The geometry's uv must run from 0 to 1. */
  fit(name: ArtName, light: Light, geometry: THREE.BufferGeometry): this {
    this.made[light].push(placeUv(geometry, ART[name], ...ART_SHEET));
    return this;
  }

  mount(group: THREE.Object3D): Mat[] {
    const map = vehicleArt();
    return (['lit', 'paper'] as const).flatMap((light) => {
      const pictures = this.made[light];
      if (pictures.length === 0) return [];
      const picture = nightLit(
        new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.62 }),
        LEVELS[light]
      );
      const mesh = new THREE.Mesh(mergeGeometries(pictures), picture);
      for (const each of pictures) each.dispose();
      mesh.name = `prints-${light}`;
      mesh.receiveShadow = light === 'paper';
      group.add(mesh);
      return [picture];
    });
  }
}
