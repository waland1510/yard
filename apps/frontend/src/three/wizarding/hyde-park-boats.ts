import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { smooth } from '../figure-sculpt';
import { CONE, DRUM, flatUv, made, type Quad, RING } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { WATER_LEVEL } from '../serpentine';
import { lit, type Point, type StreetKit } from '../street-kit';

const HALF = 2.1;
const IRON = 0x24202a;
const BRASS = 0xb88a3c;
/** Where the lantern hangs, in the frame of a boat that sails along +z. */
export const HOOK: Point = [0, 1.92, 1.86];
const EYE = 3.05;

const STATIONS = Array.from({ length: 13 }, (_, i) => i / 6 - 1);
const STRAKES = [
  [0, 0],
  [0.6, 0.12],
  [0.9, 0.46],
  [1, 1],
] as const;

function plank(u: number, strake: number, inset: number): Point {
  const half = Math.max(0.015, 0.74 * (1 - Math.abs(u) ** 2.7) ** 0.75 - inset);
  const [keel, top] = [-0.18 + 0.5 * u ** 6, 0.42 + 0.36 * u ** 4];
  const [out, up] = STRAKES[strake];
  return [half * out, keel + (top - keel) * up + (strake < 3 ? inset : 0), u * HALF];
}

function planking(inset: number, facesOut: boolean) {
  const quads: Quad[] = [];
  for (const side of [-1, 1]) {
    for (let i = 1; i < STATIONS.length; i++) {
      for (let k = 1; k < STRAKES.length; k++) {
        const [p, q, r, s] = (
          [
            [i - 1, k - 1],
            [i, k - 1],
            [i, k],
            [i - 1, k],
          ] as const
        ).map(([at, strake]): Point => {
          const [x, y, z] = plank(STATIONS[at], strake, inset);
          return [side * x, y, z];
        });
        quads.push(side > 0 === facesOut ? [q, p, s, r] : [p, q, r, s]);
      }
    }
  }
  return made(quads, flatUv);
}

export function drawBoat(kit: StreetKit, hull: number, rim: number) {
  for (const [inset, out, colour] of [
    [0, true, hull],
    [0.05, false, 0x6d4a30],
  ] as const) {
    const planks = planking(inset, out);
    kit.shape(planks, 'solid', colour, [0, 0, 0], [1, 1, 1]);
    planks.dispose();
  }
  for (const side of [-1, 1])
    for (let i = 1; i < STATIONS.length; i++) {
      const [a, b] = [STATIONS[i - 1], STATIONS[i]].map((u): Point => {
        const [x, y, z] = plank(u, 3, 0.02);
        return [side * x, y, z];
      });
      kit.rod('solid', rim, a, b, 0.045);
    }
  for (const [z, w] of [
    [-0.95, 1.12],
    [0.45, 1.3],
  ])
    kit.slab('solid', 0x7d5636, [0, 0.24, z], [w, 0.05, 0.3]);
  const post: Point[] = [[0, 0.6, 1.98], [0, 1.45, 2.2], [0, 1.92, 2.18], [0, 2.08, 2], HOOK];
  for (let i = 1; i < post.length; i++) kit.rod('solid', rim, post[i - 1], post[i], 0.04);
}

/** Hangs from the origin. */
export const lanternFrame = () =>
  modelled((kit) => {
    kit.shape(RING, 'solid', BRASS, [0, -0.05, 0], [0.05, 0.05, 0.1]);
    kit.shape(CONE, 'solid', IRON, [0, -0.24, 0], [0.19, 0.16, 0.19]);
    kit.shape(DRUM, 'solid', IRON, [0, -0.27, 0], [0.2, 0.035, 0.2]);
    kit.shape(DRUM, 'solid', IRON, [0, -0.62, 0], [0.16, 0.05, 0.16]);
    kit.shape(CONE, 'solid', BRASS, [0, -0.62, 0], [0.07, -0.09, 0.07]);
    for (let i = 0; i < 4; i++) {
      const [x, z] = [Math.cos((i * Math.PI) / 2 + 0.78) * 0.15, Math.sin((i * Math.PI) / 2 + 0.78) * 0.15];
      kit.rod('solid', IRON, [x, -0.6, z], [x, -0.25, z], 0.013);
    }
  });

function rippleMaps() {
  const rng = makeRng(1931);
  const dashes = paintTexture(64, 256, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 74; i++) {
      const [y, long] = [rng() * 256, pickFloat(rng, 12, 60)];
      ctx.fillStyle = `rgba(255,255,255,${pickFloat(rng, 0.25, 0.95)})`;
      ctx.fillRect(32 - long / 2 + pickFloat(rng, -8, 8), y, long, pickFloat(rng, 1.5, 5));
    }
  });
  dashes.wrapT = THREE.RepeatWrapping;
  const envelope = paintTexture(32, 128, (ctx) => {
    const across = ctx.createLinearGradient(0, 0, 32, 0);
    for (const [at, v] of [
      [0, 0],
      [0.3, 0.55],
      [0.5, 1],
      [0.7, 0.55],
      [1, 0],
    ])
      across.addColorStop(at, `rgba(255,255,255,${v})`);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 32, 128);
    ctx.fillStyle = across;
    ctx.fillRect(0, 0, 32, 128);
    const ends = ctx.createLinearGradient(0, 0, 0, 128);
    ends.addColorStop(0, '#000');
    ends.addColorStop(0.42, 'rgba(0,0,0,0)');
    ends.addColorStop(0.6, 'rgba(0,0,0,0)');
    ends.addColorStop(1, '#000');
    ctx.fillStyle = ends;
    ctx.fillRect(0, 0, 32, 128);
  });
  return { dashes, envelope };
}

/** Lanterns that travel, each with its own broken streak of light on the water. */
export function travellingLanterns(
  group: THREE.Group,
  count: number,
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const { dashes, envelope } = rippleMaps();
  keep(dashes);
  keep(envelope);
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  metal.userData.surface = 'none';
  const flame = new THREE.MeshBasicMaterial({ color: lit(0xffb050, 3.2) });
  const streak = new THREE.MeshBasicMaterial({
    color: lit(0xff9a3c, 1.5),
    map: dashes,
    alphaMap: envelope,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const frames = new THREE.InstancedMesh(lanternFrame(), metal, count);
  const flames = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 6), flame, count);
  const streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), streak, count);
  for (const [name, mesh] of Object.entries({ frames, flames, streaks })) {
    mesh.name = `lantern-${name}`;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const holder = new THREE.Object3D();
  return {
    hang(i: number, at: THREE.Vector3, size: number, t: number) {
      const swing = Math.sin(t * 1.7 + i * 2.1) * 0.12;
      holder.position.copy(at);
      holder.rotation.set(swing, i, swing * 0.7);
      holder.scale.setScalar(size);
      holder.updateMatrix();
      frames.setMatrixAt(i, holder.matrix);
      holder.translateY(-0.44 * size);
      holder.scale.setScalar(size * (0.96 + 0.06 * Math.sin(t * 9 + i * 3)));
      holder.updateMatrix();
      flames.setMatrixAt(i, holder.matrix);
      const share = EYE / (EYE + at.y - 0.44 * size - WATER_LEVEL);
      const away = Math.hypot(at.x, at.z) * share;
      holder.position.set(at.x * share, WATER_LEVEL + 0.035, at.z * share);
      holder.rotation.set(0, Math.atan2(-at.x, -at.z), 0);
      const near = smooth(5.8, 8.5, away);
      holder.scale.set((0.35 + size * 0.42) * near, 1, (1.3 + away * 0.27) * near);
      holder.updateMatrix();
      streaks.setMatrixAt(i, holder.matrix);
    },
    flicker(t: number) {
      dashes.offset.y = -t * 0.09;
      for (const mesh of [frames, flames, streaks]) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
