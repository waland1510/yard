import * as THREE from 'three';
import { PIAZZA_BEAT } from '../core/piazza-waltz';
import { landmarkDetails } from './landmark-details';

const flight = 2.6;
const tau = 2 * Math.PI;

// Throws alternate hands. A ball spends the last fraction of its three beats
// in the catching hand, which dips and sweeps inwards for the next throw.
function cascade(target: THREE.Vector3, beat: number) {
  const phase = beat - 3 * Math.floor(beat / 3);
  const side = Math.floor(beat / 3) % 2 ? -1 : 1;
  if (phase < flight) {
    const u = phase / flight;
    return target.set(side * (0.34 - 0.92 * u), 1.22 + 5.64 * u * (1 - u), 0.38);
  }
  const u = (phase - flight) / (3 - flight);
  return target.set(-side * (0.58 - 0.24 * u), 1.22 - 0.122 * Math.sin(Math.PI * u), 0.38);
}

export function piazzaShow(group: THREE.Group, glow: THREE.Texture) {
  const finish = (color: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.18 });
  const ivory = finish(0xfff2cc);
  const gold = finish(0xffbb44);
  const coral = finish(0xbc1839);
  const velvet = finish(0x26142b);
  const blush = finish(0xff96ba);
  const pink = finish(0xe74979);
  const silk = finish(0xffdfdb);
  const skin = finish(0xd98556);
  const tan = finish(0x9d5037);
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 2.73, 3.5) });
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const flare = new THREE.BufferGeometry();
  flare.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const taper = new THREE.CylinderGeometry(0.78, 1, 1, 20);
  const stage = new THREE.Group();
  stage.position.set(0, 0.092, -8.36);
  group.add(stage);
  const details = landmarkDetails();
  const { block, round, cube, addTo } = details;
  block(gold, 0, 0, 0, 2.36, 0.024, 1.41, 0, round);
  block(velvet, 0, 0.015, 0, 2.3, 0.018, 1.36, 0, round);
  block(coral, 0, 0.03, 0, 2.12, 0.016, 1.23, 0, round);
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48;
    block(i % 2 ? ivory : gold, 2.2 * Math.sin(a), 0.036, 1.29 * Math.cos(a), 0.039, 0.012, 0.039, 0, round);
  }
  // A second top hat for tips.
  block(velvet, 0, 0.16, 1.24, 0.204, 0.27, 0.204, 0, round);
  block(coral, 0, 0.22, 1.24, 0.207, 0.08, 0.207, 0, round);
  block(velvet, 0, 0.301, 1.24, 0.292, 0.026, 0.292, 0, round);
  for (let i = 0; i < 7; i++)
    block(gold, 0.113 * Math.cos(i), 0.32, 1.24 + 0.1 * Math.sin(i), 0.046, 0.015, 0.046, 0, round);

  function face(details: ReturnType<typeof landmarkDetails>, x: number, y: number, color: THREE.Material) {
    const { block, cube, round } = details;
    block(color, x, y - 0.18, 0, 0.074, 0.21, 0.075, 0, round);
    block(color, x, y, 0, 0.17, 0.206, 0.162, 0, ball);
    block(velvet, x, y + 0.077, -0.045, 0.177, 0.155, 0.169, 0, ball);
    for (const side of [-1, 1]) {
      block(color, x + side * 0.16, y, 0, 0.034, 0.048, 0.041, 0, ball);
      block(velvet, x + side * 0.063, y, 0.148, 0.019, 0.024, 0.016, 0, ball);
      block(velvet, x + side * 0.066, y + 0.046, 0.147, 0.065, 0.013, 0.012, 0, cube, -side * 0.14);
      block(coral, x + side * 0.021, y - 0.081, 0.149, 0.047, 0.015, 0.012, 0, cube, side * 0.28);
    }
    block(color, x, y - 0.035, 0.162, 0.03, 0.026, 0.022, 0, ball);
  }
  const x = -0.91;
  for (const s of [-1, 1]) {
    block(velvet, x + s * 0.171, 0.553, 0, 0.105, 0.869, 0.119, 0, round, s * 0.221);
    block(velvet, x + s * 0.275, 0.119, 0.056, 0.147, 0.084, 0.241, -s * 0.35, ball);
    block(coral, x + s * 0.148, 0.925, -0.087, 0.239, 0.649, 0.184, 0, cube, s * 0.23);
    block(coral, x + s * 0.307, 1.269, 0, 0.106, 0.432, 0.11, 0, round, s * 0.54);
    block(gold, x + s * 0.237, 1.441, 0.007, 0.135, 0.068, 0.138, 0, ball);
  }
  block(coral, x, 1.203, 0, 0.261, 0.554, 0.189, 0, round);
  block(ivory, x, 1.328, 0.175, 0.191, 0.311, 0.05);
  for (const s of [-1, 1]) {
    block(velvet, x + s * 0.107, 1.3, 0.185, 0.088, 0.374, 0.066, 0, cube, -s * 0.399);
    block(gold, x + s * 0.052, 1.439, 0.236, 0.068, 0.044, 0.033, 0, ball);
    for (let i = 0; i < 3; i++) block(gold, x + s * 0.115, 1.013 + 0.077 * i, 0.189, 0.025, 0.025, 0.017, 0, ball);
  }
  face(details, x, 1.661, skin);
  block(velvet, x, 1.816, 0, 0.288, 0.036, 0.261, 0, round);
  block(velvet, x, 1.956, 0, 0.194, 0.272, 0.189, 0, round);
  block(coral, x, 1.877, 0, 0.197, 0.06, 0.192, 0, round);
  block(gold, x, 1.877, 0.19, 0.079, 0.063, 0.021);
  addTo(stage);

  const arms = [1, -1].map((s) => {
    const glove = new THREE.Mesh(ball, ivory);
    glove.scale.set(0.089, 0.064, 0.086);
    const sleeve = new THREE.Mesh(round, coral);
    const elbow = new THREE.Vector3(x + s * 0.41, 1.084, 0);
    stage.add(glove, sleeve);
    return { glove, sleeve, elbow };
  });
  const shimmer = new THREE.PointsMaterial({
    map: glow,
    size: 1.15,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  shimmer.color.setRGB(0.19, 1.78, 3.4);
  const orbs = Array.from({ length: 3 }, () => {
    const orb = new THREE.Mesh(ball, lit);
    orb.name = 'juggling-orb';
    orb.scale.setScalar(0.081);
    const light = new THREE.Points(flare, shimmer);
    stage.add(orb, light);
    return { orb, light };
  });
  const trail = new THREE.InstancedMesh(ball, lit, 24);
  trail.frustumCulled = false;
  stage.add(trail);
  const spark = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const delta = new THREE.Vector3();

  const dancer = new THREE.Group();
  dancer.name = 'piazza-ballerina';
  dancer.position.x = 0.955;
  stage.add(dancer);
  const costume = landmarkDetails();
  const sew = costume.block;
  sew(pink, 0, 0.149, 0, 0.07, 0.122, 0.078, 0, ball);
  sew(silk, 0, 0.567, 0, 0.08, 0.789, 0.089, 0, taper);
  // Raised knee, toe tucked against the supporting leg.
  sew(silk, 0.237, 0.824, 0.079, 0.09, 0.532, 0.093, 0, round, 1.09);
  sew(silk, 0.278, 0.625, 0.081, 0.067, 0.412, 0.066, 0, round, -1.28);
  sew(pink, 0.11, 0.571, 0.109, 0.057, 0.112, 0.071, 0, ball, -0.57);
  sew(pink, 0, 1.235, 0, 0.206, 0.515, 0.151, 0, round);
  sew(tan, 0, 1.464, 0, 0.207, 0.092, 0.149, 0, ball);
  sew(gold, 0, 1.114, 0, 0.214, 0.054, 0.155, 0, round);
  const skirt = new THREE.CylinderGeometry(0.191, 0.592, 0.268, 32);
  sew(blush, 0, 0.968, 0, 1, 1, 1, 0, skirt);
  sew(silk, 0, 0.923, 0, 0.913, 1, 0.913, 0, skirt);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28;
    sew(i % 2 ? ivory : pink, 0.558 * Math.sin(a), 0.841, 0.558 * Math.cos(a), 0.071, 0.042, 0.067, 0, ball);
  }
  face(costume, 0, 1.72, tan);
  sew(velvet, 0, 1.926, -0.09, 0.124, 0.131, 0.12, 0, ball);
  sew(gold, 0, 1.866, 0, 0.168, 0.041, 0.158, 0, round);
  for (const s of [-1, 1]) {
    sew(gold, s * 0.119, 1.307, 0.123, 0.024, 0.364, 0.029, 0, cube, -s * 0.272);
    for (let i = 0; i < 3; i++)
      sew(ivory, s * (0.083 + i * 0.031), 1.33 + i * 0.036, 0.151 - i * 0.012, 0.027, 0.028, 0.024, 0, ball);
    sew(gold, s * 0.174, 1.667, 0.021, 0.031, 0.042, 0.031, 0, ball);
    sew(blush, s * 0.191, 1.455, 0, 0.099, 0.111, 0.104, 0, ball);
  }
  costume.addTo(dancer);
  // Tiny gold glints spiralling off the hem during the turn.
  const glints = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.49, 0.49) }),
    32
  );
  glints.frustumCulled = false;
  stage.add(glints);
  const wings = [1, -1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.199, 1.456, 0);
    const upper = new THREE.Mesh(round, tan);
    upper.scale.set(0.061, 0.334, 0.064);
    upper.position.x = 0.157 * s;
    upper.rotation.z = Math.PI / 2;
    const lower = new THREE.Mesh(taper, silk);
    lower.position.set(s * 0.454, 0.073, 0);
    lower.scale.set(0.058, 0.335, 0.059);
    lower.rotation.z = -s * 1.08;
    const hand = new THREE.Mesh(ball, silk);
    hand.position.set(s * 0.619, 0.166, 0);
    hand.scale.set(0.081, 0.049, 0.051);
    hand.rotation.z = s * 0.55;
    arm.add(upper, lower, hand);
    dancer.add(arm);
    return arm;
  });
  return (seconds: number) => {
    const beat = seconds / PIAZZA_BEAT;
    const turn = (beat % 6) / 6;
    dancer.rotation.y = 0.25 + tau * (turn - Math.sin(turn * tau) / tau);
    for (let i = 0; i < glints.count; i++) {
      const u = (turn + i / glints.count) % 1;
      const a = dancer.rotation.y + i * 2.4 - u * 4;
      const r = 0.57 + u * 0.55;
      spark.position.set(
        dancer.position.x + r * Math.cos(a),
        0.82 + u * (1.07 + 0.6 * Math.sin(i * 9)),
        r * Math.sin(a)
      );
      const size = (0.011 + 0.014 * Math.sin(Math.PI * turn)) * Math.sin(Math.PI * u);
      spark.scale.set(size, size * 1.75, size);
      spark.updateMatrix();
      glints.setMatrixAt(i, spark.matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
    wings.forEach((arm, i) => {
      arm.rotation.z = (i ? -1 : 1) * (0.524 - 0.998 * Math.cos(turn * tau + i * 0.96));
    });
    arms.forEach(({ glove, sleeve, elbow }, i) => {
      const u = (beat + i + 0.4) % 2;
      const side = i ? -1 : 1;
      const t = u < 0.4 ? u / 0.4 : (u - 0.4) / 1.6;
      glove.position.set(
        x + side * (u < 0.4 ? 0.58 - 0.24 * t : 0.34 + 0.24 * t),
        1.087 + (u < 0.4 ? -0.122 : 0.104) * Math.sin(Math.PI * t),
        0.38
      );
      delta.subVectors(glove.position, elbow);
      sleeve.position.lerpVectors(glove.position, elbow, 0.5);
      sleeve.scale.set(0.084, delta.length(), 0.084);
      sleeve.quaternion.setFromUnitVectors(up, delta.normalize());
    });
    orbs.forEach(({ orb, light }, i) => {
      const phase = beat + 2 * i;
      cascade(orb.position, phase).x += x;
      light.position.copy(orb.position);
      for (let j = 0; j < 8; j++) {
        cascade(spark.position, phase - 0.031 * (j + 1)).x += x;
        spark.scale.setScalar(0.027 - 0.003 * j);
        spark.updateMatrix();
        trail.setMatrixAt(8 * i + j, spark.matrix);
      }
    });
    trail.instanceMatrix.needsUpdate = true;
  };
}
