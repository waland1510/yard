import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { Ctx } from '../street-atlas';
import type { Stage } from '../world-set';

/** The four long banners of the hall, painted on a sheet of 512 by 1152. */
export function hangBanners({ group, fine, keep, onTick }: Stage, paint: (ctx: Ctx) => void, glow: number) {
  const map = keep(paintTexture(512, 1152, paint));
  const silk = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: glow,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  silk.userData.surface = 'none';
  const cloth = new THREE.PlaneGeometry(2.52, 5.78, 16, 4);
  const { position } = cloth.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, 0.05 * Math.sin(position.getX(i) * 5.2 + 0.8));
  cloth.translate(0, -2.89, 0);
  cloth.computeVertexNormals();
  const x = fine ? 9.6 : 10.314;
  const spots = [-1, 1].flatMap((side) => [10, 25.73].map((depth) => [side * x, -depth] as const));
  const banners = new THREE.InstancedMesh(cloth, silk, spots.length);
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
