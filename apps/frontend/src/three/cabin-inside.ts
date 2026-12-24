import * as THREE from 'three';
import type { CabinLight, Spot } from './cabin-kit';
import type { VehicleKind } from './vehicles';

export interface CabinTrip {
  kind: VehicleKind;
  theme: string;
  /** Mr. X travels in secret: nothing in the cabin says where to. */
  hushed: boolean;
  place: string;
  stop: number;
  raining: boolean;
  steady: boolean;
}

export interface CabinInside {
  group: THREE.Group;
  light: CabinLight;
  prints: readonly PrintMaterial[];
  sheets: readonly THREE.Texture[];
  /** Metres. What lies beyond this counts as outside, and `Cabin.dim` darkens it. */
  depth: number;
  roll?: readonly [angle: number, seconds: number];
  sealed?: boolean;
  /** `seconds` since boarding. `arrived` is how long ago the next street came into view, or null before that. */
  tick: (seconds: number, arrived: number | null) => void;
}

interface PrintMaterial extends THREE.MeshBasicMaterial {
  userData: { shine: number };
}

export function printed(sheet: THREE.Texture, shape: THREE.BufferGeometry, at: Spot, turn: Spot, shine: number) {
  const material = new THREE.MeshBasicMaterial({ map: sheet, fog: false });
  const mesh = new THREE.Mesh(shape, Object.assign(material, { userData: { shine } }));
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  return { mesh, material: mesh.material };
}

export function sheetPlane(mesh: THREE.Mesh, strip: number, strips: number) {
  if (mesh.userData.strip === strip) return;
  mesh.userData.strip = strip;
  const { uv } = mesh.geometry.attributes;
  const [low, high] = [1 - (strip + 1) / strips, 1 - strip / strips];
  [high, high, low, low].forEach((v, i) => {
    uv.setY(i, v);
  });
  uv.needsUpdate = true;
}

export function roundedOpening([x0, y0, x1, y1]: readonly [number, number, number, number], r: number) {
  const outline = new THREE.Path();
  outline.moveTo(x1 - r, y0);
  outline.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  outline.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  outline.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  outline.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  outline.closePath();
  return outline;
}

/** The outer face is at z = 0, the inner one at z = `depth`. */
export function openedPanel(
  [x0, y0, x1, y1]: readonly [number, number, number, number],
  openings: readonly THREE.Path[],
  depth: number
) {
  const panel = new THREE.Shape();
  panel.moveTo(x0, y0);
  panel.lineTo(x1, y0);
  panel.lineTo(x1, y1);
  panel.lineTo(x0, y1);
  panel.holes.push(...openings);
  return new THREE.ExtrudeGeometry(panel, { depth, bevelEnabled: false, curveSegments: 10 });
}

export function seal(opening: THREE.Path, radius: number) {
  const points = opening.getSpacedPoints(72).slice(0, -1);
  const path = new THREE.CatmullRomCurve3(
    points.map(({ x, y }) => new THREE.Vector3(x, y, 0)),
    true
  );
  return new THREE.TubeGeometry(path, 110, radius, 6, true);
}
