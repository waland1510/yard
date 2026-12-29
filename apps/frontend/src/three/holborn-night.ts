import * as THREE from 'three';
import { type LampMark, markLamp } from './lamp-light';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

// Two pairs of lanterns frame the entrance and illuminate the stonework.
export const LAMPS = [new THREE.Vector2(5.72, 8.65), new THREE.Vector2(3.78, 16.65)];

const COURT = 28.4;

export function holbornNight(group: THREE.Group) {
  const time = { value: 0 };
  function layer(name: string, w: number, h: number, y: number, z: number, fragment: string) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        uniforms: { time, lamps: { value: LAMPS } },
        transparent: true,
        depthWrite: false,
        vertexShader,
        fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      uniform vec2 lamps[2];
      ${noise}
      ${fragment}`,
      })
    );
    plane.name = name;
    plane.position.set(0, y, z);
    group.add(plane);
    return plane;
  }

  layer(
    'holborn-moon',
    174,
    88,
    44,
    -68,
    `
    void main(){
      vec2 p=vUv*vec2(174.,88.);
      vec2 lunar=(p-vec2(59.5,47.))*vec2(.97,.93);
      float d=length(lunar);
      float halo=exp(-d*.105);
      float moon=1.-smoothstep(3.55,3.69,d);
      vec2 q=p*vec2(.055,.21)+vec2(time*.039,0.);
      q.y+=noiseAt(q*.47);
      float vapour=noiseAt(q)*.54+noiseAt(q*2.21)*.26+noiseAt(q*4.7)*.14+noiseAt(q*10.3)*.06;
      float haze=smoothstep(.4,.78,vapour);
      vec3 light=vec3(.66,.9,1.)*(halo*.87+moon*(1.72-.56*noiseAt(p)));
      vec3 cloud=mix(vec3(.011,.034,.059),vec3(.34,.52,.67),halo)*vapour;
      float edge=smoothstep(0.,.12,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.68,1.,vUv.y));
      gl_FragColor=vec4(mix(light,cloud,haze*.85),edge*max(haze*.88,min(1.,moon+halo*3.)));
    }`
  );

  // Wisps rise from the chimney pots behind each wing.
  for (const side of [-1, 1]) {
    const smoke = layer(
      'chimney-smoke',
      7,
      7.6,
      18.8,
      -25.69,
      `
      void main(){
        float y=vUv.y;
        vec2 p=vec2(vUv.x*5.,y*3.9-time*.21);
        float n=noiseAt(p)+.48*noiseAt(p*2.24)+.21*noiseAt(p*4.65);
        float trail=abs(vUv.x-.5-.31*y*y-.175*y*(n-.82));
        float w=1.-smoothstep(0.,.071+.34*y,trail);
        gl_FragColor=vec4(.08,.13,.19,w*n*.56*(1.-smoothstep(.03,.99,y)));
      }`
    );
    smoke.position.x = side * 10.14;
  }
  for (const depth of [32, 18, 11, 6]) {
    const h = depth * 0.2;
    // Any wider, and it would come out on the far side of the houses.
    const wide = Math.min(depth * 2.9, COURT);
    layer(
      'court-mist',
      wide,
      h,
      h / 2,
      -depth,
      `
      void main(){
        vec2 p=vec2(vUv.x*${((13 * wide) / (depth * 2.9)).toFixed(2)}-time*${(0.049 + depth * 0.003).toFixed(3)},vUv.y*2.2+${depth}.);
        p.y+=.38*noiseAt(p*.93);
        float curls=noiseAt(p)+.56*noiseAt(p*2.14-time*.06)+.25*noiseAt(p*4.5);
        float w=smoothstep(.29,1.48,curls)*(1.-smoothstep(.0,.97,vUv.y))*smoothstep(.0,.3,vUv.y);
        w*=smoothstep(0.,.12,min(vUv.x,1.-vUv.x))*smoothstep(2.,11.,1./gl_FragCoord.w);
        gl_FragColor=vec4(.24,.43,.49,w*${(0.18 + depth * 0.012).toFixed(3)});
      }`
    );
  }

  // Project the lanterns through the camera onto wet cobbles. Break each
  // reflection into short streaks following the irregular surface of the setts.
  const wet = layer(
    'gaslight-reflections',
    36,
    30,
    0.083,
    -15,
    `
    void main(){
      vec2 p=vec2((vUv.x-.5)*36.,vUv.y*30.);
      float grain=noiseAt(p*vec2(9.,89.));
      float rain=noiseAt(p*vec2(1.6,6.4));
      float wet=smoothstep(.23,.83,grain*.54+rain*.46);
      float x=abs(p.x)+(grain-.5)*.52+(rain-.5)*.37;
      float amber=0.;
      for(int i=0;i<2;i++){
        vec2 lamp=lamps[i];
        float dx=abs(x-lamp.x*p.y/lamp.y);
        float strength=1.+.058*sin(time*7.+lamp.x)+.037*sin(time*17.2+lamp.y);
        amber+=strength*exp(-dx*4.2)*smoothstep(.12,.42,p.y/lamp.y)*(1.-smoothstep(.88,1.22,p.y/lamp.y));
      }
      float moon=exp(-abs(x)*.76)*smoothstep(1.,12.,p.y);
      vec3 glow=vec3(1.6,.55,.092)*amber+vec3(.11,.31,.49)*moon;
      gl_FragColor=vec4(glow,(.06+wet*.73)*smoothstep(.65,3.6,p.y));
    }`
  );
  wet.rotation.x = -Math.PI / 2;
  wet.material.blending = THREE.AdditiveBlending;

  const lights: LampMark[] = [];
  for (const lamp of LAMPS) {
    for (const side of [-1, 1]) {
      const spot = { x: side * lamp.x, y: 3.35, z: -lamp.y };
      lights.push(markLamp(group, { colour: 0xffa04a, intensity: 0.8, reach: 11 }, spot));
    }
  }

  // A swirl of copper leaves caught between the gate and the kerb.
  const random = makeRng(199);
  const leaf = new THREE.OctahedronGeometry(1);
  const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.64 }), 74);
  leaves.name = 'court-leaves';
  leaves.frustumCulled = false;
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const scatter = Array.from({ length: leaves.count }, (_, i) => {
    leaves.setColorAt(i, new THREE.Color([0xb35816, 0xb97521, 0x6e3118, 0xde9c38][i % 4]));
    return { offset: random(), depth: 6 + random() * 12, spin: random() * 6.28 };
  });
  group.add(leaves);
  const pose = new THREE.Object3D();
  function tick(t: number) {
    time.value = t;
    lights.forEach((light, i) => {
      const a = t + i * 1.37;
      light.intensity =
        (i < 2 ? 0.65 : 1) * (1 + 0.048 * Math.sin(7 * a) + 0.034 * Math.sin(17.2 * a) + 0.021 * Math.sin(a * 28));
    });
    scatter.forEach(({ offset, depth, spin }, i) => {
      const u = (offset + t * (0.036 + 0.003 * spin)) % 1;
      const flight = Math.max(0, Math.sin(u * 12.56 + spin)) ** 3;
      const moving = i < 25;
      const k = moving ? flight : 0;
      pose.position.set(
        ((moving ? u : offset) - 0.5) * 23,
        0.099 + k * (0.22 + spin * 0.21),
        -depth + k * Math.sin(t + spin)
      );
      pose.rotation.set(k * Math.sin(t * 3 + spin) * 2, spin + k * Math.cos(t * 2 + spin), k * 0.74);
      pose.scale.set(0.109, 0.012, 0.055);
      pose.updateMatrix();
      leaves.setMatrixAt(i, pose.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}
