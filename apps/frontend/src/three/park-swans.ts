import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { WATER_LEVEL } from './serpentine';

export function parkSwans(group: THREE.Group) {
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xfff8e9, emissive: 0x615659 });
  const down = new THREE.MeshStandardMaterial({ color: 0xbfb3a0, emissive: 0x453b33 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x130f1c });
  const orange = new THREE.MeshBasicMaterial({ color: 0xff651f });
  const egg = new THREE.SphereGeometry(1, 18, 12);
  const neck = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.34, 0.112, 0),
      new THREE.Vector3(0.51, 0.36, 0),
      new THREE.Vector3(0.425, 0.754, 0),
      new THREE.Vector3(0.53, 0.962, 0),
      new THREE.Vector3(0.679, 0.943, 0),
    ]),
    22,
    0.077,
    10,
    false
  );
  const birds = Array.from({ length: 4 }, (_, i) => {
    const adult = i === 0;
    const bird = new THREE.Group();
    bird.name = adult ? 'swan' : 'cygnet';
    const feathers = adult ? porcelain : down;
    const { block, addTo } = landmarkDetails();
    block(feathers, 0, 0.127, 0, 0.648, 0.298, 0.312, 0, egg);
    block(feathers, -0.536, 0.235, 0, 0.342, 0.125, 0.192, 0, egg, -0.39);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        block(
          feathers,
          -0.154 - j * 0.042,
          0.226 + 0.039 * j,
          s * 0.204,
          0.49 - j * 0.038,
          0.128,
          0.135,
          0,
          egg,
          -0.17 - j * 0.09
        );
      }
    }
    if (adult) bird.add(new THREE.Mesh(neck, porcelain));
    const face = adult ? 0.659 : 0.476;
    const y = adult ? 0.958 : 0.423;
    block(feathers, face, y, 0, 0.168, 0.132, 0.128, 0, egg, -0.26);
    block(dark, face + 0.109, y - 0.019, 0, 0.077, 0.085, 0.099, 0, egg);
    block(adult ? orange : dark, face + 0.202, y - 0.086, 0, 0.13, 0.046, 0.073, 0, egg, -0.449);
    for (const s of [-1, 1]) block(dark, face + 0.059, y + 0.013, s * 0.117, 0.028, 0.03, 0.022, 0, egg);
    addTo(bird);
    if (!adult) bird.scale.setScalar(0.476);
    group.add(bird);
    return bird;
  });
  // Each cygnet follows the same bend a little later. Derive yaw from the
  // tangent so the flock turns around without snapping at the ends of the lake.
  return {
    birds,
    glide(t: number) {
      const portrait = window.innerWidth / window.innerHeight < 0.64;
      const radius = portrait ? 2.52 : 3.26;
      const spacing = portrait ? 0.287 : 0.244;
      birds.forEach((bird, i) => {
        const phase = t * 0.113 + 0.159 - (i === 0 ? 0 : 0.154 + spacing * i);
        const lane = i % 2 === 0 ? 0 : 0.354;
        bird.position.set(
          radius * Math.sin(phase),
          WATER_LEVEL + 0.011 * Math.sin(2.84 * t + i),
          -11.86 + (2.93 + lane) * Math.cos(phase)
        );
        bird.rotation.set(
          0.038 * Math.sin(2 * t + i),
          Math.atan2((2.93 + lane) * Math.sin(phase), radius * Math.cos(phase)),
          0.019 * Math.cos(t * 2.84 + i),
          'YXZ'
        );
      });
    },
  };
}
