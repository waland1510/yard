import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import { noise, vertexShader } from './night-shaders';
import { palaceFlag, palaceFront } from './palace-front';
import { palaceGates } from './palace-gates';
import { palaceGrounds } from './palace-grounds';
import { palaceGuards } from './palace-guards';
import { metalFinishes } from './palace-ironwork';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';

function evening(group: THREE.Group) {
  const time = { value: 0 };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(230, 107),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    ${noise}
    void main(){
      vec2 p=(vUv-vec2(.5,0.))*vec2(2.3,1.07);
      vec2 q=p*vec2(3.4,20.)+vec2(.022*time,0.);
      q.y+=noiseAt(q*.43);
      float n=noiseAt(q)*.59+noiseAt(q*2.06)*.25+noiseAt(q*4.6)*.12+noiseAt(q*8.9)*.04;
      float cloud=smoothstep(.42,.71,n);
      vec3 hue=mix(vec3(1.,.312,.098),vec3(.057,.042,.184),smoothstep(.27,.62,p.y+.106*n));
      float star=step(.985,hash(floor(p*96.)))*(1.-smoothstep(.016,.123,length(fract(p*96.)-.5)))*smoothstep(.41,.75,p.y);
      float fade=smoothstep(0.,.15,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.71,.99,vUv.y));
      gl_FragColor=vec4(mix(hue,vec3(1.5,1.2,.79),star),fade*max(.72*cloud,star));
    }`,
    })
  );
  sky.position.set(0, 53.5, -100);
  group.add(sky);
  const paving = new THREE.PlaneGeometry(124, 49);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 26, uv.getY(i) * 10);
  const stone = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x797386, roughness: 0.498 })
  );
  stone.rotation.x = -Math.PI / 2;
  stone.position.set(0, 0.073, -29.83);
  stone.receiveShadow = true;
  group.add(stone);
  const wet = new THREE.Mesh(
    new THREE.PlaneGeometry(47, 29),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      blending: THREE.AdditiveBlending,
      fragmentShader: `
    varying vec2 vUv;
    ${noise}
    void main(){
      vec2 p=vec2((vUv.x-.5)*47.,vUv.y*29.);
      float grain=noiseAt(p*vec2(11.,64.));
      float puddle=noiseAt(p*vec2(1.53,5.13))*.45+grain*.55;
      float x=abs(p.x+.53*(grain-.5)+.46*(puddle-.5));
      float lamp=exp(-abs(x-.362*p.y)*3.4)+exp(-abs(x-.826*p.y)*3.4);
      float gate=exp(-x*.84);
      float red=exp(-abs(x-.221*p.y)*4.)*(1.-smoothstep(8.,10.,p.y));
      vec3 light=vec3(1.62,.745,.156)*(lamp+.6*gate)+vec3(.96,.021,.043)*red;
      gl_FragColor=vec4(light,(.05+.74*smoothstep(.22,.886,puddle))*smoothstep(1.5,4.2,p.y)*(1.-smoothstep(12.,21.,p.y)));
    }`,
    })
  );
  wet.position.set(0, 0.082, -14.5);
  wet.rotation.x = -Math.PI / 2;
  group.add(wet);
  return time;
}

function plainPalace(group: THREE.Group, textures: THREE.Texture[]) {
  const halo = lampHalo();
  textures.push(halo);
  const sky = evening(group);
  palaceFront(group, textures);
  const { block, round, cube, addTo } = landmarkDetails();
  const paint = (color: number, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.52 });
  const iron = paint(0x141522, 0x070711);
  const stone = paint(0xe9d4ad, 0x54352f);
  const marble = paint(0xffe7c2, 0x774525);
  const bronze = paint(0x795739, 0x391c0a);
  const gold = paint(0xffc13a, 0x984e09);
  const green = paint(0x173c32, 0x061411);
  const flowers = [paint(0xcc0836, 0x770817), paint(0xffb344, 0x903515), marble];
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.14, 1.73, 0.432) });
  const globe = new THREE.SphereGeometry(1, 14, 10);
  const taper = new THREE.CylinderGeometry(0.389, 1, 1, 8);
  const finial = new THREE.OctahedronGeometry(1);
  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const rng = makeRng(102);
  const halos: number[] = [];
  function lantern(x: number, y: number, z: number, w: number) {
    block(iron, x, y, z, 0.27 * w, 0.183 * w, 0.273 * w, 0, round);
    block(flame, x, y + 0.529 * w, z, 0.367 * w, 0.479 * w, 0.367 * w, 0, globe);
    block(iron, x, y + 0.968 * w, z, 0.276 * w, 0.186 * w, 0.276 * w, 0, taper);
    block(gold, x, y + 1.161 * w, z, 0.091 * w, 0.187 * w, 0.091 * w, 0, finial);
    halos.push(x, y + 0.51 * w, z + 0.395 * w);
  }
  for (const side of [-1, 1]) {
    block(stone, 17.32 * side, 0.198, -14.69, 22.86, 0.373, 0.74);
    for (const offset of [5.402, 11.071, 18.64, 27.54]) {
      const x = side * offset;
      const z = -14.69;
      const h = offset < 6 ? 5.431 : 4.171;
      block(stone, x, h * 0.5, z, 1.435, h, 1.563);
      for (const y of [0.251, 0.739, h - 0.694, h - 0.315, h]) {
        block(marble, x, y, z, y === h ? 1.973 : 1.677, 0.209, y === h ? 2.036 : 1.754);
      }
      block(bronze, x, h * 0.503, z + 0.812, 0.949, h - 2.264, 0.105);
      block(iron, x, h * 0.503, z + 0.884, 0.808, h - 2.406, 0.047);
      for (const s of [-1, 1]) {
        block(gold, x + 0.276 * s, h * 0.503, z + 0.931, 0.038, h - 2.801, 0.049);
        block(gold, x, h * 0.503 + (s * (h - 2.801)) / 2, z + 0.931, 0.586, 0.046, 0.049);
      }
      block(gold, x, h * 0.503, z + 0.949, 0.242, 0.519, 0.094, 0, finial);
      block(iron, x, h + 0.262, z, 0.441, 0.329, 0.441, 0, round);
      block(gold, x, h + 0.431, z, 0.292, 0.128, 0.292, 0, round);
      lantern(x, h + 0.528, z, 1.238);
      if (offset < 20)
        markLamp(group, { colour: 0xffc070, intensity: 0.7, reach: 11, size: 0.5 }, { x, y: h + 1.2, z });
      if (offset < 6) {
        for (const s of [-1, 1]) {
          block(iron, x + s * 0.478, h + 0.517, z, 1.106, 0.086, 0.09, 0, cube, s * 0.18);
          lantern(x + s * 0.946, h + 0.638, z, 0.792);
        }
      }
    }
    // Dark sentry boxes and clipped yews outside the gilded perimeter.
    const x = side * 7.399;
    block(iron, x, 1.646, -13.109, 1.689, 3.132, 1.996);
    block(bronze, x, 1.44, -12.099, 1.324, 2.622, 0.06);
    block(iron, x, 1.415, -12.036, 1.192, 2.481, 0.093);
    block(gold, x, 3.149, -13.089, 1.853, 0.073, 2.123);
    block(iron, x, 3.499, -13.089, 1.45, 0.657, 1.563, Math.PI / 4, new THREE.ConeGeometry(1, 1, 4));
    block(gold, x, 2.941, -12.091, 0.114, 0.142, 0.079, 0, globe);
    for (let i = 0; i < 11; i++) {
      const u = side * (11.25 + 2.52 * i);
      block(green, u, 1.051, -20, 2.419, 1.264, 1.773, 0, foliage);
      if (i % 2 === 0) {
        block(bronze, u, 2.166, -20, 0.173, 3.366, 0.178, 0, round);
        block(green, u, 3.76, -20, 1.635, 2.063, 1.643, 0, foliage);
      }
    }
    block(stone, side * 48.9, 1.4, -29.78, 0.42, 2.8, 22.85);
    block(marble, side * 48.9, 2.88, -29.78, 0.66, 0.16, 22.85);
    for (let i = 0; i < 6; i++) {
      const deep = -40.8 + i * 4.41;
      block(stone, side * 48.9, 1.57, deep, 0.8, 3.14, 0.8);
      block(marble, side * 48.9, 3.22, deep, 1, 0.16, 1);
      block(marble, side * 48.9, 3.54, deep, 0.29, 0.29, 0.29, 0, globe);
    }
    for (let i = 0; i < 11; i++)
      block(
        green,
        side * (50.8 + (i % 2) * 0.7),
        2.9,
        -39.4 + i * 1.95,
        1.5,
        1.5 + ((i * 5) % 7) * 0.13,
        1.5,
        0,
        foliage
      );
    for (let j = 0; j < 95; j++) {
      const u = side * (8.61 + rng() * 8.96);
      const z = -12.97 + 1.422 * rng();
      block(green, u, 0.353, z, 0.413, 0.297, 0.359, 0, foliage);
      block(flowers[j % 3], u, 0.553 + rng() * 0.21, z, 0.137, 0.136, 0.123, 0, globe);
    }
    markLamp(group, { colour: 0xffbf65, intensity: 0.28, reach: 9 }, { x: side * 4.82, y: 3.62, z: -11.57 });
  }
  const points = new THREE.BufferGeometry();
  points.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
  group.add(
    new THREE.Points(
      points,
      new THREE.PointsMaterial({
        map: halo,
        size: 6.81,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  addTo(group);
  return (t: number) => {
    sky.value = t;
  };
}

export const buildBuckinghamPalace = (quality?: QualityTier) => atOnce(raiseBuckinghamPalace(quality));

export function* raiseBuckinghamPalace(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'buckingham-palace';
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const textures: THREE.Texture[] = [];
  const finishes = quality === 'high' ? metalFinishes() : null;
  yield;
  const air = finishes ? yield* palaceGrounds(group, finishes) : plainPalace(group, textures);
  const flag = palaceFlag(group, textures, finishes !== null);
  yield;
  const gate = palaceGates(group, textures, finishes);
  const parade = palaceGuards(group, quality);
  yield;
  markLamp(group, { colour: 0xffdfa3, intensity: 0.13, reach: 6 }, { x: 0, y: 3.321, z: -6.96 });
  function pose(t: number) {
    flag(t);
    gate(t);
    parade(t);
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      air(t);
      pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
