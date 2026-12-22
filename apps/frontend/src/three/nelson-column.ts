import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';

const centre = -26;
const stone = (color: number, emissive: number) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.72 });

// Build all four recumbent lions in one set of batches. Local +Z runs
// from the tail along the spine to the paws at the front of each plinth.
function landseerLions(group: THREE.Group, granite: THREE.Material, trim: THREE.Material) {
  const lions = new THREE.Group();
  lions.name = 'landseer-lions';
  group.add(lions);
  const { block, addTo } = landmarkDetails();
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x71513e,
    emissive: 0x211614,
    roughness: 0.4,
    metalness: 0.48,
  });
  const mane = new THREE.MeshStandardMaterial({
    color: 0x49372d,
    emissive: 0x1e1512,
    roughness: 0.51,
    metalness: 0.39,
  });
  const patina = stone(0x392d28, 0x130f11);
  const black = stone(0x110e14, 0x050406);
  const highlight = stone(0xa77445, 0x59321b);
  const form = new THREE.SphereGeometry(1, 16, 12);
  for (const front of [1, -1]) {
    for (const side of [-1, 1]) {
      const x = side * (front === 1 ? 2.794 : 3.71);
      const z = front === 1 ? -18.44 : -31.52;
      const yaw = side * (front === 1 ? 0.441 : 2.24);
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw);
      block(granite, x, 0.27, z, 2.97, 0.48, 6.81, yaw);
      block(trim, x, 0.602, z, 2.74, 0.195, 6.59, yaw);
      block(granite, x, 0.768, z, 2.52, 0.17, 6.4, yaw);
      block(patina, x, 0.883, z, 2.21, 0.099, 6.07, yaw);
      function shape(
        mat: THREE.Material,
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        roll = 0,
        turn = 0
      ) {
        block(mat, x + u * cos + v * sin, y + 0.919, z + v * cos - u * sin, w, h, d, yaw + turn, form, roll);
      }
      shape(bronze, 0, 0.699, -0.685, 0.871, 0.736, 1.98);
      shape(bronze, 0, 0.92, 0.67, 0.89, 0.976, 0.862);
      shape(mane, 0, 1.524, 0.978, 1.036, 1.192, 0.904);
      shape(bronze, 0, 1.897, 1.579, 0.665, 0.738, 0.514);
      for (const s of [-1, 1]) {
        // Haunch, folded hind leg, shoulder, foreleg and four rounded toes.
        shape(bronze, s * 0.563, 0.586, -1.731, 0.552, 0.624, 0.88);
        shape(bronze, s * 0.798, 0.224, -1.083, 0.352, 0.231, 0.894);
        shape(bronze, s * 0.582, 0.672, 0.869, 0.411, 0.687, 0.647);
        shape(bronze, s * 0.556, 0.304, 1.657, 0.321, 0.294, 1);
        shape(bronze, s * 0.601, 0.224, 2.544, 0.397, 0.23, 0.345);
        for (let i = 0; i < 4; i++) shape(bronze, s * (0.323 + i * 0.189), 0.154, 2.757, 0.118, 0.166, 0.241);
        // Overlapping locks frame the cheek, leaving the eyes in deep relief.
        for (let j = 0; j < 10; j++) {
          const a = j * 0.313;
          const length = 0.276 + 0.092 * Math.sin(j * 4.4);
          shape(
            mane,
            s * Math.sin(a) * 0.828,
            1.738 + 0.894 * Math.cos(a),
            1.367,
            0.231,
            length + 0.091,
            0.415,
            -s * a
          );
          shape(
            patina,
            s * Math.sin(a) * 0.657,
            1.789 + 0.787 * Math.cos(a),
            1.565,
            0.178,
            length,
            0.226,
            -s * (a + 0.195)
          );
        }
        shape(bronze, s * 0.553, 2.329, 1.692, 0.202, 0.209, 0.126, -s * 0.62);
        shape(mane, s * 0.567, 2.332, 1.791, 0.107, 0.112, 0.062);
        shape(black, s * 0.263, 1.998, 2.054, 0.133, 0.072, 0.069, s * 0.133);
        shape(highlight, s * 0.263, 1.995, 2.118, 0.039, 0.026, 0.018);
        shape(bronze, s * 0.302, 2.121, 2.033, 0.257, 0.106, 0.136, s * 0.282);
        shape(bronze, s * 0.433, 1.805, 1.875, 0.211, 0.23, 0.164);
        shape(bronze, s * 0.207, 1.636, 2.123, 0.243, 0.191, 0.256, s * 0.148);
      }
      shape(bronze, 0, 1.884, 2.068, 0.193, 0.32, 0.207);
      shape(black, 0, 1.733, 2.362, 0.184, 0.109, 0.088);
      shape(patina, 0, 1.465, 2.127, 0.324, 0.077, 0.192);
      shape(bronze, 0, 1.351, 2.056, 0.343, 0.135, 0.234);
      shape(mane, 0, 1.132, 1.849, 0.303, 0.31, 0.259);
      for (let j = 0; j < 10; j++) {
        const a = j * 0.346;
        shape(bronze, side * 1.01 * Math.sin(a), 0.164, -2.132 - 0.7 * Math.cos(a), 0.214, 0.139, 0.146, 0, -side * a);
      }
    }
  }
  addTo(lions);
}

export function nelsonColumn(group: THREE.Group) {
  const { block, cube, round, addTo } = landmarkDetails();
  const granite = stone(0xc0a68c, 0x342737);
  const trim = stone(0xffe2b3, 0x533624);
  const carved = stone(0xe2c39f, 0x493327);
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x544438,
    emissive: 0x251918,
    roughness: 0.42,
    metalness: 0.48,
  });
  const gold = stone(0xf3bc66, 0x8f4b1c);
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const rim = new THREE.TorusGeometry(1, 0.104, 6, 36);
  landseerLions(group, granite, trim);
  for (let i = 0; i < 6; i++)
    block(i % 2 ? granite : carved, 0, 0.144 + i * 0.193, centre, 10.04 - i * 0.827, 0.198, 10.04 - i * 0.827);
  block(granite, 0, 2.873, centre, 5.24, 3.71, 5.24);
  for (const [y, width, h] of [
    [1.24, 5.86, 0.34],
    [1.57, 5.53, 0.193],
    [4.18, 5.42, 0.129],
    [4.49, 5.83, 0.32],
    [4.79, 4.65, 0.28],
  ]) {
    block(trim, 0, y, centre, width, h, width);
  }
  // Raised sails and waves catch the light against the dark relief panel.
  const relief = stone(0x90613b, 0x46291b);
  block(bronze, 0, 2.904, centre + 2.642, 4.09, 2.155, 0.137);
  for (const s of [-1, 1]) {
    block(gold, s * 1.997, 2.904, centre + 2.729, 0.051, 2.089, 0.043);
    block(gold, 0, 2.904 + s * 1.013, centre + 2.729, 4.036, 0.051, 0.043);
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.198;
    const height = i === 0 ? 1 : 0.74;
    block(relief, x, 2.485, centre + 2.719, 0.59, 0.133, 0.113, 0, ball);
    block(gold, x, 2.49 + height * 0.61, centre + 2.746, 0.034, height * 1.29, 0.056);
    for (let j = 0; j < 3; j++)
      block(
        relief,
        x,
        2.768 + j * height * 0.33,
        centre + 2.784,
        0.84 - 0.15 * j,
        0.257 * height,
        0.158,
        0,
        cube,
        -0.055
      );
  }
  for (let i = -6; i <= 6; i++)
    block(relief, i * 0.281, 2.229 + 0.043 * Math.sin(i), centre + 2.761, 0.229, 0.079, 0.081, 0, ball, -0.251);

  // Fluted shaft and the tiers of acanthus leaves around the capital.
  const taper = new THREE.CylinderGeometry(0.799, 1.026, 10.03, 48);
  block(carved, 0, 10.334, centre, 1, 1, 1, 0, taper);
  for (const [y, r, h] of [
    [5.061, 1.57, 0.315],
    [5.304, 1.263, 0.173],
    [5.511, 1.132, 0.246],
    [15.243, 0.973, 0.226],
    [15.466, 1.015, 0.13],
    [16.242, 1.22, 0.202],
    [16.505, 1.385, 0.147],
  ]) {
    block(trim, 0, y, centre, r, h, r, 0, round);
  }
  block(bronze, 0, 15.869, centre, 0.969, 0.81, 0.969, 0, round);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const x = Math.cos(a),
      z = -Math.sin(a);
    block(trim, x * 0.907, 10.333, centre + z * 0.907, 0.036, 9.708, 0.039, a, round, 0.023);
    block(gold, x * 1.024, 15.814, centre + z * 1.024, 0.137, 0.456, 0.147, a, ball, -0.31);
    if (i % 2 === 0) block(trim, x * 1.166, 16.119, centre + z * 1.166, 0.197, 0.197, 0.24, a + Math.PI / 2, rim);
  }
  block(trim, 0, 16.667, centre, 2.893, 0.251, 2.893);
  block(granite, 0, 16.923, centre, 1.63, 0.269, 1.63);
  // The stone memorial silhouette, with a bicorne, long naval coat and sword.
  for (const s of [-1, 1]) {
    block(granite, s * 0.162, 17.601, centre, 0.139, 1.11, 0.146, 0, round, s * 0.109);
    block(granite, s * 0.197, 17.149, centre + 0.051, 0.154, 0.108, 0.247, 0, ball);
    block(carved, s * 0.225, 18.074, centre - 0.163, 0.184, 0.521, 0.19, 0, ball, s * 0.196);
    block(trim, s * 0.277, 18.617, centre, 0.161, 0.096, 0.196, 0, ball);
  }
  block(carved, 0, 18.321, centre, 0.328, 0.515, 0.253, 0, ball);
  block(granite, -0.366, 18.411, centre + 0.151, 0.118, 0.284, 0.133, 0, ball, -0.395);
  block(granite, -0.245, 18.268, centre + 0.289, 0.241, 0.115, 0.107, 0, ball, 0.238);
  block(trim, 0.387, 18.284, centre + 0.039, 0.102, 0.387, 0.112, 0, ball, 0.134);
  block(granite, 0.534, 17.669, centre + 0.082, 0.038, 1.32, 0.049, 0, round, 0.183);
  block(carved, 0, 18.947, centre, 0.211, 0.289, 0.211, 0, ball);
  block(granite, 0, 19.168, centre, 0.418, 0.129, 0.203, 0, ball, 0.089);
  block(granite, 0, 19.263, centre, 0.246, 0.149, 0.197, 0, ball);
  addTo(group);
}
