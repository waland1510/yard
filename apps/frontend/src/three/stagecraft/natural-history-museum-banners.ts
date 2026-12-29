import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from '../canvas-textures';
import type { Ctx } from '../street-atlas';
import type { Stage } from '../world-set';

const [WIDE, LONG] = [2.52, 5.78];

function cloth() {
  const face = (way: 1 | -1) => {
    const sheet = new THREE.PlaneGeometry(WIDE, LONG, 16, 4);
    if (way < 0) sheet.rotateY(Math.PI);
    const { position } = sheet.attributes;
    for (let i = 0; i < position.count; i++)
      position.setZ(i, 0.05 * Math.sin(position.getX(i) * 5.2 + 0.8) + way * 0.006);
    sheet.computeVertexNormals();
    return sheet;
  };
  const faces = [face(1), face(-1)];
  const both = mergeGeometries(faces);
  for (const sheet of faces) sheet.dispose();
  return both.translate(0, -LONG / 2, 0);
}

/** The four long banners of the hall, painted on a sheet of 512 by 1152. */
export function hangBanners({ group, fine, keep, onTick }: Stage, paint: (ctx: Ctx) => void, glow: number) {
  const map = keep(paintTexture(512, 1152, paint));
  const silk = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: glow,
    roughness: 0.85,
  });
  silk.userData.surface = 'none';
  const x = fine ? 9.6 : 10.314;
  const spots = [-1, 1].flatMap((side) => [10, 25.73].map((depth) => [side * x, -depth] as const));
  const banners = new THREE.InstancedMesh(cloth(), silk, spots.length);
  banners.name = 'museum-banners';
  banners.frustumCulled = false;
  group.add(banners);
  const place = new THREE.Matrix4();
  onTick((t) => {
    spots.forEach(([across, z], i) => {
      place.makeRotationX(Math.sin(t * 0.7 + i * 1.9) * 0.018);
      banners.setMatrixAt(i, place.setPosition(across, 8.11, z));
    });
    banners.instanceMatrix.needsUpdate = true;
  });
}
