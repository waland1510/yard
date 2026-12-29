import type * as THREE from 'three';
import { laterInTurns } from './paint-later';
import { makeRng } from './rng';
import { clouds, tilingTexture } from './surface-noise';

export const EMBOSS = `
  vec3 emboss(vec3 n, vec2 across, vec2 down, vec2 tilt) {
    vec3 sideA = cross(dFdy(-vViewPosition), n);
    vec3 sideB = cross(n, dFdx(-vViewPosition));
    vec3 t = sideA * across.x + sideB * down.x;
    vec3 b = sideA * across.y + sideB * down.y;
    float size = max(dot(t, t), dot(b, b));
    float fit = size == 0. ? 0. : inversesqrt(size);
    return normalize((t * tilt.x + b * tilt.y) * fit + n * sqrt(max(.05, 1. - dot(tilt, tilt))));
  }`;

const DRIFT_SIZE = 256;
let drift: THREE.DataTexture | undefined;

export function driftTexture(): THREE.DataTexture {
  drift ??= tilingTexture(
    laterInTurns(function* () {
      const rng = makeRng(6173);
      const data = new Uint8Array(DRIFT_SIZE * DRIFT_SIZE * 4);
      for (let channel = 0; channel < 4; channel++) {
        const field = yield* clouds(DRIFT_SIZE, channel === 3 ? 16 : 4, channel === 3 ? 4 : 6, rng, 0.62);
        for (let i = 0; i < field.length; i++)
          data[i * 4 + channel] = Math.max(0, Math.min(255, 127.5 + field[i] * 105));
      }
      return { size: DRIFT_SIZE, data };
    })
  );
  return drift;
}

/** The world only disposes textures it finds as properties of a material, so uniforms need this. */
export function holdTextures(material: THREE.Material, textures: Record<string, THREE.Texture>) {
  Object.assign(material, textures);
}
