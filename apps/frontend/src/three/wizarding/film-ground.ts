import * as THREE from 'three';
import { POLE } from '../aerial-sights';
import { GROUND } from './film-site';
import { GLOW, type Stonework } from './film-stonework';

const DARK = 0x231f30;

/** A round of ground, lit from its middle and lost in the dark at its rim. */
export function square(m: Stonework, radius: number, middle: THREE.Color) {
  // `finish` turns up whatever is bright.
  const edge = new THREE.Color(GROUND).multiplyScalar(1 / GLOW);
  const disc = new THREE.RingGeometry(0.01, 1, 28, 4).rotateX(-Math.PI / 2);
  const { position } = disc.attributes;
  const tints: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const out = Math.hypot(position.getX(i), position.getZ(i));
    const tint = middle.clone().lerp(edge, THREE.MathUtils.smoothstep(out, 0.1, 0.97));
    tints.push(tint.r, tint.g, tint.b);
  }
  disc.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  m.put(disc, 0xffffff, [0, 0.03, 0], [radius, 1, radius], [0, 0, 0], m.bright);
  disc.dispose();
}

export function lampRing(m: Stonework, radius: number, count: number) {
  for (let i = 0; i < count; i++) {
    const turn = ((i + 0.5) / count) * Math.PI * 2;
    const [x, z] = [Math.sin(turn) * radius, Math.cos(turn) * radius];
    m.put(POLE, DARK, [x, 0, z], [0.02, 0.32, 0.02]);
    m.lamp([x, 0.32, z], [0.07, 0.09, 0.07], turn, 0xff9a48);
  }
}
