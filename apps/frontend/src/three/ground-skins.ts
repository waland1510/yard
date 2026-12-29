import { atOnce, type Steps } from './in-turns';
import { makeRng } from './rng';
import { clouds, eachTexel, packRelief, pebbles, wander } from './surface-noise';

interface Relief {
  size: number;
  data: Uint8Array;
}

export interface Skin {
  size: number;
  /** sRGB colour. Alpha is a share of the roughness, and lowest where water would stand. */
  colour: Uint8Array;
  carve: () => Steps<Relief>;
}

const TEXELS_AT_ONCE = 1 << 17;

export function* coloured(
  size: number,
  colour: (texel: number, put: (r: number, g: number, b: number, a?: number) => void) => void
): Steps<Uint8Array> {
  const data = new Uint8ClampedArray(size * size * 4);
  let at = 0;
  const put = (r: number, g: number, b: number, a = 1) => {
    data[at] = r;
    data[at + 1] = g;
    data[at + 2] = b;
    data[at + 3] = a * 255;
  };
  for (let i = 0; i < size * size; i++, at += 4) {
    if (i % TEXELS_AT_ONCE === 0) yield;
    colour(i, put);
  }
  return new Uint8Array(data.buffer);
}

export function* asphaltSkin(size: number, base: number, age: number): Steps<Skin> {
  const rng = makeRng(1234);
  const unit = size / 8;
  const tone = yield* clouds(size, 3, 6, rng, 0.62);
  const oil = yield* clouds(size, 5, 4, rng);
  const polish = new Float32Array(size * size).fill(1);
  const tar = new Float32Array(size * size);
  const lane = new Float32Array(size);
  const drip = new Float32Array(size);
  const band = (u: number, centre: number, width: number) => Math.exp(-(((u - centre) / width) ** 2));
  for (let x = 0; x < size; x++) {
    const m = (x / size) * 8;
    for (const at of [1.7, 3.3, 4.7, 6.3]) lane[x] += band(m, at, 0.3);
    for (const at of [2.5, 5.5]) drip[x] += band(m, at, 0.34);
  }
  for (let i = 0; i < tone.length; i++) {
    const x = i & (size - 1);
    tone[i] = 1 + tone[i] * 0.07 + lane[x] * 0.045 - drip[x] * 0.13 * Math.max(0, 0.45 + oil[i]);
    polish[i] -= lane[x] * 0.08;
  }

  const patch = (x0: number, z0: number, w: number, d: number, shade: number) => {
    const [l, t, wide, deep] = [x0, z0, w, d].map((v) => Math.round(v * unit));
    const seal = 0.035 * unit;
    const edge = atOnce(clouds(64, 8, 2, rng));
    eachTexel(size, { x: l, y: t, w: wide, h: deep }, (i, dx, dy) => {
      const near = Math.min(dx, dy) + edge[(i * 7) & 4095] * 0.6;
      if (near < seal) tar[i] = Math.max(tar[i], 0.4);
      else tone[i] = shade + (tone[i] - 1) * 0.8;
    });
  };
  yield;
  patch(0.9, 0.7, 1.15, 2.1, 0.91);
  patch(5.2, 4.3, 0.62, 3.1, 1.06);

  const line = (x: number, z: number, heading: number, length: number, width: number, sway: number, depth: number) =>
    wander(
      size,
      { x: x * unit, y: z * unit, heading, length: length * unit, width: Math.max(1, width * unit), sway },
      rng,
      (i, c) => {
        tar[i] = Math.max(tar[i], Math.min(depth, c * 2.4));
      }
    );
  for (let z = 0; z < size; z++) {
    const turn = (z / size) * Math.PI * 2;
    const middle = (0.25 + 0.012 * Math.sin(turn * 2) + 0.008 * Math.sin(turn * 7 + 1)) * unit;
    const worn = 0.55 + oil[z * size + Math.floor(middle)] * 0.5;
    for (let x = Math.floor(middle - 2); x <= middle + 3; x++) {
      tar[z * size + x] = Math.max(tar[z * size + x], worn * Math.max(0, 1 - Math.abs(x - middle) / (0.018 * unit)));
    }
  }
  line(6.9, 6.2, 0.2, 1.7, 0.016, 0.4, 0.42);
  for (let i = 0; i < 5; i++) line(rng() * 8, rng() * 8, rng() * 6.3, 0.4 + rng() * 1.1, 0.01, 0.5, 0.4);

  for (let i = 0; i < 26; i++) {
    const [cx, cy] = [(i % 2 ? 2.5 : 5.5) + (rng() - 0.5) * 1.1, rng() * 8].map((v) => v * unit);
    const radius = (0.05 + rng() ** 3 * 0.32) * unit;
    const depth = 0.12 + rng() * 0.2;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        const at = (y & (size - 1)) * size + (x & (size - 1));
        const far = Math.hypot(x - cx, y - cy) / radius + oil[at] * 0.5;
        if (far >= 1) continue;
        const soft = Math.min(1, (1 - far) * 2.2);
        tone[at] *= 1 - depth * soft;
        polish[at] -= 0.3 * soft;
      }
    }
  }

  yield;
  const colour = yield* coloured(size, (i, put) => {
    const v = base * (1 + (tone[i] - 1) * (0.4 + 0.6 * age)) * (1 - 0.52 * age * tar[i]);
    put(v * 1.03, v * 0.995, v * 0.94, Math.max(0.35, polish[i] - 0.42 * age * tar[i]));
  });
  return { size, colour, carve: aggregate };
}

function* aggregate(): Steps<Relief> {
  const size = 512;
  const rng = makeRng(88);
  const height = yield* clouds(size, 16, 4, rng);
  const tone = new Float32Array(size * size).fill(0.42);
  const rough = new Float32Array(size * size).fill(1);
  for (let i = 0; i < height.length; i++) height[i] *= 0.28;
  const base = height.slice();
  yield* pebbles(size, 21000, [1.1, 2.6], rng, (i, dome, stone) => {
    const top = base[i] + dome * (0.55 + stone * 0.4);
    if (top <= height[i]) return;
    height[i] = top;
    tone[i] = 0.36 + ((stone * 977) % 1) ** 2 * 0.36 + dome * 0.06;
    rough[i] = 0.86 + 0.14 * ((stone * 313) % 1);
  });
  return { size, data: yield* packRelief(height, size, rough, tone) };
}

export function* gravel(size: number, tile: number): Steps<Skin> {
  const rng = makeRng(90210);
  const texel = tile / size;
  const height = yield* clouds(size, 6, 4, rng);
  const tone = new Float32Array(size * size).fill(0.3);
  const rough = new Float32Array(size * size).fill(1);
  const kind = new Float32Array(size * size);
  for (let i = 0; i < height.length; i++) height[i] = height[i] * 1.2 - 2;
  const scale = size / 512;
  yield* pebbles(size, 17000, [1.4 * scale, 3.6 * scale], rng, (i, dome, stone) => {
    const top = dome * 2.2 * scale + stone * 1.6 * scale - 1;
    if (top <= height[i]) return;
    height[i] = top;
    tone[i] = 0.42 + ((stone * 977) % 1) * 0.26 - (1 - dome) * 0.14;
    kind[i] = (stone * 313) % 1;
  });
  for (let i = 0; i < height.length; i++) height[i] *= 0.0032 / texel;
  return {
    size,
    colour: yield* coloured(size, (i, put) => {
      const v = 62 + 130 * tone[i];
      put(v * 1.04, v * (0.94 - kind[i] * 0.03), v * (0.78 + kind[i] * 0.12));
    }),
    *carve() {
      return { size, data: yield* packRelief(height, size, rough, new Float32Array(size * size).fill(0.5)) };
    },
  };
}

export function* lawn(size: number): Steps<Skin> {
  const rng = makeRng(4242);
  const patches = yield* clouds(size, 4, 6, rng, 0.66);
  const dry = yield* clouds(size, 6, 4, rng);
  return {
    size,
    colour: yield* coloured(size, (i, put) => {
      const v = 1 + patches[i] * 0.16;
      const straw = Math.max(0, dry[i] - 0.1) * 15;
      put(74 * v + straw, 98 * v + straw * 0.45, 46 * v);
    }),
    carve: blades,
  };
}

function* blades(): Steps<Relief> {
  const size = 256;
  const rng = makeRng(515);
  const height = new Float32Array(size * size);
  const tone = new Float32Array(size * size).fill(0.16);
  const rough = new Float32Array(size * size).fill(1);
  for (let n = 0; n < 2300; n++) {
    if (n % 400 === 0) yield;
    const long = 7 + rng() * 12;
    const top = 1 + rng() * 3.4;
    const light = 0.3 + rng() * 0.45;
    const stroke = { x: rng() * size, y: rng() * size, heading: rng() * 6.3, length: long, width: 1.5, sway: 0.25 };
    let walked = 0;
    wander(size, stroke, rng, (i, centre) => {
      const at = top * (0.4 + centre * 0.6) * (0.6 + (0.4 * walked++) / (long * 9));
      if (at <= height[i]) return;
      height[i] = at;
      tone[i] = light * (0.75 + centre * 0.4);
    });
  }
  for (let i = 0; i < height.length; i++) height[i] *= 0.5;
  return { size, data: yield* packRelief(height, size, rough, tone) };
}
