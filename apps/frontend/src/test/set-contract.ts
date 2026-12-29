import * as THREE from 'three';
import { textureCache } from '../three/vehicle-kit';

interface Drawn {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
}

interface Place {
  group: THREE.Object3D;
  dispose(): void;
}

interface Held {
  addEventListener(type: 'dispose', listener: () => void): void;
}

const isDrawn = (part: THREE.Object3D): part is THREE.Object3D & Drawn =>
  part instanceof THREE.Mesh || part instanceof THREE.Points;

function drawn(group: THREE.Object3D) {
  const found: (THREE.Object3D & Drawn)[] = [];
  group.traverse((part) => {
    if (isDrawn(part)) found.push(part);
  });
  return found;
}

function paintedTextures(group: THREE.Object3D): Set<THREE.CanvasTexture> {
  const painted = new Set<THREE.CanvasTexture>();
  for (const { material } of drawn(group)) {
    for (const each of [material].flat()) {
      const uniforms =
        each instanceof THREE.ShaderMaterial ? Object.values(each.uniforms).map(({ value }) => value) : [];
      for (const value of [...Object.values(each), ...uniforms]) {
        if (value instanceof THREE.CanvasTexture) painted.add(value);
      }
    }
  }
  return painted;
}

const digest = (values: ArrayLike<number> = []) => {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i] * ((i % 97) + 1);
  return sum.toFixed(3);
};

export function outline(group: THREE.Object3D): string[] {
  group.updateMatrixWorld(true);
  return drawn(group).map((part) => {
    const { attributes, index } = part.geometry;
    const numbers: (ArrayLike<number> | undefined)[] = [index?.array, part.matrixWorld.elements];
    for (const { array } of Object.values(attributes)) numbers.push(array);
    if (part instanceof THREE.InstancedMesh)
      numbers.push([part.count], part.instanceMatrix.array, part.instanceColor?.array);
    return [part.name, ...numbers.map((list) => digest(list))].join(' ');
  });
}

function leaks({ group, dispose }: Place): string[] {
  const held = new Map<Held, string>();
  for (const part of drawn(group)) {
    held.set(part.geometry, `geometry of ${part.name}`);
    for (const material of [part.material].flat()) held.set(material, `material of ${part.name}`);
    if (part.customDepthMaterial) held.set(part.customDepthMaterial, `shadow material of ${part.name}`);
    if (part instanceof THREE.InstancedMesh) held.set(part, `copies of ${part.name}`);
  }
  const everybodys = new Set<THREE.Texture>(textureCache.values());
  for (const texture of paintedTextures(group)) if (!everybodys.has(texture)) held.set(texture, 'painted texture');
  for (const each of held.keys()) each.addEventListener('dispose', () => held.delete(each));
  dispose();
  return [...held.values()];
}

/** Disposes the place, so read from it first whatever else a test needs. */
export function survey(place: Place) {
  const parts = drawn(place.group);
  const triangles = parts.reduce((sum, part) => {
    if (part instanceof THREE.Points) return sum;
    const { index, attributes } = part.geometry;
    const copies = part instanceof THREE.InstancedMesh ? part.count : 1;
    return sum + ((index?.count ?? attributes.position.count) / 3) * copies;
  }, 0);
  let lights = 0;
  place.group.traverse((part) => {
    if (part instanceof THREE.Light) lights++;
  });
  return { plan: outline(place.group), draws: parts.length, triangles, lights, left: leaks(place) };
}
