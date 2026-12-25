import * as THREE from 'three';
import { patchMaterial } from '../material-patch';
import { noise } from '../night-shaders';
import type { Point } from '../street-kit';

/** Red, green and blue of the hair at a share of the way along a lock. */
export type Dye = (along: number) => readonly [number, number, number];

export interface Lock {
  /** From the root to the tip. */
  path: readonly Point[];
  wide: (along: number) => number;
  thick: (along: number) => number;
  /** Where the flat of the lock faces, at a share of the way along. */
  facing: (along: number) => Point;
  dye: Dye;
  rows: number;
  columns: number;
  /** Strands gathered into one lock, each a ridge of its own. */
  ridges?: number;
}

const TAU = Math.PI * 2;

/** Swept locks of hair, each a flat ribbon of ridges, all in one shape. Its uv runs across and along the strands. */
export class Tresses {
  private readonly places: number[] = [];
  private readonly tones: number[] = [];
  private readonly spots: number[] = [];
  private readonly faces: number[] = [];

  lock({ path, wide, thick, facing, dye, rows, columns, ridges = 4 }: Lock) {
    const curve = new THREE.CatmullRomCurve3(path.map((at) => new THREE.Vector3(...at)));
    const [at, along, out, side] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    const first = this.places.length / 3;
    const length = curve.getLength();
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      curve.getPointAt(t, at);
      curve.getTangentAt(t, along);
      out.set(...facing(t));
      out.addScaledVector(along, -out.dot(along)).normalize();
      side.crossVectors(along, out);
      const [w, d, [red, green, blue]] = [wide(t), thick(t), dye(t)];
      for (let c = 0; c <= columns; c++) {
        const turn = (c / columns) * TAU;
        const [s, u] = [Math.sin(turn), Math.cos(turn)];
        const ridge = Math.cos(turn * ridges * 2);
        const proud = 1 + 0.1 * ridge;
        this.places.push(
          at.x + side.x * s * w + out.x * u * d * proud,
          at.y + side.y * s * w + out.y * u * d * proud,
          at.z + side.z * s * w + out.z * u * d * proud
        );
        const light = (0.86 + 0.2 * ridge) * (0.62 + 0.38 * Math.max(0, u + 0.35));
        this.tones.push(red * light, green * light, blue * light);
        this.spots.push(c / columns, (t * length) / Math.max(0.001, w));
      }
    }
    const across = columns + 1;
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c < columns; c++) {
        const a = first + r * across + c;
        this.faces.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
      }
    return this;
  }

  /** A lock wound up like a scroll. `axle` is the line it is wound round, `up` where its loose end lies. */
  curl(
    middle: Point,
    axle: Point,
    up: Point,
    radius: number,
    width: number,
    look: Pick<Lock, 'dye' | 'rows' | 'columns'>
  ) {
    const [x, y, z] = [new THREE.Vector3(...up), new THREE.Vector3(), new THREE.Vector3(...axle).normalize()];
    x.addScaledVector(z, -x.dot(z)).normalize();
    y.crossVectors(z, x);
    const heart = new THREE.Vector3(...middle);
    const turns = 1.85;
    const on = (t: number, size = 1): Point => {
      const angle = t * turns * TAU;
      const reach = radius * (1 - 0.68 * t) * size;
      return heart
        .clone()
        .addScaledVector(x, Math.cos(angle) * reach)
        .addScaledVector(y, Math.sin(angle) * reach)
        .toArray();
    };
    return this.lock({
      ...look,
      path: Array.from({ length: 15 }, (_, i) => on(i / 14)),
      wide: (t) => (width / 2) * (1 - 0.22 * t),
      thick: (t) => radius * 0.13 * Math.min(1, 0.25 + t * 6),
      facing: (t) => {
        const angle = t * turns * TAU;
        return x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(y, Math.sin(angle)).toArray();
      },
      ridges: 3,
    });
  }

  /** A lock that hangs from `at` as a corkscrew. */
  ringlet(
    at: Point,
    drop: number,
    radius: number,
    turns: number,
    look: Pick<Lock, 'dye' | 'rows' | 'columns'>,
    from = 0
  ) {
    const angleAt = (t: number) => from + t * turns * TAU;
    const reach = (t: number) => radius * (1 - 0.55 * t) * Math.min(1, 0.3 + t * 5);
    const count = Math.ceil(turns * 8);
    return this.lock({
      ...look,
      path: Array.from({ length: count + 1 }, (_, i) => {
        const t = i / count;
        return [at[0] + Math.sin(angleAt(t)) * reach(t), at[1] - drop * t, at[2] + Math.cos(angleAt(t)) * reach(t)];
      }),
      wide: (t) => (drop / turns) * 0.46 * (1 - 0.6 * t ** 3),
      thick: (t) => radius * 0.34 * (1 - 0.5 * t),
      facing: (t) => [Math.sin(angleAt(t)), 0, Math.cos(angleAt(t))],
      ridges: 3,
    });
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.spots, 2));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** From `root` to `tip`, with a darker root and a lighter crest where the lock bends most. */
export const dyed = (root: number, tip: number, luck = 1): Dye => {
  const [a, b, now] = [new THREE.Color(root), new THREE.Color(tip), new THREE.Color()];
  return (along) => {
    const {
      r,
      g,
      b: blue,
    } = now
      .copy(a)
      .lerp(b, along)
      .multiplyScalar(luck * (0.82 + 0.3 * Math.sin(along * Math.PI)));
    return [r, g, blue];
  };
};

/** Strands and the bright band that slides over brushed hair, both laid along the locks by their uv. */
export function brushed(options: THREE.MeshStandardMaterialParameters = {}) {
  const hair = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    side: THREE.DoubleSide,
    ...options,
  });
  hair.defines = { ...hair.defines, USE_UV: '' };
  hair.userData.surface = 'none';
  return patchMaterial(hair, 'panem:brushed', (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${noise}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float hairGrain = max(fwidth(vUv.x), 1e-4);
        float hairFine = noiseAt(vec2(vUv.x * 64., vUv.y * .8)) - .5;
        float hairBroad = noiseAt(vec2(vUv.x * 17., vUv.y * .35 + 9.)) - .5;
        float hairStrand = hairFine * clamp(.012 / hairGrain, 0., 1.) + hairBroad * .8;
        diffuseColor.rgb *= 1. + hairStrand * .5;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 hairX = dFdx(vViewPosition), hairY = dFdy(vViewPosition);
          vec3 hairWay = hairX * dFdy(vUv.x) - hairY * dFdx(vUv.x);
          hairWay = normalize(hairWay + normal * hairStrand * .3 * length(hairWay) + 1e-6);
          vec3 hairHalf = normalize(directionalLights[0].direction + normalize(vViewPosition));
          float hairLean = dot(hairWay, hairHalf);
          float hairShine = pow(max(1. - hairLean * hairLean, 0.), 26.);
          float hairLit = smoothstep(-.35, .5, dot(normal, directionalLights[0].direction));
          reflectedLight.directSpecular += directionalLights[0].color * diffuseColor.rgb * hairShine * hairLit * .34;
        #endif`
      );
  });
}
