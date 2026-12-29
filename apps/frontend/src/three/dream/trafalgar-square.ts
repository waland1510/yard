import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import type { Point } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { rosyStone } from './daylight';
import { doves, type Perch } from './doves';
import { bow } from './ribbon-bow';
import { dancer, dancerAhead, musicBox, windingKey } from './trafalgar-square-dancer';
import { type Flamingo, flock } from './trafalgar-square-flamingos';
import { piano } from './trafalgar-square-piano';

const BLOSSOM = new THREE.Color(1.5, 0.62, 1);
const COLUMN: Point = [0, 17.34, -26];
const STAGE = 1.16;
const TALL = 2.95;
const WADERS = [-1.25, -0.62, 0.12, 0.85];
const PERCHES: readonly Perch[] = [
  [-2.68, -11.86, 0],
  [-2.02, -12.33, 2.4],
  [-1.61, -11.07, 4.7],
  [1.88, -12.83, 0.8],
  [2.45, -12.51, 3.2],
  [3.03, -10.61, 5.5],
];

/** The admiral has the evening off: his stone is folded away inside the music box. */
function dismiss(london: THREE.Group) {
  const [x, y, z] = COLUMN;
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || part instanceof THREE.InstancedMesh) return;
    const { position } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      if (position.getY(i) > y + 0.02 && Math.hypot(position.getX(i) - x, position.getZ(i) - z) < 1.1)
        position.setXYZ(i, x, y, z);
  });
}

function pinkWater(london: THREE.Group) {
  london.traverse((part) => {
    if (part.name !== 'trafalgar-fountain') return;
    part.traverse((water) => {
      if (!(water instanceof THREE.Mesh || water instanceof THREE.Points)) return;
      const { material } = water;
      if (material instanceof THREE.ShaderMaterial && !material.fragmentShader.includes('wetness')) {
        const end = material.fragmentShader.lastIndexOf('}');
        material.fragmentShader = `${material.fragmentShader.slice(0, end)}
          float wetness = max(gl_FragColor.g, gl_FragColor.b);
          gl_FragColor.rgb = wetness * mix(vec3(1.25, .34, .74), vec3(1.2, .8, 1.02), smoothstep(.25, 1.3, wetness));
        }`;
      } else if (material instanceof THREE.PointsMaterial) material.color.setRGB(2.4, 1.3, 1.9);
      else if (water.name === 'fountain-basin' && material instanceof THREE.MeshStandardMaterial) {
        material.color.set(0xff6fb0);
        material.emissive.setRGB(0.3, 0.05, 0.15);
      }
    });
  });
}

function pinkWings(london: THREE.Group) {
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial)) return;
    if (part.name === 'cathedral-pigeons') part.material.color.set(0xfff4f2);
    if (part.name === 'pigeon-wings') part.material.color.set(0xffb3d2);
  });
}

function carousel({ group, fine, onTick }: Stage) {
  const enamel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  enamel.userData.surface = 'none';
  const raise = (shape: THREE.BufferGeometry, name: string, [x, y, z]: Point) => {
    const mesh = new THREE.Mesh(shape, enamel);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = fine;
    group.add(mesh);
    return mesh;
  };
  const [x, y, z] = COLUMN;
  raise(musicBox(fine), 'music-box', COLUMN);
  const star = raise(dancer(fine), 'column-dancer', [x, y + STAGE, z]);
  const key = raise(windingKey(), 'winding-key', [x + 0.95, 7.6, z]);
  star.scale.setScalar(TALL);
  markRestless(star);
  markRestless(key);
  onTick((t) => {
    star.rotation.y = t * 0.7;
    star.position.y = y + STAGE + 0.04 * Math.sin(t * 1.4);
    key.rotation.x = t * 0.9;
  });
}

function notes({ group, fine, onTick }: Stage) {
  const count = fine ? 12 : 7;
  const shape = modelled((kit) => {
    kit.ball('solid', 0xffffff, [-0.12, 0, 0], [0.17, 0.12, 0.08]);
    kit.ball('solid', 0xffffff, [0.38, 0.06, 0], [0.17, 0.12, 0.08]);
    kit.rod('solid', 0xffffff, [0.03, 0, 0], [0.03, 0.72, 0], 0.035);
    kit.rod('solid', 0xffffff, [0.53, 0.06, 0], [0.53, 0.8, 0], 0.035);
    kit.slab('solid', 0xffffff, [0.28, 0.74, 0], [0.54, 0.14, 0.06], [0, 0, 0.15]);
  });
  const song = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true }), count);
  song.name = 'music-notes';
  song.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  song.frustumCulled = false;
  const tints = [0xf0308a, 0xf3a52c, 0x25b896, 0x8a55e8].map((colour) => new THREE.Color(colour));
  for (let i = 0; i < count; i++) song.setColorAt(i, tints[i % tints.length]);
  group.add(song);
  const place = new THREE.Object3D();
  onTick((t) => {
    for (let i = 0; i < count; i++) {
      const age = (t * 0.085 + i / count) % 1;
      const turn = i * 2.4 + age * 5;
      const wide = 2.9 + age * 3.4;
      place.position.set(Math.sin(turn) * wide, COLUMN[1] + 0.6 + age * 6.8, COLUMN[2] + Math.cos(turn) * wide * 0.6);
      place.rotation.z = 0.3 * Math.sin(t * 1.6 + i);
      place.scale.setScalar(1.15 * smooth(0, 0.12, age) * (1 - smooth(0.8, 1, age)) + 1e-4);
      place.updateMatrix();
      song.setMatrixAt(i, place.matrix);
    }
    song.instanceMatrix.needsUpdate = true;
  });
}

function waders(stage: Stage) {
  const { group, fine, london, onTick } = stage;
  const pools: THREE.Object3D[] = [];
  london.traverse((part) => {
    if (part.name === 'trafalgar-fountain') pools.push(part);
  });
  const birds = [...pools.flatMap(() => WADERS), 0].map(
    (): Flamingo => ({ at: [0, 0, 0], yaw: 0, size: 1.55, dip: 0, lean: 0 })
  );
  const player = birds[birds.length - 1];
  player.size = 1.35;
  piano(stage, player);
  const show = flock(group, fine, birds);
  onTick((t) => {
    pools.forEach(({ position, scale }, p) => {
      WADERS.forEach((spot, i) => {
        const [bird, phase] = [birds[p * WADERS.length + i], p * 2.1 + i * 1.7];
        const turn = (p ? 1 : -1) * spot + 0.1 * Math.sin(t * 0.11 + phase);
        const out = (4.4 + 0.25 * Math.sin(phase * 3)) * scale.x;
        bird.at[0] = position.x + Math.sin(turn) * out;
        bird.at[1] = 0.36;
        bird.at[2] = position.z + Math.cos(turn) * out;
        bird.size = (1.6 + 0.12 * Math.sin(phase * 5)) * Math.sqrt(scale.x);
        bird.yaw = turn + Math.PI / 2 + phase * 1.9 + 0.35 * Math.sin(t * 0.19 + phase);
        const beat = (t * 0.13 + phase * 0.37) % 1;
        bird.dip = smooth(0.5, 0.6, beat) * (1 - smooth(0.86, 0.96, beat));
      });
    });
    show();
  });
}

export const trafalgarSquare: Restyle = {
  without: ['resting-pigeons'],
  paint: (colour, part) => {
    if (part.name === 'grove-leaves') colour.lerp(BLOSSOM, 0.85);
    rosyStone(colour, part);
  },
  *add(stage) {
    yield* dancerAhead(stage.fine);
    const { kit, london } = stage;
    dismiss(london);
    pinkWater(london);
    pinkWings(london);
    doves(stage, PERCHES, 0xffb3d2);
    yield;
    carousel(stage);
    yield;
    notes(stage);
    waders(stage);
    for (const side of [-1, 1])
      kit.at(side * 3.56, 2.32, -16.72, side * 0.441, () => bow(kit, [0, 0, 0], 1.42, 0xffab2e));
  },
};
