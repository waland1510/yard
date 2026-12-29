import * as THREE from 'three';
import { SKATE_BAR } from '../../core/skating-waltz';
import { Sculpt } from '../figure-sculpt';
import { FINE_RING } from '../front-shapes';
import { CENTRE_POSE, ICE_LEVEL } from '../ice-skaters';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { gather, Throng } from '../throng';
import type { Stage } from '../world-set';
import { bead } from './blooms';
import { roomToDance } from './somerset-house-globe';

const REACH = 0.7;
const LINKS = 26;
const TRAIL = 1.7;
const COLOURS = [0x4fdcc0, 0xffc04a];

/** Where London's middle couple are at a moment. */
function partner(t: number, i: number, room: number, out: THREE.Vector3) {
  const turn = ((t - CENTRE_POSE) * Math.PI) / SKATE_BAR;
  const angle = turn + i * Math.PI;
  const middle = (0.234 + 1.466 * room) * Math.sin(turn / 2);
  const depth = -9.763 - 0.64 * (1 - room) - 0.481 * Math.sin(turn);
  return out.set(middle - REACH * Math.cos(angle), 0, depth + REACH * Math.sin(angle));
}

/** Tulle for the star of the show, over the frock that London gave her. */
export function tutu({ group, fine, onTick }: Stage) {
  const columns = fine ? 72 : 36;
  const frills = modelled((kit) => {
    [0xff6fb0, 0xffb3d4, 0xfff0f6].forEach((tint, layer) => {
      const frill = new Sculpt().sheet(4, columns, (r, c) => {
        const [out, turn] = [r / 3, (c / columns) * Math.PI * 2];
        const wide = 0.13 + (0.35 - layer * 0.03) * out;
        const ripple = Math.sin(turn * 18 + layer * 1.6);
        return {
          x: Math.sin(turn) * wide,
          y: -layer * 0.035 - 0.1 * out ** 2 + 0.022 * ripple * out,
          z: Math.cos(turn) * wide,
          tone: 0.9 + 0.1 * ripple,
        };
      });
      kit.shape(frill.finish(), 'solid', tint, [0, 0, 0], [1, 1, 1]);
    });
  });
  const tulle = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  tulle.userData.surface = 'none';
  const mesh = new THREE.Mesh(frills, tulle);
  mesh.name = 'star-tutu';
  mesh.rotation.order = 'YXZ';
  markRestless(mesh);
  group.add(mesh);
  onTick((_, visit = 0) => {
    const turn = ((visit - CENTRE_POSE) * Math.PI) / SKATE_BAR;
    const lift = 0.5 + 0.5 * Math.cos(turn);
    partner(visit, 0, roomToDance(), mesh.position);
    mesh.position.y = ICE_LEVEL + 1.05;
    mesh.rotation.set(0.06 + 0.42 * lift, turn + Math.PI / 2, 0);
  });
}

/** Each of the two trails a satin ribbon round the other. */
export function ribbons({ group, onTick }: Stage) {
  const count = COLOURS.length * LINKS * 2;
  const [places, colours, faces] = [new Float32Array(count * 3), new Float32Array(count * 3), [] as number[]];
  const colour = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [who, link] = [Math.floor(i / (LINKS * 2)), Math.floor((i % (LINKS * 2)) / 2)];
    colour.set(COLOURS[who]).multiplyScalar(1.5 - 0.35 * Math.abs(Math.sin(link * 0.9)));
    colour.toArray(colours, i * 3);
    if (i % 2 === 0 && link < LINKS - 1) faces.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  const shape = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('position', position);
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  shape.setIndex(faces);
  const satin = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(shape, satin);
  mesh.name = 'waltz-ribbons';
  mesh.frustumCulled = false;
  markRestless(mesh);
  group.add(mesh);
  const at = new THREE.Vector3();
  onTick((_, visit = 0) => {
    const room = roomToDance();
    for (let who = 0; who < COLOURS.length; who++)
      for (let link = 0; link < LINKS; link++) {
        const age = link / (LINKS - 1);
        partner(visit - 0.12 - age * TRAIL, who, room, at);
        const flutter = Math.sin(visit * 5 - age * 11 + who * 2);
        const y = ICE_LEVEL + 1.32 + 0.34 * age + 0.13 * flutter * (0.3 + age);
        const wide = 0.075 * (1 - 0.4 * age);
        const tilt = 0.06 * Math.cos(visit * 4 - age * 9);
        const slot = (who * LINKS + link) * 2;
        position.setXYZ(slot, at.x, y + wide, at.z + tilt);
        position.setXYZ(slot + 1, at.x, y - wide, at.z - tilt);
      }
    position.needsUpdate = true;
  });
}

const penguin = (fine: boolean) =>
  modelled((kit) => {
    const round = new THREE.SphereGeometry(1, fine ? 16 : 9, fine ? 12 : 7);
    const [suit, shirt, orange, pink] = [0x4a4468, 0xfffaf6, 0xffa032, 0xff5fa6];
    kit.shape(round, 'solid', suit, [0, 0.42, 0], [0.25, 0.36, 0.23]);
    kit.shape(round, 'solid', shirt, [0, 0.39, 0.05], [0.2, 0.31, 0.2]);
    kit.shape(round, 'solid', suit, [0, 0.82, 0.01], [0.175, 0.165, 0.165]);
    for (const side of [-1, 1]) {
      kit.ball('solid', shirt, [side * 0.065, 0.81, 0.105], [0.075, 0.09, 0.07]);
      bead(kit, 'solid', 0x1c1626, [side * 0.06, 0.835, 0.175], 0.022);
      kit.slab('solid', suit, [side * 0.3, 0.52, -0.01], [0.06, 0.34, 0.15], [0, 0, side * 0.62]);
      kit.ball('solid', orange, [side * 0.1, 0.04, 0.08], [0.085, 0.035, 0.13]);
    }
    kit.shape(
      new THREE.ConeGeometry(0.045, 0.15, 6),
      'solid',
      orange,
      [0, 0.78, 0.22],
      [1.3, 1, 0.8],
      [Math.PI / 2, 0, 0]
    );
    kit.shape(FINE_RING, 'solid', pink, [0, 0.69, 0.01], [0.155, 0.155, 1.5], [Math.PI / 2, 0, 0]);
    kit.box('solid', pink, [0.09, 0.45, 0.225], [0.085, 0.24, 0.03]);
    kit.shape(
      new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      'solid',
      0x8fe6d4,
      [0, 0.88, 0],
      [0.17, 0.17, 0.165]
    );
    kit.shape(FINE_RING, 'solid', shirt, [0, 0.885, 0], [0.165, 0.165, 1], [Math.PI / 2, 0, 0]);
    kit.ball('solid', pink, [0, 1.07, 0], [0.06, 0.06, 0.06]);
  });

const PARADE = 6;

/** Penguins on parade, one of them forever a little behind. */
export function penguins({ group, fine, onTick }: Stage) {
  const down = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  down.userData.surface = 'none';
  const line = new THREE.InstancedMesh(penguin(fine), down, PARADE);
  line.name = 'penguins';
  line.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  line.frustumCulled = false;
  line.castShadow = fine;
  group.add(line);
  const waddlers = new Throng();
  gather(group, waddlers);
  const bird = new THREE.Object3D();
  bird.rotation.order = 'YXZ';
  onTick((t) => {
    for (let i = 0; i < PARADE; i++) {
      const late = i === PARADE - 1 ? 0.28 + 0.2 * Math.sin(t * 0.8) : 0;
      const turn = t * 0.24 - i * 0.62 - late;
      const step = t * 6.4 + i * 1.9;
      const [x, z] = [7.3 + 2.55 * Math.sin(turn), -9.2 + 1.75 * Math.cos(turn)];
      bird.position.set(x, ICE_LEVEL + 0.035 * Math.abs(Math.sin(step)), z);
      bird.rotation.set(0.06, Math.atan2(2.55 * Math.cos(turn), -1.75 * Math.sin(turn)), 0.13 * Math.sin(step));
      bird.scale.setScalar(i === PARADE - 1 ? 0.72 : 1);
      bird.updateMatrix();
      line.setMatrixAt(i, bird.matrix);
      waddlers.stands(x, ICE_LEVEL, z, 0.26, 1.1);
    }
    waddlers.settle();
    line.instanceMatrix.needsUpdate = true;
  });
}
