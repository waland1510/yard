import * as THREE from 'three';
import { FRONT } from './battersea-lights';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';

export function embankment(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, round, addTo } = landmarkDetails();
  const rng = makeRng(1192);
  const basic = (color: number) => new THREE.MeshBasicMaterial({ color });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.61, 1.44, 0.378) });
  const warm = basic(0xf49649);
  const ice = basic(0x92ceff);
  const steel = basic(0x0b0f23);
  const beams = basic(0x343144);
  const flats = [0x1c203c, 0x373050, 0x25213b, 0x1d2744].map(basic);
  const lamp = lampHalo();
  textures.push(lamp);
  const halo = new THREE.MeshBasicMaterial({
    map: lamp,
    depthWrite: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
  });
  const pane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const moon = new THREE.CircleGeometry(1, 64);
  const star = new THREE.CircleGeometry(1, 5);
  block(basic(0xffeed1), -53, 31, -89, 3.59, 3.59, 1, 0, moon);
  block(halo, -53, 31, -88.9, 27, 27, 1, 0, pane);
  for (let i = 0; i < 290; i++) {
    const r = 0.023 + rng() * 0.076;
    block(ice, rng() * 212 - 106, 18 + rng() * 63, -91, r, r, 1, 0, star);
  }

  for (const s of [-1, 1]) {
    for (let x = 23; x < 99; ) {
      const w = 3.44 + rng() * 5.31;
      const h = 5 + rng() * 15;
      const depth = 53 + rng() * 17;
      const u = s * (x + w * 0.5);
      const mat = flats[Math.floor(rng() * flats.length)];
      block(mat, u, h * 0.5, -depth, w, h, 6);
      block(mat, u, h + 0.57, -depth, w * 0.63, 1.18, 4);
      for (let y = 1.42; y < h - 0.46; y += 1.035) {
        for (let dx = 0.53; dx < w - 0.34; dx += 0.821) {
          if (rng() < 0.47) continue;
          block(rng() < 0.41 ? ice : rng() < 0.66 ? warm : gold, s * (x + dx), y, 3.04 - depth, 0.471, 0.518, 0.061);
        }
      }
      x += w + 0.229;
    }
    // Two dockside cranes, with lattice jibs and hanging cables.
    const x = s * 25.81;
    const z = -36.71;
    for (const side of [-1, 1]) {
      block(steel, x + side * 0.929, 4.17, z, 0.47, 6.51, 0.69, 0, undefined, side * 0.217);
    }
    block(steel, x, 7.66, z, 3.74, 1.621, 1.86);
    block(warm, x - s * 0.54, 7.815, z + 1, 1.48, 0.597, 0.062);
    block(steel, x, 9.77, z, 0.267, 3.33, 0.437);
    const angle = s * 0.37;
    for (const y of [7.93, 8.659]) block(steel, x + s * 3.13, y + 1.213, z, 13.61, 0.164, 0.479, 0, undefined, angle);
    for (let j = -3; j <= 10; j++) {
      block(
        steel,
        x + s * j * 0.89,
        8.33 + j * 0.346,
        z,
        0.12,
        1.029,
        0.14,
        0,
        undefined,
        angle + (j % 2 ? 0.929 : -0.929)
      );
    }
    block(steel, x + s * 9.238, 8.79, z, 0.053, 6.29, 0.06);
    block(steel, x + s * 9.238, 5.62, z, 0.31, 0.594, 0.327);
    block(gold, x + s * 9.238, 12.12, z, 0.102, 0.102, 0.102, 0, sphere);
  }

  block(steel, 0, 0.584, -FRONT - 1, 166, 1.12, 6);
  block(beams, 0, 1.09, -FRONT + 2, 166, 0.18, 0.34);
  for (let i = -20; i <= 20; i++) {
    const x = i * 4;
    block(steel, x, 1.902, -40, 0.095, 2, 0.109);
    block(gold, x, 2.91, -40, 0.136, 0.281, 0.148, 0, round);
    block(halo, x, 2.91, -39.78, 2.72, 2.72, 1, 0, pane);
    block(warm, x, 0.614, -40.89, 3.862, 0.061, 0.089);
  }

  // Foreground railings leave the two taxi lanes open behind the camera.
  block(beams, 0, 0.092, -6.293, 160, 0.236, 1.626);
  for (let i = -42; i <= 42; i++) {
    const x = i * 1.68;
    block(steel, x, 0.821, -7, 0.078, 1.283, 0.078, 0, round);
    block(warm, x, 1.486, -7, 0.08, 0.048, 0.08, 0, round);
    block(steel, x, 1.542, -7, 0.099, 0.121, 0.099, 0, sphere);
    for (let j = 1; j < 7; j++) block(steel, x + j * 0.28, 0.836, -7, 0.027, 1.066, 0.027);
  }
  for (const y of [0.35, 1.314, 1.416]) block(steel, 0, y, -7, 148, 0.067, 0.079);
  for (const s of [-1, 1]) {
    const x = s * 7.256;
    block(steel, x, 2.47, -7.24, 0.101, 4.64, 0.101, 0, round);
    block(steel, x, 0.935, -7.24, 0.193, 1.533, 0.193, 0, round);
    for (const y of [1.69, 4.33, 4.52, 5.51]) block(warm, x, y, -7.24, 0.163, 0.064, 0.163, 0, round);
    block(gold, x, 4.995, -7.24, 0.312, 0.911, 0.312, 0, round);
    for (const dx of [-0.306, -0.11, 0.11, 0.306]) block(steel, x + dx, 5, -6.995, 0.031, 0.981, 0.044);
    block(steel, x, 5.674, -7.24, 0.433, 0.313, 0.433, 0, new THREE.ConeGeometry(1, 1, 8));
    block(steel, x, 5.89, -7.24, 0.083, 0.134, 0.083, 0, sphere);
    block(halo, x, 5, -6.88, 4.875, 4.875, 1, 0, pane);
  }
  addTo(group);
}

export function riverBus() {
  const boat = new THREE.Group();
  boat.name = 'battersea-river-bus';
  const { block, addTo } = landmarkDetails();
  const white = new THREE.MeshBasicMaterial({ color: 0xc5d2ed });
  const navy = new THREE.MeshBasicMaterial({ color: 0x0c1837 });
  const red = new THREE.MeshBasicMaterial({ color: 0xed224e });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.83, 0.887, 0.322) });
  const blue = new THREE.MeshBasicMaterial({ color: 0x2593ff });
  const window = new THREE.MeshBasicMaterial({ color: 0x496087 });
  // Twin hulls with rising bows, glazed saloon and an elevated wheelhouse.
  for (const side of [-1, 1]) {
    const profile = new THREE.Shape();
    profile.moveTo(-4.76, -0.23);
    profile.lineTo(3.756, -0.23);
    profile.lineTo(5.23, 0.64);
    profile.lineTo(-4.76, 0.64);
    const hull = new THREE.ExtrudeGeometry(profile, { depth: 0.394, bevelEnabled: false });
    block(navy, 0, 0, side * 0.782 - 0.197, 1, 1, 1, 0, hull);
    block(blue, 0.024, 0.443, side * 0.992, 9.243, 0.092, 0.061);
    block(red, -3.5, 0.454, side, 1.712, 0.294, 0.077);
    for (let j = 0; j < 14; j++) {
      block(j % 4 === 1 ? window : amber, -3.957 + j * 0.507, 1.117, side * 0.891, 0.429, 0.49, 0.055);
    }
    block(red, -4.073, 1.857, side * 0.631, 0.294, 0.67, 0.291, 0, undefined, 0.347);
    block(navy, -4.172, 2.144, side * 0.631, 0.303, 0.123, 0.302, 0, undefined, 0.347);
    for (let i = 0; i < 5; i++) {
      block(white, 2.99 + 0.411 * i, 1.017, side * 0.821, 0.024, 0.398, 0.024);
    }
    block(white, 3.835, 1.221, side * 0.821, 1.723, 0.037, 0.037);
  }
  block(white, -0.321, 0.728, 0, 8.898, 0.192, 2.122);
  block(navy, -0.668, 1.093, 0, 7.516, 0.74, 1.773);
  block(white, -0.67, 1.542, 0, 7.88, 0.178, 1.965);
  block(navy, 2.444, 1.87, 0, 1.711, 0.566, 1.341);
  block(window, 2.491, 1.905, 0.695, 1.439, 0.34, 0.059);
  block(white, 2.44, 2.203, 0, 2.034, 0.107, 1.546);
  block(navy, 2.48, 1.905, 0.737, 0.061, 0.391, 0.031);
  block(white, 1.992, 2.533, 0, 0.06, 0.678, 0.048);
  block(amber, 1.992, 2.91, 0, 0.133, 0.112, 0.124);
  block(amber, 4.636, 0.72, 0, 0.248, 0.136, 0.186);
  addTo(boat);
  return boat;
}
