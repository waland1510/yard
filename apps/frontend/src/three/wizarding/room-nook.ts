import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Spot, TubeKit } from '../tube-light';

type Look = Parameters<TubeKit['shape']>[3];
const HERE: Spot = [0, 0, 0];

export class Nook {
  constructor(
    readonly kit: TubeKit,
    readonly fine: boolean,
    private readonly frame: THREE.Matrix4
  ) {}

  private put(geometry: THREE.BufferGeometry, at: Spot, turn: Spot, size: Spot) {
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...size)
    );
    return geometry.applyMatrix4(place.premultiply(this.frame));
  }

  shape(
    geometry: THREE.BufferGeometry,
    colour: number,
    at: Spot = HERE,
    look?: Look,
    turn = HERE,
    size: Spot = [1, 1, 1]
  ) {
    this.kit.shape(this.put(geometry, at, turn, size), colour, HERE, look);
  }

  painted(geometry: THREE.BufferGeometry, look: Look = {}) {
    this.shape(geometry, 0xffffff, HERE, look);
  }

  glow(geometry: THREE.BufferGeometry, colour: number, power: number, at: Spot = HERE, turn = HERE) {
    this.kit.glow(this.put(geometry, at, turn, [1, 1, 1]), colour, power, HERE);
  }

  box(size: Spot, colour: number, at: Spot, look?: Look, turn?: Spot) {
    this.shape(new THREE.BoxGeometry(...size), colour, at, look, turn);
  }

  block(size: Spot, colour: number, at: Spot, look?: Look, turn?: Spot, edge = 0.012) {
    if (!this.fine) return this.box(size, colour, at, look, turn);
    const round = Math.min(edge, Math.min(...size) * 0.45);
    this.shape(new RoundedBoxGeometry(...size, 1, round), colour, at, look, turn);
  }

  ball(colour: number, at: Spot, size: Spot, look?: Look, turn?: Spot, round = 6) {
    const [around, up] = this.fine ? [round, Math.round(round * 0.7)] : [5, 3];
    this.shape(new THREE.SphereGeometry(1, around, up), colour, at, look, turn, size);
  }

  pipe(points: readonly Spot[], radius: number, colour: number, look?: Look, sides = 5, steps = 2) {
    const moved = points.map((point): Spot => new THREE.Vector3(...point).applyMatrix4(this.frame).toArray());
    this.kit.pipe(moved, radius, colour, look, sides, steps);
  }
}

export function quads(faces: readonly (readonly Spot[])[]) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat(2), 3));
  made.setIndex(faces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => i * 4 + corner)));
  made.computeVertexNormals();
  return made;
}

export const frameAt = ([x, y, z]: Spot, turn = 0, size = 1) =>
  new THREE.Matrix4()
    .makeRotationY(turn)
    .scale(new THREE.Vector3(size, size, size))
    .setPosition(x, y, z);
