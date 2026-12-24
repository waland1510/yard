import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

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

// Two staggered flocks follow shallow arcs across the churchyard.
// Each bird steers along its path and banks independently between wingbeats.
export function pigeons(group: THREE.Group, pavement?: readonly [number, number][]) {
  const random = makeRng(140);
  const birds = Array.from({ length: 24 }, (_, i) => ({
    high: i < 15,
    delay: random() * 2.6,
    alt: random(),
    offset: random() * 3.4,
    phase: random() * Math.PI * 2,
    scale: 0.73 + random() * 0.4,
  }));
  const resting = pavement ?? [
    [-3.6, 16.1],
    [-2.7, 15.6],
    [-3.15, 17.8],
    [-1.4, 21.6],
    [1.82, 13.75],
    [2.59, 14.21],
    [2.1, 15.32],
    [4.41, 19.7],
  ];
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, -0.115, 0.245, 0.04, -0.155, 0.488, 0.015, -0.056, 0.618, 0, 0.092, 0.33, 0.02, 0.132, 0, 0, 0.091],
      3
    )
  );
  wing.setIndex([0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4]);
  const feathers = new THREE.MeshStandardMaterial({ color: 0x585263, side: THREE.DoubleSide, roughness: 0.86 });
  const wings = new THREE.InstancedMesh(wing, feathers, birds.length * 2);
  const body = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x393542 }),
    birds.length * 3 + resting.length * 4
  );
  body.name = 'cathedral-pigeons';
  wings.name = 'pigeon-wings';
  for (const mesh of [body, wings]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
  }
  const bird = new THREE.Object3D(),
    part = new THREE.Object3D();
  function pose(mesh: THREE.InstancedMesh, i: number, y: number, z: number, w: number, h: number, d: number, roll = 0) {
    part.position.set(0, y, z);
    part.rotation.z = roll;
    part.scale.set(w, h, d);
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
        0.14 * Math.sin(flight + phase),
        high ? -Math.PI / 2 + 0.21 * Math.sin(flight * 0.67) : Math.PI / 2 + 0.37 * Math.cos(flight * 0.69),
        0.23 * Math.sin(phase + t * 1.41),
        'YXZ'
      );
      const edge = THREE.MathUtils.smoothstep(Math.abs(x), high ? 31 : 24, high ? 39 : 30);
      bird.scale.setScalar(scale * Math.max(0.001, 1 - edge));
      bird.updateMatrix();
      pose(body, i * 3, 0, 0, 0.091, 0.1, 0.214);
      pose(body, i * 3 + 1, 0.084, -0.162, 0.071, 0.071, 0.089);
      pose(body, i * 3 + 2, 0.016, 0.204, 0.103, 0.022, 0.155);
      pose(wings, i * 2, 0.038, 0, 1, 1, 1, flap);
      pose(wings, i * 2 + 1, 0.038, 0, 1, 1, 1, Math.PI - flap);
    });
    // A few pigeons peck at the paving in the foreground. Their folded wings
    // and low tails share the flock's body geometry and material.
    resting.forEach(([x, depth], i) => {
      const index = birds.length * 3 + i * 4;
      const peck = Math.max(0, Math.sin(2.3 * t + i * 4.23)) ** 6;
      bird.position.set(x, 0.207, -depth);
      bird.rotation.set(-0.46 * peck, i * 2.36 + 0.1 * Math.sin(t + i), 0, 'YXZ');
      bird.scale.setScalar(1);
      bird.updateMatrix();
      pose(body, index, 0, 0, 0.127, 0.122, 0.21);
      pose(body, index + 1, 0.133 - peck * 0.129, -0.152, 0.078, 0.084, 0.09);
      pose(body, index + 2, 0.013, 0.201, 0.08, 0.036, 0.161);
      pose(body, index + 3, -0.104, 0, 0.041, 0.057, 0.046);
    });
    wings.instanceMatrix.needsUpdate = true;
    body.instanceMatrix.needsUpdate = true;
  };
}
