import * as THREE from 'three';
import type { VehicleKind } from './vehicle-kit';

/** The transport's own colour on the map and tickets, so the light on the street matches its label. */
const GLOW: Record<VehicleKind, number> = {
  taxi: 0xffc34d,
  bus: 0x6fe3a0,
  underground: 0xff7d69,
  river: 0x86bdff,
};

const EASE_MS = 190;
const POOL_MARGIN = 2.6;
const POOL_HEIGHT = 0.07;

const HULL_VERTEX = /* glsl */ `
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    // Pushed out by a share of the distance, so the line is as thin far away as it is near.
    eye.xyz += normalize(normalMatrix * normal) * clamp(-eye.z * 0.0042, 0.018, 0.16);
    gl_Position = projectionMatrix * eye;
  }
`;

const HULL_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float strength;
  void main() {
    gl_FragColor = vec4(color * 1.7, strength * 0.92);
  }
`;

const POOL_VERTEX = /* glsl */ `
  varying vec2 at;
  void main() {
    at = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const POOL_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float strength;
  varying vec2 at;
  void main() {
    float reach = pow(pow(abs(at.x), 3.0) + pow(abs(at.y), 3.0), 1.0 / 3.0);
    float light = 1.0 - smoothstep(0.35, 1.0, reach);
    gl_FragColor = vec4(color, light * light * strength * 0.85);
  }
`;

/** One shell around everything solid on the vehicle, so the outline costs a single draw call. */
function hullOf(group: THREE.Group, hit: THREE.Mesh): THREE.BufferGeometry {
  group.updateWorldMatrix(true, true);
  const toGroup = group.matrixWorld.clone().invert();
  const local = new THREE.Matrix4();
  const turn = new THREE.Matrix3();
  const point = new THREE.Vector3();
  const positions: number[] = [];
  const normals: number[] = [];
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object === hit || !object.visible) return;
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    const { position, normal } = object.geometry.attributes;
    if (!material.visible || material.transparent || !position || !normal) return;
    local.multiplyMatrices(toGroup, object.matrixWorld);
    turn.getNormalMatrix(local);
    const index = object.geometry.index;
    for (let i = 0, count = index?.count ?? position.count; i < count; i++) {
      const vertex = index ? index.getX(i) : i;
      point.fromBufferAttribute(position, vertex).applyMatrix4(local);
      positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, vertex).applyMatrix3(turn).normalize();
      normals.push(point.x, point.y, point.z);
    }
  });
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hull.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return hull;
}

/**
 * The light on the vehicle a player is looking at: a thin outline and a pool of colour on the road.
 * Built the first time it is needed, and disposed of with the vehicle because it hangs from its group.
 */
export function createVehicleFocus(group: THREE.Group, hit: THREE.Mesh, kind: VehicleKind): (on: boolean) => void {
  let parts: THREE.Mesh[] | null = null;
  let target = 0;
  let from = 0;
  let turnedAt = 0;
  const strength = { value: 0 };

  function build(): THREE.Mesh[] {
    const uniforms = { color: { value: new THREE.Color(GLOW[kind]) }, strength };
    const hull = new THREE.Mesh(
      hullOf(group, hit),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: HULL_VERTEX,
        fragmentShader: HULL_FRAGMENT,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      })
    );
    hit.geometry.computeBoundingBox();
    const size = (hit.geometry.boundingBox ?? new THREE.Box3()).getSize(new THREE.Vector3());
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(size.x + POOL_MARGIN * 2, size.z + POOL_MARGIN * 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: POOL_VERTEX,
        fragmentShader: POOL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    pool.position.set(hit.position.x, POOL_HEIGHT, hit.position.z);
    const ease = () => {
      const through = Math.min(1, (performance.now() - turnedAt) / EASE_MS);
      strength.value = from + (target - from) * through * (2 - through);
      if (strength.value === 0 && target === 0) for (const part of [hull, pool]) part.visible = false;
    };
    for (const part of [pool, hull]) {
      part.name = 'vehicle-focus';
      part.onBeforeRender = ease;
      group.add(part);
    }
    return [pool, hull];
  }

  return (on) => {
    if (target === Number(on)) return;
    parts ??= build();
    from = strength.value;
    target = Number(on);
    turnedAt = performance.now();
    if (on) for (const part of parts) part.visible = true;
  };
}
