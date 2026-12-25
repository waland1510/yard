import * as THREE from 'three';
import type { Light } from '../city-look';
import { sizedPoints } from './film-points';
import type { Triple } from './film-stonework';

interface Plume {
  rise: number;
  /** How wide a puff is when it leaves and when it is gone. */
  from: number;
  to: number;
  /** Puffs a second. */
  pace: number;
  thick: number;
}

export class Smoke {
  private readonly at: number[] = [];
  private readonly tint: number[] = [];
  private readonly shape: number[] = [];
  private readonly life: number[] = [];

  add(at: Triple, colour: Light, { rise, from, to, pace, thick }: Plume) {
    const phase = (this.at.length / 3) * 0.377;
    this.at.push(...at);
    this.tint.push(...colour, thick);
    this.shape.push(rise, from, to);
    this.life.push(phase % 1, pace);
  }

  finish(map: THREE.Texture) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    geometry.setAttribute('tint', new THREE.Float32BufferAttribute(this.tint, 4));
    geometry.setAttribute('plume', new THREE.Float32BufferAttribute(this.shape, 3));
    geometry.setAttribute('life', new THREE.Float32BufferAttribute(this.life, 2));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, scale: { value: 1 }, map: { value: map } },
      vertexShader: `
        uniform float time;
        uniform float scale;
        attribute vec4 tint;
        attribute vec3 plume;
        attribute vec2 life;
        varying vec4 vTint;
        void main() {
          float age = fract(life.x + time * life.y);
          vec3 at = position;
          at.y += plume.x * age;
          at.x += age * age * 0.9 + sin(age * 5.0 + life.x * 20.0) * 0.14 * age;
          vec4 view = modelViewMatrix * vec4(at, 1.0);
          gl_Position = projectionMatrix * view;
          gl_PointSize = mix(plume.y, plume.z, age) * scale * projectionMatrix[1][1] / max(-view.z, 0.1);
          vTint = vec4(tint.rgb, tint.a * smoothstep(0.0, 0.12, age) * (1.0 - age) * (1.0 - smoothstep(45.0, 105.0, -view.z)));
        }`,
      fragmentShader: `
        uniform sampler2D map;
        varying vec4 vTint;
        void main() { gl_FragColor = vec4(vTint.rgb, vTint.a * texture2D(map, gl_PointCoord).a); }`,
    });
    return sizedPoints('smoke', geometry, material);
  }
}
