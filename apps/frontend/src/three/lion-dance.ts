import * as THREE from 'three';
import { DANCE_LENGTH } from '../core/lion-drums';
import { landmarkDetails } from './landmark-details';

const paint = (color: number, emissive: number) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.48 });

export function lionDance(group: THREE.Group) {
  const lion = new THREE.Group();
  lion.position.set(-0.31, 0.084, -7.53);
  group.add(lion);
  const head = new THREE.Group();
  head.name = 'festival-lion';
  const jaw = new THREE.Group();
  jaw.name = 'lion-jaw';
  jaw.position.set(0, -0.235, 0.155);
  head.add(jaw);
  lion.add(head);
  const scarlet = paint(0xf41528, 0x950510);
  const wine = paint(0x721029, 0x290020);
  const gold = paint(0xffcb3d, 0xba5d07);
  const white = paint(0xfff9e1, 0x826563);
  const jade = paint(0x0ac3ae, 0x03565a);
  const black = paint(0x100a20, 0x060417);
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const curl = new THREE.SphereGeometry(1, 9, 7);
  const horn = new THREE.ConeGeometry(1, 1, 10);
  const ring = new THREE.TorusGeometry(1, 0.105, 7, 32);
  const { block, addTo } = landmarkDetails();
  block(scarlet, 0, 0, 0, 0.732, 0.598, 0.594, 0, ball);
  block(wine, 0, -0.207, 0.322, 0.609, 0.249, 0.362, 0, ball);
  for (const side of [-1, 1]) {
    block(scarlet, side * 0.721, 0.309, -0.114, 0.273, 0.19, 0.134, 0, ball, side * 0.46);
    block(gold, side * 0.766, 0.319, 0.002, 0.178, 0.124, 0.063, 0, ball, side * 0.46);
    block(white, side * 0.326, 0.149, 0.491, 0.339, 0.323, 0.141, 0, ball);
    block(gold, side * 0.326, 0.149, 0.573, 0.283, 0.283, 0.076, 0, ring);
    block(jade, side * 0.326, 0.149, 0.62, 0.237, 0.237, 0.089, 0, ball);
    block(black, side * 0.296, 0.128, 0.684, 0.172, 0.178, 0.065, 0, ball);
    block(white, side * 0.296 + 0.059, 0.201, 0.747, 0.047, 0.045, 0.017, 0, curl);
    block(white, side * 0.296 - 0.063, 0.079, 0.747, 0.017, 0.018, 0.01, 0, curl);
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 16;
      block(
        white,
        side * (0.381 + 0.324 * Math.cos(a)),
        0.295 + 0.233 * Math.sin(a) + 0.103 * Math.cos(a),
        0.518,
        0.088,
        0.094,
        0.091,
        0,
        curl
      );
      block(
        gold,
        side * (0.4 + 0.269 * Math.cos(a)),
        -0.152 - 0.131 * Math.sin(a),
        0.569,
        0.043,
        0.044,
        0.057,
        0,
        curl
      );
    }
    for (let i = 0; i < 9; i++) {
      block(white, side * (0.674 + 0.047 * Math.sin(i * 1.96)), 0.274 - 0.079 * i, 0.206, 0.135, 0.131, 0.159, 0, curl);
    }
    block(scarlet, side * 0.126, -0.104, 0.694, 0.171, 0.131, 0.154, 0, ball);
    block(black, side * 0.119, -0.096, 0.833, 0.061, 0.039, 0.035, 0, ball, -side * 0.37);
  }
  block(gold, 0, 0.699, -0.123, 0.123, 0.487, 0.137, 0, horn);
  block(scarlet, 0, 0.891, -0.123, 0.103, 0.115, 0.113, 0, curl);
  block(gold, 0, 0.439, 0.566, 0.135, 0.135, 0.105, 0, ring);
  block(jade, 0, 0.439, 0.565, 0.123, 0.123, 0.061, 0, ball);
  block(black, 0, -0.306, 0.507, 0.572, 0.094, 0.268, 0, ball);
  for (let i = -3; i <= 3; i++)
    block(white, i * 0.108, -0.302 - 0.021 * Math.cos(i), 0.744 - 0.015 * i * i, 0.103, 0.091, 0.091);
  addTo(head);

  const chin = landmarkDetails();
  chin.block(scarlet, 0, -0.132, 0.315, 0.595, 0.124, 0.371, 0, ball);
  chin.block(gold, 0, -0.117, 0.322, 0.603, 0.069, 0.382, 0, ball);
  chin.block(wine, 0, -0.066, 0.322, 0.543, 0.063, 0.309, 0, ball);
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.059;
    chin.block(white, x, -0.202, 0.533 - x * x, 0.086, 0.089, 0.103, 0, curl);
    chin.block(white, x, -0.284, 0.527 - x * x, 0.037, 0.251 - 0.433 * x * x, 0.03, 0, curl, x * 0.22);
  }
  chin.addTo(jaw);
  const coat = new THREE.InstancedMesh(curl, scarlet, 11);
  const edging = new THREE.InstancedMesh(curl, gold, 42);
  const fringe = new THREE.InstancedMesh(curl, white, 22);
  const brocade = new THREE.InstancedMesh(curl, jade, 20);
  const legs = new THREE.InstancedMesh(curl, wine, 8);
  const cuffs = new THREE.InstancedMesh(curl, white, 4);
  const feet = new THREE.InstancedMesh(ball, gold, 4);
  feet.name = 'lion-shoes';
  const pieces = [coat, edging, fringe, brocade, legs, cuffs, feet];
  for (const mesh of pieces) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    lion.add(mesh);
  }
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshBasicMaterial({ color: 0x1a0417, transparent: true, opacity: 0.65, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.52, 0.017, -0.66);
  lion.add(shadow);
  const part = new THREE.Object3D();
  function pose(
    mesh: THREE.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(angle, 0, 0);
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
  }
  return (seconds: number) => {
    const time = seconds % DANCE_LENGTH;
    const t = time % 8;
    const sign = time < 8 ? 1 : -1;
    const pulse = Math.sin(t * 4 * Math.PI);
    const dip = (center: number, width: number) => 1 - THREE.MathUtils.smoothstep(Math.abs(t - center), 0, width);
    const bow = dip(2, 0.71) + dip(6, 0.59);
    // Compress before take-off, then follow a ballistic arc to the gong.
    const crouch = dip(3.38, 0.33) + dip(4.16, 0.28);
    const phase = THREE.MathUtils.clamp((t - 3.44) / 0.56, 0, 1);
    const jump = 1.55 * phase * (1 - phase);
    const sway = sign * Math.sin((t * Math.PI) / 4);
    const y = 1.87 + 0.061 * pulse - 0.579 * bow - 0.289 * crouch + jump;
    head.position.set(0.244 * sway, y, 0.23 * bow);
    head.rotation.set(
      0.36 * bow - 0.11 * pulse,
      -0.035 + 0.535 * sway,
      0.19 * sway + 0.065 * Math.sin(t * Math.PI * 2)
    );
    jaw.rotation.x = 0.153 + 0.153 * Math.cos(t * 4 * Math.PI) + jump * 0.58;
    shadow.scale.set(1.31 - jump, 0.89 - jump * 0.66, 1);
    // A striped cloth trails the head, rippling down to the second performer.
    const back = 1.096 + jump - 0.11 * bow - 0.28 * crouch;
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = 0.244 * sway * (1 - u) + 1.283 * u + 0.115 * Math.sin(u * Math.PI) * sway;
      const height =
        THREE.MathUtils.lerp(y - 0.348, back, u) +
        0.199 * Math.sin(Math.PI * u) +
        0.061 * Math.sin(t * 4 * Math.PI - 6 * u);
      const z = -0.191 - u * 1.34;
      pose(coat, i, x, height, z, 0.512, 0.494, 0.469);
      for (let side = 0; side < 2; side++) {
        const s = side ? 1 : -1;
        pose(fringe, i * 2 + side, x + s * 0.275, height - 0.312, z + s * 0.253, 0.145, 0.157, 0.138);
        if (i % 2 === 1) {
          const j = (i - 1) * 2 + side * 2;
          pose(brocade, j, x + s * 0.35, height - 0.118, z + s * 0.344, 0.099, 0.083, 0.092);
          pose(brocade, j + 1, x + s * 0.292, height + 0.252, z + s * 0.294, 0.103, 0.105, 0.099);
        }
      }
      if (i % 2 === 0)
        for (let j = 0; j < 7; j++) {
          const a = (j / 6) * Math.PI;
          pose(
            edging,
            (i / 2) * 7 + j,
            x + 0.377 * Math.cos(a),
            height + 0.452 * Math.sin(a),
            z + 0.332 * Math.cos(a),
            0.126,
            0.128,
            0.125
          );
        }
    }
    for (let i = 0; i < 4; i++) {
      const front = i < 2;
      const side = i % 2 ? 1 : -1;
      const x = (front ? 0.101 : 1.249) + side * 0.269;
      const z = (front ? -0.233 : -1.47) + side * 0.157;
      const lift = jump + 0.12 * Math.max(0, side * pulse) * (1 - bow);
      const hip = front ? y - 0.524 : back;
      const knee = (lift + hip) / 2;
      const bend = 0.19 + 0.169 * (1.36 - hip + jump);
      pose(feet, i, x, lift + 0.081, z + 0.064, 0.167, 0.097, 0.271);
      pose(cuffs, i, x, lift + 0.197, z, 0.182, 0.096, 0.185);
      for (let j = 0; j < 2; j++) {
        const mid = j ? (hip + knee) / 2 : (knee + lift) / 2;
        pose(
          legs,
          2 * i + j,
          x,
          mid,
          z + bend / 2,
          0.151,
          0.62 * Math.hypot(knee - lift, bend),
          0.156,
          (j ? -1 : 1) * Math.atan2(bend, knee - lift)
        );
      }
    }
    for (const mesh of pieces) mesh.instanceMatrix.needsUpdate = true;
  };
}
