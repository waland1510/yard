import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { noise } from './night-shaders';

const DICE = noise.replaceAll('noiseAt', 'mosaicNoise').replaceAll('hash', 'mosaicHash');

interface Tide {
  time: { value: number };
  sea: { value: number };
}

const MOSAIC = /* glsl */ `
  vec2 mosaicAt = vec2((vMosaic.x - .5) * 40., vMosaic.y * 40. + 5.33);
  float mosaicWear;
  {
    vec2 mosaicTurn = mat2(.7071, .7071, -.7071, .7071) * mosaicAt / .92;
    vec2 mosaicTile = floor(mosaicTurn);
    vec2 mosaicIn = abs(fract(mosaicTurn) - .5);
    float mosaicFar = smoothstep(4., 17., vViewPosition.z);
    vec3 mosaicTone = mix(vec3(.38, .33, .27), vec3(.15, .17, .19), mod(mosaicTile.x + mosaicTile.y, 2.));
    mosaicTone = mix(mosaicTone, vec3(.27, .13, .09), step(mosaicIn.x + mosaicIn.y, .2));
    float mosaicSide = abs(mosaicAt.x) - 5.9;
    vec2 mosaicWave = vec2(mosaicSide, mosaicAt.y * 1.6);
    float mosaicBand = step(abs(mosaicSide), .5);
    float mosaicPlait = 1. - smoothstep(.05, .075, abs(abs(mosaicSide) - abs(.27 * sin(mosaicWave.y * 1.9))));
    vec3 mosaicBorder = mix(vec3(.13, .14, .16), vec3(.46, .36, .22), mosaicPlait);
    mosaicBorder = mix(mosaicBorder, vec3(.29, .12, .08), step(.41, abs(mosaicSide)));
    mosaicTone = mix(mosaicTone, mosaicBorder, mosaicBand);
    float mosaicStone = mosaicNoise(mosaicAt * 26.);
    mosaicTone *= mix(.78 + .44 * mosaicStone, 1., mosaicFar);
    mosaicTone *= .86 + .28 * mosaicNoise(mosaicAt * 1.3) + .1 * mosaicHash(mosaicTile);
    mosaicTone *= 1. - .42 * smoothstep(.478, .5, max(mosaicIn.x, mosaicIn.y)) * (1. - mosaicBand) * (1. - mosaicFar * .6);
    mosaicWear = mosaicNoise(mosaicAt * vec2(.7, .34) + 3.);
    diffuseColor.rgb = mosaicTone;
  }`;

export function museumFloor({ time, sea }: Tide): THREE.Mesh {
  const stone = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0 });
  stone.userData.surface = 'none';
  patchMaterial(stone, 'museum-floor', (shader) => {
    shader.uniforms.mosaicTime = time;
    shader.uniforms.mosaicSea = sea;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMosaic;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMosaic = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vMosaic;\nuniform float mosaicTime, mosaicSea;\n${DICE}`
      )
      .replace('#include <map_fragment>', `#include <map_fragment>${MOSAIC}`)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(.24, .62, mosaicWear);'
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (mosaicSea > 0.) {
          vec2 mosaicSwell = mosaicAt * .85 + vec2(.44, .28) * mosaicTime;
          float mosaicRipple = mosaicNoise(mosaicSwell + mosaicNoise(mosaicSwell * .74 - mosaicTime * .42)) * .74 + mosaicNoise(mosaicSwell * 1.7 + mosaicTime * .11) * .26;
          float mosaicTide = mosaicSea * (1. - smoothstep(5., 12., abs(mosaicAt.x))) * smoothstep(6., 11., mosaicAt.y);
          totalEmissiveRadiance += vec3(.02, .2, .36) * (.3 + 1.1 * exp(-abs(mosaicRipple - .56) * 26.)) * mosaicTide;
        }`
      );
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), stone);
  floor.position.set(0, 0.072, -25.33);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}
