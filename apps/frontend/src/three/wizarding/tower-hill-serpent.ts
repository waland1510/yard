import * as THREE from 'three';
import { markRestless } from '../mesh-flags';

type Tone = (along: number, around: number) => THREE.Color;
/** Writes the middle of the ring and returns its radius. */
export type Spine = (along: number, middle: THREE.Vector3) => number;

interface Build {
  rings: number;
  sides: number;
  tone: Tone;
  material: THREE.MeshStandardMaterial;
  /** How far the back stands out at this ring, as a share of the radius. */
  crest?: (ring: number) => number;
  /** Turns of the skin's picture along the whole length and around it. */
  tile?: readonly [number, number];
}

const UP = new THREE.Vector3(0, 1, 0);

/** A long round body that is bent anew whenever `bend` is called. Its back looks up where it can. */
export class Serpent {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly middles: THREE.Vector3[];
  private readonly radii: number[];
  private readonly rings: number;
  private readonly sides: number;
  private readonly crest: (ring: number) => number;

  constructor(name: string, { rings, sides, tone, material, crest = () => 0, tile = [1, 1] }: Build) {
    this.rings = rings;
    this.sides = sides;
    this.crest = crest;
    this.middles = Array.from({ length: rings }, () => new THREE.Vector3());
    this.radii = this.middles.map(() => 0);
    const geometry = new THREE.BufferGeometry();
    const [colours, spots, index]: number[][] = [[], [], []];
    const wide = sides + 1;
    for (let i = 0; i < rings; i++) {
      for (let k = 0; k <= sides; k++) {
        colours.push(...tone(i / (rings - 1), (k % sides) / sides).toArray());
        spots.push((k / sides) * tile[1], (i / (rings - 1)) * tile[0]);
        if (i === rings - 1 || k === sides) continue;
        const a = i * wide + k;
        index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1);
      }
    }
    for (const which of ['position', 'normal'])
      geometry.setAttribute(which, new THREE.BufferAttribute(new Float32Array(rings * wide * 3), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(spots, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    markRestless(this.mesh);
  }

  bend(spine: Spine): void {
    const { middles, radii, rings, sides } = this;
    const { position, normal } = this.mesh.geometry.attributes;
    for (let i = 0; i < rings; i++) radii[i] = spine(i / (rings - 1), middles[i]);
    const [way, back, side, out] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    back.copy(UP);
    let at = 0;
    for (let i = 0; i < rings; i++) {
      way.subVectors(middles[Math.min(rings - 1, i + 1)], middles[Math.max(0, i - 1)]).normalize();
      back.addScaledVector(UP, 0.18).addScaledVector(way, -back.dot(way)).normalize();
      side.crossVectors(back, way);
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        out.copy(back).multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle));
        const reach = radii[i] * (k % sides ? 1 : 1 + this.crest(i));
        const { x, y, z } = middles[i];
        position.setXYZ(at, x + out.x * reach, y + out.y * reach, z + out.z * reach);
        normal.setXYZ(at++, out.x, out.y, out.z);
      }
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }
}
