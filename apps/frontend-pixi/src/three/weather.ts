// Procedural weather (#9). A self-contained rain layer added to the scene — additive, so
// it doesn't touch the procedural intersection geometry. Tier-gated: enabled on the high
// graphics tier, off on low/mobile to protect framerate. Rain falls in a column around the
// camera (anchored at the world origin) and recycles to the top as drops hit the ground.

import * as THREE from 'three';

export type RainStyle = 'none' | 'drops' | 'streaks';

export interface Weather {
  tick: (dt: number, t: number) => void;
  setStyle: (style: RainStyle) => void;
  setEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

const DROP_COUNT = 1400;
const SPREAD = 55; // horizontal half-extent around the origin
const TOP = 42; // spawn height

export function createWeather(scene: THREE.Scene): Weather {
  const positions = new Float32Array(DROP_COUNT * 3);
  const speeds = new Float32Array(DROP_COUNT);
  for (let i = 0; i < DROP_COUNT; i++) {
    positions[i * 3] = (Math.random() * 2 - 1) * SPREAD;
    positions[i * 3 + 1] = Math.random() * TOP;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * SPREAD;
    speeds[i] = 22 + Math.random() * 16;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xaab6c4,
    size: 0.07,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const rain = new THREE.Points(geometry, material);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  // A tighter curtain of backlit rain for the station. Reuse the falling
  // particles, mapping them into the square in one batched line draw.
  const lines = new THREE.BufferGeometry();
  const streaks = new THREE.BufferAttribute(new Float32Array(DROP_COUNT * 6), 3);
  lines.setAttribute('position', streaks);
  const streakMat = new THREE.LineBasicMaterial({
    color: 0xbfdcff,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  const shower = new THREE.LineSegments(lines, streakMat);
  shower.visible = false;
  shower.frustumCulled = false;
  scene.add(shower);
  let enabled = false;
  let style: RainStyle = 'drops';

  function syncVisibility() {
    rain.visible = enabled && style === 'drops';
    shower.visible = enabled && style === 'streaks';
  }

  return {
    tick: (dt) => {
      if (!enabled || style === 'none') return;
      const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < DROP_COUNT; i++) {
        const yi = i * 3 + 1;
        arr[yi] -= speeds[i] * dt;
        if (arr[yi] < 0) {
          arr[yi] = TOP;
          arr[i * 3] = (Math.random() * 2 - 1) * SPREAD;
          arr[i * 3 + 2] = (Math.random() * 2 - 1) * SPREAD;
        }
        if (shower.visible) {
          const x = arr[yi - 1] * 0.32 - 7;
          const y = arr[yi] * 0.42;
          const z = arr[yi + 1] * 0.32 - 7;
          streaks.setXYZ(i * 2, x, y, z);
          streaks.setXYZ(i * 2 + 1, x + 0.018, y + 0.14, z);
        }
      }
      if (shower.visible) streaks.needsUpdate = true;
      attr.needsUpdate = true;
    },
    setStyle: (v) => {
      style = v;
      syncVisibility();
    },
    setEnabled: (v) => {
      enabled = v;
      syncVisibility();
    },
    dispose: () => {
      scene.remove(rain, shower);
      lines.dispose();
      streakMat.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
