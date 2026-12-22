import * as THREE from 'three';
import { fountainSpray } from './fountain-spray';
import { landmarkDetails } from './landmark-details';
import { noise, vertexShader } from './night-shaders';

const radius = 5.63;

export function trafalgarFountains(group: THREE.Group) {
  const time = { value: 0 };
  const granite = new THREE.MeshStandardMaterial({ color: 0xb39986, emissive: 0x312235 });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x456664,
    emissive: 0x0b3235,
    metalness: 0.51,
    roughness: 0.38,
  });
  const lip = new THREE.MeshStandardMaterial({ color: 0xf7d7b1, emissive: 0x604542, roughness: 0.33 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 1.76, 3.25) });
  const basin = new THREE.CircleGeometry(radius, 92).rotateX(-Math.PI / 2);
  const tier = new THREE.LatheGeometry(
    [
      [0.24, 0],
      [0.425, 0.176],
      [0.733, 0.235],
      [0.95, 0.42],
      [1, 0.53],
      [1, 0.619],
      [0.936, 0.619],
      [0.88, 0.464],
      [0, 0.428],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    48
  );
  const ring = new THREE.TorusGeometry(1, 0.047, 8, 80).rotateX(Math.PI / 2);
  const curtain = new THREE.CylinderGeometry(1, 1.117, 1, 64, 1, true);
  const poolVertex = `
    varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`;
  const water = new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: poolVertex,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=(vUv-.5)*11.26;
        float r=length(p);
        float wave=noiseAt(p*vec2(4.,13.)+vec2(time*.52,-time*1.6));
        float crest=sin(24.*r-time*6.+wave*2.);
        float foam=smoothstep(.69,.97,wave+.16*crest);
        float splash=exp(-abs(r-2.47)*2.6)+exp(-abs(r-4.45)*3.9);
        vec3 c=mix(vec3(.008,.085,.22),vec3(.013,.69,.96),wave*.57+splash*.52);
        c+=vec3(.17,1.4,1.95)*(foam+.43*exp(-abs(r-5.45)*9.));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const cascade = new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: poolVertex,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        float h=vUv.y;
        vec2 p=vec2(vUv.x*168.,sqrt(1.-h)*5.-time*4.);
        float ribbon=noiseAt(p)+noiseAt(p*vec2(3.,1.9))*.45;
        float veil=smoothstep(.29,.95,ribbon);
        vec3 tint=mix(vec3(.04,.51,.86),vec3(.47,1.57,2.29),veil);
        gl_FragColor=vec4(tint,veil*(.34+.45*h)+.069);
      }`,
  });
  const pools: THREE.Group[] = [];
  const sprays = [-1, 1].map((s) => {
    const pool = new THREE.Group();
    pool.name = 'trafalgar-fountain';
    pools.push(pool);
    group.add(pool);
    const { block, round, addTo } = landmarkDetails();
    block(granite, 0, 0.371, 0, radius + 0.23, 0.637, radius + 0.23, 0, new THREE.CylinderGeometry(1, 1, 1, 92));
    block(lip, 0, 0.7, 0, radius + 0.103, 2.94, radius + 0.103, 0, ring);
    block(water, 0, 0.725, 0, 1, 1, 1, 0, basin);
    block(bronze, 0, 1.954, 0, 0.392, 3.3, 0.392, 0, round);
    block(granite, 0, 0.952, 0, 1.058, 0.534, 1.058, 0, round);
    for (const [y, r, h] of [
      [2.306, 2.187, 1.55],
      [3.794, 1.066, 1.47],
    ]) {
      block(bronze, 0, y - 0.619, 0, r, 1, r, 0, tier);
      block(light, 0, y, 0, r, 0.663, r, 0, ring);
      block(cascade, 0, y - h / 2, 0, r, h, r, 0, curtain);
      block(lip, 0, y - 0.167, 0, r * 0.966, 1.59, r * 0.966, 0, ring);
    }
    block(bronze, 0, 3.916, 0, 0.26, 0.35, 0.26, 0, round);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      block(light, 5.117 * Math.cos(a), 0.733, 5.117 * Math.sin(a), 0.132, 0.071, 0.132, 0, round);
    }
    const spill = new THREE.PointLight(0x16daff, 16, 8.7, 1.8);
    spill.position.set(-s * 1.46, 1.45, 1.749);
    pool.add(spill);
    addTo(pool);
    return fountainSpray(
      pool,
      [
        { count: 8, start: 0.095, end: 0.787, y: 4.026, landing: 3.802, lift: 1.543 },
        { count: 12, start: 1.593, end: 4.45, y: 0.868, landing: 0.733, lift: 2.104 },
        { count: 16, start: 4.95, end: 3.651, y: 0.75, landing: 0.733, lift: 0.816 },
      ],
      0.088
    );
  });
  // On narrow displays the smaller basins sit in the gap beside the
  // pedestal, keeping the upper jets visible above the lions.
  const reflection = { value: 0 };
  function framePools() {
    const narrow = window.innerWidth / window.innerHeight < 0.89;
    const depth = narrow ? 27.14 : 19.86;
    const offset = narrow ? 6.67 : 10.82;
    const width = narrow ? 0.414 : 1;
    pools.forEach((pool, i) => {
      pool.position.set(i ? offset : -offset, 0, -depth);
      pool.scale.set(width, narrow ? 1.361 : 1, width);
    });
    reflection.value = offset / depth;
  }
  framePools();
  window.addEventListener('resize', framePools);
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 24),
    new THREE.ShaderMaterial({
      uniforms: { time, reflection },
      vertexShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    uniform float reflection;
    ${noise}
    void main(){
      vec2 p=vec2((vUv.x-.5)*44.,vUv.y*24.);
      float grain=noiseAt(p*vec2(9.,80.));
      float wet=noiseAt(p*vec2(1.7,4.3));
      float x=abs(p.x+(grain-.5)*.47+(wet-.5)*.55);
      float pool=exp(-abs(x-reflection*p.y)*1.28);
      float lamp=exp(-abs(x-.859*p.y)*3.6);
      float column=exp(-x*1.73);
      float shimmer=.68+.45*noiseAt(p*vec2(3.,19.)-time*.82);
      vec3 glow=vec3(.026,.71,1.3)*pool*shimmer+vec3(1.2,.49,.107)*(lamp+.54*column);
      gl_FragColor=vec4(glow,(.037+.69*smoothstep(.25,.82,wet*.44+grain*.56))*smoothstep(1.,4.,p.y)*(1.-smoothstep(13.,20.,p.y)));
    }`,
    })
  );
  sheen.name = 'twilight-reflections';
  sheen.position.set(0, 0.077, -12);
  sheen.rotation.x = -Math.PI / 2;
  group.add(sheen);
  return {
    tick(t: number) {
      time.value = t;
      sprays[0](t);
      sprays[1](t + 0.368);
    },
    dispose() {
      window.removeEventListener('resize', framePools);
    },
  };
}
