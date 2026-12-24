import * as THREE from 'three';
import { mix, smooth } from '../figure-sculpt';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import type { Point } from '../street-kit';

export interface Arm {
  foot: Point;
  /** The compass bearing it bends towards: 0 is the player, a quarter turn is the right. */
  way: number;
  long: number;
  girth: number;
  /** The slope from the upright, in radians, at a share of its length. */
  slope: (share: number) => number;
  /** How far it slides sideways along a coil, or the coil would pass through itself. */
  slide?: (share: number) => number;
  phase: number;
  play?: number;
}

export interface Chain {
  points: THREE.Vector3[];
  /** Along the arm, out of the bend and across it, for each point. */
  along: THREE.Vector3[];
  inward: THREE.Vector3[];
  across: THREE.Vector3[];
}

const OUTER = new THREE.Color(0x8c2f4a);
const DEEP = new THREE.Color(0x3b1838);
const INNER = new THREE.Color(0xe7b3a8);

const vectors = (count: number) => Array.from({ length: count }, () => new THREE.Vector3());

const thickness = (share: number) => (1 - share) ** 0.85 * 0.94 + 0.06;

function pose({ foot, way, long, slope, slide, phase, play = 1 }: Arm, chain: Chain, t: number) {
  const { points, along, inward, across } = chain;
  const step = long / (points.length - 1);
  points[0].set(...foot);
  for (let i = 0; i < points.length; i++) {
    const share = i / (points.length - 1);
    const ripple = Math.sin(t * 0.62 - share * 3.6 + phase) * 0.24 + Math.sin(t * 0.37 + phase * 2) * 0.1;
    const angle = slope(share) + ripple * share * play;
    const bearing = way + Math.sin(t * 0.41 - share * 2.2 + phase * 1.7) * 0.42 * share * play;
    const [s, c, sb, cb] = [Math.sin(angle), Math.cos(angle), Math.sin(bearing), Math.cos(bearing)];
    along[i].set(s * sb, c, s * cb);
    inward[i].set(c * sb, -s, c * cb);
    across[i].set(cb, 0, -sb);
    if (i === 0) continue;
    points[i].copy(points[i - 1]).addScaledVector(along[i], step);
    if (slide) points[i].addScaledVector(across[i], slide(share) * step);
  }
}

function skin(arms: readonly Arm[], rings: number, sides: number) {
  const [colour, index]: [number[], number[]] = [[], []];
  const tone = new THREE.Color();
  arms.forEach((_, a) => {
    for (let ring = 0; ring < rings; ring++) {
      for (let side = 0; side < sides; side++) {
        const under = smooth(0.25, 0.85, Math.cos((side / sides) * Math.PI * 2));
        const mottle = 0.5 + 0.5 * Math.sin(ring * 2.3 + a * 5) * Math.sin(side * 2.1 + ring * 0.9);
        tone
          .copy(OUTER)
          .lerp(DEEP, 0.15 + 0.5 * mottle)
          .lerp(INNER, under);
        colour.push(tone.r, tone.g, tone.b);
        if (ring === rings - 1) continue;
        const at = (a * rings + ring) * sides;
        const [b, c, d] = [at + ((side + 1) % sides), at + sides + side, at + sides + ((side + 1) % sides)];
        index.push(at + side, b, c, b, d, c);
      }
    }
  });
  const count = arms.length * rings * sides;
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const values = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3);
    geometry.setAttribute(name, values.setUsage(THREE.DynamicDrawUsage));
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  return geometry;
}

const CUP = lathed(
  [
    [0.35, 0],
    [1, 0.08],
    [0.94, 0.42],
    [0.62, 0.4],
    [0.3, 0.12],
  ],
  9
);

export function squidArms(group: THREE.Group, arms: readonly Arm[], fine: boolean) {
  const [rings, sides] = fine ? [40, 12] : [22, 6];
  const chains = arms.map(
    (): Chain => ({ points: vectors(rings), along: vectors(rings), inward: vectors(rings), across: vectors(rings) })
  );
  const wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 });
  wet.userData.surface = 'none';
  const flesh = new THREE.Mesh(skin(arms, rings, sides), wet);
  flesh.name = 'squid-arms';
  flesh.frustumCulled = false;
  markRestless(flesh);
  group.add(flesh);

  const perArm = fine ? 34 : 0;
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf6d6cc, emissive: 0x5c8f94, emissiveIntensity: 0.55 });
  pearl.userData.surface = 'none';
  const cups = fine ? new THREE.InstancedMesh(CUP.clone(), pearl, perArm * arms.length) : undefined;
  if (cups) {
    cups.name = 'squid-suckers';
    cups.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    cups.frustumCulled = false;
    group.add(cups);
  }

  const { position, normal } = flesh.geometry.attributes;
  const [out, spot] = [new THREE.Vector3(), new THREE.Vector3()];
  const [turn, size, place] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4()];
  const basis = new THREE.Matrix4();
  const side = new THREE.Vector3();

  function dress(arm: Arm, { points, along, inward, across }: Chain, a: number) {
    for (let ring = 0; ring < rings; ring++) {
      const thick = arm.girth * thickness(ring / (rings - 1));
      for (let k = 0; k < sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        out.copy(inward[ring]).multiplyScalar(Math.cos(angle)).addScaledVector(across[ring], Math.sin(angle));
        const at = (a * rings + ring) * sides + k;
        spot.copy(points[ring]).addScaledVector(out, thick);
        position.setXYZ(at, spot.x, spot.y, spot.z);
        normal.setXYZ(at, out.x, out.y, out.z);
      }
    }
    for (let i = 0; cups && i < perArm; i++) {
      const share = mix(0.1, 0.97, (i >> 1) / (perArm / 2 - 1));
      const ring = Math.min(rings - 1, Math.round(share * (rings - 1)));
      const lean = i % 2 ? 0.42 : -0.42;
      const thick = arm.girth * thickness(ring / (rings - 1));
      out.copy(inward[ring]).multiplyScalar(Math.cos(lean)).addScaledVector(across[ring], Math.sin(lean));
      side.crossVectors(out, along[ring]).normalize();
      basis.makeBasis(side, out, along[ring]);
      const cup = thick * 0.36;
      place.compose(
        spot.copy(points[ring]).addScaledVector(out, thick * 0.94),
        turn.setFromRotationMatrix(basis),
        size.set(cup, cup, cup)
      );
      cups.setMatrixAt(a * perArm + i, place);
    }
  }

  return {
    chains,
    wave(t: number) {
      arms.forEach((arm, a) => {
        pose(arm, chains[a], t);
        dress(arm, chains[a], a);
      });
      position.needsUpdate = true;
      normal.needsUpdate = true;
      if (cups) cups.instanceMatrix.needsUpdate = true;
    },
  };
}
