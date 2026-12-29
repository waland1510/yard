import * as THREE from 'three';

/** Disposes of the geometry it is given. */
export function keptFaces(whole: THREE.BufferGeometry, keep: (corner: number) => boolean): THREE.BufferGeometry {
  const corners = Array.from(whole.index?.array ?? []);
  const kept = new Map<number, number>();
  const index: number[] = [];
  for (let i = 0; i < corners.length; i += 3) {
    const face = corners.slice(i, i + 3);
    if (!face.every(keep)) continue;
    for (const corner of face) {
      const place = kept.get(corner) ?? kept.size;
      kept.set(corner, place);
      index.push(place);
    }
  }
  const made = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(whole.attributes)) {
    const { itemSize } = attribute;
    const values = new Float32Array(kept.size * itemSize);
    for (const [from, to] of kept)
      for (let k = 0; k < itemSize; k++) values[to * itemSize + k] = attribute.getComponent(from, k);
    made.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
  }
  whole.dispose();
  return made.setIndex(index);
}

export type Profile = readonly (readonly [radius: number, y: number])[];

export function lathe(profile: Profile, sides: number): THREE.BufferGeometry {
  const whole = new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    sides
  );
  const rows = profile.length;
  const corners = Array.from(whole.index?.array ?? []);
  const isOnAxis = (corner: number) => profile[corner % rows][0] === 0;
  const hasWidth = (i: number) => corners.slice(i - (i % 3), i - (i % 3) + 3).filter(isOnAxis).length < 2;
  return whole.setIndex(corners.filter((_, i) => hasWidth(i)));
}
