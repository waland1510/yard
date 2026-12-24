import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { makeRng } from './rng';

export interface Tuft {
  at: readonly [x: number, y: number, z: number];
  height: number;
  spread: number;
  colour: THREE.Color;
}

const BLADES = 9;

function blades(seed: number, slender: number): THREE.BufferGeometry {
  const rng = makeRng(seed);
  const [position, normal, colour]: [number[], number[], number[]] = [[], [], []];
  const index: number[] = [];
  for (let i = 0; i < BLADES; i++) {
    const angle = (i / BLADES) * Math.PI * 2 + rng() * 0.6;
    const out = 0.08 + rng() * 0.32;
    const tall = 0.55 + rng() * 0.45;
    const bend = 0.18 + rng() * 0.34;
    const turn = angle + Math.PI / 2 + (rng() - 0.5);
    const [cx, cz, tx, tz] = [Math.cos(angle), Math.sin(angle), Math.cos(turn), Math.sin(turn)];
    const base = position.length / 3;
    const shade = 0.8 + rng() * 0.35;
    for (const [t, wide] of [
      [0, 1],
      [0.5, 0.8],
      [1, 0],
    ]) {
      const reach = out + bend * t * t;
      for (const side of wide ? [-1, 1] : [0]) {
        const across = side * wide * slender;
        position.push(cx * reach + tx * across, tall * t, cz * reach + tz * across);
        normal.push(cx * 0.35, 1, cz * 0.35);
        const tone = (0.34 + 0.78 * t) * shade;
        colour.push(tone, tone, tone * (1 - 0.18 * t));
      }
    }
    index.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.normalizeNormals();
  return geometry;
}

export function grassTufts(tufts: readonly Tuft[], { seed, slender = 0.035 }: { seed: number; slender?: number }) {
  const breeze = { value: 0 };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  material.userData.surface = 'none';
  patchMaterial(material, 'grass-tufts', (shader) => {
    shader.uniforms.tuftTime = breeze;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float tuftTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      {
        vec2 tuftSpot = instanceMatrix[3].xz;
        float tuftGust = sin(tuftTime * 1.3 + tuftSpot.x * .7 + tuftSpot.y * .4) + .5 * sin(tuftTime * 3.1 + tuftSpot.x * 2.3);
        transformed.xz += vec2(.05, .03) * tuftGust * position.y * position.y;
      }`
      );
    // `DoubleSide` flips the normal of back faces, which would turn black.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'
    );
  });
  const mesh = new THREE.InstancedMesh(blades(seed, slender), material, tufts.length);
  const rng = makeRng(seed + 1);
  const pose = new THREE.Object3D();
  tufts.forEach(({ at, height, spread, colour }, i) => {
    pose.position.set(...at);
    pose.rotation.y = rng() * Math.PI * 2;
    pose.scale.set(spread, height, spread);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, colour);
  });
  mesh.name = 'grass-tufts';
  mesh.receiveShadow = true;
  return {
    mesh,
    tick(t: number) {
      breeze.value = t;
    },
  };
}
