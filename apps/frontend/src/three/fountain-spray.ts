import * as THREE from 'three';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { type JetLight, type Jets, waterJets } from './water-jets';

interface SprayOptions extends Partial<JetLight> {
  quality: QualityTier;
  size?: number;
}

const GRAVITY = 9.81;
const DROPS = 32;
const FLOODLIT = new THREE.Color(0.82, 1.06, 1.14);

// Sample each ballistic path at staggered phases so jets read as water even at low frame rates.
export function fountainSpray(
  group: THREE.Group,
  streams: readonly Jets[],
  { quality, size = 0.093, hue = FLOODLIT, sun }: SprayOptions
) {
  if (quality === 'high') {
    const jets = waterJets(streams, { hue, sun });
    group.add(jets);
    return (time: number) => {
      jets.material.uniforms.time.value = time % 60;
    };
  }
  const random = makeRng(311);
  const drops = streams.flatMap(({ count, start, end, y, landing, lift }) => {
    const velocity = Math.sqrt(2 * GRAVITY * lift);
    const flight = (velocity + Math.sqrt(velocity ** 2 + 2 * GRAVITY * (y - landing))) / GRAVITY;
    return Array.from({ length: count * DROPS }, (_, i) => {
      const angle = ((Math.floor(i / DROPS) + random() * 0.08) * Math.PI * 2) / count;
      const phase = (i + random()) / DROPS;
      return { x: Math.sin(angle), z: Math.cos(angle), phase, y, start, spread: end - start, flight, velocity };
    });
  });
  const positions = new THREE.BufferAttribute(new Float32Array(drops.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const spray = new THREE.BufferGeometry().setAttribute('position', positions);
  const jets = new THREE.Points(
    spray,
    new THREE.PointsMaterial({
      color: new THREE.Color(1.5, 2.3, 2.5),
      size,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
    })
  );
  jets.name = 'fountain-spray';
  jets.frustumCulled = false;
  group.add(jets);
  return (time: number) => {
    drops.forEach(({ x, z, phase, y, start, spread, flight, velocity }, i) => {
      const progress = (phase + time / flight) % 1;
      const t = progress * flight;
      const radius = start + spread * progress;
      positions.setXYZ(i, radius * x, y + velocity * t - (GRAVITY / 2) * t * t, radius * z);
    });
    positions.needsUpdate = true;
  };
}
