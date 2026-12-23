import type * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { addPane, cachedTexture, glassMat } from './vehicle-kit';

// One strip per vehicle type. Wider end panes take the two centre seats together.
function cabin(bus: boolean) {
  return paintTexture(512, 128, (ctx) => {
    const glass = ctx.createLinearGradient(0, 0, 0, 128);
    glass.addColorStop(0, '#171b2c');
    glass.addColorStop(0.15, bus ? '#ffe2a2' : '#9ab7ce');
    glass.addColorStop(0.33, bus ? '#bf8050' : '#57718a');
    glass.addColorStop(0.77, '#2d354b');
    glass.addColorStop(1, '#131725');
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 4; i++) {
      const x = 128 * i;
      if (bus) {
        ctx.fillStyle = '#fff2c7';
        ctx.fillRect(x + 12, 11, 104, 6);
        ctx.fillStyle = '#57403a';
        ctx.fillRect(x + 6, 0, 5, 128);
      }
      // Seated silhouettes break up the reflection without adding meshes or lights.
      ctx.fillStyle = '#151927';
      if (bus && i !== 0) {
        const head = x + [0, 44, 81, 58][i];
        const y = i === 2 ? 57 : 67;
        ctx.beginPath();
        ctx.ellipse(head, y, 18, 22, 0, 0, 2 * Math.PI);
        ctx.moveTo(head + 39, y + 59);
        ctx.ellipse(head, y + 59, 39, 43, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.roundRect(x + 26, bus ? 98 : 72, 76, 74, 14);
      ctx.fill();
      ctx.fillStyle = 'rgba(176,219,255,0.17)';
      ctx.beginPath();
      ctx.moveTo(x + 75, 0);
      ctx.lineTo(x + 111, 0);
      ctx.lineTo(x + 41, 128);
      ctx.lineTo(x + 5, 128);
      ctx.fill();
      ctx.strokeStyle = '#111625';
      ctx.lineWidth = 5;
      ctx.strokeRect(x, 0, 128, 128);
    }
  });
}

/** Keep the sky reflection translucent enough to see the cabin even under the daytime HDR sky. */
export function londonWindows(group: THREE.Group, kind: 'taxi' | 'bus') {
  const bus = kind === 'bus';
  const glass = glassMat(bus ? 0.27 : 0.32);
  glass.roughness = 0.23;
  glass.emissive.set(0xffffff);
  glass.emissiveMap = cachedTexture(`cabin-${kind}`, () => cabin(bus));
  glass.emissiveIntensity = bus ? 1.2 : 0.65;
  let pane = 0;
  return (width: number, height: number, position: THREE.Vector3, yaw: number, tilt = 0) => {
    const { geometry } = addPane(group, width, height, position, yaw, glass, tilt);
    const wide = width > 1.2;
    const first = wide ? 1 : pane++ % 4;
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, (first + uv.getX(i) * (wide ? 2 : 1)) / 4);
  };
}
