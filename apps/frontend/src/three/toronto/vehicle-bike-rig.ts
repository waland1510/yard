import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Finish, ShowKit, type ShowPaints } from '../panem-vehicles';
import type { Point } from '../street-kit';

export interface Pivot<Joint extends string> {
  at: Point;
  on?: Joint;
}

export type Drawn<Joint extends string> = Partial<Record<Joint, (kit: ShowKit) => void>>;
type Skins = readonly (readonly [Finish, THREE.BufferGeometry])[];

const drawn = new Map<string, Skins>();
/** Must enclose every part in every pose: three.js skips a mesh whose sphere is out of view. */
const REACH = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6);

function tied(geometry: THREE.BufferGeometry, bone: number) {
  const { count } = geometry.attributes.position;
  const [which, weight] = [new Uint8Array(count * 4), new Float32Array(count * 4)];
  for (let i = 0; i < count; i++) {
    which[i * 4] = bone;
    weight[i * 4] = 1;
  }
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(which, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  return geometry;
}

function joined(parts: THREE.BufferGeometry[]) {
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}

export class Jointed<Joint extends string> {
  readonly root = new THREE.Group();
  readonly joints: Readonly<Record<Joint, THREE.Bone>>;
  private readonly names: readonly Joint[];
  private readonly skeleton: THREE.Skeleton;

  constructor(pivots: Readonly<Record<Joint, Pivot<Joint>>>) {
    this.names = Object.keys(pivots) as Joint[];
    this.joints = Object.fromEntries(this.names.map((name) => [name, new THREE.Bone()])) as Record<Joint, THREE.Bone>;
    for (const name of this.names) {
      const { at, on } = pivots[name];
      const [x, y, z] = on ? pivots[on].at : [0, 0, 0];
      this.joints[name].position.set(at[0] - x, at[1] - y, at[2] - z);
      (on ? this.joints[on] : this.root).add(this.joints[name]);
    }
    this.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.names.map((name) => this.joints[name]));
  }

  /** `key` has to name all that varies in `parts`, because the shapes are cached. */
  dress(key: string, fine: boolean, parts: Drawn<Joint>, paints: ShowPaints): THREE.SkinnedMesh[] {
    const id = `${key}-${fine ? 'fine' : 'plain'}`;
    const skins = drawn.get(id) ?? this.draw(fine, parts);
    drawn.set(id, skins);
    return skins.map(([finish, geometry]) => {
      const mesh = this.skinned(geometry.clone(), paints[finish]);
      mesh.name = finish;
      mesh.castShadow = finish !== 'glow';
      mesh.receiveShadow = finish !== 'glow';
      return mesh;
    });
  }

  hang(sheets: Partial<Record<Joint, readonly THREE.BufferGeometry[]>>, material: THREE.Material): THREE.SkinnedMesh {
    const parts = this.names.flatMap((name, bone) => (sheets[name] ?? []).map((sheet) => tied(sheet, bone)));
    return this.skinned(joined(parts), material);
  }

  private draw(fine: boolean, parts: Drawn<Joint>): Skins {
    const piles = new Map<Finish, THREE.BufferGeometry[]>();
    for (const [bone, name] of this.names.entries()) {
      const kit = new ShowKit(fine);
      parts[name]?.(kit);
      for (const [finish, geometry] of Object.entries(kit.done()) as [Finish, THREE.BufferGeometry][])
        piles.set(finish, [...(piles.get(finish) ?? []), tied(geometry, bone)]);
    }
    return [...piles].map(([finish, geometries]) => [finish, joined(geometries)] as const);
  }

  private skinned(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.SkinnedMesh {
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.bind(this.skeleton, new THREE.Matrix4());
    mesh.boundingSphere = REACH.clone();
    geometry.addEventListener('dispose', () => this.skeleton.dispose());
    return mesh;
  }
}
