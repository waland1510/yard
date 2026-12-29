import type * as THREE from 'three';
import type { Steps } from './in-turns';
import { laterInTurns } from './paint-later';
import { makeRng } from './rng';
import { tilingTexture } from './surface-noise';

const SIZE = 256;
const TRAINS = 26;
export const STEEPEST = 1.6;

/** Every wave fits the tile a whole number of times, or its edges would show. */
function* sea(seed: number, [longest, shortest]: readonly [number, number]): Steps<[Float32Array, Float32Array]> {
  const rng = makeRng(seed);
  const slopes: [Float32Array, Float32Array] = [new Float32Array(SIZE * SIZE), new Float32Array(SIZE * SIZE)];
  const turn = (Math.PI * 2) / SIZE;
  for (let n = 0; n < TRAINS; n++) {
    yield;
    const count = longest * (shortest / longest) ** (n / (TRAINS - 1));
    const heading = (rng() - 0.5) * 2.5 + (rng() < 0.2 ? Math.PI / 2 : 0);
    const [kx, ky] = [Math.round(Math.sin(heading) * count), Math.round(Math.cos(heading) * count) || 1];
    const phase = rng() * Math.PI * 2;
    const steep = 0.42 * (0.6 + rng() * 0.8) * (count / longest) ** -0.12;
    const long = Math.hypot(kx, ky);
    const [ax, ay] = [(kx / long) * steep, (ky / long) * steep];
    const [cosX, sinX] = [new Float32Array(SIZE), new Float32Array(SIZE)];
    for (let x = 0; x < SIZE; x++) {
      cosX[x] = Math.cos(kx * x * turn + phase);
      sinX[x] = Math.sin(kx * x * turn + phase);
    }
    for (let y = 0, i = 0; y < SIZE; y++) {
      const [cosY, sinY] = [Math.cos(ky * y * turn), Math.sin(ky * y * turn)];
      for (let x = 0; x < SIZE; x++, i++) {
        const wave = cosX[x] * cosY - sinX[x] * sinY;
        const crest = wave + 0.35 * (2 * wave * wave - 1);
        slopes[0][i] += ax * crest;
        slopes[1][i] += ay * crest;
      }
    }
  }
  return slopes;
}

let waves: THREE.DataTexture | undefined;

/** Long waves in red and green, short ones in blue and alpha. A half is level. */
export function waveTexture(): THREE.DataTexture {
  waves ??= tilingTexture(
    laterInTurns(function* () {
      const channels = [...(yield* sea(811, [3, 17])), ...(yield* sea(377, [7, 38]))];
      const data = new Uint8Array(SIZE * SIZE * 4);
      channels.forEach((slope, channel) => {
        for (let i = 0; i < slope.length; i++)
          data[i * 4 + channel] = Math.round(Math.min(1, Math.max(0, 0.5 + slope[i] / STEEPEST / 2)) * 255);
      });
      return { size: SIZE, data };
    })
  );
  return waves;
}
