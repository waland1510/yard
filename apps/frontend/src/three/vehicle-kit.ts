import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type LampMark, type LampSpec, markLamp } from './lamp-light';
import { patchMaterial } from './material-patch';
import type { RideStage } from './ride-stage';
import type { TunnelStyle } from './tunnel';
import type { Chassis } from './vehicle-assembly';
import { createVehicleFocus } from './vehicle-focus';

export type VehicleKind = 'taxi' | 'bus' | 'underground' | 'river';

export interface Entrance {
  way: (from: THREE.Vector3) => THREE.Vector3[];
  inside: (from: THREE.Vector3) => THREE.Vector3[];
  open?: (from: THREE.Vector3) => (t: number) => void;
  solids?: readonly THREE.Box3[];
  roof?: THREE.Box3;
  within?: THREE.Box3;
}

export interface Room {
  bounds: THREE.Box3;
  solids: readonly THREE.Box3[];
  apron?: readonly THREE.Box3[];
  /** Must be as high as a seated head may reach, not as the cushion: eyes sink below the top. */
  seats?: readonly THREE.Box3[];
  gates?: readonly THREE.Box3[];
  doors?: (open: number) => void;
  roll?: (metres: number) => void;
  gait?: 'road' | 'cycle' | 'rail' | 'air' | 'water';
}

export interface VehicleHandle {
  group: THREE.Group;
  kind: VehicleKind;
  targetNodeId: number;
  hitMesh: THREE.Mesh;
  setHover: (hover: boolean, within?: boolean) => void;
  /** Whether a player is looking at it, so its label can answer. */
  hovered: boolean;
  /** Camera Y offset relative to the vehicle origin when "riding". */
  rideOffsetY: number;
  /** Forward direction in the vehicle's LOCAL frame (apply quaternion to get world dir). */
  rideForwardLocal: THREE.Vector3;
  /** Look of the tunnel an underground ride passes through; the tube tunnel when absent. */
  tunnelStyle?: TunnelStyle;
  chassis?: Chassis;
  entrance?: Entrance;
  room?: Room;
  travel?: (stage: RideStage) => Promise<void>;
}

export function isInside(
  vehicle: Pick<VehicleHandle, 'group' | 'hitMesh' | 'entrance'>,
  point: THREE.Vector3
): boolean {
  const { entrance, group } = vehicle;
  if (entrance?.within) return entrance.within.containsPoint(group.worldToLocal(point.clone()));
  return entrance !== undefined && isWithinHull(vehicle, point);
}

export function isWithinHull({ hitMesh }: Pick<VehicleHandle, 'hitMesh'>, point: THREE.Vector3): boolean {
  const { geometry } = hitMesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  return geometry.boundingBox?.containsPoint(hitMesh.worldToLocal(point.clone())) ?? false;
}

export function roofOf({ group, entrance }: Pick<VehicleHandle, 'group' | 'entrance'>): THREE.Box3[] {
  if (!entrance?.roof) return [];
  group.updateWorldMatrix(true, false);
  return [entrance.roof.clone().applyMatrix4(group.matrixWorld)];
}

export const block = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Box3 =>
  new THREE.Box3().setFromPoints([new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)]);

export const CHROME = 0xb9bcc2;
// Keep the body under the bloom threshold: only lamps and signs may bloom.
const HOVER_LIFT = 0.45;
export const HOVER_GLOW_BOOST = 1.5;
const HOVER_SHEEN = 0.035;

export type Mat = THREE.MeshStandardMaterial;

export function mat(color: number, roughness = 0.6, metalness = 0): Mat {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// The street's scene.environmentIntensity is kept low so sunlit diffuse doesn't wash out;
// vehicles bind the environment directly so paint, glass and chrome get full reflections.
let vehicleEnv: THREE.Texture | null = null;
export const ENV_INTENSITY_KEY = 'vehicleEnvIntensity';
const LAMP_KEY = 'vehicleLamp';
const EVENING_KEY = 'eveningLamps';

/** 0 in full daylight, 1 after dark. */
export const vehicleNight = { value: 1 };

export function reflective<T extends Mat>(m: T, intensity: number): T {
  m.userData[ENV_INTENSITY_KEY] = intensity;
  if (vehicleEnv) {
    m.envMap = vehicleEnv;
    m.envMapIntensity = intensity;
  }
  return m;
}

interface LampLevels {
  night: number;
  day: number;
}

export function nightLit<T extends Mat>(m: T, levels: LampLevels, night = vehicleNight.value): T {
  m.userData[LAMP_KEY] = levels;
  m.emissiveIntensity = THREE.MathUtils.lerp(levels.day, levels.night, night);
  return m;
}

interface EveningLamp {
  mark: LampMark;
  intensity: number;
}

const onTheRoad = (night: number) => night * THREE.MathUtils.smoothstep(night, 0.3, 0.6);

export function eveningLamp(group: THREE.Object3D, spec: LampSpec, at: { x: number; y: number; z: number }) {
  const mark = markLamp(group, { ...spec, intensity: spec.intensity * onTheRoad(vehicleNight.value) }, at);
  const lamps: EveningLamp[] = group.userData[EVENING_KEY] ?? [];
  group.userData[EVENING_KEY] = [...lamps, { mark, intensity: spec.intensity }];
}

export function lightVehicles(root: THREE.Object3D, night: number) {
  root.traverse((obj) => {
    const lamps: EveningLamp[] = obj.userData[EVENING_KEY] ?? [];
    for (const { mark, intensity } of lamps) mark.intensity = intensity * onTheRoad(night);
    const mats = (obj as THREE.Mesh).material;
    for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
      const lamp = m.userData[LAMP_KEY];
      if (lamp && m instanceof THREE.MeshStandardMaterial) nightLit(m, lamp as LampLevels, night);
    }
  });
}

export function setVehicleDaylight(daylight: number, scene: THREE.Object3D) {
  vehicleNight.value = 1 - daylight;
  lightVehicles(scene, vehicleNight.value);
}

/** Binds the reflection map to every vehicle material, current and future. */
export function setVehicleEnvironment(env: THREE.Texture, scene: THREE.Object3D) {
  vehicleEnv = env;
  scene.traverse((obj) => {
    const mats = (obj as THREE.Mesh).material;
    for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
      const intensity = m.userData[ENV_INTENSITY_KEY];
      if (typeof intensity !== 'number' || !(m instanceof THREE.MeshStandardMaterial)) continue;
      reflective(m, intensity);
      m.needsUpdate = true;
    }
  });
}

// Vehicle paint reflects a texture owned by the street view's renderer, which another one can't read.
export function dropBorrowedReflections(vehicle: Pick<VehicleHandle, 'group'>) {
  vehicle.group.traverse((obj) => {
    const materials = (obj as THREE.Mesh).material;
    for (const m of Array.isArray(materials) ? materials : [materials]) {
      if (m instanceof THREE.MeshStandardMaterial) m.envMap = null;
    }
  });
}

export function paintMat(color: number, metalness: number): THREE.MeshPhysicalMaterial {
  return reflective(
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.38,
      metalness,
      clearcoat: 1,
      clearcoatRoughness: 0.13,
    }),
    0.75
  );
}

export function chromeMat(): Mat {
  return reflective(mat(CHROME, 0.14, 1), 1.3);
}

export function lampMat(color: number, intensity: number, base = 0xfff8e6): Mat {
  return new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: intensity });
}

export function rbox(w: number, h: number, d: number, radius: number): RoundedBoxGeometry {
  return new RoundedBoxGeometry(w, h, d, 1, radius);
}

export function shadowed<T extends THREE.Mesh>(m: T, receive = false): T {
  m.castShadow = true;
  m.receiveShadow = receive;
  return m;
}

// Textures are shared across every rebuild; vehicles are rebuilt each turn and their
// material.dispose() does not release maps.
export const textureCache = new Map<string, THREE.Texture>();
export function cachedTexture(key: string, make: () => THREE.Texture): THREE.Texture {
  const hit = textureCache.get(key);
  if (hit) return hit;
  const tex = make();
  textureCache.set(key, tex);
  return tex;
}

export function hex(c: number): string {
  return `#${c.toString(16).padStart(6, '0')}`;
}

export interface HoverSet {
  tint: Mat[];
  tintColor: number;
  /** Already-emissive parts (lamps, signs) that get brighter while aimed at. */
  glow: Mat[];
}

function liftedWhenAimedAt(material: Mat, sheen: THREE.Color): THREE.IUniform<number> {
  const aimedAt = { value: 0 };
  patchMaterial(material, 'aimed-at', (shader) => {
    Object.assign(shader.uniforms, { aimedAt, aimedSheen: { value: sheen } });
    shader.fragmentShader = `uniform float aimedAt;\nuniform vec3 aimedSheen;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += ( diffuseColor.rgb * ${HOVER_LIFT} + aimedSheen ) * aimedAt;`
    );
  });
  return aimedAt;
}

export function makeHandle(
  group: THREE.Group,
  hit: THREE.Mesh,
  kind: VehicleKind,
  targetNodeId: number,
  hover: HoverSet,
  opts: { rideOffsetY: number; rideForwardLocal: THREE.Vector3; tunnelStyle?: TunnelStyle }
): VehicleHandle {
  const sheen = new THREE.Color(hover.tintColor).multiplyScalar(HOVER_SHEEN);
  const paints = hover.tint.map((material) => liftedWhenAimedAt(material, sheen));
  const focus = createVehicleFocus(group, hit, kind);
  let lit = false;
  const handle: VehicleHandle = {
    group,
    kind,
    targetNodeId,
    hitMesh: hit,
    rideOffsetY: opts.rideOffsetY,
    rideForwardLocal: opts.rideForwardLocal.clone(),
    tunnelStyle: opts.tunnelStyle,
    hovered: false,
    setHover: (aimed, within = false) => {
      handle.hovered = aimed;
      const on = aimed && !within;
      if (lit === on) return;
      lit = on;
      focus(on);
      for (const paint of paints) paint.value = on ? 1 : 0;
      for (const m of hover.glow) m.emissiveIntensity *= on ? HOVER_GLOW_BOOST : 1 / HOVER_GLOW_BOOST;
    },
  };
  return handle;
}
