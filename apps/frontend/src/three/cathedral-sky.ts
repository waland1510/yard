import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

export function cathedralSky(group: THREE.Group) {
  const time = { value: 0 };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(216, 96),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      float cloud(vec2 p){
        return noiseAt(p)*.56+noiseAt(p*2.12)*.27+noiseAt(p*4.58)*.12+noiseAt(p*9.22)*.05;
      }
      void main(){
        vec2 p=(vUv-vec2(.5,0.))*vec2(2.7,1.2);
        vec2 s=p-vec2(-.666,.556);
        float d=length(vec2(s.x+.19*s.y,.90*s.y));
        float sun=1.-smoothstep(.071,.074,d);
        vec2 q=p*vec2(3.8,18.)+vec2(time*.026,0.);
        q.y+=noiseAt(q*.42)*1.37;
        float belt=cloud(q);
        float edge=cloud(q-vec2(.04,.23));
        float mist=smoothstep(.39,.78,belt);
        float rays=noiseAt(normalize(s+vec2(.001))*14.+vec2(.03*time,0.));
        vec3 mauve=mix(vec3(.64,.098,.061),vec3(.085,.027,.115),smoothstep(.27,.91,p.y));
        vec3 cloudTint=mix(mauve,vec3(1.,.38,.12),smoothstep(.38,.64,edge)*.8);
        cloudTint+=vec3(1.3,.64,.29)*max(0.,edge-belt)*3.;
        float falloff=exp(-3.93*d);
        vec3 glow=vec3(1.,.37,.056)*(falloff*(1.46+.85*rays)+exp(-d*12.)*4.);
        float bank=1.-smoothstep(.91,1.18,p.y);
        float fade=bank*smoothstep(.0,.22,min(vUv.x,1.-vUv.x))*smoothstep(.06,.27,p.y);
        float alpha=clamp(.79*mist+falloff*2.57+sun,0.,1.);
        vec3 col=cloudTint*.81+glow*(1.-.68*mist)+vec3(4.5,3.1,1.72)*sun;
        gl_FragColor=vec4(col,fade*alpha);
      }`,
    })
  );
  sky.name = 'cathedral-sunset';
  sky.position.set(0, 48, -80);
  group.add(sky);

  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 26),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*32.,vUv.y*26.);
        float grain=noiseAt(p*vec2(6.,69.));
        float broken=noiseAt(p*vec2(1.63,23.))*.53+grain*.47;
        float x=p.x+grain-.5;
        float sun=exp(-abs(x+.665*p.y)*.81);
        float lamps=exp(-abs(abs(x)-.344*p.y)*2.);
        float fade=smoothstep(1.,4.,p.y)*(1.-smoothstep(12.,21.,p.y));
        gl_FragColor=vec4(1.,.53,.147,(1.6*sun+.63*lamps)*smoothstep(.32,.92,broken)*fade);
      }`,
    })
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(0, 0.068, -13);
  group.add(sheen);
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
