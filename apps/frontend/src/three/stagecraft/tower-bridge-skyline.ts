import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { repaint } from '../repaint';
import { pickFloat, pickFrom } from '../rng';
import { lit, type StreetKit, tinted } from '../street-kit';

type Unwanted = (x: number, y: number, z: number, meshWidth: number) => boolean;

/** Takes triangles out of London's merged meshes by where their middles are, in the frame of the set. */
export function prune(london: THREE.Object3D, unwanted: Unwanted): void {
  london.updateMatrixWorld(true);
  const home = london.matrixWorld.clone().invert();
  const [place, middle, corner] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()];
  london.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh) return;
    const { geometry }: { geometry: THREE.BufferGeometry } = mesh;
    const { index } = geometry;
    if (!index || index.count < 60) return;
    const { position } = geometry.attributes;
    geometry.computeBoundingBox();
    const width = geometry.boundingBox?.getSize(corner).x ?? 0;
    place.multiplyMatrices(home, mesh.matrixWorld);
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      middle.set(0, 0, 0);
      for (let k = 0; k < 3; k++) middle.add(corner.fromBufferAttribute(position, index.getX(i + k)));
      middle.divideScalar(3).applyMatrix4(place);
      if (unwanted(middle.x, middle.y, middle.z, width)) continue;
      kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    if (kept.length < index.count) geometry.setIndex(kept);
  });
}

export type Spire = readonly [x: number, z: number, height: number, radius: number];

const STONE = [0x5a4f74, 0x4e4668, 0x665a7c];
const SLATE = 0x322d4c;

/** Crooked turrets on the horizon, each with a smaller one growing out of its side. */
export function spires(kit: StreetKit, rng: () => number, list: readonly Spire[]) {
  for (const [x, z, height, radius] of list) {
    const stone = tinted(pickFrom(rng, STONE), pickFloat(rng, 0.85, 1.05));
    const [lean, side] = [pickFloat(rng, -0.05, 0.05), rng() < 0.5 ? -1 : 1];
    kit.at(x, 0, z, 0, () => {
      kit.shape(DRUM, 'trim', stone, [0, 0, 0], [radius, height, radius]);
      kit.shape(DRUM, 'trim', stone, [0, height * 0.92, 0], [radius * 1.18, height * 0.08, radius * 1.18]);
      kit.shape(CONE, 'trim', SLATE, [0, height, 0], [radius * 1.35, radius * 3.6, radius * 1.35], [0, 0, lean]);
      kit.shape(DRUM, 'trim', stone, [side * radius, height * 0.6, 0], [radius * 0.42, height * 0.3, radius * 0.42]);
      kit.shape(CONE, 'trim', stone, [side * radius, height * 0.6, 0], [radius * 0.42, -radius, radius * 0.42]);
      kit.shape(
        CONE,
        'trim',
        SLATE,
        [side * radius, height * 0.9, 0],
        [radius * 0.6, radius * 1.9, radius * 0.6],
        [0, 0, -lean * 2]
      );
      for (let i = 0; i < 6; i++) {
        const [turn, y, strength] = [pickFloat(rng, -0.9, 0.9), pickFloat(rng, 0.4, 0.88) * height, rng()];
        if (!kit.fine && i % 2) continue;
        kit.at(0, y, 0, turn, () =>
          kit.sheet('glow', lit(0xffbd68, 0.5 + strength * 0.6), [-0.17, 0, radius + 0.05], [0.34, 0, 0], [0, 0.8, 0])
        );
      }
    });
  }
}

const hsl = { h: 0, s: 0, l: 0 };

/** Phones get London's stone without a light of its own, which the world's paint takes for lamps and gilds. */
export function lamplight(london: THREE.Object3D, hue = 0.075, strength = 0.26) {
  repaint(london, (colour, { glows, pictured }) => {
    if (!glows || pictured) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (Math.abs(hsl.h - 0.09) > 0.01 || hsl.s > 0.74 || hsl.l > 0.8) return;
    colour.setHSL(hue, strength, hsl.l * 0.92, THREE.SRGBColorSpace);
  });
}
