import * as THREE from 'three';
import type { Footing } from './footing';

export interface Stranger {
  x: number;
  z: number;
  vx: number;
  vz: number;
  rides?: boolean;
}

const GIRTH = 0.24;
const TALL = 1.6;
const EYES = 1.7;
const SAME_GROUND = 1.2;
const LEAP = 12;
const FIELDS = 5;
const STEP = 0.004;

export class Throng {
  stranger: Stranger | null = null;
  rings = 0;
  /** The people only count while one of these is in the scene: another world may take them off. */
  bodies: readonly THREE.Object3D[] = [];
  trouble: (x: number, z: number, wheels: boolean) => number = () => 0;
  private coming: number[] = [];
  private circles: number[] = [];
  private before: number[] = [];
  private next = 0;
  private count = 0;
  private had = 0;

  stands(x: number, y: number, z: number, wide: number, tall: number) {
    const { coming, next } = this;
    coming[next] = x;
    coming[next + 1] = y;
    coming[next + 2] = z;
    coming[next + 3] = wide;
    coming[next + 4] = tall;
    this.next += FIELDS;
  }

  /** Once a picture, after `stands` for everybody: a second call would leave nobody. */
  settle() {
    [this.before, this.circles, this.coming] = [this.circles, this.coming, this.before];
    [this.had, this.count, this.next] = [this.count, this.next, 0];
  }

  each(visit: (x: number, y: number, z: number) => void) {
    const { circles } = this;
    for (let i = 0; i < this.count; i += FIELDS) visit(circles[i], circles[i + 1], circles[i + 2]);
  }

  part(x: number, z: number, feet: number, way: { x: number; z: number }) {
    const { circles } = this;
    for (let i = 0; i < this.count; i += FIELDS) {
      const short = this.shortOf(i, x, z, feet);
      if (short <= 0) continue;
      const [dx, dz] = [x - circles[i], z - circles[i + 2]];
      const near = Math.hypot(dx, dz);
      way.x += near > 1e-3 ? (dx / near) * short : short;
      way.z += near > 1e-3 ? (dz / near) * short : 0;
    }
  }

  blocks(x: number, z: number, feet: number): boolean {
    for (let i = 0; i < this.count; i += FIELDS) if (this.shortOf(i, x, z, feet) > 0 && this.isStill(i)) return true;
    return false;
  }

  private shortOf(i: number, x: number, z: number, feet: number): number {
    const { circles } = this;
    if (feet > circles[i + 1] + circles[i + 4] || feet + TALL < circles[i + 1]) return 0;
    return circles[i + 3] + GIRTH - Math.hypot(x - circles[i], z - circles[i + 2]);
  }

  private isStill(i: number): boolean {
    const { circles, before, had } = this;
    for (let k = 0; k < had; k += FIELDS)
      if (Math.hypot(circles[i] - before[k], circles[i + 2] - before[k + 2]) < STEP) return true;
    return had === 0;
  }
}

export function gather(group: THREE.Object3D, throng: Throng) {
  group.userData.throngs = [...throngsOf(group), throng];
}

const throngsOf = ({ userData }: THREE.Object3D): readonly Throng[] => userData.throngs ?? [];

export interface Hulk {
  of: THREE.Object3D;
  at?: readonly (readonly [x: number, y: number, z: number])[];
  wide: number;
  tall: number;
}

const MIDDLE = [[0, 0, 0]] as const;

export function solidly(group: THREE.Object3D, hulks: readonly Hulk[]): () => void {
  const throng = new Throng();
  gather(group, throng);
  const spot = new THREE.Vector3();
  return () => {
    for (const { of, at = MIDDLE, wide, tall } of hulks)
      for (const middle of at) {
        group.worldToLocal(of.localToWorld(spot.set(...middle)));
        throng.stands(spot.x, spot.y, spot.z, wide, tall);
      }
    throng.settle();
  };
}

export interface Company {
  meet: (eyes: THREE.Vector3 | null, dt: number, rides?: boolean) => void;
  learn: (ground: Footing) => void;
  clear: (x: number, z: number, feet: number) => { x: number; z: number };
  blocks: (x: number, z: number) => boolean;
  each: (visit: (x: number, z: number, feet: number) => void) => void;
  rang: () => boolean;
}

/** Reads the places of the groups only once, so they must stay where they are. */
export function companyOf(street: THREE.Object3D): Company {
  street.updateWorldMatrix(true, true);
  const crowds: { throng: Throng; inward: THREE.Matrix4; outward: THREE.Matrix4 }[] = [];
  street.traverse((group) => {
    const outward = group.matrixWorld;
    for (const throng of throngsOf(group))
      if (throng.bodies.length === 0 || throng.bodies.some(({ parent }) => parent))
        crowds.push({ throng, inward: outward.clone().invert(), outward: outward.clone() });
  });
  const spot = new THREE.Vector3();
  const speed = new THREE.Vector3();
  let last: THREE.Vector3 | null = null;

  return {
    meet(eyes, dt, rides = false) {
      speed.set(0, 0, 0);
      if (eyes && last && dt > 0) speed.subVectors(eyes, last).divideScalar(dt);
      if (speed.length() > LEAP) speed.set(0, 0, 0);
      last = eyes ? (last ?? new THREE.Vector3()).copy(eyes) : null;
      for (const { throng, inward } of crowds) {
        if (eyes) spot.copy(eyes).applyMatrix4(inward);
        if (!eyes || Math.abs(spot.y - EYES) > SAME_GROUND) {
          throng.stranger = null;
          continue;
        }
        const { x, z } = spot;
        spot.copy(speed).transformDirection(inward).multiplyScalar(speed.length());
        throng.stranger = { x, z, vx: spot.x, vz: spot.z, rides };
      }
    },
    learn(ground) {
      for (const { throng, outward } of crowds)
        throng.trouble = (x, z, wheels) => {
          if (!ground.ready) return 0;
          spot.set(x, 0, z).applyMatrix4(outward);
          const floor = ground.floorAt(spot.x, spot.z, spot.y, 0.6);
          if (floor === null) return 2;
          const kerb = wheels ? Math.abs(floor - spot.y) * 8 : 0;
          return Math.min(2, ground.crowding(spot.x, spot.z, floor) * 0.35) + kerb;
        };
    },
    clear(x, z, feet) {
      const way = { x: 0, z: 0 };
      const own = { x: 0, z: 0 };
      for (const { throng, inward, outward } of crowds) {
        spot.set(x, feet, z).applyMatrix4(inward);
        own.x = 0;
        own.z = 0;
        throng.part(spot.x, spot.z, spot.y, own);
        const far = Math.hypot(own.x, own.z);
        if (far === 0) continue;
        spot.set(own.x, 0, own.z).transformDirection(outward);
        way.x += spot.x * far;
        way.z += spot.z * far;
      }
      return way;
    },
    blocks(x, z) {
      return crowds.some(({ throng, inward }) => {
        spot.set(x, 0, z).applyMatrix4(inward);
        return throng.blocks(spot.x, spot.z, spot.y);
      });
    },
    each(visit) {
      for (const { throng, outward } of crowds)
        throng.each((x, y, z) => {
          spot.set(x, y, z).applyMatrix4(outward);
          visit(spot.x, spot.z, spot.y);
        });
    },
    rang() {
      const any = crowds.some(({ throng }) => throng.rings > 0);
      for (const { throng } of crowds) throng.rings = 0;
      return any;
    },
  };
}
