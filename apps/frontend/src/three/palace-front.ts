import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';

function unionFlag() {
  return paintTexture(768, 384, (ctx) => {
    ctx.fillStyle = '#101e5a';
    ctx.fillRect(0, 0, 768, 384);
    function stripe(x: number, y: number, u: number, v: number, width: number, color: string) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      const x = 384 + 384 * s;
      stripe(x, 0, 768 - x, 384, 80, 'white');
    }
    for (const s of [-1, 1]) {
      for (const y of [0, 384]) {
        stripe(384 + 384 * s, y - 14 * s, 384, 192 - 14 * s, 26, '#c61533');
      }
    }
    for (const width of [126, 75]) {
      const c = width === 126 ? 'white' : '#cf1034';
      stripe(384, 0, 384, 384, width, c);
      stripe(0, 192, 768, 192, width, c);
    }
  });
}

export function palaceFront(group: THREE.Group, textures: THREE.Texture[]) {
  const rng = makeRng(102);
  const { block, round, addTo } = landmarkDetails();
  const paint = (color: number, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.68 });
  const stone = paint(0xf4d6aa, 0x543126);
  const marble = paint(0xffeccc, 0x82532b);
  const shadow = paint(0x94735c, 0x341f24);
  const slate = paint(0x34364b, 0x120f1d);
  const wood = paint(0x352322, 0x25141a);
  const gilt = paint(0xffce58, 0xb26817);
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.57, 1.21, 0.39) });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.31, 0.424, 0.089) });
  const plane = new THREE.PlaneGeometry();
  const arch = new THREE.TorusGeometry(1, 0.087, 6, 26, Math.PI);
  const sphere = new THREE.SphereGeometry(1, 12, 9);
  const tapered = new THREE.CylinderGeometry(0.84, 1, 1, 18);
  const pediment = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);
  const wash = paintTexture(128, 384, (ctx) => {
    const light = ctx.createRadialGradient(64, 368, 2, 64, 370, 336);
    light.addColorStop(0, 'rgba(255,193,86,.95)');
    light.addColorStop(0.39, 'rgba(255,132,27,.46)');
    light.addColorStop(1, 'rgba(255,94,8,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 128, 384);
    ctx.globalCompositeOperation = 'destination-in';
    const edge = ctx.createLinearGradient(0, 0, 128, 0);
    edge.addColorStop(0, 'transparent');
    edge.addColorStop(0.5, 'white');
    edge.addColorStop(1, 'transparent');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 128, 384);
  });
  textures.push(wash);
  const flood = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.83, 1.28, 0.65),
    map: wash,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  function balustrade(x: number, y: number, z: number, w: number, n: number) {
    for (const h of [y, y + 0.971]) block(marble, x, h, z, w, 0.192, 0.498);
    for (let j = 0; j <= n; j++) {
      const u = x + w * (j / n - 0.5);
      if (j % 6 === 0 || j === n) block(stone, u, y + 0.501, z, 0.48, 1.124, 0.472);
      else {
        block(stone, u, y + 0.481, z, 0.119, 0.928, 0.119, 0, round);
        block(marble, u, y + 0.376, z, 0.186, 0.276, 0.186, 0, sphere);
      }
    }
  }
  function windowBay(x: number, y: number, z: number, w: number, h: number, door = false) {
    block(shadow, x, y, z, w + 0.522, h + 0.476, 0.391);
    block(wood, x, y, z + 0.204, w + 0.234, h + 0.207, 0.146);
    const pane = door ? wood : x === 0 || rng() > 0.31 ? warm : rng() > 0.45 ? amber : slate;
    block(pane, x, y, z + 0.302, w, h, 0.091);
    for (const s of [-1, 1]) {
      block(stone, x + s * (w * 0.5 + 0.214), y, z + 0.219, 0.193, h + 0.24, 0.227);
      block(wood, x, y + s * h * 0.227, z + 0.369, w, 0.066, 0.094);
      if (door) block(gilt, x + s * 0.22, y, z + 0.541, 0.071, 0.543, 0.059);
    }
    block(wood, x, y, z + 0.36, 0.098, h, 0.112);
    for (const s of [-1, 1]) block(marble, x, y + s * (h / 2 + 0.19), z + 0.26, w + 0.824, 0.221, 0.628);
  }

  // A recessed run of sash windows between each projecting pavilion and the balcony.
  for (const s of [-1, 1]) {
    const x = s * 22.105;
    block(stone, x, 7.931, -50.15, 26.94, 15.94, 10.62);
    block(slate, x, 15.96, -50.61, 26.94, 1.63, 8.63);
    for (const y of [0.64, 5.46, 10.76, 14.871, 15.488]) {
      block(y === 14.871 ? shadow : marble, x, y, -44.682, 27.13, 0.347, 0.791);
    }
    for (let i = 0; i < 7; i++) {
      const u = s * (10.73 + i * 3.826);
      for (const [y, h] of [
        [2.76, 3.021],
        [8.002, 3.556],
        [12.82, 2.49],
      ])
        windowBay(u, y, -44.796, 1.84, h);
      const pillar = u + s * 1.884;
      block(stone, pillar, 10.151, -44.566, 0.594, 9.112, 0.683);
      block(marble, pillar, 14.394, -44.271, 0.989, 0.43, 0.903);
      block(flood, pillar, 9.772, -43.91, 2.659, 8.293, 1, 0, plane);
      if (i % 2) {
        block(shadow, u, 17.048, -49.05, 1.83, 2.622, 1.674);
        block(stone, u, 18.341, -49.05, 2.039, 0.312, 1.841);
        for (const dx of [-0.54, 0, 0.54]) block(wood, u + dx, 18.733, -49.05, 0.18, 0.613, 0.18, 0, round);
      }
    }
    balustrade(x, 15.806, -44.511, 26.87, 42);
  }
  for (const pavilion of [-1, 0, 1]) {
    const x = pavilion * 42.018;
    const central = pavilion === 0;
    const z = central ? -40.515 : -41.34;
    const pitch = central ? 5.047 : 3.739;
    const width = pitch * 3 + 2.418;
    block(stone, x, 8.412, z - 5, width, 16.822, 10);
    block(slate, x, 16.659, z - 6.35, width - 0.54, 2.16, 8.26);
    for (let i = -1; i <= 1; i++) {
      const u = x + i * pitch;
      block(wood, u, 2.17, z + 0.097, 2.579, 4.33, 0.28);
      block(amber, u, 3.675, z + 0.196, 1.286, 1.291, 0.189, 0, sphere);
      block(stone, u, 3.675, z + 0.297, 1.418, 1.418, 1.58, 0, arch);
      windowBay(u, 1.841, z + 0.16, 2.39, 3.469, true);
      windowBay(u, 8.422, z, 2.21, 4.176);
      windowBay(u, 13.078, z, 1.944, 2.769);
    }
    for (let i = 0; i < 4; i++) {
      const u = x + (i - 1.5) * pitch;
      block(stone, u, 2.781, z + 0.64, 1.683, 5.57, 1.581);
      for (let j = 0; j < 7; j++) block(shadow, u, 0.56 + 0.713 * j, z + 1.45, 1.681, 0.037, 0.059);
      if (central) block(marble, u, 10.52, z + 1.109, 0.718, 9.393, 0.718, 0, tapered);
      else block(stone, u, 10.52, z + 0.563, 1.289, 9.391, 1.652);
      for (const y of [6.141, 14.82]) {
        block(marble, u, y, z + 1.102, 0.863, 0.47, 0.854, 0, round);
        block(stone, u, y + 0.29, z + 1.102, 1.923, 0.243, 1.823);
      }
      block(flood, u, 10.225, z + 1.982, 3.421, 8.695, 1, 0, plane);
    }
    for (const y of [5.371, 5.79, 15.364, 16.449]) {
      block(marble, x, y, z + 0.89, width + 0.57, 0.374, 2.556);
    }
    block(stone, x, 15.933, z + 0.731, width, 0.832, 2.12);
    for (let j = -13; j <= 13; j++) block(shadow, x + j * (width / 27), 16.172, z + 1.809, 0.19, 0.137, 0.16);
    balustrade(x, 16.709, z + 0.436, width, 30);
    if (central) {
      // The royal balcony projects in front of the four giant columns.
      block(stone, 0, 5.728, z + 2.11, 16.904, 0.453, 3.746);
      balustrade(0, 6.048, z + 3.863, 16.761, 38);
      for (const s of [-1, 1]) block(marble, s * 8.31, 6.389, z + 2.643, 0.363, 1.183, 2.74);
      block(marble, 0, 17.678, z + 0.952, 10.713, 2.63, 2.46, 0, pediment);
      block(shadow, 0, 17.766, z + 1.39, 8.837, 1.97, 1.72, 0, pediment);
      block(gilt, 0, 17.923, z + 2.336, 0.932, 0.929, 0.201, 0, sphere);
      for (let j = 1; j <= 6; j++)
        for (const s of [-1, 1])
          block(
            stone,
            s * (0.642 + j * 0.491),
            17.657 - j * 0.063,
            z + 2.316,
            0.302,
            0.674 - j * 0.061,
            0.201,
            0,
            sphere,
            -s * 0.914
          );
    }
  }
  for (let i = 0; i < 6; i++) block(stone, 0, 0.121 + i * 0.161, -38.449 - i * 0.411, 19.11, 0.179, 4.876);
  block(gilt, 0, 22.119, -42, 0.061, 6.762, 0.061, 0, round);
  block(gilt, 0, 25.59, -42, 0.146, 0.179, 0.146, 0, sphere);
  addTo(group);
}

export function palaceFlag(group: THREE.Group, textures: THREE.Texture[], lit: boolean) {
  const flag = unionFlag();
  textures.push(flag);
  const cloth = new THREE.PlaneGeometry(5.359, 2.685, 32, 10);
  const positions = cloth.getAttribute('position');
  if (positions instanceof THREE.BufferAttribute) positions.setUsage(THREE.DynamicDrawUsage);
  const material = lit
    ? new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide, roughness: 0.85 })
    : new THREE.MeshBasicMaterial({ map: flag, side: THREE.DoubleSide });
  material.userData.surface = 'none';
  const banner = new THREE.Mesh(cloth, material);
  banner.name = 'palace-flag';
  banner.position.set(0, 25.226, -42);
  group.add(banner);
  return (t: number) => {
    const uv = cloth.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const a = 9 * u - 4.59 * t + 0.7 * v;
      positions.setXYZ(
        i,
        5.359 * u - 0.219 * u * Math.sin(a),
        2.685 * (v - 1) - 0.429 * u * u + 0.236 * u * Math.sin(a * 0.71),
        u * (0.774 * Math.sin(a) + 0.231 * Math.sin(14 * u - 7 * t))
      );
    }
    positions.needsUpdate = true;
    if (lit) cloth.computeVertexNormals();
  };
}
