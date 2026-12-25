import * as THREE from 'three';
import { mix, smooth } from '../figure-sculpt';
import { patchMaterial } from '../material-patch';
import { noise } from '../night-shaders';

/** Heights are those of a figure of ordinary size; the model on the stage is a good deal larger. */
export const NECKLINE = 1.33;
const WAIST = 1.1;
const TAU = Math.PI * 2;

const BODICE = [
  [1.0, 0.152, 0.12, 0.118],
  [1.06, 0.146, 0.115, 0.109],
  [1.17, 0.169, 0.132, 0.117],
  [1.25, 0.18, 0.15, 0.125],
  [1.31, 0.184, 0.138, 0.129],
  [1.37, 0.178, 0.116, 0.126],
] as const;

const ROUND = 26;

export const SHOW = {
  length: 26,
  /** Players arrive with the hem already alight, and those who asked for less motion see only this. */
  arrival: 5.4,
};

export interface Moment {
  burn: number;
  heat: number;
  heal: number;
  open: number;
  yaw: number;
}

export function momentAt(t: number, moment: Moment) {
  const u = (t + SHOW.arrival) % SHOW.length;
  moment.burn = mix(-0.08, NECKLINE + 0.14, Math.max(0, Math.min(1, (u - 2.6) / 8.2)));
  moment.heat = smooth(2.4, 4.2, u) * (1 - smooth(9.2, 11.4, u));
  moment.heal = smooth(19.4, 25.6, u);
  moment.open = smooth(9.4, 13, u) * (1 - smooth(17.6, 20.4, u)) * (1 + 0.045 * Math.sin(u * 2.3));
  const since = (u + SHOW.length - 17.8) % SHOW.length;
  const reveal = SHOW.length - 6.4;
  moment.yaw = TAU * smooth(0, reveal, since) + 0.24 * Math.sin(Math.max(0, since - reveal) * (Math.PI / 3.2)) * 0.6;
  return moment;
}

const trainAt = (angle: number) => Math.max(0, -Math.cos(angle)) ** 2.4;

/** How far the skirt reaches from the middle, `down` from 0 at the waist to 1 on the floor. */
function skirtReach(down: number, angle: number) {
  const hip = mix(0.142, 0.196, smooth(0, 0.2, down));
  const deep = Math.cos(angle) > 0 ? 0.84 : 0.92;
  const oval = Math.hypot(Math.sin(angle), Math.cos(angle) * deep);
  const flare = 0.13 * smooth(0.12, 0.6, down) + 0.42 * down ** 2.6 + 0.12 * down ** 9;
  return hip * oval + flare + trainAt(angle) * 0.46 * down ** 5;
}

function bodiceAt(y: number, angle: number) {
  const i = Math.max(
    1,
    BODICE.findIndex(([top]) => top >= y)
  );
  const [a, b] = [BODICE[i - 1], BODICE[i]];
  const k = (y - a[0]) / (b[0] - a[0]);
  const [half, front, back] = [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return [
    Math.sign(s) * Math.abs(s) ** 0.88 * half,
    Math.sign(c) * Math.abs(c) ** 0.88 * (c > 0 ? front : back),
  ] as const;
}

export function girthAt(y: number, angle: number) {
  if (y < WAIST) return skirtReach(1 - Math.max(0, y) / WAIST, angle);
  const [x, z] = bodiceAt(Math.min(1.36, y), angle);
  return Math.hypot(x, z);
}

function woven(rows: number, columns: number, at: (r: number, c: number) => { at: THREE.Vector3Tuple; tone: number }) {
  const [places, tones, spots, faces]: number[][] = [[], [], [], []];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= columns; c++) {
      const { at: spot, tone } = at(r / rows, c / columns);
      places.push(...spot);
      tones.push(tone, tone, tone);
      spots.push(c / columns, spot[1]);
    }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c;
      faces.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2);
    }
  return { places, tones, spots, faces };
}

/** Skirt and bodice in one piece. Its uv holds the way round and the height. */
export function gown(fine: boolean) {
  const [columns, rows] = fine ? [156, 26] : [65, 11];
  const folds = fine ? ROUND : 13;
  const skirt = woven(rows, columns, (r, c) => {
    const down = 1 - (1 - r) ** 1.45;
    const angle = c * TAU;
    const wave = Math.cos(angle * folds + 0.7 * Math.sin(angle * 3) + down * 0.6);
    const fold = 0.5 + 0.5 * Math.sign(wave) * Math.abs(wave) ** 0.72;
    const deep = smooth(0.14, 0.75, down) * (0.075 + 0.05 * trainAt(angle));
    const reach = skirtReach(down, angle) * (1 - deep * (1 - fold) * 1.5);
    const lift = 0.02 * fold * down ** 8;
    return {
      at: [Math.sin(angle) * reach, Math.max(0.006, WAIST * (1 - down)) + lift, Math.cos(angle) * reach],
      tone: mix(1, 0.5 + 0.55 * fold, smooth(0.1, 0.5, down)),
    };
  });
  const top = woven(fine ? 9 : 4, fine ? 52 : 26, (r, c) => {
    const angle = c * TAU;
    const heart =
      0.028 * Math.abs(Math.sin(angle)) ** 0.7 * (Math.cos(angle) > 0 ? 1 : 0) -
      0.05 * smooth(-0.2, -1, Math.cos(angle));
    const y = mix(1.02, NECKLINE - 0.03 + heart, 1 - r);
    const [x, z] = bodiceAt(y, angle);
    const seam = Math.abs(Math.sin(angle * 5));
    return { at: [x, y, z], tone: 0.82 + 0.2 * smooth(0.02, 0.24, seam) };
  });
  const geometry = new THREE.BufferGeometry();
  const from = skirt.places.length / 3;
  const lay = (name: string, size: number, list: number[]) =>
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  lay('position', 3, [...skirt.places, ...top.places]);
  lay('color', 3, [...skirt.tones, ...top.tones]);
  lay('uv', 2, [...skirt.spots, ...top.spots]);
  geometry.setIndex([...skirt.faces, ...top.faces.map((i) => i + from)]);
  geometry.computeVertexNormals();
  return geometry;
}

export interface Burning {
  time: { value: number };
  burn: { value: number };
  heat: { value: number };
  heal: { value: number };
}

export const burning = (): Burning => ({
  time: { value: 0 },
  burn: { value: 0 },
  heat: { value: 0 },
  heal: { value: 0 },
});

/** White silk above the line of the fire and black feathers below it. */
export function enchantedSilk(fire: Burning) {
  const silk = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  silk.userData.surface = 'none';
  silk.defines = { ...silk.defines, USE_UV: '' };
  return patchMaterial(silk, 'panem:gown', (shader) => {
    Object.assign(shader.uniforms, fire);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float time, burn, heat, heal;
        ${noise}
        vec3 plumes(vec2 at) {
          vec3 best = vec3(0.);
          for (int k = 1; k >= 0; k--) {
            float row = floor(at.y) + float(k);
            float across = at.x + .5 * mod(row, 2.);
            vec2 in_ = vec2(fract(across) - .5, row + 1. - at.y);
            float tip = 1.55 * (1. - pow(abs(in_.x) * 2., 2.2) * .62);
            if (in_.y > tip || in_.y < 0.) continue;
            float quill = 1. - smoothstep(.0, .07, abs(in_.x));
            float barb = .5 + .5 * sin((in_.y * 2.2 - abs(in_.x) * 3.) * 22.);
            best = vec3(smoothstep(tip - .55, tip, in_.y), quill * .6 + barb * .22, hash(vec2(floor(across), row)));
          }
          return best;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fold = diffuseColor.r;
        float ragged = noiseAt(vec2(vUv.x * 46., vUv.y * 9. - time * .5)) * .7 + noiseAt(vec2(vUv.x * 130., vUv.y * 26.)) * .3 - .5;
        float line = burn + ragged * .15;
        float healing = mix(1.52, -.16, heal);
        float ahead = vUv.y - line;
        float mended = smoothstep(0., .05, vUv.y - healing + ragged * .22);
        float black = (1. - smoothstep(-.012, .012, ahead)) * (1. - mended);
        vec3 plume = plumes(vec2(vUv.x * 34., vUv.y * 15.));
        vec3 silk = mix(vec3(.4, .4, .5), vec3(.84, .82, .79), fold);
        silk = mix(silk, vec3(.8, .58, .22), .75 * smoothstep(.93, .97, sin(vUv.x * 163.4 + .7 * sin(vUv.x * 18.85))) * (1. - smoothstep(.1, .5, vUv.y)));
        silk *= mix(vec3(1.), vec3(.36, .2, .1), smoothstep(.13, 0., ahead) * step(.02, heat));
        vec3 raven = mix(vec3(.3, .06, .02), vec3(.62, .3, .05), plume.x) * (.55 + .8 * fold);
        raven += vec3(.16, .1, .02) * plume.y * (.4 + plume.z) + vec3(.14, .05, .01) * plume.x * plume.z;
        diffuseColor.rgb = mix(silk, raven, black);
        float seam = exp(-abs(ahead + .008) * 42.) * heat * (1. - mended);
        float frost = exp(-abs(vUv.y - healing + ragged * .22) * 30.) * step(.001, heal) * step(vUv.y, line);
        float cinders = smoothstep(.62, .95, noiseAt(vec2(vUv.x * 210., vUv.y * 60. + time * .8))) * black * exp(ahead * 5.) * heat;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .34, black);'
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(3., .95, .16) * seam * 1.5 + vec3(2.6, .55, .08) * cinders
          + vec3(.7, .24, .05) * exp(-max(ahead, 0.) * 4.2) * heat * (1. - black) * .55
          + vec3(.55, .75, .8) * frost;`
      );
  });
}
