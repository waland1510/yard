import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { patchMaterial, type ShaderPatch } from './material-patch';
import { MeshBatch } from './mesh-batch';

export type Spot = readonly [number, number, number];

const GROUND = {
  paint: 0,
  tile: 1,
  lining: 2,
  render: 3,
  steel: 4,
  timber: 5,
  tread: 6,
  ballast: 7,
  chequer: 8,
  cloth: 9,
  tartan: 10,
  slats: 11,
  moquette: 12,
} as const;
export type Ground = keyof typeof GROUND;

const ROWS = 4;

/** A `gap` of 0 is one unbroken tube of light. */
interface LampRow {
  at: readonly [x: number, y: number];
  gap: number;
  first: number;
  span: readonly [number, number];
  colour: number;
  power: number;
  reach: number;
}

export interface TubeLight {
  rowAt: { value: THREE.Vector4[] };
  rowSpan: { value: THREE.Vector4[] };
  rowHue: { value: THREE.Color[] };
  dim: { value: THREE.Color };
  eye: { value: THREE.Vector3 };
  rush: { value: number };
  spill: { value: THREE.Vector2 };
  bore: { value: THREE.Vector3 };
}

export function tubeLight(rows: readonly LampRow[], dim: number, bore: Spot, spill = 0): TubeLight {
  const each = Array.from({ length: ROWS }, (_, i) => rows[i]);
  return {
    rowAt: { value: each.map((row) => new THREE.Vector4(...(row?.at ?? [0, 0]), row?.gap ?? 1, row?.first ?? 0)) },
    rowSpan: { value: each.map((row) => new THREE.Vector4(...(row?.span ?? [0, 0]), row?.reach ?? 1, 0)) },
    rowHue: { value: each.map((row) => new THREE.Color(row?.colour ?? 0).multiplyScalar(row?.power ?? 0)) },
    dim: { value: new THREE.Color(dim) },
    eye: { value: new THREE.Vector3() },
    rush: { value: 0 },
    spill: { value: new THREE.Vector2(spill, 1.3) },
    bore: { value: new THREE.Vector3(...bore) },
  };
}

/** The attribute `loose` holds the index into `poses` plus one, and 0 for what stays put. */
export interface LooseParts {
  poses: { value: THREE.Matrix4[] };
  seconds: { value: number };
}

export const looseParts = (count: number): LooseParts => ({
  poses: { value: Array.from({ length: count }, () => new THREE.Matrix4()) },
  seconds: { value: 0 },
});

const HEAD = /* glsl */ `
varying vec3 vBoreAt;
varying vec3 vBoreFace;
varying vec2 vBoreKind;
uniform vec4 boreRowAt[${ROWS}];
uniform vec4 boreRowSpan[${ROWS}];
uniform vec3 boreRowHue[${ROWS}];
uniform vec3 boreDim;
uniform vec3 boreEye;
uniform float boreRush;
uniform vec2 boreSpill;
uniform vec3 boreAxis;
float boreHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float boreNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(boreHash(i), boreHash(i + o.yxx), f.x), mix(boreHash(i + o.xyx), boreHash(i + o.yyx), f.x), f.y),
    mix(mix(boreHash(i + o.xxy), boreHash(i + o.yxy), f.x), mix(boreHash(i + o.xyy), boreHash(i + o.yyy), f.x), f.y),
    f.z
  );
}
vec2 boreFlat(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy;
}
float boreStripe(float at, float middle, float half_, float blur) {
  return 1.0 - smoothstep(half_ - blur, half_ + blur, abs(at - middle));
}
vec3 boreTartan(vec2 q, vec3 base) {
  vec2 grain = fwidth(q) / 0.155 + 0.008;
  vec2 f = fract(q / 0.155);
  vec3 dyed = base;
  dyed *= 1.0 - 0.42 * boreStripe(f.x, 0.3, 0.17, grain.x);
  dyed *= 1.0 - 0.42 * boreStripe(f.y, 0.3, 0.17, grain.y);
  dyed = mix(dyed, vec3(0.05, 0.13, 0.075), 0.7 * max(boreStripe(f.x, 0.76, 0.05, grain.x), boreStripe(f.y, 0.76, 0.05, grain.y)));
  return mix(dyed, vec3(0.62, 0.42, 0.12), 0.62 * max(boreStripe(f.x, 0.3, 0.016, grain.x), boreStripe(f.y, 0.3, 0.016, grain.y)));
}
vec3 boreMoquette(vec2 q, vec3 base) {
  vec2 cell = q / vec2(0.074, 0.058);
  cell.x += 0.5 * mod(floor(cell.y), 2.0);
  vec2 f = abs(fract(cell) - 0.5);
  float odd = mod(floor(cell.x) + 2.0 * floor(cell.y), 3.0);
  float edge = length(fwidth(q)) / 0.05 + 0.03;
  float gem = 1.0 - smoothstep(0.3 - edge, 0.3 + edge, f.x + f.y);
  float heart = 1.0 - smoothstep(0.13 - edge, 0.13 + edge, f.x + f.y);
  vec3 one = odd < 0.5 ? vec3(0.34, 0.03, 0.025) : odd < 1.5 ? vec3(0.42, 0.2, 0.03) : vec3(0.03, 0.17, 0.16);
  return mix(mix(base, one, gem), vec3(0.46, 0.4, 0.28), heart);
}
float boreSum(float x, float wide) { return floor(x) * wide + clamp(fract(x) - 0.5 + 0.5 * wide, 0.0, wide); }
float boreBar(float z, float gap, float wide, float blur) {
  float from = (z - 0.5 * blur) / gap + 0.5;
  float to = (z + 0.5 * blur) / gap + 0.5;
  return (boreSum(to, wide / gap) - boreSum(from, wide / gap)) * gap / blur;
}
void boreLamps(vec3 at, vec3 n, vec3 v, float gloss, out vec3 lit, out vec3 shine, out vec3 lean) {
  vec3 bounce = reflect(-v, n);
  float sharp = mix(5.0, 130.0, gloss);
  lit = boreDim * (0.75 + 0.25 * n.y);
  shine = boreDim * 0.6;
  lean = vec3(0.0);
  for (int i = 0; i < ${ROWS}; i++) {
    vec4 row = boreRowAt[i];
    vec4 span = boreRowSpan[i];
    if (span.x >= span.y) continue;
    for (int k = -1; k <= 1; k++) {
      float z = at.z;
      if (row.z > 0.0) z = (floor((at.z - row.w) / row.z + 0.5) + float(k)) * row.z + row.w;
      else if (k != 0) continue;
      if (z < span.x || z > span.y) z = clamp(z, span.x, span.y);
      vec3 way = vec3(row.xy, z) - at;
      float far = length(way);
      way /= far;
      float fall = span.z * span.z / (span.z * span.z + far * far);
      fall *= row.z > 0.0 ? fall : sqrt(fall);
      float share = clamp(dot(n, way) * 0.86 + 0.14, 0.0, 1.0);
      lit += boreRowHue[i] * fall * share;
      lean += way * fall * dot(boreRowHue[i], vec3(0.33));
      vec3 toward = way;
      if (row.z <= 0.0) {
        float reach = dot(vec3(row.xy, 0.0) - vec3(at.xy, 0.0), vec3(row.xy - at.xy, 0.0)) / max(dot(bounce.xy, row.xy - at.xy), 1e-3);
        toward = normalize(vec3(row.xy - at.xy, clamp(bounce.z * reach, -9.0, 9.0)));
      }
      shine += boreRowHue[i] * fall * pow(max(dot(bounce, toward), 0.0), sharp) * mix(0.35, 5.0, gloss);
    }
  }
  float beside = (at.z - boreEye.z) / boreSpill.y;
  float pane = 0.55 + 0.45 * cos(clamp(beside, -3.0, 3.0) * 3.4);
  lit += vec3(1.0, 0.93, 0.8) * boreSpill.x * exp(-beside * beside * 0.55) * pane * clamp(-n.x, 0.0, 1.0);
}`;

const BODY_START = '#include <color_fragment>\n{';
const BODY = /* glsl */ `
${BODY_START}
  vec3 boreN = normalize(vBoreFace);
  vec3 boreV = normalize(boreEye - vBoreAt);
  if (dot(boreN, boreV) < 0.0) boreN = -boreN;
  float boreKind = floor(vBoreKind.y + 0.5);
  float boreGloss = vBoreKind.x;
  vec3 boreP = vBoreAt;
  vec3 boreHue = diffuseColor.rgb;
  float bend = atan(boreP.y - boreAxis.y, boreP.x - boreAxis.x) * boreAxis.z;
  float side = step(0.5, abs(boreN.y)) > 0.5 && boreKind != 2.0 ? boreP.x : boreP.y;
  if (boreKind == 2.0 || boreKind == 1.0 || boreKind == 8.0) side = boreKind == 2.0 || boreP.y > boreAxis.y ? bend + boreAxis.y : boreP.y;
  float lengthwise = abs(boreN.z) > 0.7 ? boreP.x : boreP.z;
  float edgeZ = max(fwidth(lengthwise), 1e-4) * 1.2;
  float edgeS = max(fwidth(side), 1e-4) * 1.2;
  float blur = max(boreRush, edgeZ);
  float still = 1.0 - smoothstep(0.02, 0.16, boreRush);
  float soot = boreNoise(vec3(lengthwise * 0.8, side * 2.3, 4.0)) * 0.6 + boreNoise(vec3(lengthwise * 3.1, side * 7.0, 9.0)) * 0.4 * mix(0.6, 1.0, still);
  vec3 tip = vec3(0.0);
  if (boreKind == 1.0) {
    vec2 size = vec2(0.152, 0.076);
    float row = floor(side / size.y);
    float along = lengthwise + 0.5 * size.x * mod(row, 2.0);
    float joint = max(boreBar(along - 0.5 * size.x, size.x, 0.005, blur) * 0.999, boreBar(side - 0.5 * size.y, size.y, 0.005, edgeS));
    vec2 id = vec2(floor(along / size.x), row);
    float luck = boreHash(vec3(id, 5.0));
    boreHue *= mix(1.0, 0.84 + 0.24 * luck, still * clamp(0.05 / edgeZ, 0.0, 1.0));
    boreHue *= mix(vec3(1.0), vec3(1.02, 0.97, 0.86), luck * 0.6);
    tip = vec3(0.0, (boreHash(vec3(id, 7.0)) - 0.5) * 0.05, (boreHash(vec3(id, 8.0)) - 0.5) * 0.05) * still;
    float lipS = fract(side / size.y) - 0.5;
    tip.y += sign(lipS) * smoothstep(0.36, 0.49, abs(lipS)) * 0.55 * clamp(0.006 / edgeS, 0.0, 1.0);
    boreHue = mix(boreHue, vec3(0.16, 0.14, 0.11), joint * 0.75);
    boreGloss *= 1.0 - joint * 0.8;
    boreHue *= 0.74 + 0.34 * soot;
  } else if (boreKind == 8.0) {
    vec2 size = vec2(0.076);
    vec2 cell = vec2(lengthwise, side) / size;
    float odd = mod(floor(cell.x) + floor(cell.y), 2.0);
    float mixOdd = mix(0.5, odd, still * clamp(0.03 / edgeZ, 0.0, 1.0));
    boreHue = mix(boreHue, vec3(0.72, 0.65, 0.5), mixOdd);
    float joint = max(boreBar(lengthwise - 0.038, 0.076, 0.004, blur), boreBar(side - 0.038, 0.076, 0.004, edgeS));
    boreHue = mix(boreHue, vec3(0.16, 0.14, 0.11), joint * 0.7);
  } else if (boreKind == 2.0) {
    float rib = boreBar(lengthwise, 0.508, 0.062, blur);
    float beam = boreBar(side, 0.86, 0.07, edgeS);
    float iron = max(rib, beam);
    float hollow = 1.0 - 0.5 * boreBar(side, 0.86, 0.3, max(edgeS, 0.1)) - 0.35 * boreBar(lengthwise, 0.508, 0.2, max(blur, 0.08));
    float nut = boreBar(lengthwise, 0.508, 0.034, blur) * boreBar(side - 0.05, 0.172, 0.034, edgeS);
    float nut2 = boreBar(side, 0.86, 0.034, edgeS) * boreBar(lengthwise - 0.127, 0.254, 0.034, blur);
    float rust = smoothstep(0.42, 0.78, boreNoise(vec3(lengthwise * 1.3, side * 3.6, 21.0)) * 0.7 + 0.3 * soot);
    float run = smoothstep(0.55, 0.9, boreNoise(vec3(lengthwise * 5.0, side * 0.7, 33.0))) * mix(0.35, 1.0, still);
    boreHue = mix(boreHue, vec3(0.2, 0.085, 0.032), rust * 0.62);
    boreHue = mix(boreHue, vec3(0.32, 0.3, 0.26), run * 0.32);
    boreHue *= mix(hollow, 1.25, iron) * (0.6 + 0.55 * soot);
    boreHue += (nut + nut2) * vec3(0.05, 0.04, 0.03);
    float lipZ = boreBar(lengthwise - 0.04, 0.508, 0.02, max(blur, 0.008)) - boreBar(lengthwise + 0.04, 0.508, 0.02, max(blur, 0.008));
    float lipS = boreBar(side - 0.043, 0.86, 0.02, edgeS) - boreBar(side + 0.043, 0.86, 0.02, edgeS);
    tip = vec3(0.0, lipS * 1.3 + (nut + nut2) * 0.3, lipZ * 1.3);
    boreGloss *= 0.4 + 0.9 * soot;
  } else if (boreKind == 3.0) {
    float grit = boreNoise(boreP * 38.0) * still;
    boreHue *= 0.62 + 0.5 * soot + 0.12 * grit;
  } else if (boreKind == 4.0) {
    boreHue *= 0.8 + 0.3 * soot;
  } else if (boreKind == 5.0) {
    float ring = boreNoise(vec3(boreP.x * 42.0, boreP.y * 42.0, boreP.z * 2.6)) * 0.6 + boreNoise(vec3(boreP.x * 150.0, boreP.y * 150.0, boreP.z * 7.0)) * 0.4;
    boreHue *= 0.55 + 0.85 * ring;
  } else if (boreKind == 6.0) {
    float groove = boreBar(boreP.x, 0.0132, 0.0056, max(fwidth(boreP.x), 1e-4) * 1.2);
    boreHue *= mix(1.15, 0.2, groove) * (0.75 + 0.4 * soot);
  } else if (boreKind == 7.0) {
    float stone = boreNoise(boreP * 21.0) * 0.6 + boreNoise(boreP * 47.0) * 0.4;
    float tie = boreBar(lengthwise, 0.7, 0.25, max(blur, 0.02));
    boreHue *= 0.45 + 0.95 * mix(0.5, stone, still);
    boreHue = mix(boreHue, vec3(0.055, 0.04, 0.028) * (0.7 + 0.7 * soot), tie);
  } else if (boreKind == 11.0) {
    float board = floor(boreP.x / 0.066);
    float gap = boreBar(boreP.x - 0.033, 0.066, 0.014, max(fwidth(boreP.x), 1e-4) * 1.2);
    float worn = boreNoise(vec3(boreP.x * 60.0, 0.0, boreP.z * 3.0)) * 0.6 + boreNoise(vec3(boreP.x * 9.0, 3.0, boreP.z * 1.4)) * 0.4;
    boreHue *= (0.62 + 0.24 * boreHash(vec3(board, 3.0, 1.0)) + 0.5 * worn) * mix(1.0, 0.16, gap);
    boreGloss *= 0.5 + worn;
  } else if (boreKind == 9.0 || boreKind == 10.0 || boreKind == 12.0) {
    if (boreKind == 10.0) boreHue = boreTartan(boreFlat(boreP, boreN), boreHue);
    if (boreKind == 12.0) boreHue = boreMoquette(boreFlat(boreP, boreN), boreHue);
    boreHue *= 0.8 + 0.3 * boreNoise(boreP * vec3(22.0, 32.0, 22.0)) + 0.14 * (boreNoise(boreP * 190.0) - 0.5);
    tip = (vec3(boreNoise(boreP * 24.0), boreNoise(boreP * 24.0 + 7.0), boreNoise(boreP * 24.0 + 13.0)) - 0.5) * 0.4;
  } else {
    boreHue *= 0.86 + 0.2 * soot;
  }
  boreN = normalize(boreN + tip);
  vec3 boreLit;
  vec3 boreShine;
  vec3 boreLean;
  boreLamps(boreP, boreN, boreV, boreGloss, boreLit, boreShine, boreLean);
  float boreGraze = pow(1.0 - clamp(dot(boreN, boreV), 0.0, 1.0), 5.0);
  vec3 boreMirror = boreKind == 4.0 ? boreHue * 0.85 : vec3(mix(0.05, 0.75, boreGraze * boreGloss));
  diffuseColor.rgb = boreHue * boreLit + boreShine * boreMirror * boreGloss;
}`;

const looseHead = (count: number) => /* glsl */ `
attribute vec2 loose;
uniform mat4 boreLoose[${count}];
uniform float boreSeconds;
`;
const LOOSE = /* glsl */ `
{
  float beat = dot(position, vec3(5.0, 3.0, 7.0));
  transformed += normal * loose.y * 0.008 * sin(boreSeconds * 1.3 + beat);
  if (loose.x > 0.5) {
    mat4 pose = boreLoose[int(loose.x + 0.5) - 1];
    transformed = (pose * vec4(transformed, 1.0)).xyz;
    looseFace = mat3(pose) * looseFace;
  }
}`;

function loosened(shader: THREE.WebGLProgramParametersWithUniforms, parts: LooseParts, after: string) {
  Object.assign(shader.uniforms, { boreLoose: parts.poses, boreSeconds: parts.seconds });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${looseHead(parts.poses.value.length)}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 looseFace = normal;\n${LOOSE}\n${after}`);
}

const edits =
  (light: TubeLight, stuff: string, parts?: LooseParts) => (shader: THREE.WebGLProgramParametersWithUniforms) => {
    if (parts) loosened(shader, parts, 'vBoreAt = transformed;\nvBoreFace = looseFace;');
    Object.assign(shader.uniforms, {
      boreRowAt: light.rowAt,
      boreRowSpan: light.rowSpan,
      boreRowHue: light.rowHue,
      boreDim: light.dim,
      boreEye: light.eye,
      boreRush: light.rush,
      boreSpill: light.spill,
      boreAxis: light.bore,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vBoreAt;\nvarying vec3 vBoreFace;\nvarying vec2 vBoreKind;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vBoreAt = position;
#ifdef USE_INSTANCING
  vBoreAt = (instanceMatrix * vec4(position, 1.0)).xyz;
#endif
vBoreFace = normal;
vBoreKind = ${stuff};`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <color_fragment>', BODY);
  };

interface Look {
  ground?: Ground;
  gloss?: number;
}

const looseKey = (parts?: LooseParts) => (parts ? `-loose-${parts.poses.value.length}` : '');

export function tubePrints(
  sheet: THREE.Texture,
  geometry: THREE.BufferGeometry,
  light: TubeLight,
  gloss: number,
  parts?: LooseParts
) {
  const material = patchMaterial(
    new THREE.MeshBasicMaterial({ map: sheet }),
    `tube-print-${gloss}${looseKey(parts)}`,
    edits(light, `vec2(${gloss.toFixed(3)}, 0.0)`, parts)
  );
  return new THREE.Mesh(geometry, material);
}

/** Z must run along the line: the shader lays lamps, joints and blur along it. */
export function tubeMesh(geometry: THREE.BufferGeometry, light: TubeLight, parts?: LooseParts) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return new THREE.Mesh(geometry, patchMaterial(material, `tube${looseKey(parts)}`, edits(light, 'uv', parts)));
}

const FLICKER = /* glsl */ `
{
  float when = boreSeconds + dot(position, vec3(2.3, 1.1, 3.7)) * 2.0;
  float lick = loose.y * loose.y;
  transformed.x += sin(when * 4.1) * 0.006 * lick;
  transformed.z += sin(when * 3.3 + 1.0) * 0.006 * lick;
  transformed.y += sin(when * 5.2) * 0.007 * lick;
  vColor *= 1.0 + 0.16 * sin(when * 4.7) * step(0.001, loose.y);
}`;

export function glowMesh(geometry: THREE.BufferGeometry, parts?: LooseParts) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  if (parts) patchMaterial(material, `tube-glow${looseKey(parts)}`, (shader) => loosened(shader, parts, FLICKER));
  return new THREE.Mesh(geometry, material);
}

export interface Passing {
  slide: { value: number };
  cut: { value: THREE.Vector2 };
}

export function passingMaterial(light: TubeLight, { slide, cut }: Passing) {
  const lit = edits(light, 'uv');
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return patchMaterial(material, 'tube-passing', (shader) => {
    lit(shader);
    Object.assign(shader.uniforms, { boreSlide: slide, boreCut: cut });
    shader.fragmentShader = shader.fragmentShader
      .replace('uniform vec3 boreAxis;', 'uniform vec3 boreAxis;\nuniform float boreSlide;\nuniform vec2 boreCut;')
      .replace(BODY_START, `${BODY_START}\n  if (vBoreAt.z > boreCut.x && vBoreAt.z < boreCut.y) discard;`)
      .replace('vec3 boreP = vBoreAt;', 'vec3 boreP = vBoreAt + vec3(0.0, 0.0, boreSlide);')
      .replace('boreLamps(boreP,', 'boreLamps(vBoreAt,');
  });
}

export interface Bend {
  top: number;
  foot: number;
  slope: number;
  soft: number;
}

const ramp = (t: number, soft: number) => (t < -soft ? 0 : t > soft ? t : (t + soft) ** 2 / (4 * soft));
export const bentDown = ({ top, foot, slope, soft }: Bend, z: number) =>
  slope * (ramp(top - z, soft) - ramp(foot - z, soft));

/** Lamps and patterns are laid out as if it were straight. Instances move as a whole and so stay level. */
function bent(material: THREE.MeshBasicMaterial, key: string, lit: ShaderPatch, bend: Bend) {
  return patchMaterial(material, key, (shader, renderer) => {
    lit(shader, renderer);
    const { top, foot, slope, soft } = bend;
    Object.assign(shader.uniforms, { boreBend: { value: new THREE.Vector4(top, foot, slope, soft) } });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec4 boreBend;
float boreRamp(float t) {
  return t < -boreBend.w ? 0.0 : t > boreBend.w ? t : (t + boreBend.w) * (t + boreBend.w) / (4.0 * boreBend.w);
}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float boreAlong = position.z;
#ifdef USE_INSTANCING
  boreAlong = instanceMatrix[3][2];
#endif
transformed.y -= boreBend.z * (boreRamp(boreBend.x - boreAlong) - boreRamp(boreBend.y - boreAlong));`
      );
  });
}

export function bentMaterial(light: TubeLight, bend: Bend) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return bent(material, 'tube-bent', edits(light, 'uv'), bend);
}

export function bentPrints(sheet: THREE.Texture, light: TubeLight, gloss: number, bend: Bend) {
  const material = new THREE.MeshBasicMaterial({ map: sheet });
  return bent(material, `tube-bent-print-${gloss}`, edits(light, `vec2(${gloss.toFixed(3)}, 0.0)`), bend);
}

export function bentGlow(bend: Bend) {
  return bent(new THREE.MeshBasicMaterial({ vertexColors: true }), 'tube-bent-glow', () => undefined, bend);
}

export function lining(
  r: number,
  [low, high]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  steps = 36
) {
  const made = new THREE.PlaneGeometry(1, 1, 1, steps);
  const { position, normal } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const turn = low + (high - low) * (position.getY(i) + 0.5);
    const z = z0 + (z1 - z0) * (position.getX(i) + 0.5);
    position.setXYZ(i, Math.cos(turn) * r, Math.sin(turn) * r, z);
    normal.setXYZ(i, -Math.cos(turn), -Math.sin(turn), 0);
  }
  return made;
}

export class TubeKit {
  private readonly solid = new MeshBatch();
  private readonly shining = new MeshBatch();
  private readonly spare: THREE.BufferGeometry[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly hue = new THREE.Color();
  private readonly marks = { solid: [] as number[], shining: [] as number[] };
  private part = 0;
  private flutter = 0;

  constructor(readonly fine = true) {}

  loose(part: number, draw: () => void) {
    const before = this.part;
    this.part = part + 1;
    draw();
    this.part = before;
  }

  /** Corners flutter by their uv.y: 0 stays put, 1 moves most. */
  fluttering(draw: () => void, much = 1) {
    this.flutter = much;
    draw();
    this.flutter = 0;
  }

  private mark(marks: number[], { attributes }: THREE.BufferGeometry) {
    const { position, uv } = attributes;
    for (let i = 0; i < position.count; i++) marks.push(this.part, this.flutter && this.flutter * (uv?.getY(i) ?? 0));
  }

  shape(
    geometry: THREE.BufferGeometry,
    colour: THREE.ColorRepresentation,
    at: Spot = [0, 0, 0],
    { ground = 'paint', gloss = 0.2 }: Look = {},
    turn: Spot = [0, 0, 0],
    size: Spot = [1, 1, 1]
  ) {
    this.spare.push(geometry);
    this.place(at, turn, size);
    const kind = GROUND[ground];
    this.solid.add(geometry, this.matrix, this.hue.set(colour), [gloss, kind, gloss, kind]);
    this.mark(this.marks.solid, geometry);
    return this;
  }

  box(size: Spot, colour: THREE.ColorRepresentation, at: Spot, look?: Look, turn?: Spot) {
    return this.shape(new THREE.BoxGeometry(...size), colour, at, look, turn);
  }

  block(size: Spot, colour: THREE.ColorRepresentation, at: Spot, look?: Look, turn?: Spot, edge = 0.01) {
    if (!this.fine) return this.box(size, colour, at, look, turn);
    return this.shape(
      new RoundedBoxGeometry(...size, 1, Math.min(edge, Math.min(...size) * 0.45)),
      colour,
      at,
      look,
      turn
    );
  }

  wall(
    x: number,
    [y0, y1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    colour: number,
    look?: Look
  ) {
    return this.shape(new THREE.PlaneGeometry(z1 - z0, y1 - y0), colour, [x, (y0 + y1) / 2, (z0 + z1) / 2], look, [
      0,
      -Math.PI / 2,
      0,
    ]);
  }

  pipe(points: readonly Spot[], radius: number, colour: THREE.ColorRepresentation, look?: Look, sides = 6, steps = 6) {
    const path =
      points.length === 2
        ? new THREE.LineCurve3(new THREE.Vector3(...points[0]), new THREE.Vector3(...points[1]))
        : new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    const count = points.length === 2 ? 1 : (points.length - 1) * (this.fine ? steps : 1);
    return this.shape(new THREE.TubeGeometry(path, count, radius, this.fine ? sides : 4), colour, [0, 0, 0], look);
  }

  painted(geometry: THREE.BufferGeometry, look: Look) {
    return this.shape(geometry, 0xffffff, [0, 0, 0], look);
  }

  glow(
    geometry: THREE.BufferGeometry,
    colour: THREE.ColorRepresentation,
    power: number,
    at: Spot,
    turn: Spot = [0, 0, 0]
  ) {
    this.spare.push(geometry);
    this.place(at, turn, [1, 1, 1]);
    this.shining.add(geometry, this.matrix, this.hue.set(colour).multiplyScalar(power));
    this.mark(this.marks.shining, geometry);
    return this;
  }

  private place(at: Spot, turn: Spot, size: Spot) {
    this.matrix.compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...size)
    );
  }

  geometries(): [THREE.BufferGeometry, THREE.BufferGeometry] {
    for (const geometry of this.spare) geometry.dispose();
    this.spare.length = 0;
    const { solid, shining } = this.marks;
    const [firm, lit] = [this.solid.geometry(), this.shining.geometry()];
    if (solid.some(Boolean) || shining.some(Boolean)) {
      firm.setAttribute('loose', new THREE.Float32BufferAttribute(solid, 2));
      lit.setAttribute('loose', new THREE.Float32BufferAttribute(shining, 2));
    }
    return [firm, lit];
  }

  raise(light: TubeLight): THREE.Mesh[] {
    const [solid, shining] = this.geometries();
    const made: THREE.Mesh[] = [];
    if (!this.solid.empty) made.push(tubeMesh(solid, light));
    if (!this.shining.empty) made.push(new THREE.Mesh(shining, new THREE.MeshBasicMaterial({ vertexColors: true })));
    return made;
  }
}
