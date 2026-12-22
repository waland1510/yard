import * as THREE from 'three';
import { CROSSING, MARKET_LOOP } from '../core/portobello-waltz';
import { landmarkDetails } from './landmark-details';

const RADIUS = 0.394;
const SPEED = 2.37;
const CRANK_X = -0.117;
const CRANK_Y = 0.416;

export function portobelloCycle(parent: THREE.Group) {
  const bike = new THREE.Group();
  bike.name = 'market-cycle';
  parent.add(bike);
  const paint = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.54 });
  const tyre = paint(0x211e2b);
  const green = paint(0x007b76);
  const chrome = paint(0xb5b7b7);
  const leather = paint(0x743f25);
  const honey = paint(0xd59049);
  const navy = paint(0x253454);
  const skin = paint(0xb76a43);
  const yellow = paint(0xffbd21);
  const red = paint(0xd52338);
  const cream = paint(0xfff4d6);
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const disc = new THREE.CylinderGeometry(1, 1, 1, 16).rotateX(Math.PI / 2);
  const { block, round, addTo } = landmarkDetails();
  const wheels = [-0.663, 0.663].map((x) => {
    const wheel = new THREE.Group();
    wheel.name = 'cycle-wheel';
    wheel.position.set(x, RADIUS, 0);
    bike.add(wheel);
    const rim = landmarkDetails();
    for (let i = 0; i < 12; i++) rim.block(chrome, 0, 0, 0, 0.008, 0.718, 0.008, 0, rim.cube, (i * Math.PI) / 12);
    rim.block(tyre, 0, 0, 0, 1, 1, 1, 0, new THREE.TorusGeometry(0.361, 0.033, 8, 40));
    rim.block(cream, 0, 0, 0, 1, 1, 1, 0, new THREE.TorusGeometry(0.331, 0.011, 6, 40));
    rim.block(honey, 0.259, 0, 0, 0.06, 0.021, 0.034);
    rim.addTo(wheel);
    block(chrome, x, RADIUS, 0, 0.061, 0.061, 0.153, 0, disc);
    return wheel;
  });
  function tube(mat: THREE.Material, x: number, y: number, u: number, v: number, r: number, z = 0) {
    block(mat, (x + u) / 2, (y + v) / 2, z, r, Math.hypot(x - u, y - v), r, 0, round, Math.atan2(x - u, v - y));
  }
  for (const side of [-1, 1]) {
    tube(green, -0.663, RADIUS, -0.298, 0.934, 0.018, side * 0.063);
    tube(green, -0.663, RADIUS, CRANK_X, CRANK_Y, 0.019, side * 0.059);
    tube(green, 0.663, RADIUS, 0.448, 0.974, 0.021, side * 0.061);
  }
  tube(green, CRANK_X, CRANK_Y, 0.492, 0.781, 0.036);
  tube(green, -0.174, 0.634, 0.473, 0.876, 0.024);
  tube(green, CRANK_X, CRANK_Y, -0.322, 1.043, 0.027);
  tube(chrome, 0.45, 0.978, 0.352, 1.24, 0.024);
  block(green, CRANK_X, CRANK_Y, 0, 0.139, 0.139, 0.146, 0, disc);
  block(leather, -0.291, 1.014, 0, 0.197, 0.061, 0.151, 0, ball);
  block(leather, 0.344, 1.236, 0, 0.032, 0.032, 0.586, 0, disc);
  block(honey, 0.371, 1.294, 0.117, 0.043, 0.045, 0.047, 0, ball);

  // Woven basket and a small terrier peering over the rim.
  block(honey, 0.734, 1.043, 0, 0.451, 0.314, 0.419);
  for (let i = 0; i < 6; i++) block(leather, 0.734, 0.893 + 0.059 * i, 0, 0.464, 0.017, 0.433);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      block(honey, 0.548 + i * 0.074, 1.044, side * 0.218, 0.017, 0.305, 0.011);
    }
  block(cream, 0.695, 1.248, 0, 0.139, 0.165, 0.115, 0, ball);
  block(red, 0.729, 1.291, 0, 0.143, 0.041, 0.123, 0, round);
  const pup = new THREE.Group();
  pup.name = 'basket-terrier';
  pup.position.set(0.743, 1.39, 0);
  bike.add(pup);
  const dog = landmarkDetails();
  dog.block(cream, 0, 0, 0, 0.144, 0.143, 0.141, 0, ball);
  dog.block(leather, 0.086, 0.035, 0.068, 0.069, 0.087, 0.079, 0, ball);
  dog.block(cream, 0.131, -0.019, 0, 0.103, 0.064, 0.082, 0, ball);
  dog.block(tyre, 0.217, 0.012, 0, 0.036, 0.033, 0.045, 0, ball);
  dog.block(red, 0.178, -0.081, 0, 0.031, 0.035, 0.029, 0, ball);
  for (const side of [-1, 1]) {
    dog.block(leather, -0.043, 0.059, side * 0.12, 0.081, 0.115, 0.044, 0, ball, -0.757);
    dog.block(tyre, 0.132, 0.037, side * 0.083, 0.024, 0.025, 0.021, 0, ball);
    block(cream, 0.932, 1.22, 0.093 * side, 0.058, 0.053, 0.044, 0, ball);
  }
  dog.addTo(pup);
  // Mustard raincoat, red helmet and a trailing scarf.
  block(navy, -0.304, 1.115, 0, 0.175, 0.132, 0.194, 0, ball);
  block(yellow, -0.207, 1.426, 0, 0.176, 0.641, 0.219, 0, new THREE.CylinderGeometry(0.879, 1.142, 1, 14), -0.292);
  block(red, -0.103, 1.761, 0, 0.159, 0.117, 0.186, 0, round);
  block(skin, -0.066, 1.931, 0, 0.166, 0.204, 0.169, 0, ball);
  block(skin, 0.091, 1.908, 0, 0.045, 0.042, 0.047, 0, ball);
  block(leather, -0.189, 1.935, 0, 0.139, 0.224, 0.179, 0, ball);
  block(leather, -0.349, 1.838, 0, 0.121, 0.159, 0.116, 0, ball, -0.631);
  block(red, -0.091, 2.073, 0, 0.231, 0.155, 0.214, 0, ball);
  block(red, 0.014, 2.032, 0, 0.207, 0.031, 0.194, 0, ball);
  const scarf = new THREE.Mesh(
    new THREE.PlaneGeometry(0.648, 0.094, 18, 1).translate(-0.324, 0, 0),
    new THREE.MeshStandardMaterial({ color: 0xed2337, side: THREE.DoubleSide })
  );
  scarf.position.set(-0.219, 1.766, 0.096);
  bike.add(scarf);
  const fabric = scarf.geometry.getAttribute('position');
  const weave = scarf.geometry.getAttribute('uv');
  for (const s of [-1, 1]) {
    block(tyre, 0.053, 1.968, s * 0.114, 0.019, 0.027, 0.018, 0, ball);
    block(yellow, -0.118, 1.638, s * 0.191, 0.092, 0.106, 0.093, 0, ball);
    tube(yellow, -0.117, 1.647, 0.021, 1.352, 0.083, s * 0.195);
    tube(yellow, 0.021, 1.352, 0.312, 1.249, 0.073, s * 0.201);
    block(yellow, 0.021, 1.352, s * 0.2, 0.083, 0.084, 0.083, 0, ball);
    block(skin, 0.339, 1.242, s * 0.209, 0.077, 0.065, 0.069, 0, ball);
  }
  addTo(bike);

  // Both shoes follow the crank. Solve the knee from two fixed length leg segments.
  const limb = new THREE.CylinderGeometry(0.083, 0.067, 1, 10);
  const crank = new THREE.BoxGeometry(1, 0.036, 0.036);
  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Mesh(limb, navy);
    const calf = new THREE.Mesh(limb, navy);
    const knee = new THREE.Mesh(ball, navy);
    const shoe = new THREE.Mesh(ball, cream);
    const arm = new THREE.Mesh(crank, chrome);
    knee.scale.setScalar(0.084);
    shoe.scale.set(0.148, 0.063, 0.073);
    shoe.name = 'cycle-shoe';
    bike.add(thigh, calf, knee, shoe, arm);
    const hipX = -0.304;
    const hipY = 1.124;
    const length = 0.449;
    thigh.scale.y = calf.scale.y = length;
    return (angle: number) => {
      const px = s * 0.172 * Math.cos(angle);
      const py = s * 0.172 * Math.sin(angle);
      const x = CRANK_X + px - 0.058;
      const y = CRANK_Y + py + 0.101;
      const z = s * 0.158;
      arm.position.set(CRANK_X + px * 0.5, CRANK_Y + py * 0.5, s * 0.108);
      arm.scale.x = 0.192;
      arm.rotation.z = angle;
      shoe.position.set(x + 0.053, y - 0.031, z);
      const dx = x - hipX,
        dy = y - hipY;
      const d = Math.hypot(dx, dy);
      const bend = Math.sqrt(length * length - (d * d) / 4) / d;
      const kx = hipX + dx / 2 - dy * bend,
        ky = hipY + dy / 2 + dx * bend;
      knee.position.set(kx, ky, z);
      thigh.position.set((kx + hipX) / 2, (ky + hipY) / 2, z);
      calf.position.set((kx + x) / 2, (ky + y) / 2, z);
      thigh.rotation.z = Math.atan2(kx - hipX, hipY - ky);
      calf.rotation.z = Math.atan2(x - kx, ky - y);
    };
  });
  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshBasicMaterial({ color: 0x331931, transparent: true, opacity: 0.39, depthWrite: false })
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(0.09, 0.009, 0.021);
  shade.scale.set(1.25, 0.28, 1);
  bike.traverse((child) => {
    if (child instanceof THREE.Mesh) child.castShadow = true;
  });
  bike.add(shade);
  return (t: number) => {
    const travel =
      SPEED * (THREE.MathUtils.euclideanModulo(t - CROSSING + MARKET_LOOP / 2, MARKET_LOOP) - MARKET_LOOP / 2);
    bike.position.set(travel, 0.084, -7.637);
    bike.scale.setScalar(1 - THREE.MathUtils.smoothstep(Math.abs(travel), 18, 21));
    const rotation = -travel / RADIUS;
    for (const wheel of wheels) wheel.rotation.z = rotation;
    for (const pedal of legs) pedal(rotation * 0.689);
    pup.rotation.y = -0.168 - 0.902 * Math.exp(-travel * travel * 0.245);
    pup.rotation.z = 0.079 * Math.sin(7 * t);
    for (let i = 0; i < fabric.count; i++) {
      const u = -fabric.getX(i);
      fabric.setY(i, (weave.getY(i) - 0.5) * 0.094 + u * (0.118 * Math.sin(15 * u - 9 * t) - 0.21));
    }
    fabric.needsUpdate = true;
  };
}
