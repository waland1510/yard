import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import type { Point } from './street-kit';

/** Everything in the monument's own frame. */
export interface FloodSpec {
  /** A direction, from the stone to the lamps. */
  from: Point;
  colour: number;
  strength: number;
  lampLevel: number;
  halvesAfter: number;
  spacing?: number;
}

export interface Dusk {
  sky: number;
  ground: number;
  strength: number;
}

const LONGEST = 2048;
const FINEST = 0.024;
/** Metres a surface is lifted along its normal, or it would shade itself. */
const LIFT = 0.05;
const FILL = 0.08;

const VERTEX = `
  uniform mat4 floodSight;
  uniform vec3 floodFrom;
  varying vec3 vFloodAt;
  varying vec3 vFloodSpot;
  varying vec3 vFloodWay;
  void main() {`;

const PARS = `
  uniform sampler2DShadow floodMap;
  uniform vec2 floodTexel;
  uniform vec3 floodColour;
  uniform vec3 floodLamps;
  varying vec3 vFloodAt;
  varying vec3 vFloodSpot;
  varying vec3 vFloodWay;
  void main() {`;

const LIGHT = `
  #include <lights_fragment_end>
  {
    float floodRise = vFloodSpot.y - floodLamps.x;
    float floodOut = max(floodRise, 0.) / floodLamps.y;
    float floodFade = smoothstep(-1.4, .1, floodRise) / (1. + floodOut * floodOut);
    if (floodLamps.z > 0.) {
      float floodCone = .35 + max(floodRise, 0.) * .5;
      float floodSide = abs(fract((vFloodSpot.x + vFloodSpot.z) / floodLamps.z) - .5) * floodLamps.z;
      float floodPool = .35 + 1.5 * exp(-floodSide * floodSide / (floodCone * floodCone));
      floodFade *= mix(floodPool, 1., smoothstep(.25, .95, floodCone / floodLamps.z));
    }
    float floodFacing = dot(geometryNormal, normalize(vFloodWay));
    float floodSeen = 0.;
    if (floodFacing > 0.) {
      floodSeen = .25 * floodFacing * (
        texture(floodMap, vFloodAt + vec3(floodTexel * vec2(.9, .4), 0.)) +
        texture(floodMap, vFloodAt + vec3(floodTexel * vec2(-.4, .9), 0.)) +
        texture(floodMap, vFloodAt + vec3(floodTexel * vec2(-.9, -.4), 0.)) +
        texture(floodMap, vFloodAt + vec3(floodTexel * vec2(.4, -.9), 0.)));
    }
    reflectedLight.directDiffuse += floodColour * (floodFade * (floodSeen + ${FILL.toFixed(2)})) * BRDF_Lambert(material.diffuseContribution);
  }`;

const corners = [0, 1, 2, 3, 4, 5, 6, 7];

export function lampSight(box: THREE.Box3, from: THREE.Vector3): THREE.OrthographicCamera {
  const centre = box.getCenter(new THREE.Vector3());
  const camera = new THREE.OrthographicCamera();
  camera.position.copy(centre).add(from);
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  const seen = new THREE.Box3();
  const { min, max } = box;
  for (const i of corners) {
    const corner = new THREE.Vector3(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z);
    seen.expandByPoint(corner.applyMatrix4(camera.matrixWorldInverse));
  }
  [camera.left, camera.right, camera.bottom, camera.top] = [seen.min.x, seen.max.x, seen.min.y, seen.max.y];
  [camera.near, camera.far] = [-seen.max.z - 0.5, -seen.min.z + 0.5];
  camera.updateProjectionMatrix();
  return camera;
}

type Stone = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** The stone must stand still: its shadows are taken once, by the first frame that shows it. */
export class FloodLight {
  private readonly from: THREE.Vector3;
  private readonly stones: Stone[] = [];
  private shadows: THREE.WebGLRenderTarget | null = null;
  private readonly uniforms;

  constructor({ from, colour, strength, lampLevel, halvesAfter, spacing = 0 }: FloodSpec) {
    this.from = new THREE.Vector3(...from).normalize();
    this.uniforms = {
      floodMap: { value: null as THREE.DepthTexture | null },
      floodTexel: { value: new THREE.Vector2() },
      floodSight: { value: new THREE.Matrix4() },
      floodFrom: { value: this.from },
      floodColour: { value: new THREE.Color(colour).multiplyScalar(strength) },
      floodLamps: { value: new THREE.Vector3(lampLevel, halvesAfter, spacing) },
    };
  }

  /** The mesh must have no transform of its own. */
  light(stone: Stone): void {
    this.stones.push(stone);
    stone.onBeforeRender = (renderer) => {
      if (!this.shadows || !renderer.properties.has(this.shadows)) this.capture(renderer);
    };
    const { uniforms } = this;
    patchMaterial(stone.material, 'flood-light', (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('void main() {', VERTEX).replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFloodSpot = transformed;
        vFloodAt = (floodSight * vec4(transformed + objectNormal * ${LIFT.toFixed(2)}, 1.)).xyz;
        vFloodWay = (modelViewMatrix * vec4(floodFrom, 0.)).xyz;`
      );
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', PARS)
        .replace('#include <lights_fragment_end>', LIGHT);
    });
  }

  private capture(renderer: THREE.WebGLRenderer): void {
    const box = new THREE.Box3();
    const ink = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
    const silhouettes = new THREE.Scene();
    for (const { geometry } of this.stones) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (geometry.boundingBox) box.union(geometry.boundingBox);
      silhouettes.add(new THREE.Mesh(geometry, ink));
    }
    const sight = lampSight(box, this.from);
    const [across, up] = [sight.right - sight.left, sight.top - sight.bottom];
    const texel = Math.max(across / LONGEST, up / LONGEST, FINEST);
    const [width, height] = [across, up].map((side) => Math.max(4, Math.ceil(side / texel)));
    const depth = new THREE.DepthTexture(width, height, THREE.UnsignedShortType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = THREE.LinearFilter;
    depth.magFilter = THREE.LinearFilter;
    const shadows = new THREE.WebGLRenderTarget(width, height, { format: THREE.RedFormat, depthTexture: depth });
    this.shadows = shadows;

    const bound = renderer.getRenderTarget();
    const [face, level] = [renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    const { autoUpdate } = renderer.shadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(shadows);
    renderer.clear();
    renderer.render(silhouettes, sight);
    renderer.shadowMap.autoUpdate = autoUpdate;
    renderer.setRenderTarget(bound, face, level);
    ink.dispose();

    const { floodMap, floodTexel, floodSight } = this.uniforms;
    floodMap.value = depth;
    floodTexel.value.set(1 / width, 1 / height);
    floodSight.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(sight.projectionMatrix)
      .multiply(sight.matrixWorldInverse);
  }

  dispose(): void {
    this.shadows?.dispose();
    this.shadows?.depthTexture?.dispose();
    this.shadows = null;
    this.uniforms.floodMap.value = null;
  }
}

export function bakeFlood(geometry: THREE.BufferGeometry, spec: FloodSpec, dusk: Dusk): void {
  const { position, normal, color } = geometry.attributes;
  const from = new THREE.Vector3(...spec.from).normalize();
  const flood = new THREE.Color(spec.colour).multiplyScalar(spec.strength / Math.PI);
  const [sky, ground] = [dusk.sky, dusk.ground].map((tone) =>
    new THREE.Color(tone).multiplyScalar(dusk.strength / Math.PI)
  );
  const [facing, light, own] = [new THREE.Vector3(), new THREE.Color(), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    facing.fromBufferAttribute(normal, i);
    const rise = position.getY(i) - spec.lampLevel;
    const fade = THREE.MathUtils.smoothstep(rise, -1.4, 0.1) / (1 + (Math.max(rise, 0) / spec.halvesAfter) ** 2);
    light.copy(ground).lerp(sky, 0.5 + 0.5 * facing.y);
    own.copy(flood).multiplyScalar(fade * (Math.max(0, facing.dot(from)) + FILL));
    light.add(own);
    color.setXYZ(i, color.getX(i) * light.r, color.getY(i) * light.g, color.getZ(i) * light.b);
  }
}
