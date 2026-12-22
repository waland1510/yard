import * as THREE from 'three';
import { CROSSING } from '../core/portobello-waltz';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { noise, vertexShader } from './night-shaders';
import { portobelloCycle } from './portobello-cycle';
import { portobelloMarket } from './portobello-market';
import { portobelloRoad } from './portobello-road';
import { makeRng } from './rng';
import { streetCrowd } from './street-crowd';

function paving(group: THREE.Group) {
  const time = { value: 0 };
  const slabs = new THREE.PlaneGeometry(82, 22);
  const uv = slabs.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 82 * 0.218, uv.getY(i) * 22 * 0.218);
  const street = new THREE.Mesh(
    slabs,
    new THREE.MeshStandardMaterial({
      map: makePavingTexture(),
      color: 0xffebd3,
      roughness: 0.86,
    })
  );
  street.receiveShadow = true;
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0.078, -16.31);
  group.add(street);

  // Moving dapples between the larger shadows cast by branches and stalls.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(82, 22),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.MultiplyBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*82.,vUv.y*22.+5.31);
        vec2 q=p*.84+vec2(.14*sin(.812*time+p.y),.08*cos(.697*time+p.x));
        float leaves=.46*noiseAt(q)+.34*noiseAt(q*3.8)+.2*noiseAt(q*7.1);
        float dapple=smoothstep(.368,.621,leaves);
        float edge=smoothstep(1.,7.,abs(p.x+.41*(p.y-9.)));
        float light=mix(1.,dapple,.33+.67*edge);
        float stall=1.-smoothstep(.64,1.26,length(vec2((abs(p.x)-5.22)*.39,(p.y-12.68)*.79)));
        float shadow=max(stall,smoothstep(16.1,19.38,p.y));
        vec3 sun=mix(vec3(.54,.56,.69),vec3(1.),light);
        vec3 color=sun*(1.-shadow*.41);
        gl_FragColor=vec4(color,1.);
      }`,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.08, -16.31);
  group.add(ground);
  return time;
}

// Shafts of light pass in front of the shop windows but behind the rider.
function morningLight(group: THREE.Group, time: { value: number }) {
  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 12),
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
        vec2 p=(vUv-vec2(.33,.72))*vec2(20.,12.);
        float r=length(p);
        float glow=.45*exp(-.5*r)+.54*exp(-2.2*r);
        float ray=(p.x+.74*p.y)/(1.+.16*r);
        float flicker=noiseAt(vec2(4.92*ray,.29*time));
        float shafts=smoothstep(.39,.84,flicker)*(1.-smoothstep(.48,2.4,abs(ray)));
        float strength=glow+.16*shafts*smoothstep(0.,2.,-p.y);
        gl_FragColor=vec4(1.,.74,.38,strength*(1.-smoothstep(3.,8.5,r)));
      }`,
    })
  );
  light.position.set(-2, 4.6, -8.57);
  group.add(light);
}

function cherryTrees(group: THREE.Group) {
  const { block, round, addTo } = landmarkDetails();
  const rng = makeRng(2059);
  const paint = (color: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.119 });
  const bark = paint(0x592f2b);
  const leaf = paint(0x55783b);
  const pink = [0xf8859d, 0xff9caa, 0xffc2ce, 0xffe2d9].map(paint);
  const clump = new THREE.IcosahedronGeometry(1, 1);
  const bud = new THREE.IcosahedronGeometry(1, 0);
  const trunk = new THREE.CylinderGeometry(0.56, 1, 1, 9);
  const rim = paint(0x99513a);
  const planter = new THREE.CylinderGeometry(1, 0.84, 1, 16);
  const garden = makeRng(5902);
  const fallen = new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2);
  for (const s of [-1, 1]) {
    const x = 7.374 * s;
    const z = -9.784;
    block(bark, x - s * 0.24, 1.8, z, 0.408, 3.55, 0.424, 0, trunk, s * 0.143);
    block(rim, x, 0.258, z, 0.86, 0.369, 0.86, 0, planter);
    block(rim, x, 0.431, z, 0.91, 0.102, 0.91, 0, round);
    for (let j = 0; j < 52; j++) {
      const a = j * 2.4;
      const radius = 0.456 + 0.319 * garden();
      const dx = x + radius * Math.cos(a);
      const dz = z + radius * Math.sin(a);
      const y = 0.484 + 0.099 * garden();
      block(leaf, dx, y, dz, 0.217, 0.123, 0.175, a, bud);
      block(pink[j % 4], dx, y + 0.115, dz, 0.086, 0.078, 0.086, a, bud);
    }
    for (let i = 0; i < 11; i++) {
      const reach = 1.17 + rng() * 4.472;
      const height = 4.78 + rng() * 3.72;
      const u = x - s * (reach + 0.491);
      const len = Math.hypot(reach, height - 3.36);
      const depth = z + 0.19 * rng();
      block(
        bark,
        x - s * (0.491 + reach / 2),
        (height + 3.36) / 2,
        depth,
        0.189,
        len,
        0.168,
        0,
        trunk,
        s * Math.atan2(reach, height - 3.36)
      );
      for (let j = 0; j < 7; j++) {
        const dx = u + (rng() - 0.5) * 3.115;
        const dy = height + (rng() - 0.5) * 1.388;
        const dz = depth + (rng() - 0.5) * 2.73;
        const r = 0.48 + 0.481 * rng();
        block(pink[i % 3], dx, dy, dz, r, r * 0.821, r * 0.979, 0, clump);
        for (let k = 0; k < 24; k++) {
          const angle = rng() * Math.PI * 2;
          const h = 2 * rng() - 1;
          const width = r * Math.sqrt(1 - h * h);
          const size = 0.119 + 0.172 * rng();
          block(
            k % 11 === 0 ? leaf : pink[k % 4],
            dx + width * Math.cos(angle),
            dy + r * h * 0.822,
            dz + width * Math.sin(angle),
            size,
            size * 0.876,
            size,
            angle,
            bud
          );
        }
      }
    }
    for (let i = 0; i < 194; i++) {
      block(
        pink[i % 4],
        s * (rng() * 8.411),
        0.086 + 0.002 * rng(),
        -5.633 - rng() * 7.631,
        0.046,
        0.039,
        0.026,
        rng() * Math.PI,
        fallen
      );
    }
  }
  const trees = new THREE.Group();
  addTo(trees);
  for (const mesh of trees.children) {
    if (mesh instanceof THREE.Mesh) mesh.castShadow = mesh.geometry === clump || mesh.geometry === trunk;
  }
  group.add(trees);

  const petals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), 172);
  petals.name = 'cherry-petals';
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petals.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, -9), 16);
  group.add(petals);
  const paths = Array.from({ length: petals.count }, (_, i) => {
    petals.setColorAt(i, pink[i % 4].color);
    return {
      x: (i % 2 ? 1 : -1) * (1.456 + rng() * 6.39),
      z: -5.41 - rng() * 7.178,
      phase: rng(),
      period: 6 + 5 * rng(),
      size: 0.029 + rng() * 0.041,
    };
  });
  const part = new THREE.Object3D();
  return (t: number) => {
    paths.forEach(({ x, z, phase, period, size }, i) => {
      const u = (t / period + phase) % 1;
      const turn = i + u * 29;
      const fall = Math.min(1, u / 0.85);
      const breeze = 0.768 * Math.sin(1.144 * t);
      const w = size * Math.min(1, u * 9, (1 - u) * 10);
      part.position.set(
        x + u * (breeze - 1.874) + 0.452 * Math.sin(turn),
        0.097 + (1 - fall) * (6.511 + 0.541 * Math.sin(turn)),
        z + 0.369 * Math.cos(turn)
      );
      part.rotation.set(Math.PI / 2 + Math.sin(turn * 1.47) * (1 - fall), turn * 0.691, 0.164 * Math.cos(turn), 'YXZ');
      part.scale.set(w, w * 0.547, 0.009);
      part.updateMatrix();
      petals.setMatrixAt(i, part.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  };
}

function bunting(group: THREE.Group) {
  const { block, addTo } = landmarkDetails();
  const twine = new THREE.MeshBasicMaterial({ color: 0x6c5148 });
  const pennant = new THREE.ConeGeometry(1, 1, 4).rotateZ(Math.PI);
  const colours = [0xee464d, 0x13998d, 0xffb319, 0xfff4d7, 0x4982ba].map(
    (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.108 })
  );
  const sag = (i: number) => 6.691 + 0.022 * i * i;
  for (let i = -11; i <= 11; i++) {
    const dy = sag(i + 1) - sag(i);
    const x = i * 0.848;
    block(
      twine,
      x + 0.424,
      sag(i) + dy / 2,
      -14.68,
      Math.hypot(0.848, dy),
      0.024,
      0.021,
      0,
      undefined,
      Math.atan2(dy, 0.848)
    );
    block(colours[(i + 11) % 5], x, sag(i) - 0.286, -14.68, 0.293, 0.589, 0.044, 0, pennant, 0.048 * i);
  }
  addTo(group);
}

export function buildNottingHill() {
  const group = new THREE.Group();
  group.name = 'notting-hill';
  group.rotation.y = -Math.PI / 2;
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ground = paving(group);
  morningLight(group, ground);
  portobelloRoad(group, textures);
  portobelloMarket(group, textures);
  bunting(group);
  const flutter = cherryTrees(group);
  const pedal = portobelloCycle(group);
  const walk = streetCrowd(group, {
    seed: 59,
    count: 23,
    shopping: true,
    path: (x, lane) => ({
      depth: 14.671 + lane * 1.249 + 0.426 * Math.sin(x * 0.414),
      slope: 0.176364 * Math.cos(x * 0.414),
    }),
  });
  function pose(t: number) {
    ground.value = t;
    pedal(t);
    flutter(t);
    walk(t * 0.857);
  }
  pose(reduced ? CROSSING : 0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
