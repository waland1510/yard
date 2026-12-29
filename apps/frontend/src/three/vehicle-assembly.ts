import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloseUp } from './close-up';
import { letters } from './vehicle-atlas';
import { type CoachKit, type Coachwork, coachwork, type Layer } from './vehicle-coach';
import type { VehicleHandle } from './vehicle-kit';
import { eveningLamp } from './vehicle-kit';

export interface Chassis {
  width: number;
  length: number;
  wheels: readonly { x: number; z: number }[];
  tail?: { y: number; z: number };
  plate?: { place: THREE.Matrix4; height: number };
}

const CASTS = new Set<Layer>(['paint', 'accent', 'parts']);
const SHADED = new Set<Layer>([...CASTS, 'saloon']);
const ROAD_TOP = 0.082;
const SHADOW_MARGIN = 0.7;
/** Must fit the narrowest plate frame, the taxi's. */
const PLATE_ROOM = 0.56;

export function dress(group: THREE.Object3D, work: Coachwork, materials: Partial<Record<Layer, THREE.Material>>) {
  for (const [layer, geometry] of Object.entries(work) as [Layer, THREE.BufferGeometry][]) {
    const material = materials[layer];
    if (!material) throw new Error(`Nothing to draw the ${layer} of ${group.name} with`);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = layer;
    mesh.castShadow = CASTS.has(layer);
    mesh.receiveShadow = SHADED.has(layer);
    group.add(mesh);
  }
}

/** `key` must name all that varies, as for `coachwork`. */
export function nearby(
  reach: number,
  key: string,
  draw: (kit: CoachKit) => void,
  materials: Partial<Record<Layer, THREE.Material>>
): CloseUp {
  return new CloseUp(reach, () => {
    const parts = new THREE.Group();
    dress(parts, coachwork(key, true, draw), materials);
    return [parts];
  });
}

export function hitBox(group: THREE.Group, size: readonly [number, number, number], y: number, z = 0): THREE.Mesh {
  const hit = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, y, z);
  hit.userData.vehicleRoot = group;
  group.add(hit);
  return hit;
}

const SHADOW_VERTEX = /* glsl */ `
  varying vec2 spot;
  void main() {
    spot = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  uniform vec2 body;
  uniform vec4 wheels[WHEELS];
  varying vec2 spot;
  void main() {
    vec2 away = max(abs(spot) - body, 0.0);
    float shade = 0.8 * pow(1.0 - smoothstep(0.0, 1.0, length(away) / ${SHADOW_MARGIN.toFixed(2)}), 2.0);
    for (int i = 0; i < WHEELS; i++) {
      vec2 from = (spot - wheels[i].xy) / wheels[i].zw;
      shade = max(shade, 0.94 * (1.0 - smoothstep(0.35, 1.0, length(from))));
    }
    gl_FragColor = vec4(0.003, 0.003, 0.006, shade);
  }
`;

function groundShadow({ width, length, wheels }: Chassis): THREE.Mesh {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + SHADOW_MARGIN * 2, length + SHADOW_MARGIN * 2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      defines: { WHEELS: wheels.length },
      uniforms: {
        body: { value: new THREE.Vector2(width / 2 - 0.12, length / 2 - 0.12) },
        wheels: { value: wheels.map(({ x, z }) => new THREE.Vector4(x, z, 0.3, 0.46)) },
      },
      vertexShader: SHADOW_VERTEX,
      fragmentShader: SHADOW_FRAGMENT,
    })
  );
  shadow.name = 'ground-shadow';
  shadow.position.y = ROAD_TOP;
  // The marks on the road are drawn at 1, and the shadow falls on them.
  shadow.renderOrder = 2;
  return shadow;
}

export function addLettering(
  group: THREE.Group,
  layer: THREE.Mesh,
  glyphs: THREE.BufferGeometry[],
  place: THREE.Matrix4
) {
  if (glyphs.length === 0) return;
  const text = new THREE.Mesh(mergeGeometries(glyphs).applyMatrix4(place), layer.material);
  for (const glyph of glyphs) glyph.dispose();
  text.castShadow = layer.castShadow;
  text.receiveShadow = layer.receiveShadow;
  group.add(text);
}

const TAIL_GLOW = { colour: 0xff2414, intensity: 0.05, reach: 3.2, size: 0.5, hooded: true };

export function addEveningDetails(
  { group, kind, chassis }: VehicleHandle,
  plateText = kind === 'bus' ? 'YRD 24B' : 'YRD 24C'
) {
  if (!chassis) return;
  group.add(groundShadow(chassis));
  const { plate, tail } = chassis;
  if (tail) eveningLamp(group, TAIL_GLOW, { x: 0, y: 0.25, z: tail.z - 0.9 });
  const parts = group.getObjectByName('parts');
  if (!plate || !(parts instanceof THREE.Mesh)) return;
  addLettering(group, parts, letters(plateText, plate.height, 'plate', PLATE_ROOM), plate.place);
}
