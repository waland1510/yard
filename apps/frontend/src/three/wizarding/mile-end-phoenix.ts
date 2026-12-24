import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { mix, smooth } from '../figure-sculpt';
import { CONE } from '../front-shapes';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import type { Holder } from '../stagecraft/mile-end-cage';
import type { Point, StreetKit } from '../street-kit';

const [HOT, FLAME, COAL] = [0xffb02e, 0xff5a0c, 0xb8101e].map((hex) => new THREE.Color(hex));
interface Grain {
  feather: THREE.BufferGeometry;
  smooth: THREE.BufferGeometry;
}
const FINE: Grain = { feather: new THREE.SphereGeometry(1, 6, 5), smooth: new THREE.SphereGeometry(1, 16, 12) };
const PLAIN: Grain = { feather: new THREE.OctahedronGeometry(1), smooth: new THREE.SphereGeometry(1, 9, 6) };

/** From white hot at 0 to dying coal at 1. */
const heat = (cool: number) =>
  cool < 0.5 ? HOT.clone().lerp(FLAME, cool * 2) : FLAME.clone().lerp(COAL, Math.min(1, cool * 2 - 1));

/** It lights itself, so the shading is laid into its colours. */
function glowing(shape: THREE.BufferGeometry, strength: number) {
  const { normal, color } = shape.attributes;
  for (let i = 0; i < color.count; i++) {
    const by = strength * (0.62 + 0.3 * normal.getY(i) + 0.26 * Math.abs(normal.getZ(i)));
    color.setXYZ(i, color.getX(i) * by, color.getY(i) * by, color.getZ(i) * by);
  }
  return shape;
}

const body = ({ feather, smooth: round }: Grain) =>
  modelled((kit) => {
    const lump = (cool: number, at: Point, size: Point, tilt: Point = [0, 0, 0]) =>
      kit.shape(round, 'solid', heat(cool), at, size, tilt);
    lump(0.72, [0, 1.1, -0.14], [0.56, 0.95, 0.56], [0.3, 0, 0]);
    lump(0.45, [0, 1.5, 0.14], [0.47, 0.72, 0.44], [0.2, 0, 0]);
    lump(0.52, [0, 2.12, 0.1], [0.26, 0.5, 0.27], [-0.14, 0, 0]);
    lump(0.58, [0, 2.62, 0.1], [0.2, 0.42, 0.22], [0.2, 0, 0]);
    lump(0.6, [0, 2.95, 0.26], [0.25, 0.23, 0.33]);
    lump(0.15, [0, 2.86, 0.42], [0.15, 0.12, 0.2]);
    kit.shape(CONE, 'solid', 0x3a1408, [0, 2.93, 0.5], [0.11, 0.3, 0.12], [1.75, 0, 0]);
    kit.shape(CONE, 'solid', 0x3a1408, [0, 2.9, 0.74], [0.065, 0.16, 0.07], [2.7, 0, 0]);
    for (const side of [-1, 1]) {
      kit.shape(round, 'solid', 0x1c0610, [side * 0.2, 3.01, 0.42], [0.05, 0.05, 0.06]);
      kit.shape(round, 'solid', 0xffffff, [side * 0.235, 3.03, 0.455], [0.016, 0.016, 0.016]);
      kit.rod('solid', 0xf0a030, [side * 0.2, 0.42, 0.02], [side * 0.22, 0, 0.05], 0.07);
      for (const toe of [-1, 0, 1])
        kit.rod('solid', 0xf0a030, [side * 0.22, 0.03, 0.05], [side * 0.22 + toe * 0.1, -0.06, 0.24], 0.045);
    }
    for (let i = 0; i < 5; i++) {
      const lean = -0.95 + (i - 2) * 0.07;
      kit.shape(
        feather,
        'solid',
        heat(i % 2 ? 0.6 : 0.05),
        [(i - 2) * 0.11, 3.42 - Math.abs(i - 2) * 0.09, 0.02],
        [0.045, 0.44, 0.06],
        [lean + 0.5, 0, (2 - i) * 0.24]
      );
    }
    for (let ring = 0; ring < 4; ring++)
      for (let i = 0; i < 7; i++) {
        const a = -1.25 + i * 0.42 + (ring % 2) * 0.2;
        kit.shape(
          feather,
          'solid',
          heat(0.05 + ring * 0.24),
          [Math.sin(a) * (0.5 - ring * 0.02), 1.86 - ring * 0.3, 0.16 + Math.cos(a) * 0.42],
          [0.13, 0.24, 0.06],
          [0.2, a, 0]
        );
      }
  });

/** Spread to the right of its shoulder, which is at the origin. */
const wing = ({ feather, smooth: round }: Grain) =>
  modelled((kit) => {
    const quills = 13;
    for (const [row, [reach, wide, cool]] of (
      [
        [1, 0.23, 0.95],
        [0.68, 0.23, 0.55],
        [0.4, 0.2, 0.18],
      ] as const
    ).entries())
      for (let i = 0; i < quills; i++) {
        const u = i / (quills - 1);
        const [rootX, rootY] = [0.15 + 2.5 * u, 0.62 * Math.sin(u * 2.6)];
        const a = mix(-1.75, 0.72, u ** 1.15);
        const long = (1.5 + 1.75 * Math.sin(0.5 + u * 1.9)) * reach;
        kit.shape(
          feather,
          'solid',
          heat(cool * (0.75 + 0.35 * u)),
          [rootX + Math.cos(a) * long * 0.5, rootY + Math.sin(a) * long * 0.5, -0.05 + row * 0.07],
          [wide, long * 0.54, 0.05],
          [0, 0, a - Math.PI / 2]
        );
      }
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      kit.shape(
        round,
        'solid',
        heat(0.08),
        [0.1 + 2.5 * u, 0.62 * Math.sin(u * 2.6), 0.06],
        [0.34, 0.24 - u * 0.1, 0.17]
      );
    }
  });

const [PLUMES, JOINTS, EMBERS] = [5, 16, 46];

export function phoenix(
  kit: StreetKit,
  group: THREE.Group,
  { x, z, r, tall }: Holder,
  fine: boolean,
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const perch = tall * (fine ? 0.8 : 0.93);
  const hook = tall + r * 1.15;
  const size = fine ? 1.5 : 1.35;
  const grain = fine ? FINE : PLAIN;
  const bird = new THREE.Group();
  bird.name = 'caged-phoenix';
  const plumage = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const torso = new THREE.Mesh(glowing(body(grain), 1.2), plumage);
  const spread = glowing(wing(grain), 1.25);
  const wings = [-1, 1].map((side) => {
    const each = new THREE.Mesh(spread, plumage);
    each.position.set(side * 0.38, 1.72, -0.08);
    return each;
  });
  bird.add(torso, ...wings);

  const swing = new THREE.Mesh(
    modelled((shape) => {
      shape.rod('solid', 0xc8963c, [-2.7, -0.08, 0], [2.7, -0.08, 0], 0.11);
      for (const side of [-1, 1]) {
        shape.ball('solid', 0xf0c765, [side * 2.75, -0.08, 0], [0.2, 0.2, 0.2]);
        shape.rod('solid', 0xc8963c, [side * 2.6, -0.08, 0], [0, (hook - perch) / size, 0], 0.05);
      }
    }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0x4a2408 })
  );
  bird.add(swing);
  bird.scale.setScalar(size);
  bird.position.set(x, perch, z);
  markRestless(bird);
  group.add(bird);

  const tail = new THREE.InstancedMesh(
    grain.feather.clone(),
    new THREE.MeshBasicMaterial({ fog: false }),
    PLUMES * JOINTS
  );
  tail.name = 'phoenix-tail';
  tail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tail.frustumCulled = false;
  for (let i = 0; i < PLUMES * JOINTS; i++) {
    const k = i % JOINTS;
    const cool = k === JOINTS - 1 ? 0.95 : k === JOINTS - 2 ? 0 : k % 2 ? 0.3 : 0.42 + k * 0.04;
    tail.setColorAt(i, heat(cool).multiplyScalar(1.15));
  }
  group.add(tail);

  const aura = keep(
    paintTexture(128, 128, (ctx) => {
      const soft = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [at, a] of [
        [0, 0.42],
        [0.3, 0.22],
        [0.62, 0.07],
        [1, 0],
      ])
        soft.addColorStop(at, `rgba(255,140,50,${a})`);
      ctx.fillStyle = soft;
      ctx.fillRect(0, 0, 128, 128);
    })
  );
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(23, 23),
    new THREE.MeshBasicMaterial({
      map: aura,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  halo.name = 'phoenix-glow';
  halo.position.set(x, perch + 2.4, z - r * 0.4);
  group.add(halo);

  const rng = makeRng(8128);
  const embers = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ fog: false }),
    EMBERS
  );
  embers.name = 'embers';
  embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  embers.frustumCulled = false;
  const sparks = Array.from({ length: EMBERS }, (_, i) => {
    embers.setColorAt(i, heat(rng() * 0.6).multiplyScalar(2));
    return { from: rng(), side: pickFloat(rng, -4.2, 4.2), deep: pickFloat(rng, -3, 4), life: pickFloat(rng, 5, 9) };
  });
  group.add(embers);

  const part = new THREE.Object3D();
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  const plume = (p: number, u: number, t: number, sway: number, out: THREE.Vector3) => {
    const fan = (p - (PLUMES - 1) / 2) / 2;
    const fall = u * (5.8 - Math.abs(fan) * 0.7);
    out.set(
      fan * (0.5 + 2.9 * Math.sin(u * 2.1)) + 0.34 * u * Math.sin(t * 1.1 - u * 4 + p) + sway * (1 - u * 0.5),
      0.6 - fall + 1.25 * u ** 4,
      -0.55 - 0.5 * Math.sin(u * 2) + 0.2 * u * Math.sin(t * 0.8 - u * 3 + p * 2)
    );
    return out.multiplyScalar(size).add(bird.position);
  };
  kit.light({ colour: 0xff9a3c, intensity: 0.7, reach: 14, size: 2 }, [x - 3, 11.5, -36]);
  return (t: number, visitSeconds = t) => {
    const cycle = (visitSeconds + 4.3) % 13;
    const flourish = smooth(3.2, 4.3, cycle) * (1 - smooth(7.6, 9, cycle));
    const sway = Math.sin(t * 0.8) * 0.055;
    bird.rotation.set(0, 0.3 * Math.sin(t * 0.33) - 0.55, sway);
    torso.rotation.set(0.05 * Math.sin(t * 1.3) + 0.1 * flourish, 0, 0);
    const beat = Math.sin(t * 4.2);
    wings.forEach((each, i) => {
      const side = i ? 1 : -1;
      const lift = mix(-0.92 + 0.05 * Math.sin(t * 1.3), 0.72 + 0.24 * beat, flourish);
      each.rotation.set(0, side * mix(0.62, 0.12, flourish), side * lift);
      each.scale.set(side * mix(0.46, 0.86, flourish), mix(0.72, 0.92, flourish), 1);
    });
    plumage.color.setScalar(1 + 0.35 * flourish + 0.05 * Math.sin(t * 7));
    halo.scale.setScalar(0.86 + 0.3 * flourish + 0.03 * Math.sin(t * 5.3));
    for (let p = 0; p < PLUMES; p++)
      for (let k = 0; k < JOINTS; k++) {
        const u = Math.min(1, k / (JOINTS - 2));
        plume(p, u, t, sway * -3, a);
        plume(p, Math.max(0, u - 0.06), t, sway * -3, b);
        part.position.copy(a);
        b.sub(a).normalize();
        part.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, b);
        const eye = k - (JOINTS - 2);
        if (eye > 0) part.position.z += 0.16 * size;
        const wide = eye < 0 ? (k % 2 ? 0.07 : 0.1 + 0.16 * u) : 0.36 - eye * 0.18;
        part.scale.set(
          wide * size,
          (eye < 0 ? 0.42 : 0.5 - eye * 0.26) * size,
          (eye < 0 ? 0.05 + (k % 2) * 0.05 : 0.1) * size
        );
        part.updateMatrix();
        tail.setMatrixAt(p * JOINTS + k, part.matrix);
      }
    tail.instanceMatrix.needsUpdate = true;
    part.quaternion.identity();
    sparks.forEach(({ from, side, deep, life }, i) => {
      const u = (from + t / life) % 1;
      part.position.set(x + side * (0.5 + u * 0.8) + 0.5 * Math.sin(t * 1.4 + i), perch + 1 + u * 15, z + deep);
      part.scale.setScalar((fine ? 0.085 : 0.11) * Math.min(1, u * 8, (1 - u) * 3) * (0.7 + 0.5 * flourish));
      part.updateMatrix();
      embers.setMatrixAt(i, part.matrix);
    });
    embers.instanceMatrix.needsUpdate = true;
  };
}
