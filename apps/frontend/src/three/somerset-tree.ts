import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';

function starShape() {
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const r = i % 2 ? 0.431 : 1;
    const x = r * Math.sin(a),
      y = r * Math.cos(a);
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, {
    depth: 0.094,
    bevelSize: 0.043,
    bevelThickness: 0.066,
    bevelSegments: 1,
  });
}

export function winterTree(group: THREE.Group, textures: THREE.Texture[]) {
  const rng = makeRng(2412);
  const { block, addTo, round } = landmarkDetails();
  const spruce = [0x093c43, 0x0a5553, 0x133046, 0x17635d].map((color) => new THREE.MeshStandardMaterial({ color }));
  const frost = new THREE.MeshStandardMaterial({ color: 0xdeebff, emissive: 0x7f85ad });
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const bulb = new THREE.IcosahedronGeometry(1, 0);
  const pine = new THREE.ConeGeometry(1, 1, 16);
  const branch = new THREE.ConeGeometry(1, 1, 7).rotateZ(-Math.PI / 2 - 0.228);
  const star = starShape();
  const pane = new THREE.PlaneGeometry();
  const cord = new THREE.MeshBasicMaterial({ color: 0x212039 });
  const ornaments = [0xd5083e, 0xffaf29, 0xe14b65, 0x2376d3].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.41,
        roughness: 0.19,
        metalness: 0.37,
      })
  );
  const lights = [
    new THREE.Color(4.8, 2.87, 0.78),
    new THREE.Color(2.6, 0.62, 0.085),
    new THREE.Color(2.6, 2.4, 1.96),
  ].map((color) => new THREE.MeshBasicMaterial({ color }));
  const halo = lampHalo();
  textures.push(halo);
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.76,
  });
  const z = -28.422;
  block(cord, 0, 1, z, 0.624, 2, 0.624, 0, round);
  for (let j = 0; j < 16; j++) {
    const y = 1.44 + j * 0.658;
    const radius = 3.783 - j * 0.214;
    block(spruce[j % 4], 0, y + 1.068, z, radius, 2.731, radius, 0, pine);
    const count = Math.ceil(11 * radius);
    for (let i = 0; i < count; i++) {
      const a = ((i + rng() * 0.591) * Math.PI * 2) / count;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const r = radius * (0.826 + 0.147 * rng());
      const w = radius * 0.487 + 0.242;
      const h = y + 0.452 * rng();
      block(spruce[i % 4], r * dx, h, z + r * dz, w, 0.327, w * 0.276, -a, branch);
      if (rng() < 0.43) block(frost, r * dx, h + 0.133, z + r * dz, w * 0.95, 0.218, w * 0.203, -a, branch);
      if (i % 2 === 0) {
        const size = 0.109 + 0.142 * rng();
        block(ornaments[(i / 2 + j) % 4], 1.172 * r * dx, h - 0.239, z + 1.172 * r * dz, size, size, size, 0, ball);
      }
    }
  }
  // Wind a continuous string around the boughs, with small loops between the ties.
  for (let i = 0; i < 618; i++) {
    const u = i / 618;
    const a = u * Math.PI * 22;
    const r = 4.492 - 4.121 * u;
    const x = r * Math.cos(a),
      depth = z + r * Math.sin(a);
    const y = 1.38 + 10.721 * u + 0.152 * Math.sin(a * 8);
    block(lights[i % 3], x, y, depth, 0.082, 0.082, 0.082, 0, bulb);
    if (i % 2 === 0) block(glow, x, y, depth + 0.091, 0.813, 0.812, 1, 0, pane);
  }
  block(lights[0], 0, 12.889, z, 0.823, 0.823, 0.823, 0, star);
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), glow.clone());
  crown.position.set(0, 12.86, z + 0.211);
  crown.name = 'star-glow';
  group.add(crown);

  for (const s of [-1, 1]) {
    for (const x of [5.717, 12.892, 16.011]) {
      const scale = x === 12.892 ? 1.21 : 0.78;
      for (let i = 0; i < 5; i++) {
        const r = (1.391 - i * 0.221) * scale;
        const h = 1.37 + i * 0.83 * scale;
        block(spruce[i % 4], s * x, h, -26.47, r, 2.32 * scale, r, 0, pine);
        for (let k = 0; k < 17; k++) {
          const a = ((k + i * 0.573) * Math.PI * 2) / 17;
          const u = s * x + 0.717 * r * Math.cos(a);
          const v = -26.47 + 0.717 * r * Math.sin(a);
          block(spruce[k % 4], u, h - 0.48 * scale, v, r * 0.824, 0.229, r * 0.245, -a, branch);
          if (k % 3 !== 1) block(frost, u, h - 0.389 * scale, v, r * 0.772, 0.172, r * 0.192, -a, branch);
        }
        for (let k = 0; k < 10; k++) {
          const a = k * 2.399;
          block(
            lights[k % 3],
            s * x + r * 0.83 * Math.cos(a),
            h - 0.353,
            -26.47 + r * 0.83 * Math.sin(a),
            0.061,
            0.061,
            0.061,
            0,
            bulb
          );
        }
      }
    }
    // Festoon cables sweep down towards the rink from each side of the courtyard.
    for (let row = 0; row < 2; row++) {
      const depth = -12.75 - row * 5;
      const height = (u: number) => 9.992 + row * 3.932 - 2.38 * Math.sin(u * Math.PI) + 0.667 * u;
      for (let i = 0; i < 34; i++) {
        const u = i / 34;
        const x = s * (0.582 + u * 21.17);
        const dx = (s * 21.17) / 34,
          dy = height(u + 1 / 34) - height(u);
        const y = height(u);
        block(cord, x + dx / 2, y + dy / 2, depth, Math.hypot(dx, dy), 0.026, 0.027, 0, undefined, Math.atan2(dy, dx));
        block(lights[i % 3], x, y - 0.076, depth, 0.086, 0.108, 0.086, 0, ball);
        block(glow, x, y - 0.078, depth + 0.117, 0.974, 0.974, 1, 0, pane);
        if (i % 6 === 3) {
          const drop = 0.549 + 0.617 * rng();
          block(cord, x, y - drop / 2, depth, 0.019, drop, 0.018);
          block(lights[0], x, y - drop, depth, 0.204, 0.204, 0.204, 0, star);
          block(glow, x, y - drop, depth + 0.239, 1.47, 1.47, 1, 0, pane);
        }
      }
      block(cord, s * 0.291, height(0), depth, 0.583, 0.027, 0.028);
    }
  }
  addTo(group);
  return crown.material;
}
