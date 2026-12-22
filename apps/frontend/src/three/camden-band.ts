import * as THREE from 'three';
import { BEAT } from '../core/camden-set';
import { landmarkDetails } from './landmark-details';

export function streetBand(parent: THREE.Group) {
  const band = new THREE.Group();
  band.position.set(0, 0.085, -8.25);
  parent.add(band);
  const { block, round, cube, addTo } = landmarkDetails();
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const disc = new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2);
  const steel = new THREE.MeshStandardMaterial({
    color: 0xb2d6ff,
    metalness: 0.56,
    roughness: 0.24,
    emissive: 0x253459,
  });
  const paint = (color: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.23, roughness: 0.56 });
  const leather = paint(0x171326);
  const denim = paint(0x25335a);
  const boot = paint(0x0c0914);
  const red = paint(0xca153f);
  const gold = paint(0xeaa139);
  const ivory = paint(0xffebc2);
  const pink = paint(0xff188e);
  const teal = paint(0x09e4d1);
  const tan = paint(0xb26742);
  const peach = paint(0xf9b38e);
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.7, 0.28, 0.055) });
  const rim = new THREE.TorusGeometry(0.412, 0.021, 8, 36);
  const spike = new THREE.ConeGeometry(1, 1, 8);
  // A worn rug, the amp and an open, coin-strewn instrument case.
  block(red, 0, 0.018, 0, 4.35, 0.025, 2.11);
  block(leather, 0, 0.034, 0, 4.23, 0.014, 2.01);
  for (const dir of [-1, 1]) {
    block(gold, 0, 0.05, dir * 0.938, 4.15, 0.01, 0.023);
    for (let i = -12; i <= 12; i++) block(red, i * 0.157, 0.05, dir * 0.87, 0.061, 0.013, 0.075);
  }
  block(leather, -1.85, 0.385, -0.26, 0.79, 0.68, 0.45);
  block(denim, -1.85, 0.379, -0.025, 0.73, 0.52, 0.04);
  for (let i = 0; i < 10; i++) block(steel, -2.16 + i * 0.066, 0.36, 0.001, 0.009, 0.47, 0.017);
  for (let i = 0; i < 5; i++) block(i === 0 ? neon : ivory, -2 + i * 0.089, 0.666, 0.013, 0.022, 0.022, 0.02, 0, ball);
  block(boot, -0.65, 0.125, 1.19, 0.73, 0.14, 0.246, 0, round);
  block(red, -0.65, 0.2, 1.19, 0.677, 0.021, 0.203, 0, round);
  for (let i = 0; i < 12; i++)
    block(
      i % 3 ? gold : steel,
      -0.66 + 0.41 * Math.sin(i * 13),
      0.223,
      1.19 + 0.121 * Math.cos(i * 4),
      0.043,
      0.014,
      0.041,
      0,
      round
    );

  // Electric guitar, strap and a wide-legged stance.
  const gx = -0.91;
  for (const leg of [-1, 1]) {
    block(denim, gx + leg * 0.176, 0.556, 0, 0.112, 0.894, 0.128, 0, round, leg * 0.214);
    block(boot, gx + leg * 0.263, 0.15, 0.061, 0.234, 0.19, 0.423, -leg * 0.18);
    block(ivory, gx + leg * 0.263, 0.078, 0.061, 0.244, 0.044, 0.43, -leg * 0.18);
    for (const y of [0.25, 0.3]) block(steel, gx + leg * 0.249, y, 0, 0.124, 0.031, 0.136, 0, round);
  }
  block(leather, gx, 1.221, 0, 0.295, 0.65, 0.206, 0, round);
  block(red, gx, 1.268, 0.187, 0.187, 0.52, 0.04);
  for (const side of [-1, 1]) {
    block(leather, gx + side * 0.143, 1.288, 0.143, 0.123, 0.55, 0.135, 0, cube, -side * 0.22);
    for (let i = 0; i < 4; i++)
      block(steel, gx + side * (0.13 + i * 0.032), 1.34 + i * 0.056, 0.222, 0.018, 0.019, 0.021, 0, ball);
  }
  block(boot, gx + 0.024, 1.248, 0.225, 0.091, 0.729, 0.04, 0, cube, -0.73);
  const body = new THREE.Shape();
  body.moveTo(-0.21, -0.205);
  body.bezierCurveTo(-0.61, -0.145, -0.49, 0.35, -0.206, 0.242);
  body.bezierCurveTo(-0.035, 0.162, 0.021, 0.35, 0.206, 0.24);
  body.bezierCurveTo(0.067, 0.139, 0.08, 0.042, 0.21, -0.025);
  body.bezierCurveTo(0.023, -0.284, -0.025, -0.076, -0.21, -0.205);
  const guitar = new THREE.ExtrudeGeometry(body, {
    depth: 0.088,
    bevelThickness: 0.019,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  block(teal, gx, 0.992, 0.277, 1, 1, 1, 0, guitar, 0.18);
  block(ivory, gx - 0.136, 1.01, 0.384, 0.159, 0.107, 0.015, 0, ball);
  block(boot, gx + 0.347, 1.151, 0.367, 0.99, 0.094, 0.074, 0, cube, 0.33);
  block(gold, gx + 0.876, 1.333, 0.371, 0.218, 0.116, 0.082, 0, cube, 0.33);
  for (let i = 0; i < 10; i++)
    block(steel, gx + 0.082 + i * 0.067, 1.066 + i * 0.023, 0.414, 0.008, 0.092, 0.008, 0, cube, 0.33);
  for (const y of [-0.018, 0.018]) block(ivory, gx + 0.286, 1.131 + y, 0.426, 1.13, 0.007, 0.009, 0, cube, 0.33);
  for (let i = 0; i < 3; i++) block(steel, gx + 0.824 + 0.052 * i, 1.4 + i * 0.017, 0.37, 0.025, 0.027, 0.031, 0, ball);
  block(leather, gx + 0.357, 1.3, 0.132, 0.107, 0.428, 0.124, 0, round, 0.51);
  block(peach, gx + 0.473, 1.139, 0.28, 0.071, 0.291, 0.072, -0.74, round, -1.08);
  block(peach, gx + 0.568, 1.218, 0.429, 0.081, 0.111, 0.087, 0, ball);
  block(leather, gx - 0.321, 1.328, 0.119, 0.106, 0.405, 0.126, 0, round, -0.45);
  block(leather, gx - 0.39, 1.192, 0.266, 0.106, 0.105, 0.181, 0, ball);
  const picking = new THREE.Group();
  picking.name = 'camden-strum';
  picking.position.set(gx - 0.394, 1.19, 0.445);
  const arm = new THREE.Mesh(round, peach);
  arm.scale.set(0.068, 0.306, 0.063);
  arm.rotation.z = -Math.PI / 2;
  arm.position.x = 0.141;
  const pick = new THREE.Mesh(ball, peach);
  pick.scale.set(0.084, 0.077, 0.062);
  pick.position.x = 0.292;
  picking.add(arm, pick);
  band.add(picking);
  // Microphone stand.
  block(boot, -1.41, 0.073, 0.58, 0.187, 0.064, 0.174, 0, round);
  block(steel, -1.41, 0.83, 0.58, 0.018, 1.49, 0.018, 0, round);
  block(boot, -1.29, 1.57, 0.58, 0.44, 0.031, 0.031, 0, cube, 0.296);
  block(steel, -1.077, 1.638, 0.58, 0.062, 0.058, 0.058, 0, ball);

  const dx = 1.075;
  block(teal, dx, 1.053, -0.386, 0.27, 0.589, 0.199, 0, round);
  for (const side of [-1, 1]) {
    block(denim, dx + 0.28 * side, 0.681, -0.119, 0.167, 0.408, 0.182, 0, round, side * 0.36);
    block(teal, dx + 0.298 * side, 1.194, -0.251, 0.102, 0.314, 0.131, 0, round, side * 0.607);
    block(tan, dx + 0.459 * side, 1.08, -0.104, 0.074, 0.38, 0.077, side * 1.03, round, -side * 1.21);
    block(tan, dx + 0.54 * side, 1.138, 0.046, 0.08, 0.083, 0.076, 0, ball);
    block(steel, dx + 0.665 * side, 0.695, 0.18, 0.021, 1.28, 0.021, 0, round);
    block(gold, dx + 0.665 * side, 1.26, 0.18, 0.242, 0.04, 0.237, 0, ball, 0.153 * side);
    block(gold, dx + 0.665 * side, 1.31, 0.18, 0.076, 0.071, 0.075, 0, ball);
    block(red, dx + 0.293 * side, 0.911, 0.21, 0.235, 0.27, 0.225, 0, round);
    block(steel, dx + 0.293 * side, 1.055, 0.21, 0.243, 0.038, 0.235, 0, round);
  }
  block(red, dx, 0.486, 0.355, 0.432, 0.432, 0.48, 0, disc);
  block(boot, dx, 0.486, 0.609, 0.413, 0.413, 0.018, 0, disc);
  block(steel, dx, 0.486, 0.623, 1, 1, 1, 0, rim);
  block(neon, dx - 0.029, 0.593, 0.655, 0.099, 0.304, 0.017, 0, cube, -0.606);
  block(neon, dx, 0.49, 0.656, 0.236, 0.079, 0.016);
  block(neon, dx + 0.029, 0.394, 0.655, 0.094, 0.296, 0.017, 0, cube, -0.602);
  const sticks = Array.from({ length: 2 }, () => {
    const stick = new THREE.Mesh(round, ivory);
    stick.name = 'camden-stick';
    stick.scale.set(0.018, 0.4, 0.018);
    band.add(stick);
    return stick;
  });
  // Nodding heads with a fuchsia crest and a knitted hat over headphones.
  function head(guitarist: boolean) {
    const root = new THREE.Group();
    const { block, addTo } = landmarkDetails();
    const skin = guitarist ? peach : tan;
    root.position.set(guitarist ? gx : dx, guitarist ? 1.518 : 1.324, guitarist ? 0 : -0.385);
    block(skin, 0, 0.057, 0, 0.083, 0.175, 0.081, 0, round);
    block(skin, 0, 0.227, 0.018, 0.166, 0.204, 0.169, 0, ball);
    block(leather, 0, 0.321, -0.02, 0.182, 0.154, 0.184, 0, ball);
    for (const side of [-1, 1]) {
      block(skin, side * 0.155, 0.203, 0.012, 0.038, 0.053, 0.045, 0, ball);
      block(boot, side * 0.062, 0.224, 0.169, 0.022, 0.024, 0.014, 0, ball);
      block(leather, side * 0.066, 0.273, 0.171, 0.075, 0.019, 0.013, 0, cube, 0.153 * side);
      if (guitarist) block(gold, side * 0.172, 0.151, 0.038, 0.028, 0.038, 0.024, 0, ball);
      else block(boot, side * 0.167, 0.25, 0.002, 0.052, 0.098, 0.085, 0, ball);
    }
    block(skin, 0, 0.177, 0.185, 0.031, 0.032, 0.028, 0, ball);
    block(boot, 0, 0.121, 0.16, 0.061, 0.017, 0.011);
    if (guitarist) {
      for (let i = -2; i <= 2; i++) block(pink, i * 0.043, 0.498, -0.025, 0.09, 0.32, 0.154, 0, spike, -i * 0.21);
      block(pink, 0, 0.396, 0.074, 0.119, 0.087, 0.133, 0, ball);
    } else {
      block(gold, 0, 0.399, -0.007, 0.194, 0.17, 0.198, 0, ball);
      block(gold, 0, 0.35, 0, 0.199, 0.091, 0.197, 0, round);
    }
    addTo(root);
    band.add(root);
    return root;
  }
  const singer = head(true);
  const drummer = head(false);
  addTo(band);
  return (seconds: number) => {
    const beat = seconds / BEAT;
    const phase = beat * 2 * Math.PI;
    picking.rotation.z = -0.41 + 0.53 * Math.sin(phase);
    singer.rotation.set(0.16 + 0.139 * Math.cos(phase), -0.25, 0.11 * Math.sin(phase * 0.5));
    drummer.rotation.set(0.19 + 0.17 * Math.sin(phase), -0.16, 0.063 * Math.sin(phase * 0.5));
    sticks.forEach((stick, i) => {
      const side = i ? 1 : -1;
      const angle = side * (1.048 + 0.68 * Math.cos(Math.PI * beat + i * Math.PI));
      stick.rotation.z = angle;
      stick.position.set(dx + 0.54 * side - 0.2 * Math.sin(angle), 1.138 + 0.2 * Math.cos(angle), 0.108);
    });
  };
}
