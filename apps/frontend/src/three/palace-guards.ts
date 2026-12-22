import * as THREE from 'three';
import { PARADE_LENGTH, STEP_SECONDS } from '../core/guard-march';
import { landmarkDetails } from './landmark-details';

const tau = 2 * Math.PI;

// The two sentries hold their posts. Behind them two ranks cross the
// forecourt, turn at the ends of the route and return on the next call.
export function palaceGuards(parent: THREE.Group) {
  const paint = (color: number, intensity = 0.15) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.59 });
  const scarlet = paint(0xd50927, 0.37);
  const blue = paint(0x101023);
  const black = paint(0x090910);
  const fur = paint(0x14121c);
  const boot = paint(0x100e15);
  boot.roughness = 0.19;
  const ivory = paint(0xfff6df, 0.31);
  const brass = paint(0xffbd47, 0.51);
  const skin = [new THREE.Color(0xe4986a), new THREE.Color(0x955538)];
  const sphere = new THREE.SphereGeometry(1, 12, 9);
  const waist = new THREE.CylinderGeometry(1, 0.795, 1, 16);
  const headgear = new THREE.CylinderGeometry(1, 0.84, 1, 20);
  const guards = Array.from({ length: 12 }, (_, i) => {
    const root = new THREE.Group();
    root.name = i < 2 ? 'palace-sentry' : 'marching-guard';
    parent.add(root);
    return root;
  });

  // Transform a single uniform design onto each guard. The two different
  // complexions share the same shape batches as the buttons and tunics.
  const { block, cube, round, addTo } = landmarkDetails();
  const skinBase = new THREE.MeshStandardMaterial({ roughness: 0.73 });
  block(scarlet, 0, 1.21, 0, 0.298, 0.638, 0.199, 0, waist);
  block(scarlet, 0, 0.933, 0, 0.259, 0.207, 0.183, 0, round);
  block(blue, 0, 1.554, 0, 0.163, 0.109, 0.163, 0, round);
  block(brass, 0, 1.593, 0, 0.168, 0.015, 0.168, 0, round);
  block(ivory, 0, 1.039, 0, 0.277, 0.092, 0.193, 0, round);
  block(brass, 0, 1.042, 0.196, 0.11, 0.087, 0.023);
  for (let j = 0; j < 7; j++) block(brass, 0, 1.136 + j * 0.057, 0.202, 0.019, 0.021, 0.015, 0, sphere);
  for (const s of [-1, 1]) {
    block(blue, s * 0.239, 1.514, 0, 0.161, 0.05, 0.166, 0, cube, -s * 0.083);
    block(brass, s * 0.252, 1.536, 0, 0.124, 0.021, 0.158, 0, cube, -s * 0.083);
    block(brass, s * 0.072, 1.552, 0.156, 0.061, 0.041, 0.026);
  }
  // Bearskin, plume and the brass chin chain.
  block(skinBase, 0, 1.747, 0.012, 0.164, 0.206, 0.169, 0, sphere);
  block(skinBase, 0, 1.702, 0.183, 0.032, 0.034, 0.036, 0, sphere);
  block(black, 0, 1.644, 0.16, 0.061, 0.014, 0.014);
  for (const s of [-1, 1]) {
    block(black, s * 0.065, 1.744, 0.168, 0.018, 0.023, 0.014, 0, sphere);
    block(black, s * 0.064, 1.782, 0.166, 0.066, 0.015, 0.011, 0, cube, s * 0.136);
    block(skinBase, s * 0.157, 1.729, 0, 0.034, 0.049, 0.044, 0, sphere);
    for (let j = 1; j <= 9; j++) {
      const a = j / 9;
      block(
        brass,
        s * 0.159 * Math.sin(a * 1.45),
        1.605 + 0.178 * a * a,
        0.151 * Math.cos(a * 1.34),
        0.019,
        0.021,
        0.019,
        0,
        sphere
      );
    }
  }
  block(fur, 0, 2.014, -0.006, 0.247, 0.408, 0.235, 0, headgear);
  block(fur, 0, 2.183, -0.007, 0.254, 0.248, 0.239, 0, sphere);
  for (let j = 0; j < 21; j++) {
    const a = (j * tau) / 21;
    block(
      j % 3 === 1 ? black : fur,
      0.193 * Math.sin(a),
      2.084 + 0.023 * Math.sin(j * 13),
      0.184 * Math.cos(a),
      0.069,
      0.259,
      0.068,
      0,
      sphere
    );
  }
  block(ivory, -0.242, 2.079, 0.074, 0.046, 0.171, 0.053, 0, sphere, -0.154);
  // Slung ceremonial rifle on the left shoulder.
  block(black, 0.343, 1.23, -0.108, 0.117, 0.721, 0.114, 0, cube, -0.047);
  block(black, 0.367, 1.811, -0.108, 0.035, 0.643, 0.035, 0, round);
  block(brass, 0.367, 2.039, -0.108, 0.039, 0.049, 0.039, 0, round);
  block(ivory, 0.367, 2.269, -0.108, 0.016, 0.314, 0.016, 0, round);

  const uniform = new THREE.Group();
  addTo(uniform);
  const pose = new THREE.Object3D();
  const part = new THREE.Matrix4();
  // One draw per geometry and finish across both the sentries and the patrol.
  const batches = uniform.children.map((child) => {
    const model = child as THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    const mesh = new THREE.InstancedMesh(model.geometry, model.material, model.count * guards.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    parent.add(mesh);
    if (model.material === skinBase) {
      for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, skin[Math.floor(i / model.count) % 2]);
    }
    return { model, mesh };
  });
  const limbs: THREE.InstancedMesh[] = [];
  function limb(geo: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geo, material, guards.length * 2);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    limbs.push(mesh);
    parent.add(mesh);
    return mesh;
  }
  const legs = limb(round, blue);
  const piping = limb(cube, scarlet);
  const feet = limb(cube, boot);
  feet.name = 'guard-boots';
  const shadows = limb(
    sphere,
    new THREE.MeshBasicMaterial({ color: 0x100e1a, transparent: true, opacity: 0.52, depthWrite: false })
  );
  const upper = limb(round, scarlet);
  const sleeves = limb(round, scarlet);
  const cuffs = limb(round, blue);
  const gloves = limb(sphere, ivory);
  gloves.name = 'guard-gloves';
  function place(
    mesh: THREE.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    pitch = 0
  ) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, 0, roll);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    mesh.setMatrixAt(i, part.multiplyMatrices(guards[Math.floor(i / 2)].matrix, pose.matrix));
  }
  function tick(seconds: number) {
    const t = seconds % PARADE_LENGTH;
    const reverse = Math.floor(seconds / PARADE_LENGTH) % 2 === 1;
    const salute = THREE.MathUtils.smoothstep(t, 2, 2.59) - THREE.MathUtils.smoothstep(t, 18.63, 19.26);
    const turn = THREE.MathUtils.smoothstep(t, PARADE_LENGTH - 0.87, PARADE_LENGTH);
    const beat = t / STEP_SECONDS;
    const progress = beat % 1;
    guards.forEach((guard, i) => {
      const sentry = i < 2;
      const s = i % 2 ? 1 : -1;
      const drop = sentry ? 0 : 0.067 * (1 - 2 * progress) ** 2;
      if (sentry) {
        guard.position.set(1.845 * s, 0.079, -9.25);
        guard.rotation.y = -s * 0.106;
      } else {
        guard.position.set(
          (reverse ? -1 : 1) * (t - 12) * 1.46 + (Math.floor(i / 2) - 3) * 1.34,
          0.077 - drop,
          -23.28 + s * 0.631
        );
        guard.rotation.y = Math.PI * (0.5 + Number(reverse) + turn);
      }
      guard.updateMatrix();
      for (const { model, mesh } of batches) {
        for (let j = 0; j < model.count; j++) {
          model.getMatrixAt(j, part);
          mesh.setMatrixAt(i * model.count + j, part.premultiply(guard.matrix));
        }
      }
      for (let j = 0; j < 2; j++) {
        const k = i * 2 + j;
        const side = j ? 1 : -1;
        // The planted boot travels back at exactly the formation's speed.
        // The other boot clears the stones, then lands on the next drum hit.
        const planted = (beat + j) % 2 < 1;
        const reach = sentry ? 0 : 0.73 * (planted ? 0.5 - progress : THREE.MathUtils.smoothstep(progress, 0, 1) - 0.5);
        const lift = drop + (sentry || planted ? 0 : 0.145 * Math.sin(progress * Math.PI));
        const angle = Math.atan2(-reach, 0.802 - lift);
        const length = Math.hypot(0.802 - lift, reach);
        place(legs, k, side * 0.126, 0.521 + lift / 2, reach / 2, 0.109, length, 0.124, 0, angle);
        place(piping, k, side * 0.233, 0.521 + lift / 2, reach / 2, 0.012, length, 0.039, 0, angle);
        place(feet, k, side * 0.126, 0.086 + lift, 0.044 + reach, 0.192, 0.164, 0.342);
        place(shadows, k, side * 0.126, drop, 0.045 + reach, 0.191, 0.008, 0.277);

        const raise = sentry && side < 0 ? salute : 0;
        const roll = side * (0.098 + raise * 1.713);
        const bend = side * (0.074 + raise * 4.058);
        const pitch = sentry ? 0 : -angle * 1.69;
        const dx = Math.sin(roll),
          dy = -Math.cos(roll) * Math.cos(pitch),
          dz = -Math.cos(roll) * Math.sin(pitch);
        const ex = side * 0.267 + 0.345 * dx,
          ey = 1.44 + 0.345 * dy,
          ez = 0.345 * dz;
        const bx = Math.sin(bend),
          by = -Math.cos(bend) * Math.cos(pitch),
          bz = -Math.cos(bend) * Math.sin(pitch);
        place(upper, k, ex - 0.167 * dx, ey - 0.167 * dy, ez - 0.167 * dz, 0.091, 0.429, 0.098, roll, pitch);
        place(sleeves, k, ex + 0.131 * bx, ey + 0.131 * by, ez + 0.131 * bz, 0.079, 0.343, 0.091, bend, pitch);
        place(cuffs, k, ex + 0.289 * bx, ey + 0.289 * by, ez + 0.289 * bz, 0.087, 0.109, 0.09, bend, pitch);
        place(gloves, k, ex + 0.404 * bx, ey + 0.404 * by, ez + 0.404 * bz, 0.081, 0.107, 0.079, bend, pitch);
      }
    });
    for (const { mesh } of batches) mesh.instanceMatrix.needsUpdate = true;
    for (const limb of limbs) limb.instanceMatrix.needsUpdate = true;
  }
  return tick;
}
