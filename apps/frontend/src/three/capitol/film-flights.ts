import * as THREE from 'three';
import { makeRng } from '../rng';
import { GOLD, HOLOGRAM, JET, MARBLE, Mason, marblePaint } from './film-marble';

/** Over the mountains and the edge of the town, never between the camera and the route. */
const SHIPS: readonly (readonly [x: number, y: number, z: number, size: number, turn: number])[] = [
  [-86, 21, -6, 1.7, 1.3],
  [-34, 17, -70, 1.5, 0.3],
  [22, 19, -72, 1.8, -0.5],
  [84, 20, -34, 1.6, -1.5],
  [84, 18, 34, 1.5, 2.4],
  [-70, 18, 66, 1.6, 0.9],
];

/** A flat silver ray with its tail in the air, all wing and no visible means of support. */
function ray(fine: boolean) {
  const m = new Mason(fine);
  m.stand({ x: 0, z: 0, turn: 0 });
  const ball = new THREE.SphereGeometry(1, fine ? 20 : 10, fine ? 10 : 6);
  m.put(ball, MARBLE, [0, 0, 0], [0.9, 0.34, 1.9]);
  m.put(ball, JET, [0, 0.16, 0.95], [0.5, 0.2, 0.7]);
  for (const side of [-1, 1]) {
    m.put(ball, MARBLE, [side * 1.3, 0.12, -0.15], [1.35, 0.1, 0.85], [0, side * -0.42, side * 0.2]);
    m.put(ball, GOLD, [side * 2.4, 0.36, -0.62], [0.16, 0.08, 0.5]);
    m.lamp([side * 2.45, 0.42, -0.3], [0.09, 0.09, 0.09], HOLOGRAM);
    m.rod(MARBLE, [side * 0.2, 0.1, -1.6], [side * 0.5, 0.6, -2.7], 0.06);
  }
  m.put(ball, HOLOGRAM, [0, -0.26, 0], [0.5, 0.12, 0.9], undefined, m.bright);
  ball.dispose();
  return m.finish(0.9);
}

function ships(group: THREE.Group, fine: boolean) {
  const mesh = new THREE.InstancedMesh(ray(fine), marblePaint(1.35), SHIPS.length);
  mesh.name = 'airships';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  const pose = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < SHIPS.length; i++) {
      const [x, y, z, size, turn] = SHIPS[i];
      const swing = Math.sin(t * 0.06 + i * 1.9);
      const out = swing * 5;
      pose.position.set(x + Math.sin(turn) * out, y + 0.5 * Math.sin(t * 0.5 + i), z + Math.cos(turn) * out);
      pose.rotation.set(0.04 * Math.sin(t * 0.4 + i), turn + swing * 0.3, 0.12 * Math.cos(t * 0.06 + i * 1.9));
      pose.scale.setScalar(size);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** Starlings along the northern edge. One of them has an idea, and then they all have it. */
function starlings(group: THREE.Group, fine: boolean) {
  const rng = makeRng(0x57a);
  const count = fine ? 520 : 220;
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const [turn, rise] = [rng() * Math.PI * 2, rng() * 2 - 1];
    const [flat, out] = [Math.sqrt(1 - rise * rise), rng() ** 0.7];
    seeds.set([Math.cos(turn) * flat * out, rise * out, Math.sin(turn) * flat * out, rng()], i * 4);
  }
  const wings = [0, 0, 0.2, 0, 0, -0.16, 0.34, 0, -0.06, 0, 0, 0.2, -0.34, 0, -0.06, 0, 0, -0.16];
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(wings, 3));
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      attribute vec4 seed;
      vec3 heart(float t) {
        return vec3(-26.0 + 24.0 * sin(t * 0.11), 14.5 + 2.4 * sin(t * 0.31), -60.0 + 6.0 * sin(t * 0.22 + 1.0));
      }
      void main() {
        float late = time - length(seed.xyz) * 0.7;
        vec3 middle = heart(late);
        vec3 way = normalize(heart(late + 0.4) - middle + vec3(0.12 * sin(late * 0.9), 0.0, 0.12 * cos(late * 0.9)));
        float squeeze = 0.72 + 0.4 * sin(late * 0.47), roll = late * 0.33;
        vec3 body = seed.xyz * vec3(13.0 * squeeze, 3.4 / squeeze, 6.5);
        body.xz = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * body.xz;
        body.y += 1.5 * sin(body.x * 0.5 + late * 0.9);
        vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), way));
        float flap = abs(position.x) * 1.1 * sin(time * 15.0 + seed.w * 40.0);
        vec3 at = middle + body + (side * position.x + way * position.z + vec3(0.0, flap, 0.0)) * 0.95;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(0.012, 0.03, 0.036, 1.0); }',
  });
  const flock = new THREE.Mesh(geometry, material);
  flock.name = 'starlings';
  flock.frustumCulled = false;
  group.add(flock);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}

export function buildFlights(group: THREE.Group, fine: boolean) {
  const flights = [ships(group, fine), starlings(group, fine)];
  return (t: number) => {
    for (const fly of flights) fly(t);
  };
}
