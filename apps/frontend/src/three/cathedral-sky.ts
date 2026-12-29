import * as THREE from 'three';
import { underRoof } from './ground-cover';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { pigeon, wing } from './street-pigeon';

export function cathedralSky(group: THREE.Group) {
  const time = { value: 0 };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 84),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=(vUv-.5)*vec2(150.,84.);
        float d=length(p);
        vec2 q=p*vec2(.045,.34)+vec2(time*.012,0.);
        q.y+=noiseAt(q*.6)*1.6;
        float bars=noiseAt(q)*.6+noiseAt(q*2.3)*.28+noiseAt(q*5.1)*.12;
        float veil=smoothstep(.42,.74,bars);
        float rim=smoothstep(.34,.5,bars)*(1.-smoothstep(.5,.66,bars));
        float disc=1.-smoothstep(1.72,1.92,d);
        float near=exp(-d*.21), wide=exp(-d*.066);
        vec3 light=vec3(1.,.47,.13)*(near*1.9+wide*.5);
        light*=1.-.62*veil;
        light+=vec3(1.,.36,.12)*rim*wide*1.1;
        light+=vec3(14.,9.4,4.6)*disc*(1.-.72*veil*(1. - smoothstep(-1.4, .6, p.y)));
        float edge=smoothstep(0.,.3,min(vUv.x,1.-vUv.x))*smoothstep(0.,.3,min(vUv.y,1.-vUv.y));
        gl_FragColor=vec4(light*edge,1.);
      }`,
    })
  );
  sky.name = 'cathedral-sunset';
  sky.position.set(-61.5, 39.5, -80);
  group.add(sky);
  const fly = pigeons(group);
  fly(0);
  return (t: number) => {
    time.value = t;
    fly(t);
  };
}

const FLYING = 24;
const PAVEMENT: readonly (readonly [number, number])[] = [
  [-3.6, 16.1],
  [-2.7, 15.6],
  [-2.2, 16.9],
  [-5.4, 19.6],
  [1.82, 13.75],
  [2.59, 14.21],
  [2.1, 15.32],
  [4.41, 19.1],
];

// Two staggered flocks follow shallow arcs across the churchyard.
// Each bird steers along its path and banks independently between wingbeats.
export function pigeons(group: THREE.Group, pavement = PAVEMENT) {
  const random = makeRng(140);
  const birds = Array.from({ length: FLYING }, (_, i) => ({
    high: i < 15,
    delay: random() * 2.6,
    alt: random(),
    offset: random() * 3.4,
    phase: random() * Math.PI * 2,
    scale: 0.73 + random() * 0.4,
  }));
  const plumage = new THREE.MeshStandardMaterial({ color: 0x7f8593, vertexColors: true, roughness: 0.78 });
  const feathers = new THREE.MeshStandardMaterial({
    color: 0x7f8593,
    vertexColors: true,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const flock = new THREE.InstancedMesh(pigeon('far'), plumage, FLYING);
  const wings = new THREE.InstancedMesh(wing('far'), feathers, FLYING * 2);
  const resting = new THREE.InstancedMesh(pigeon('near'), plumage, pavement.length);
  flock.name = 'cathedral-pigeons';
  wings.name = 'pigeon-wings';
  resting.name = 'resting-pigeons';
  resting.castShadow = true;
  // A world that does without the flock takes these away with it.
  flock.add(resting);
  group.add(flock, wings);
  for (const mesh of [flock, wings, resting]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    underRoof(mesh.material).userData.surface = 'none';
  }
  const bird = new THREE.Object3D();
  const part = new THREE.Object3D();
  function pose(mesh: THREE.InstancedMesh, i: number, side: number, roll: number) {
    part.position.set(side * 0.05, 0.04, 0);
    part.rotation.z = side * roll;
    part.scale.set(side * 1.9, 1, 1.5);
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix.premultiply(bird.matrix));
  }
  return (t: number) => {
    birds.forEach(({ high, delay, alt, offset, phase, scale }, i) => {
      const flight = THREE.MathUtils.euclideanModulo(t - delay + (high ? 3.62 : 8.24), high ? 14 : 16);
      const x = high ? flight * 5.7 - 39 : 30 - flight * 5.15;
      const z = high ? -25 + offset + 1.8 * Math.cos(flight * 0.67) : -18 + offset + 2.9 * Math.sin(flight * 0.69);
      const y = high
        ? 11.9 + alt * 4.5 + 2.64 * Math.sin(flight * 0.39)
        : 2.96 + alt * 2.26 + flight * 0.9 + 1.92 * Math.sin(flight * 0.73);
      const beat = phase + t * (23 + alt * 4);
      const flap = 0.12 + Math.sin(beat) * 0.96 * THREE.MathUtils.smoothstep(Math.sin(t * 2.9 + phase), -0.74, 0.21);
      bird.position.set(x, y + 0.053 * Math.sin(beat), z);
      bird.rotation.set(
        -0.14 * Math.sin(flight + phase),
        high ? Math.PI / 2 + 0.21 * Math.sin(flight * 0.67) : -Math.PI / 2 + 0.37 * Math.cos(flight * 0.69),
        -0.23 * Math.sin(phase + t * 1.41),
        'YXZ'
      );
      const edge = THREE.MathUtils.smoothstep(Math.abs(x), high ? 31 : 24, high ? 39 : 30);
      bird.scale.setScalar(scale * Math.max(0.001, 1 - edge));
      bird.updateMatrix();
      part.position.set(0, -0.13, 0);
      part.rotation.z = 0;
      part.scale.setScalar(1);
      part.updateMatrix();
      flock.setMatrixAt(i, part.matrix.premultiply(bird.matrix));
      pose(wings, i * 2, 1, flap);
      pose(wings, i * 2 + 1, -1, flap);
    });
    pavement.forEach(([x, depth], i) => {
      const peck = Math.max(0, Math.sin(2.3 * t + i * 4.23)) ** 6;
      bird.position.set(x, 0.065, -depth);
      bird.rotation.set(0.75 * peck, i * 2.36 + 0.1 * Math.sin(t + i), 0, 'YXZ');
      bird.scale.setScalar(1.12);
      bird.updateMatrix();
      resting.setMatrixAt(i, bird.matrix);
    });
    for (const mesh of [flock, wings, resting]) mesh.instanceMatrix.needsUpdate = true;
  };
}
