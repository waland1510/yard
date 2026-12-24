import * as THREE from 'three';
import { barkMaterial } from '../foliage';
import { CONE } from '../front-shapes';
import { bowed, Growth, taper, v3 } from '../growth';
import { makeRng } from '../rng';
import { lit, type StreetKit } from '../street-kit';

const BARK = new THREE.Color(0xc9b295);
const FINGERS = 5;

/** One joint, a metre long, growing along +y. */
function joint(fine: boolean) {
  const grown = new Growth();
  const path = bowed(makeRng(13), v3(0, 0, 0), v3(0, 1, 0), 0, fine ? 5 : 2);
  const radii = taper(1, 0.7, fine ? 5 : 2).map((r, i) => r * (i % 2 ? 0.92 : 1.08));
  grown.limb(path, radii, { sides: fine ? 9 : 5, tone: BARK });
  grown.limb([v3(0, 0.92, 0), v3(0, 1.06, 0)], [0.72, 0.3], { sides: fine ? 9 : 5, tone: BARK });
  return grown.geometry();
}

const ARM = [
  { long: 1.9, thick: 0.42 },
  { long: 2, thick: 0.33 },
  { long: 1.3, thick: 0.3 },
] as const;

interface Swat {
  shoulder: readonly [number, number, number];
  /** Seconds between one owl and the next, and when the first is within reach. */
  every: number;
  first: number;
  fine: boolean;
}

/** A bough of the old plane tree that has had enough of the owl post. */
export function swattingBough(group: THREE.Group, { shoulder, every, first, fine }: Swat) {
  const count = ARM.length + FINGERS * 2;
  const bough = new THREE.InstancedMesh(joint(fine), barkMaterial(), count);
  bough.name = 'swatting-bough';
  bough.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bough.frustumCulled = false;
  group.add(bough);

  const root = new THREE.Object3D();
  root.position.set(...shoulder);
  const parts: { holder: THREE.Object3D; long: number; thick: number }[] = [];
  let from: THREE.Object3D = root;
  let foot = 0;
  for (const { long, thick } of ARM) {
    const holder = new THREE.Object3D();
    holder.position.y = foot;
    from.add(holder);
    parts.push({ holder, long, thick });
    [from, foot] = [holder, long];
  }
  const fingers = Array.from({ length: FINGERS }, (_, i) => {
    const [near, far] = [new THREE.Object3D(), new THREE.Object3D()];
    near.position.y = foot * 0.94;
    near.rotation.y = (i / FINGERS) * Math.PI * 2;
    far.position.y = 0.72;
    from.add(near);
    near.add(far);
    parts.push({ holder: near, long: 0.8, thick: 0.13 }, { holder: far, long: 0.85, thick: 0.085 });
    return { near, far };
  });
  const [upper, lower, wrist] = parts.map(({ holder }) => holder);
  const [place, size] = [new THREE.Matrix4(), new THREE.Vector3()];
  const { smoothstep } = THREE.MathUtils;

  return (t: number) => {
    const since = (((t - first) % every) + every) % every;
    const due = every - since;
    const drawn = smoothstep(1.7 - due, 0, 1.25) * (1 - smoothstep(0.3 - due, 0, 0.3));
    const swung = since < 2.4 ? Math.exp(-since * 1.9) * Math.cos(since * 5) : smoothstep(0.3 - due, 0, 0.3);
    const idle = Math.sin(t * 0.8) * 0.05;
    upper.rotation.set(0.12, 0, 0.78 + idle - drawn * 0.72 + swung * 0.42);
    lower.rotation.set(0.05, 0, 0.42 + idle * 1.4 - drawn * 0.85 + swung * 0.3);
    wrist.rotation.set(0.1, 0, -0.5 + idle * 2 - drawn * 0.5 + swung * 0.55);
    for (const { near, far } of fingers) {
      near.rotation.z = 0.62 - drawn * 0.12 + Math.sin(t * 1.1) * 0.05;
      far.rotation.z = -0.5 + drawn * 0.3;
    }
    root.updateMatrixWorld(true);
    parts.forEach(({ holder, long, thick }, i) => {
      bough.setMatrixAt(i, place.copy(holder.matrixWorld).scale(size.set(thick, long, thick)));
    });
    bough.instanceMatrix.needsUpdate = true;
  };
}

const SAP = lit(0xffb428, 2.6);

/** What the trunk thinks of it all. */
export function crossFace(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, -0.42, () => {
    for (const side of [-1, 1]) {
      kit.ball('glow', SAP, [side * 0.21, 2.78, 0.47], [0.115, 0.085, 0.05]);
      kit.ball('trim', 0x120c0a, [side * 0.18, 2.76, 0.52], [0.036, 0.05, 0.02]);
      kit.slab('solid', 0x7a6350, [side * 0.22, 2.9, 0.5], [0.36, 0.12, 0.16], [0, 0, side * 0.36]);
    }
    kit.ball('solid', 0x8a705a, [0, 2.55, 0.52], [0.1, 0.17, 0.13]);
    for (let i = -2; i <= 2; i++) {
      const y = 2.23 - Math.abs(i) * 0.045;
      kit.slab('trim', 0x120c0a, [i * 0.115, y, 0.5 - Math.abs(i) * 0.03], [0.14, 0.09, 0.05], [0, 0, i * -0.32]);
      if (i % 2) kit.shape(CONE, 'solid', 0xd8c39e, [i * 0.115, y - 0.05, 0.52], [0.035, 0.09, 0.03]);
    }
  });
}
