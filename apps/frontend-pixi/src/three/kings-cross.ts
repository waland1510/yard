import * as THREE from 'three';
import { disposeLandmark } from './dispose-landmark';
import { makePavingTexture, makeTextTexture } from './canvas-textures';
import {
  ARCH_OFFSET,
  HALL_HEIGHT,
  HALL_WIDTH,
  lampHalo,
  stationClock,
  stationFront,
} from './station-textures';
import { commuters, wetSquare } from './station-square';

export const KINGS_CROSS_YAW = Math.PI / 4;
const DISTANCE = 28;

// The local -Z axis faces the northwest corner, between the bus and cab ranks.
// Keep the forecourt clear of the selectable Tube entrances on the other corners.
export function buildKingsCross() {
  const group = new THREE.Group();
  group.name = 'kings-cross';
  group.rotation.y = KINGS_CROSS_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const front = stationFront();
  const clock = stationClock();
  const halo = lampHalo();
  const sign = makeTextTexture('K I N G ’ S   C R O S S', {
    width: 1024,
    height: 112,
    bg: '#101c28',
    fg: '#ffebaf',
    fontPx: 78,
    fontWeight: '600',
  });
  const masonry = new THREE.MeshStandardMaterial({ color: 0xb47043, emissive: 0x391b11 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xeabe8f, emissive: 0x48281a });
  const iron = new THREE.MeshStandardMaterial({ color: 0x253340, metalness: 0.45, roughness: 0.38 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.5, 0.8) });
  // Point lights' halos must stay out of GTAO's opaque normal pass.
  const halos: number[] = [];
  const boxGeometry = new THREE.BoxGeometry();
  function box(x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) {
    const mesh = new THREE.Mesh(boxGeometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    group.add(mesh);
    return mesh;
  }
  function illuminated(texture: THREE.Texture, intensity: number) {
    return new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color().setScalar(intensity) });
  }
  // Recessed glass halls, stone voussoirs, overhanging roofline and iron canopy.
  const z = -DISTANCE;
  box(0, 6, z - 4.05, HALL_WIDTH, HALL_HEIGHT, 8, masonry);
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(HALL_WIDTH, HALL_HEIGHT), illuminated(front, 1.15));
  facade.position.set(0, 6, z);
  group.add(facade);
  box(0, 12, z, HALL_WIDTH + 0.5, 0.32, 0.68, stone);
  box(0, 12.25, z, HALL_WIDTH + 0.75, 0.15, 0.8, iron);
  const arch = new THREE.TorusGeometry(6.6, 0.14, 6, 48, Math.PI);
  for (const side of [-1, 1]) {
    const trim = new THREE.Mesh(arch, stone);
    trim.position.set(side * ARCH_OFFSET, 4.7, z + 0.12);
    group.add(trim);
    box(side * 15.6, 6, z, 1, 12.5, 1, masonry);
    box(side * 15.6, 12.3, z, 1.3, 0.42, 1.3, stone);
    for (let i = 0; i < 4; i++) {
      const x = side * (2.4 + 4 * i);
      box(x, 1.75, z + 2.7, 0.13, 3.5, 0.13, iron);
      box(x, 3.09, z + 2.7, 1.24, 0.09, 0.1, iron).rotation.z = Math.PI / 4;
      box(x, 3.09, z + 2.7, 1.24, 0.09, 0.1, iron).rotation.z = -Math.PI / 4;
      box(x, 3.45, z + 1.48, 0.12, 0.14, 3, iron);
    }
  }
  box(0, 3.63, z + 1.4, 30, 0.21, 3.25, iron);
  box(0, 3.48, z + 3, 30, 0.065, 0.055, light);
  box(0, 3.89, z + 3, 13.35, 1.61, 0.32, iron);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.4), illuminated(sign, 2.25));
  letters.position.set(0, 3.9, z + 3.18);
  group.add(letters);

  // Central clock tower. Keep the dial legible against the bright horizon.
  box(0, 8.6, z - 1.4, 3.75, 17.2, 4.8, masonry);
  for (const x of [-1.72, 1.72]) box(x, 10.6, z + 1, 0.25, 13.2, 0.25, stone);
  for (const y of [5, 10.6, 12.3, 16.7, 17.2]) box(0, y, z - 1.4, 4.18, 0.24, 5.2, stone);
  for (const x of [-0.95, 0, 0.95]) {
    box(x, 8, z + 1.03, 0.57, 3.8, 0.12, iron);
    box(x, 8, z + 1.11, 0.15, 3.4, 0.06, light);
    box(x, 11.45, z + 1.03, 0.48, 1, 0.12, iron);
  }
  box(0, 17.52, z - 1.4, 3.9, 0.45, 4.8, iron);
  for (const x of [-1.75, 1.75]) box(x, 17.97, z + 0.75, 0.36, 1.42, 0.36, stone);
  // Glazed doors below the station name, with brass rails and a transom.
  box(0, 1.58, z + 1.06, 3.38, 3.16, 0.16, iron);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) {
    box(x, 1.56, z + 1.2, 0.71, 2.88, 0.07, stone);
    box(x, 2.75, z + 1.25, 0.71, 0.26, 0.04, light);
    box(x, 2.52, z + 1.25, 0.8, 0.11, 0.05, iron);
    box(x, 0.96, z + 1.25, 0.8, 0.07, 0.05, iron);
  }
  const bezel = new THREE.Mesh(new THREE.CircleGeometry(1.57, 48), iron);
  bezel.position.set(0, 14.49, z + 1.05);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.37, 48), illuminated(clock, 2.15));
  dial.position.set(0, 14.49, z + 1.09);
  group.add(bezel, dial);

  // A paved apron filling the gap between the two existing roads.
  const paving = new THREE.PlaneGeometry(27, 27);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
  const square = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({
      map: makePavingTexture(),
      color: 0x67738a,
      roughness: 0.52,
    })
  );
  square.rotation.set(-Math.PI / 2, 0, -KINGS_CROSS_YAW, 'YXZ');
  square.position.set(0, 0.055, -21.3 * Math.SQRT2);
  group.add(square);
  const reflection = wetSquare(front, DISTANCE);
  reflection.mesh.name = 'wet-square';
  group.add(reflection.mesh);
  for (const side of [-1, 1]) {
    for (const [offset, distance] of [
      [4.1, 14.7],
      [8.4, 20],
    ]) {
      const x = side * offset;
      box(x, 2.2, -distance, 0.11, 4.4, 0.11, iron);
      box(x, 0.49, -distance, 0.25, 0.98, 0.25, iron);
      box(x, 4.48, -distance, 0.34, 0.56, 0.34, light);
      box(x, 4.83, -distance, 0.56, 0.14, 0.56, iron);
      box(x, 4.99, -distance, 0.11, 0.24, 0.11, iron);
      halos.push(x, 4.5, -distance + 0.28);
    }
    const wash = new THREE.PointLight(0xffa457, 32, 13, 2);
    wash.position.set(side * 5, 3, -16);
    group.add(wash);
  }
  const lights = new THREE.BufferGeometry();
  lights.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
  group.add(
    new THREE.Points(
      lights,
      new THREE.PointsMaterial({
        size: 4.8,
        map: halo,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  const walk = commuters(group);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      reflection.time.value = t;
      walk(t);
    },
    dispose() {
      disposeLandmark(group, [front, clock, halo, sign]);
    },
  };
}
