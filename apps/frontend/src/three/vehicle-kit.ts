import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type LampMark, type LampSpec, markLamp } from './lamp-light';
import type { TunnelStyle } from './tunnel';
import type { Chassis } from './vehicle-assembly';
import { createVehicleFocus } from './vehicle-focus';

export type VehicleKind = 'taxi' | 'bus' | 'underground' | 'river';

export interface VehicleHandle {
  group: THREE.Group;
  kind: VehicleKind;
  targetNodeId: number;
  hitMesh: THREE.Mesh;
  setHover: (hover: boolean) => void;
  /** Whether a player is looking at it, so its label can answer. */
  hovered: boolean;
  /** Camera Y offset relative to the vehicle origin when "riding". */
  rideOffsetY: number;
  /** Forward direction in the vehicle's LOCAL frame (apply quaternion to get world dir). */
  rideForwardLocal: THREE.Vector3;
  /** Look of the tunnel an underground ride passes through; the tube tunnel when absent. */
  tunnelStyle?: TunnelStyle;
  chassis?: Chassis;
}

export const CHROME = 0xb9bcc2;
// Hover reads as "lit from inside": a soft tint on the body (kept under the bloom
// threshold) while lamps and signs get brighter and are the only parts that bloom.
export const HOVER_TINT_INTENSITY = 0.28;
export const HOVER_GLOW_BOOST = 1.5;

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
  /** Body materials that get a soft emissive tint while aimed at. */
  tint: Mat[];
  tintColor: number;
  /** Already-emissive parts (lamps, signs) that get brighter while aimed at. */
  glow: Mat[];
}

export function makeHandle(
  group: THREE.Group,
  hit: THREE.Mesh,
  kind: VehicleKind,
  targetNodeId: number,
  hover: HoverSet,
  opts: { rideOffsetY: number; rideForwardLocal: THREE.Vector3; tunnelStyle?: TunnelStyle }
): VehicleHandle {
  const tintBase = hover.tint.map((m) => ({ color: m.emissive.clone(), intensity: m.emissiveIntensity }));
  const tintColor = new THREE.Color(hover.tintColor);
  const focus = createVehicleFocus(group, hit, kind);
  const handle: VehicleHandle = {
    group,
    kind,
    targetNodeId,
    hitMesh: hit,
    rideOffsetY: opts.rideOffsetY,
    rideForwardLocal: opts.rideForwardLocal.clone(),
    tunnelStyle: opts.tunnelStyle,
    hovered: false,
    setHover: (on) => {
      if (handle.hovered === on) return;
      handle.hovered = on;
      focus(on);
      hover.tint.forEach((m, i) => {
        if (on) {
          m.emissive.copy(tintColor);
          m.emissiveIntensity = HOVER_TINT_INTENSITY;
        } else {
          m.emissive.copy(tintBase[i].color);
          m.emissiveIntensity = tintBase[i].intensity;
        }
      });
      for (const m of hover.glow) m.emissiveIntensity *= on ? HOVER_GLOW_BOOST : 1 / HOVER_GLOW_BOOST;
    },
  };
  return handle;
}
