import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { WATER_LEVEL } from './serpentine';

export function parkBoat(group: THREE.Group) {
  const boat = new THREE.Group();
  boat.name = 'rowing-boat';
  group.add(boat);
  const { block, round, addTo } = landmarkDetails();
  const finish = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.61 });
  const brass = finish(0xe5a74c);
  const walnut = finish(0x793213);
  const cream = finish(0xffedc0);
  const navy = finish(0x173152);
  const skin = finish(0xc17c52);
  const red = finish(0xde3726);
  const ball = new THREE.SphereGeometry(1, 12, 10);

  // Loft the planks between cross sections, lifting the bow and stern.
  const plank = (low: number, high: number, color: number) => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 24; i++) {
        const u = i / 12 - 1;
        const index = positions.length / 3;
        for (const v of [low, high]) {
          positions.push(2.45 * u, 0.54 * v + 0.21 * u ** 4 - 0.088, side * (1 - u * u) * (0.47 + 0.31 * v));
        }
        if (i) indices.push(index - 2, index - 1, index, index, index - 1, index + 1);
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    boat.add(new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide })));
  };
  plank(0, 0.63, 0x963f18);
  plank(0.63, 0.76, 0xffdb7e);
  plank(0.76, 1, 0x184755);
  plank(1, 1.09, 0xffedc9);
  block(walnut, 0, 0.083, 0, 2.82, 0.092, 0.82);
  for (const x of [-1.18, 0.18, 1.31]) block(brass, x, 0.386, 0, 0.394, 0.068, 1.28 - 0.26 * x * x);
  for (const s of [-1, 1]) {
    block(navy, -0.14, 0.5, s * 0.163, 0.57, 0.196, 0.21, 0, ball);
    block(navy, -0.614, 0.347, s * 0.159, 0.106, 0.289, 0.106, 0, round, -0.28);
    block(brass, -0.33, 0.518, s * 0.755, 0.058, 0.183, 0.058, 0, round);
  }
  addTo(boat);
  const torso = new THREE.Group();
  torso.position.set(0.21, 0.492, 0);
  boat.add(torso);
  const clothes = landmarkDetails();
  clothes.block(cream, 0, 0.338, 0, 0.218, 0.402, 0.294, 0, ball);
  for (let i = 0; i < 4; i++) clothes.block(navy, 0, 0.275 + 0.097 * i, 0, 0.224, 0.05, 0.292, 0, round);
  clothes.block(skin, 0, 0.846, 0, 0.178, 0.229, 0.175, 0, ball);
  clothes.block(skin, -0.168, 0.835, 0, 0.057, 0.045, 0.044, 0, ball);
  clothes.block(walnut, 0.08, 0.856, 0, 0.127, 0.211, 0.176, 0, ball);
  clothes.block(red, 0, 1.011, 0, 0.204, 0.137, 0.203, 0, ball);
  clothes.block(red, -0.13, 0.976, 0, 0.276, 0.031, 0.204, 0, ball);
  clothes.addTo(torso);

  const rod = new THREE.CylinderGeometry(0.064, 0.056, 1, 9);
  const vertical = new THREE.Vector3(0, 1, 0);
  const axis = new THREE.Vector3();
  const joint = new THREE.Vector3();
  function segment(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    mesh.position.lerpVectors(a, b, 0.5);
    axis.subVectors(b, a);
    mesh.scale.y = axis.length();
    mesh.quaternion.setFromUnitVectors(vertical, axis.normalize());
  }
  const oars = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.name = 'rowlock';
    pivot.position.set(-0.33, 0.56, s * 0.755);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 2.94, 10), brass);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = s * 0.79;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.282, 0.792), cream);
    blade.position.z = s * 2.145;
    pivot.add(shaft, blade);
    const sleeve = new THREE.Mesh(rod, navy);
    const forearm = new THREE.Mesh(rod, skin);
    const fist = new THREE.Mesh(ball, skin);
    fist.scale.setScalar(0.083);
    boat.add(pivot, sleeve, forearm, fist);
    const shoulder = new THREE.Vector3();
    return (stroke: number) => {
      pivot.rotation.set(s * (0.234 + 0.109 * Math.sin(stroke)), s * 0.563 * Math.cos(stroke), 0, 'YXZ');
      fist.position
        .set(0, 0, -s * 0.618)
        .applyQuaternion(pivot.quaternion)
        .add(pivot.position);
      shoulder
        .set(0, 0.546, s * 0.23)
        .applyQuaternion(torso.quaternion)
        .add(torso.position);
      joint.lerpVectors(shoulder, fist.position, 0.48);
      joint.y -= 0.125;
      joint.z += s * 0.142;
      segment(sleeve, shoulder, joint);
      segment(forearm, joint, fist.position);
    };
  });
  return {
    boat,
    row(t: number) {
      const radius = window.innerWidth / window.innerHeight < 0.64 ? 5.32 : 6.42;
      const stroke = t * 3.24;
      const heading = 0.108 * t - 0.462 - 0.006 * Math.sin(stroke);
      boat.position.set(
        -radius * Math.sin(heading),
        WATER_LEVEL + 0.019 * Math.sin(stroke * 2),
        -25 + 6 * Math.cos(heading)
      );
      boat.rotation.set(
        0.023 * Math.sin(stroke),
        Math.atan2(6 * Math.sin(heading), -radius * Math.cos(heading)),
        0.012 * Math.sin(stroke),
        'YXZ'
      );
      torso.rotation.z = 0.19 + 0.36 * Math.cos(stroke);
      for (const swing of oars) swing(stroke);
    },
  };
}
