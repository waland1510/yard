import * as THREE from 'three';
import { atOnce, type Steps } from './in-turns';
import { patchMaterial } from './material-patch';
import { laterInTurns } from './paint-later';
import { driftTexture, EMBOSS, holdTextures } from './relief-shader';
import { makeRng } from './rng';
import type { Ctx } from './street-atlas';
import { addNoise, clouds, eachTexel, packRelief, tilingTexture, wander } from './surface-noise';

export type WallKind = 'brick' | 'stucco' | 'stone' | 'render' | 'panel';

export interface WallRecipe {
  kind: WallKind;
  seed: number;
  mortar?: string;
  wear?: number;
}

export interface WallPainter {
  (ctx: Ctx, size: number): void;
  recipe?: WallRecipe;
}

export function wallOf(recipe: WallRecipe, paint: (ctx: Ctx, size: number) => void): WallPainter {
  return Object.assign((ctx: Ctx, size: number) => paint(ctx, size), { recipe });
}

export const WALL_TILE = 3;
const SIZE = 512;
const TEXEL = WALL_TILE / SIZE;

interface WallSkin {
  colour: Uint8Array;
  relief: Uint8Array;
}

class Plaster {
  readonly height = new Float32Array(SIZE * SIZE);
  readonly tone = new Float32Array(SIZE * SIZE).fill(0.5);
  readonly rough = new Float32Array(SIZE * SIZE).fill(1);
  readonly colour = new Float32Array(SIZE * SIZE * 3).fill(240);

  paint(i: number, r: number, g: number, b: number) {
    this.colour[i * 3] = r;
    this.colour[i * 3 + 1] = g;
    this.colour[i * 3 + 2] = b;
  }

  /** Heights are in metres until here. */
  *finish(): Steps<WallSkin> {
    const { height, tone, rough, colour } = this;
    const bytes = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
    for (let i = 0; i < height.length; i++) {
      height[i] /= TEXEL;
      for (let c = 0; c < 3; c++) bytes[i * 4 + c] = colour[i * 3 + c];
    }
    yield;
    return { colour: new Uint8Array(bytes.buffer), relief: yield* packRelief(height, SIZE, rough, tone) };
  }
}

function* brick({ seed, mortar = '#c4b8a8' }: WallRecipe): Steps<WallSkin> {
  const rng = makeRng(seed);
  const wall = new Plaster();
  const grit = yield* clouds(SIZE, 48, 3, rng, 0.7);
  const joint = new THREE.Color(mortar);
  const [jr, jg, jb] = [joint.r, joint.g, joint.b].map((v) => THREE.MathUtils.clamp(v ** (1 / 2.2), 0, 1) * 225);
  for (let i = 0; i < grit.length; i++) {
    const v = 1 + grit[i] * 0.08;
    wall.height[i] = -0.006 + grit[i] * 0.0012;
    wall.tone[i] = 0.3;
    wall.paint(i, jr * v, jg * v, jb * v);
  }
  const rows = 40;
  const pair = SIZE / 10;
  for (let r = 0; r < rows; r++) {
    const [top, bottom] = [r, r + 1].map((v) => Math.round((v * SIZE) / rows));
    for (let c = 0; c < 10; c++) {
      for (const [from, wide] of [
        [0, 0.66],
        [0.66, 0.34],
      ]) {
        const x = (c + (r % 2) * 0.5 + from) * pair;
        const [x0, x1] = [Math.round(x + 0.8), Math.round(x + wide * pair - 0.8)];
        const fired = rng();
        const shade = (fired < 0.1 ? 0.74 : 0.88) + rng() * 0.14;
        const [warm, pale] = [(rng() - 0.5) * 0.1, rng() < 0.06 ? 1.1 : 1];
        const [leanX, leanY, proud] = [(rng() - 0.5) * 0.003, (rng() - 0.5) * 0.003, (rng() - 0.5) * 0.002];
        const [w, h] = [x1 - x0, bottom - top - 2];
        const smooth = 0.84 + rng() * 0.16;
        let n = 0;
        eachTexel(SIZE, { x: x0, y: top + 1, w, h }, (i, dx, dy) => {
          const [tx, ty] = [(n % w) / w - 0.5, Math.floor(n / w) / h - 0.5];
          n++;
          const rim = Math.min(dx, dy) < 1 ? 1 : 0;
          const v = 236 * shade * pale * (1 + grit[i] * 0.09) * (1 - rim * 0.07);
          wall.height[i] = proud + tx * leanX + ty * leanY + grit[i] * 0.0011 - rim * 0.002;
          wall.tone[i] = 0.3 + shade * 0.22;
          wall.rough[i] = smooth;
          wall.paint(i, v * (1 + warm * 0.4), v * (0.955 - warm * 0.5), v * (0.92 - warm));
        });
      }
    }
    if (r % 8 === 0) yield;
  }
  return yield* wall.finish();
}

function* stucco({ seed, kind }: WallRecipe): Steps<WallSkin> {
  const coarse = kind === 'render';
  const rng = makeRng(seed);
  const wall = new Plaster();
  const sweep = yield* clouds(SIZE, 3, 5, rng, 0.5);
  const grit = yield* clouds(SIZE, coarse ? 96 : 40, 3, rng, 0.75);
  const trowel = new Float32Array(SIZE * SIZE);
  addNoise(trowel, SIZE, 5, 22, 1, rng);
  addNoise(trowel, SIZE, 11, 40, 0.6, rng);
  for (let i = 0; i < sweep.length; i++) {
    wall.height[i] = sweep[i] * 0.004 + trowel[i] * 0.0011 + grit[i] * (coarse ? 0.0022 : 0.0004);
    const v = 246 * (1 + sweep[i] * 0.045 + trowel[i] * 0.012 + grit[i] * (coarse ? 0.05 : 0.012));
    wall.tone[i] = 0.5 + sweep[i] * 0.08 + grit[i] * (coarse ? 0.12 : 0.03);
    wall.rough[i] = 0.93 + trowel[i] * 0.07;
    wall.paint(i, v, v * (0.99 - sweep[i] * 0.008), v * (0.97 - sweep[i] * 0.02));
  }
  yield;
  for (let n = 0; n < 5; n++) {
    const path = {
      x: rng() * SIZE,
      y: rng() * SIZE,
      heading: rng() * 6.3,
      length: 60 + rng() * 150,
      width: 1.1,
      sway: 0.7,
    };
    wander(SIZE, path, rng, (i, centre) => {
      wall.height[i] -= centre * 0.0015;
      wall.tone[i] = 0.36;
      for (let c = 0; c < 3; c++) wall.colour[i * 3 + c] = Math.min(wall.colour[i * 3 + c], 238 - centre * 42);
    });
  }
  return yield* wall.finish();
}

function* ashlar({ seed }: WallRecipe): Steps<WallSkin> {
  const rng = makeRng(seed);
  const wall = new Plaster();
  const vein = yield* clouds(SIZE, 6, 6, rng, 0.62);
  const tooled = new Float32Array(SIZE * SIZE);
  addNoise(tooled, SIZE, 128, 16, 1, rng);
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const [top, bottom] = [r, r + 1].map((v) => Math.round((v * SIZE) / rows));
    for (let c = 0; c < 3; c++) {
      const [x0, x1] = [c, c + 1].map((v) => Math.round(((v + (r % 2) * 0.5) * SIZE) / 3));
      const shade = 0.93 + rng() * 0.09;
      const warm = (rng() - 0.5) * 0.05;
      const lean = (rng() - 0.5) * 0.004;
      const smooth = 0.86 + rng() * 0.14;
      const h = bottom - top;
      let n = 0;
      eachTexel(SIZE, { x: x0, y: top, w: x1 - x0, h }, (i, dx, dy) => {
        const up = Math.floor(n++ / (x1 - x0)) / h;
        const edge = Math.min(dx, dy);
        const groove = edge < 1 ? 1 : edge < 2 ? 0.45 : 0;
        const rain = 1 - 0.07 * (1 - up) ** 3;
        const v = 247 * shade * rain * (1 + vein[i] * 0.05) * (1 - groove * 0.36);
        wall.height[i] = lean * up + vein[i] * 0.0012 + tooled[i] * 0.0006 - groove * 0.007;
        wall.tone[i] = groove ? 0.22 : 0.5 + vein[i] * 0.1;
        wall.rough[i] = smooth;
        wall.paint(i, v * (1 + warm * 0.3), v * 0.985, v * (0.945 - warm));
      });
    }
    yield;
  }
  return yield* wall.finish();
}

function* boardMarked({ seed }: WallRecipe): Steps<WallSkin> {
  const rng = makeRng(seed);
  const wall = new Plaster();
  const cast = yield* clouds(SIZE, 4, 6, rng, 0.62);
  const wood = new Float32Array(SIZE * SIZE);
  addNoise(wood, SIZE, 6, 128, 1, rng);
  addNoise(wood, SIZE, 12, 256, 0.7, rng);
  const boards = 24;
  for (let b = 0; b < boards; b++) {
    const [top, bottom] = [b, b + 1].map((v) => Math.round((v * SIZE) / boards));
    const shade = 0.9 + rng() * 0.09;
    const proud = (rng() - 0.5) * 0.005;
    eachTexel(SIZE, { x: 0, y: top, w: SIZE, h: bottom - top }, (i, _, dy) => {
      const lip = dy < 1 ? 1 : 0;
      const v = 246 * shade * (1 + cast[i] * 0.07 + wood[i] * 0.022) * (1 - lip * 0.12);
      wall.height[i] = proud + wood[i] * 0.0011 + lip * 0.002;
      wall.tone[i] = 0.5 + cast[i] * 0.12 + wood[i] * 0.05;
      wall.paint(i, v, v * 0.985, v * 0.955);
    });
    if (b % 6 === 0) yield;
  }
  const dent = (cx: number, cy: number, radius: number, deep: number, dark: number) => {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (x * x + y * y > radius * radius) continue;
        const i = ((cy + y) & (SIZE - 1)) * SIZE + ((cx + x) & (SIZE - 1));
        wall.height[i] -= deep;
        for (let c = 0; c < 3; c++) wall.colour[i * 3 + c] *= dark;
      }
    }
  };
  for (const u of [0.25, 0.75])
    for (const v of [0.17, 0.67]) dent(Math.round(u * SIZE), Math.round(v * SIZE), 3, 0.014, 0.5);
  for (let n = 0; n < 90; n++)
    dent(Math.floor(rng() * SIZE), Math.floor(rng() * SIZE), rng() < 0.7 ? 0 : 1, 0.004, 0.78);
  for (let k = 0; k < SIZE; k++)
    for (const i of [k, k * SIZE]) for (let c = 0; c < 3; c++) wall.colour[i * 3 + c] *= 0.62;
  return yield* wall.finish();
}

const WEAR: Record<WallKind, number> = { brick: 1, stucco: 0.55, stone: 0.9, render: 0.75, panel: 1 };

const CARVERS: Record<WallKind, (recipe: WallRecipe) => Steps<WallSkin>> = {
  brick,
  stucco,
  render: stucco,
  stone: ashlar,
  panel: boardMarked,
};

export const carvedInTurns = (recipe: WallRecipe): Steps<WallSkin> => CARVERS[recipe.kind](recipe);

export const carveWall = (recipe: WallRecipe): WallSkin => atOnce(carvedInTurns(recipe));

export const WALL_TEXELS = SIZE;

const made = new Map<string, { map: THREE.DataTexture; relief: THREE.DataTexture }>();

function wallMaps(recipe: WallRecipe) {
  const key = `${recipe.kind}-${recipe.seed}-${recipe.mortar}`;
  const known = made.get(key);
  if (known) return known;
  const skin = laterInTurns(() => carvedInTurns(recipe));
  const maps = {
    map: tilingTexture(() => ({ size: SIZE, data: skin().colour }), THREE.SRGBColorSpace),
    relief: tilingTexture(() => ({ size: SIZE, data: skin().relief })),
  };
  made.set(key, maps);
  return maps;
}

export function carvedWall(recipe: WallRecipe): THREE.MeshStandardMaterial {
  const { map, relief } = wallMaps(recipe);
  const wide = driftTexture();
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.94, vertexColors: true });
  holdTextures(material, { wallRelief: relief, wallDrift: wide });
  return patchMaterial(material, 'surface:wall', (shader) => {
    Object.assign(shader.uniforms, {
      wallRelief: { value: relief },
      wallDrift: { value: wide },
      wallWear: { value: recipe.wear ?? WEAR[recipe.kind] },
    });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 wallSpot;\nvarying vec3 wallFace;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwallSpot = position;\nwallFace = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform sampler2D wallRelief;
        uniform sampler2D wallDrift;
        uniform float wallWear;
        varying vec3 wallSpot;
        varying vec3 wallFace;
        ${EMBOSS}
        void main() {`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec4 wallSkin = texture2D(wallRelief, vMapUv);
        vec2 wallAt = vec2(dot(wallSpot.xz, vec2(-wallFace.z, wallFace.x)), wallSpot.y);
        vec4 wallWide = texture2D(wallDrift, wallAt * vec2(.031, .043) + wallFace.xz * .29);
        vec4 wallNear = texture2D(wallDrift, wallAt * .19 + .41);
        vec4 wallRain = texture2D(wallDrift, wallAt * vec2(.33, .021));
        float upright = 1. - abs(wallFace.y);
        float soot = smoothstep(.46, .8, wallRain.b * .7 + wallNear.a * .3) * upright;
        float damp = upright * (1. - smoothstep(.05, 1.5, wallSpot.y + (wallNear.r - .5) * 1.9));
        float splash = upright * (1. - smoothstep(0., .42, wallSpot.y + (wallNear.a - .5) * .5));
        diffuseColor.rgb *= 1. + ((wallWide.r - .5) * .44 + (wallNear.g - .5) * .26) * wallWear;
        diffuseColor.rgb *= 1. + (wallWide.g - .5) * vec3(.14, 0., -.16);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .65, .67), soot * wallWear * .75);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .67, .6), damp * wallWear * .6) * (1. - splash * .22);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * wallSkin.b * (1. - damp * .22) + (wallNear.b - .5) * .2, .2, 1.);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float wallFade = 1. - smoothstep(18., 60., length(vViewPosition));
        normal = emboss(normal, dFdx(vMapUv), dFdy(vMapUv), (wallSkin.rg * 2. - 1.) * wallFade);`
      );
  });
}
