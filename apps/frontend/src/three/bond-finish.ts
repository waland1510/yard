import * as THREE from 'three';
import { lampHalo } from './station-textures';

export function bondFinish(textures: THREE.Texture[]) {
  function art(map: THREE.Texture, brightness = 1) {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(brightness, brightness, brightness) });
  }
  const finish = (color: number, emissive = 0, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, emissive, metalness, roughness: 0.38 });
  const halo = art(lampHalo());
  halo.transparent = true;
  halo.blending = THREE.AdditiveBlending;
  halo.depthWrite = false;
  return {
    art,
    finish,
    halo,
    plane: new THREE.PlaneGeometry(),
    ball: new THREE.SphereGeometry(1, 12, 8),
    jewel: new THREE.OctahedronGeometry(1),
    petal: new THREE.IcosahedronGeometry(1),
    jet: finish(0x151723, 0x09060e),
    brass: finish(0xf3ac45, 0x85400d, 0.54),
    ruby: finish(0xbf1439, 0x5f0414),
    pearl: finish(0xffebc3, 0x9b603c),
    leafy: finish(0x17332a, 0x06160e),
    warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.29, 0.36) }),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.25, 2.73, 1.08) }),
    cool: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.05, 3.1) }),
  };
}

export type BondFinish = ReturnType<typeof bondFinish>;
