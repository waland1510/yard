import * as THREE from 'three';
import { atOnce, type Steps } from './in-turns';
import { isClearGlass } from './mesh-flags';

export interface Part {
  /** The mesh's name. The batches of a StreetKit set are called `set-` and the layer: `set-wall`, `set-trim`. */
  name: string;
  /** A picture is laid under this colour, so the colour only tints it. */
  pictured: boolean;
  /** Drawn without light, as lamps, neon and lit windows are. */
  glows: boolean;
  /** Lies flat and is walked on. Its picture is often dark, so its colour may go above white. */
  ground: boolean;
}

/** Changes the colour it is given. Called once for each colour of each part. */
export type Paint = (colour: THREE.Color, part: Part) => void;

type Coloured = THREE.Material & { color: THREE.Color };

const TONES = 2048;
const AT_A_TIME = 60_000;

const isColoured = (material: THREE.Material): material is Coloured =>
  'color' in material && material.color instanceof THREE.Color;

const hasPicture = (material: THREE.Material) => 'map' in material && material.map instanceof THREE.Texture;

/** People, birds and boats move every frame, and carry colours of their own. */
export const isAlive = (part: THREE.Object3D) =>
  part.name.startsWith('life-') ||
  (part instanceof THREE.InstancedMesh && part.instanceMatrix.usage !== THREE.StaticDrawUsage);

function painted(colours: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, change: (c: THREE.Color) => void) {
  const { count, itemSize } = colours;
  const fresh = new Float32Array(count * itemSize).fill(1);
  const known = new Map<number, THREE.Color>();
  for (let i = 0; i < count; i++) {
    const [r, g, b] = [colours.getX(i), colours.getY(i), colours.getZ(i)];
    const key = (Math.round(r * TONES) * 65536 + Math.round(g * TONES)) * 65536 + Math.round(b * TONES);
    let next = known.get(key);
    if (!next) {
      next = new THREE.Color(r, g, b);
      change(next);
      known.set(key, next);
    }
    fresh[i * itemSize] = next.r;
    fresh[i * itemSize + 1] = next.g;
    fresh[i * itemSize + 2] = next.b;
  }
  return new THREE.BufferAttribute(fresh, itemSize);
}

/** Some shapes are shared by every visit, so a new one takes the paint and the old one stays as it was. */
function recoloured(geometry: THREE.BufferGeometry, change: (c: THREE.Color) => void) {
  const fresh = new THREE.BufferGeometry();
  fresh.name = geometry.name;
  fresh.userData = geometry.userData;
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    fresh.setAttribute(name, name === 'color' ? painted(attribute, change) : attribute);
  }
  fresh.setIndex(geometry.index);
  for (const { start, count, materialIndex } of geometry.groups) fresh.addGroup(start, count, materialIndex);
  fresh.setDrawRange(geometry.drawRange.start, geometry.drawRange.count);
  fresh.boundingBox = geometry.boundingBox;
  fresh.boundingSphere = geometry.boundingSphere;
  return fresh;
}

const bounds = new THREE.Box3();
const extent = new THREE.Vector3();

function liesFlat(mesh: THREE.Mesh) {
  bounds.setFromObject(mesh).getSize(extent);
  return extent.y < 0.3 && extent.x * extent.z > 30;
}

const cornersOf = ({ geometry: { attributes } }: THREE.Mesh) => attributes.color?.count ?? 0;

export function* repaintInTurns(group: THREE.Object3D, paint: Paint): Steps<void> {
  const shapes = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const done = new Set<THREE.Material>();
  group.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  group.traverse((mesh) => {
    if (mesh instanceof THREE.Mesh && !isAlive(mesh)) meshes.push(mesh);
  });
  let corners = 0;
  for (const mesh of meshes) {
    corners += cornersOf(mesh);
    if (corners > AT_A_TIME) {
      corners = cornersOf(mesh);
      yield;
    }
    const materials: THREE.Material[] = [mesh.material].flat();
    const [first] = materials;
    const part: Part = {
      name: mesh.name,
      pictured: hasPicture(first),
      glows: first instanceof THREE.MeshBasicMaterial,
      ground: liesFlat(mesh),
    };
    if (mesh instanceof THREE.InstancedMesh && mesh.instanceColor) {
      mesh.instanceColor = Object.assign(
        new THREE.InstancedBufferAttribute(painted(mesh.instanceColor, (c) => paint(c, part)).array, 3),
        { usage: mesh.instanceColor.usage }
      );
      continue;
    }
    const { geometry }: { geometry: THREE.BufferGeometry } = mesh;
    if (first.vertexColors && geometry.hasAttribute('color')) {
      const known = shapes.get(geometry) ?? recoloured(geometry, (colour) => paint(colour, part));
      shapes.set(geometry, known);
      mesh.geometry = known;
      continue;
    }
    for (const material of materials) {
      if (done.has(material) || !isColoured(material) || isClearGlass(material)) continue;
      done.add(material);
      paint(material.color, part);
    }
  }
}

export const repaint = (group: THREE.Object3D, paint: Paint) => atOnce(repaintInTurns(group, paint));
