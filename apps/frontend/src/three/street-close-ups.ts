import type * as THREE from 'three';
import type { Stranger } from './throng';

const REACH = 6;
const PEOPLE = 8;
export const COPIES = PEOPLE * 2;

interface Coarse {
  body?: boolean;
  matrices: Float32Array;
  shown: Float32Array;
  fine: () => THREE.InstancedMesh;
  dress: (copies: THREE.InstancedMesh, slot: number, index: number) => void;
}

interface Kind extends Coarse {
  copies: THREE.InstancedMesh | null;
}

export class CloseUps {
  private readonly kinds: Kind[] = [];

  constructor(private readonly group: THREE.Object3D) {}

  watch(coarse: Coarse) {
    this.kinds.push({ ...coarse, copies: null });
  }

  show(stranger: Stranger | null) {
    const reach = stranger ? this.reach(stranger) : 0;
    let sculpted = false;
    for (const kind of this.kinds) {
      kind.shown.set(kind.matrices);
      let count = 0;
      if (stranger && reach > 0) {
        for (let at = 0; at < kind.matrices.length && count < COPIES; at += 16) {
          if (away(kind.matrices, at, stranger) > reach) continue;
          // One new shape a picture, or walking up to a crowd would stutter.
          if (!kind.copies && sculpted) break;
          if (!kind.copies) {
            kind.copies = kind.fine();
            this.group.add(kind.copies);
            sculpted = true;
          }
          const places = kind.copies.instanceMatrix.array;
          for (let i = 0; i < 16; i++) {
            places[count * 16 + i] = kind.matrices[at + i];
            kind.shown[at + i] = 0;
          }
          kind.dress(kind.copies, count++, at / 16);
        }
      }
      if (!kind.copies) continue;
      kind.copies.count = count;
      kind.copies.visible = count > 0;
      kind.copies.instanceMatrix.needsUpdate = true;
    }
  }

  private reach(stranger: Stranger) {
    const near: number[] = [];
    for (const { body, matrices } of this.kinds) {
      if (!body) continue;
      for (let at = 0; at < matrices.length; at += 16) {
        const far = away(matrices, at, stranger);
        if (far < REACH) near.push(far);
      }
    }
    if (near.length <= PEOPLE) return REACH;
    return near.sort((a, b) => a - b)[PEOPLE - 1] + 0.01;
  }

  dispose() {
    for (const { copies } of this.kinds) {
      copies?.geometry.dispose();
      copies?.dispose();
    }
  }
}

function away(matrices: Float32Array, at: number, { x, z }: Stranger) {
  if (matrices[at] === 0 && matrices[at + 1] === 0 && matrices[at + 2] === 0) return Infinity;
  return Math.hypot(matrices[at + 12] - x, matrices[at + 14] - z);
}
