import * as THREE from 'three';
import { markRestless } from '../mesh-flags';

/** Above the `renderOrder` of everything transparent in a street. */
export const WHIRL_ORDER = 1002;
/** Metres from the middle to each side: beyond `FADE_TO` in `contact-shadows`, so none of those lie on it. */
const HALF = 120;

/** `turnBefore` and `turnAfter` are the cosine and the sine of the yaw of the effect's frame in the world. */
export const KIT = /* glsl */ `
  uniform float time;
  uniform float level;
  uniform float calm;
  uniform samplerCube before;
  uniform samplerCube after;
  uniform vec2 turnBefore;
  uniform vec2 turnAfter;
  const float TAU = 6.2831853;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  // Rounding lets mod(41.0, 41.0) come out as 41.0 on some graphics chips, hence the half.
  float wrapped(float cell, float cells) {
    return floor(mod(cell + 0.5, cells));
  }
  // The same without a seam where one has come all the way round, so many cells farther across.
  float noiseRound(vec2 p, float cells) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 x = vec2(wrapped(i.x, cells), wrapped(i.x + 1.0, cells));
    float low = mix(hash(vec2(x.x, i.y)), hash(vec2(x.y, i.y)), f.x);
    return mix(low, mix(hash(vec2(x.x, i.y + 1.0)), hash(vec2(x.y, i.y + 1.0)), f.x), f.y);
  }
  vec3 seen(samplerCube picture, vec2 turn, vec3 dir, float soft) {
    vec3 way = vec3(dir.x * turn.x + dir.z * turn.y, dir.y, dir.z * turn.x - dir.x * turn.y);
    return textureLod(picture, way, soft).rgb;
  }`;

export const PLACE = /* glsl */ `
  uniform vec3 eyeAt;
  vec3 headed(vec3 off, vec2 way) {
    return vec3(off.x * way.x + off.z * way.y, off.y, off.z * way.x - off.x * way.y);
  }
  vec4 placed(vec3 p, vec2 way) {
    return projectionMatrix * vec4(mat3(modelViewMatrix) * headed(p - eyeAt, way), 1.0);
  }`;

const VERTEX = /* glsl */ `
  uniform vec3 eye;
  varying vec3 vRay;
  void main() {
    vRay = position - eye;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export type Uniforms = Record<string, THREE.IUniform>;

export interface Skin {
  /** Has to be `transparent` even where it is solid, or the shell would be drawn over it. */
  material: THREE.ShaderMaterial;
  corners: Readonly<Record<string, number>>;
  copies?: Readonly<Record<string, number>>;
}

export interface Look {
  glsl: string;
  uniforms: () => Uniforms;
  skins?: (uniforms: Uniforms, fine: boolean) => Readonly<Record<string, Skin>>;
}

interface Common {
  time: THREE.IUniform<number>;
  level: THREE.IUniform<number>;
  calm: THREE.IUniform<number>;
  before: THREE.IUniform<THREE.Texture | null>;
  after: THREE.IUniform<THREE.Texture | null>;
  turnBefore: THREE.IUniform<THREE.Vector2>;
  turnAfter: THREE.IUniform<THREE.Vector2>;
}

export interface Shell {
  mesh: THREE.Mesh;
  common: Common;
  /** Once nothing shines through: its depth then hides that of the street, whose contact shadows would show. */
  setSolid: (solid: boolean) => void;
}

const commonOnes = (calm: boolean): Common => ({
  time: { value: 0 },
  level: { value: 0 },
  calm: { value: calm ? 1 : 0 },
  before: { value: null },
  after: { value: null },
  turnBefore: { value: new THREE.Vector2(1, 0) },
  turnAfter: { value: new THREE.Vector2(1, 0) },
});

/** `glsl` defines `vec4 whirl(vec3 dir)`: what is seen in this direction, and how much of the street it hides. */
export function createShell(glsl: string, own: Uniforms, calm: boolean, half = HALF): Shell {
  const eye = new THREE.Vector3();
  const common = commonOnes(calm);
  const geometry = new THREE.BoxGeometry(half * 2, half * 2, half * 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...common, ...own, eye: { value: eye } },
    vertexShader: VERTEX,
    fragmentShader: `${KIT}
      varying vec3 vRay;
      ${glsl}
      void main() {
        vec4 there = whirl(normalize(vRay));
        if (there.a < 0.003) discard;
        gl_FragColor = there;
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    depthFunc: THREE.AlwaysDepth,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'whirl';
  mesh.frustumCulled = false;
  mesh.renderOrder = WHIRL_ORDER;
  markRestless(mesh);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    material.uniformsNeedUpdate = true;
  };
  return {
    mesh,
    common,
    setSolid(solid) {
      material.depthWrite = solid;
    },
  };
}

export function prop(geometry: THREE.BufferGeometry, { material }: Skin, above = 1): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = WHIRL_ORDER + above;
  mesh.frustumCulled = false;
  markRestless(mesh);
  mesh.onBeforeRender = () => {
    material.uniformsNeedUpdate = true;
  };
  return mesh;
}

const NOTHING = 3;

function stub(skin: Skin): THREE.Mesh {
  const { corners, copies = {} } = skin;
  const each = Object.entries(copies);
  const geometry = each.length > 0 ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(corners))
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(size * NOTHING), size));
  for (const [name, size] of each)
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(size), size));
  if (geometry instanceof THREE.InstancedBufferGeometry) geometry.instanceCount = 1;
  return prop(geometry, skin);
}

/** Draws nothing, but a street that has it gets the shader ready: otherwise the page would freeze on leaving. */
export function understudy({ glsl, uniforms, skins }: Look, fine: boolean): THREE.Group {
  const own = uniforms();
  const things = skins?.({ ...commonOnes(false), ...own }, fine) ?? {};
  const group = new THREE.Group();
  group.name = 'understudy';
  group.add(createShell(glsl, own, false, 0).mesh, ...Object.values(things).map(stub));
  for (const each of group.children) {
    each.onAfterRender = () => {
      each.visible = false;
    };
  }
  return group;
}
