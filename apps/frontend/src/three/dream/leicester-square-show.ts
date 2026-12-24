import * as THREE from 'three';
import { HEART, STAR } from '../confections';
import { modelled } from '../modelled';
import { lit } from '../street-kit';

const { smoothstep, clamp } = THREE.MathUtils;
const [HOT, CREAM, GOLD] = [0xe8267f, 0xfff3e6, 0xf6c65a];
export const SLATE = { width: 9, height: 4.5, foot: 13.2, z: -25.1, stick: 0.86 };
const CLAP = 6;

const satin = () => {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 });
  paint.userData.surface = 'none';
  return paint;
};

/** Snaps shut with a burst of hearts, then thinks about it. Returns how long ago it did. */
export function clapper(group: THREE.Group) {
  const { width, height, foot, z, stick: thick } = SLATE;
  const arm = new THREE.Mesh(
    modelled((kit) => {
      kit.box('solid', CREAM, [width / 2, 0, 0], [width, thick, 0.42]);
      for (let i = 0; i < 7; i++)
        kit.slab('solid', HOT, [0.7 + i * 1.27, thick / 2, 0.215], [0.52, thick * 1.02, 0.02], [0, 0, 0]);
    }),
    satin()
  );
  arm.name = 'clapper-arm';
  arm.position.set(-width / 2, foot + height + thick, z);
  group.add(arm);
  return (t: number) => {
    const at = (t + 2.6) % CLAP;
    const open = at < 0.35 ? 0 : smoothstep(at, 0.35, 2) * (1 - smoothstep(at, CLAP - 0.14, CLAP));
    arm.rotation.z = 0.06 + 0.4 * open;
    return at;
  };
}

/** Two gold stars that turn on their pedestals. */
export function towerStars(group: THREE.Group, y: number) {
  const shape = modelled((kit) => {
    kit.shape(STAR, 'solid', GOLD, [0, 0, 0], [3, 3, 3]);
    kit.shape(STAR, 'solid', CREAM, [0, 0, 0.12], [1.7, 1.7, 2.6]);
    kit.shape(STAR, 'solid', CREAM, [0, 0, -0.12], [1.7, 1.7, 2.6]);
  });
  const stars = new THREE.InstancedMesh(shape, satin(), 2);
  stars.name = 'pedestal-stars';
  stars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  stars.frustumCulled = false;
  group.add(stars);
  const star = new THREE.Object3D();
  return (t: number) => {
    for (const [i, side] of [-1, 1].entries()) {
      star.position.set(side * 9.66, y + 0.08 * Math.sin(t * 1.4 + i), -23);
      star.rotation.y = 0.7 * Math.sin(t * 0.7 + i * 0.6);
      star.updateMatrix();
      stars.setMatrixAt(i, star.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
  };
}

const [PER_BEAM, BURST] = [5, 12];

/** Hearts float up the beams of London's searchlights, wherever those are pointing. */
export function heartBeams(group: THREE.Group, beams: readonly THREE.Object3D[], since: (t: number) => number) {
  const total = beams.length * PER_BEAM + BURST;
  const hearts = new THREE.InstancedMesh(
    modelled((kit) => kit.shape(HEART, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1])),
    new THREE.MeshBasicMaterial(),
    total
  );
  hearts.name = 'searchlight-hearts';
  hearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hearts.frustumCulled = false;
  const tones = [0xff5fa2, 0xffc4dc, 0xff8fc0].map((colour) => lit(colour, 1.25));
  for (let i = 0; i < total; i++) hearts.setColorAt(i, tones[i % 3]);
  group.add(hearts);
  const [heart, up, front] = [new THREE.Object3D(), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)];
  return (t: number) => {
    let i = 0;
    for (const [b, beam] of beams.entries())
      for (let k = 0; k < PER_BEAM; k++) {
        const rise = (t * 0.07 + k / PER_BEAM + b * 0.13) % 1;
        up.set(0.5 * Math.sin(t + k * 2 + b), 1.5 + rise * 19, 0.6).applyAxisAngle(front, beam.rotation.z);
        heart.position.copy(beam.position).add(up);
        heart.rotation.set(0, 0.7 * Math.sin(t * 1.3 + k + b), 0.2 * Math.sin(t * 0.9 + k));
        heart.scale.setScalar(Math.max(0.001, (0.5 + rise * 1.5) * (1 - smoothstep(rise, 0.72, 1))));
        heart.updateMatrix();
        hearts.setMatrixAt(i++, heart.matrix);
      }
    const ago = since(t);
    const [x, y] = [-SLATE.width / 2, SLATE.foot + SLATE.height + SLATE.stick];
    for (let k = 0; k < BURST; k++) {
      const along = (k / (BURST - 1)) * SLATE.width;
      const lift = ago * (3.4 + (k % 3)) - ago * ago * 1.5;
      heart.position.set(x + along * (1 + ago * 0.12) - ago * 0.5, y + lift, SLATE.z + 0.6 + ago * 0.5);
      heart.rotation.set(0, ago * 3 + k, 0.4 * Math.sin(k * 2));
      heart.scale.setScalar(Math.max(0.001, 0.85 * smoothstep(ago, 0, 0.15) * clamp(1.9 - ago, 0, 1)));
      heart.updateMatrix();
      hearts.setMatrixAt(i++, heart.matrix);
    }
    hearts.instanceMatrix.needsUpdate = true;
  };
}

/** Never stops popping. The tubs stand at `spots`. */
export function popcorn(group: THREE.Group, spots: readonly (readonly [x: number, y: number, z: number])[]) {
  const each = 9;
  const puffs = new THREE.InstancedMesh(
    modelled((kit) => {
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.15],
        [0.12, 0.05, 0.03, 0.11],
        [-0.1, 0.07, 0.02, 0.12],
        [0.02, 0.13, -0.02, 0.1],
      ])
        kit.ball('solid', r > 0.14 ? 0xffe39a : 0xfffaf0, [x, y, z], [r, r, r]);
    }),
    satin(),
    spots.length * each
  );
  puffs.name = 'popcorn';
  puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  puffs.frustumCulled = false;
  group.add(puffs);
  const puff = new THREE.Object3D();
  return (t: number) => {
    for (const [s, [x, y, z]] of spots.entries())
      for (let k = 0; k < each; k++) {
        const hop = (t * 0.55 + k / each + s * 0.3) % 1;
        const way = k * 2.4 + Math.floor(t * 0.55 + k / each + s * 0.3);
        puff.position.set(
          x + Math.cos(way) * hop * 0.7,
          y + Math.sin(hop * Math.PI) * 1.5,
          z + Math.sin(way) * hop * 0.5
        );
        puff.rotation.set(t * 3 + k, k, t * 2);
        puff.updateMatrix();
        puffs.setMatrixAt(s * each + k, puff.matrix);
      }
    puffs.instanceMatrix.needsUpdate = true;
  };
}
