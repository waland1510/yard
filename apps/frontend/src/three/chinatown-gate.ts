import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';

function plaque() {
  return paintTexture(1024, 384, (ctx) => {
    ctx.fillStyle = '#051b41';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#ffbf47';
    for (const inset of [8, 22]) {
      ctx.lineWidth = inset === 8 ? 8 : 3;
      ctx.strokeRect(inset, inset, 1024 - inset * 2, 384 - inset * 2);
    }
    ctx.fillStyle = '#ffe996';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff842b';
    ctx.shadowBlur = 14;
    ctx.font = 'bold 176px "Songti TC","Noto Serif CJK TC",serif';
    Array.from('倫敦華埠').forEach((c, i) => ctx.fillText(c, 203 + i * 206, 136));
    ctx.font = 'bold 88px Georgia,serif';
    ctx.fillText('C H I N A T O W N', 512, 295, 821);
  });
}

export function chinatownGate(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, addTo, round, cube } = landmarkDetails();
  const z = -16.9;
  const paint = (color: number, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.43 });
  const red = paint(0xe11025, 0x7e0512);
  const blue = paint(0x173263, 0x061238);
  const teal = paint(0x08aaa0, 0x023b38);
  const gold = paint(0xffcc42, 0xbb5307);
  const ivory = paint(0xffefbf, 0x7a4736);
  const tiles = paint(0x168277, 0x022f37);
  tiles.side = THREE.DoubleSide;
  const jewel = new THREE.OctahedronGeometry(1);
  const disc = new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2);
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const map = plaque();
  map.name = 'chinatown-plaque';
  textures.push(map);
  block(
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.67, 1.36, 1.12) }),
    0,
    5.439,
    z + 0.69,
    4.936,
    1.849,
    0.168
  );

  function roof(x: number, y: number, width: number, h: number) {
    // Flared hips sweep up at the corners. Each glazed roll runs down the slope.
    const rolls = Math.round(width / 0.205);
    const resolution = rolls * 4;
    const grid = new THREE.PlaneGeometry(1, 1, resolution, 16);
    const positions = grid.getAttribute('position');
    for (let row = 0; row <= 16; row++) {
      const v = (row - 8) / 8;
      for (let col = 0; col <= resolution; col++) {
        const u = (col * 2) / resolution - 1;
        const hip = Math.abs(v);
        const tile = 0.048 * Math.cos(col * Math.PI * 0.5);
        positions.setXYZ(
          row * (resolution + 1) + col,
          u * width * 0.5 * (0.778 + 0.222 * hip),
          h * ((1 - hip) ** 1.64 + 0.503 * u ** 6 * hip) + tile,
          v * 1.537
        );
      }
    }
    grid.computeVertexNormals();
    const cap = new THREE.Mesh(grid, tiles);
    cap.position.set(x, y, z);
    group.add(cap);
    block(gold, x, y + h + 0.076, z, width * 0.806, 0.161, 0.215);
    block(red, x, y + h - 0.063, z, width * 0.796, 0.135, 0.198);
    for (const side of [-1, 1]) {
      const edge = x + width * side * 0.391;
      block(gold, edge, y + h + 0.228, z, 0.119, 0.212, 0.122, 0, jewel, side * -0.415);
      block(gold, edge + side * 0.168, y + h + 0.249, z, 0.113, 0.095, 0.109, 0, sphere);
      block(gold, x + side * width * 0.497, y + h * 0.524, z + 1.535, 0.092, 0.294, 0.093, 0, jewel, side * -0.53);
    }
    for (let i = 0; i <= rolls; i++) {
      const u = (i * 2) / rolls - 1;
      const px = x + u * width * 0.5;
      const py = y + h * 0.503 * u ** 6;
      block(gold, px, py, z + 1.541, 0.081, 0.081, 0.108, 0, disc);
      block(blue, px, py - 0.09, z + 1.374, width / rolls + 0.043, 0.215, 0.347);
      block(
        gold,
        px,
        py - 0.186,
        z + 1.551,
        width / rolls + 0.04,
        0.062,
        0.071,
        0,
        cube,
        Math.atan((6.036 * h * u ** 5) / width)
      );
    }
  }
  function lintel(x: number, y: number, w: number) {
    block(blue, x, y, z, w, 0.732, 0.95);
    for (const s of [-1, 1]) block(gold, x, y + s * 0.326, z + 0.38, w + 0.123, 0.071, 0.26);
    const count = Math.floor(w / 0.583);
    for (let i = 0; i < count; i++) {
      const dx = x + ((i + 0.5) / count - 0.5) * w;
      block(teal, dx, y, z + 0.491, 0.361, 0.361, 0.056, 0, cube, Math.PI / 4);
      block(gold, dx, y, z + 0.548, 0.223, 0.223, 0.078, 0, cube, Math.PI / 4);
      block(red, dx, y, z + 0.593, 0.084, 0.084, 0.059, 0, disc);
    }
  }
  roof(0, 7.045, 9.26, 1.65);
  lintel(0, 6.681, 7.79);
  lintel(0, 4.245, 7.19);
  for (const s of [-1, 1]) {
    roof(s * 5.39, 5.338, 4.773, 1.061);
    lintel(s * 5.39, 4.96, 4.116);
    lintel(s * 5.39, 3.617, 3.721);
    block(teal, s * 5.39, 4.271, z, 3.83, 0.631, 0.842);
    for (let i = -5; i <= 5; i++) block(gold, s * 5.39 + i * 0.264, 4.273, z + 0.453, 0.123, 0.226, 0.083, 0, jewel);
    for (const central of [true, false]) {
      const x = s * (central ? 3.41 : 7.18);
      const height = central ? 6.83 : 5.02;
      const r = central ? 0.364 : 0.289;
      block(red, x, height * 0.5, z, r, height, r, 0, round);
      block(ivory, x, 0.574, z, r * 2.71, 1.048, r * 2.71);
      for (const y of [0.175, 1.097, 1.336, 3.217, height - 0.368, height]) {
        block(gold, x, y, z, r * 1.25, 0.116, r * 1.25, 0, round);
        block(blue, x, y - 0.101, z, r * 1.16, 0.098, r * 1.16, 0, round);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          block(
            i % 2 ? teal : red,
            x + side * 0.26,
            height - 0.59 + i * 0.178,
            z + 0.627,
            0.63 + i * 0.18,
            0.181,
            0.581
          );
          block(gold, x + side * (0.531 + i * 0.095), height - 0.59 + i * 0.178, z + 0.949, 0.109, 0.13, 0.065);
        }
      }
      for (let i = 0; i < 9; i++) block(gold, x, 1.66 + i * 0.16, z + r, 0.116, 0.129, 0.047, 0, jewel);
    }
    block(teal, s * 2.806, 5.449, z, 0.854, 1.911, 0.86);
    for (let i = 0; i < 4; i++) {
      block(gold, s * 2.808, 4.938 + 0.346 * i, z + 0.467, 0.254, 0.25, 0.048, 0, cube, Math.PI / 4);
      block(red, s * 2.808, 4.938 + 0.346 * i, z + 0.506, 0.145, 0.139, 0.052, 0, cube, Math.PI / 4);
    }
    const light = new THREE.PointLight(0xff8134, 19, 6.2);
    light.position.set(s * 3.307, 2.231, z + 1.291);
    group.add(light);
  }
  addTo(group);
}
