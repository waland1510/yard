import * as THREE from 'three';

export const ROSES = [0xff8fbd, 0xffc4da, 0xfff4f0, 0xff5c9c, 0xffe0a8];

/** One across, opening towards z. Its petals are darker where they meet. */
function openRose() {
  const spots: number[] = [];
  const tones: number[] = [];
  const index: number[] = [];
  for (const [count, tilt, long, turn] of [
    [6, 0.18, 0.52, 0],
    [5, 0.62, 0.4, 0.5],
    [3, 1.08, 0.27, 0.2],
  ]) {
    const wide = (Math.PI / count) * 1.25;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2;
      const base = spots.length / 3;
      for (const [reach, side, tone] of [
        [0, 0, 0.55],
        [0.72, -1, 0.82],
        [1, -0.42, 1.08],
        [1, 0.42, 1.08],
        [0.72, 1, 0.82],
      ]) {
        const r = reach * long;
        const angle = a + side * wide * 0.62;
        spots.push(Math.cos(angle) * r * Math.cos(tilt), Math.sin(angle) * r * Math.cos(tilt), Math.sin(tilt) * r);
        tones.push(tone, tone, tone);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

export const ROSE = openRose();
