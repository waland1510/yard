import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { pigeons } from './cathedral-sky';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { nelsonColumn } from './nelson-column';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';
import { trafalgarFountains } from './trafalgar-fountains';

function twilight(group: THREE.Group) {
  const time = { value: 0 };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(246, 120),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader,
      transparent: true,
      depthWrite: false,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=(vUv-vec2(.5,0.))*vec2(2.46,1.2);
        float edge=smoothstep(0.,.19,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.72,.97,vUv.y));
        vec2 q=p*vec2(3.2,18.)+vec2(.021*time,0.);
        q.y+=noiseAt(q*.44)*1.4;
        float n=noiseAt(q)*.57+noiseAt(q*2.16)*.26+noiseAt(q*4.29)*.124+noiseAt(q*9.3)*.046;
        float cloud=smoothstep(.437,.768,n);
        float d=length((p-vec2(-.463,.54))*vec2(.96,.88));
        float moon=1.-smoothstep(.045,.046,d);
        float halo=exp(-d*9.7);
        vec3 glow=vec3(1.82,1.51,1.12)*moon+vec3(.62,.47,.59)*halo;
        vec3 haze=mix(vec3(1.48,.466,.176),vec3(.064,.063,.194),smoothstep(.27,.68,p.y+n*.04));
        float stars=step(.988,hash(floor(p*98.)))*(1.-smoothstep(.02,.121,length(fract(p*98.)-.5)))*smoothstep(.49,.85,p.y);
        gl_FragColor=vec4(mix(glow+vec3(stars),haze,cloud*.68),edge*max(cloud*.69,min(1.,moon+halo*1.9+stars)));
      }`,
    })
  );
  sky.name = 'trafalgar-sky';
  sky.position.set(0, 60, -100);
  group.add(sky);
  return time;
}

export function buildTrafalgarSquare() {
  const group = new THREE.Group();
  group.name = 'trafalgar-square';
  group.rotation.y = Math.PI;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky = twilight(group);
  const water = trafalgarFountains(group);
  nelsonColumn(group);
  const { block, addTo, round, cube } = landmarkDetails();
  const rng = makeRng(87);
  const paint = (color: number, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.62 });
  const ashlar = paint(0xad9387, 0x221931);
  const stone = paint(0xedc997, 0x442326);
  const dark = paint(0x393347, 0x0c0c16);
  const slate = paint(0x374b64, 0x111729);
  const iron = paint(0x1c1922, 0x080813);
  const gilt = paint(0xd8933e, 0x783f11);
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.39, 0.887, 0.168) });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.39, 0.521, 0.161) });
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.12, 1.092, 0.36) });
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const taper = new THREE.CylinderGeometry(0.808, 1, 1, 20);
  const spire = new THREE.ConeGeometry(1, 1, 8);
  const roof = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);
  const dome = new THREE.SphereGeometry(1, 36, 14, 0, 2 * Math.PI, 0, Math.PI / 2);

  function portico(x: number, z: number, width: number, y: number, height: number, count: number) {
    block(dark, x, y + height / 2, z - 2.46, width, height, 1.73);
    block(stone, x, y + height, z, width + 0.84, 0.95, 4.36);
    block(ashlar, x, y + height + 0.613, z, width + 1.36, 0.38, 4.92);
    block(stone, x, y + height + 1.469, z + 0.951, width * 0.616, 2.696, 1.642, 0, roof);
    block(ashlar, x, y + height + 1.52, z + 1.355, width * 0.49, 1.85, 1.089, 0, roof);
    for (let j = -12; j <= 12; j++)
      block(stone, x + (j * width) / 25, y + height + 0.91, z + 2.071, 0.211, 0.272, 0.27);
    block(gilt, x, y + height + 1.729, z + 2.362, 0.538, 0.538, 0.123, 0, ball);
    for (let i = 0; i < count; i++) {
      const u = x + ((i - (count - 1) / 2) * (width - 1.04)) / (count - 1);
      block(stone, u, y + height * 0.489, z + 1.54, 0.493, height, 0.493, 0, taper);
      for (const h of [0.31, height - 0.735]) {
        block(ashlar, u, y + h, z + 1.54, 0.615, 0.293, 0.615, 0, round);
        block(stone, u, y + h + 0.18, z + 1.54, 1.33, 0.229, 1.33);
      }
      if (i < count - 1) block(warm, u + ((width - 1.04) / (count - 1)) * 0.5, y + 2.93, z - 1.48, 1.31, 5.7, 0.196);
    }
  }

  // The raised terrace and the long, lamp-lit galleries across the north side.
  for (let i = 0; i < 9; i++) block(i % 2 ? stone : ashlar, 0, 0.235 + i * 0.316, -51 - i * 0.396, 143, 0.329, 17);
  for (let i = -6; i <= 6; i++) {
    const x = i * 11.27 - 9.73;
    const y = i % 3 ? 11.84 : 13.87;
    block(ashlar, x, y * 0.5, -60, 11.29, y, 10.14);
    block(stone, x, y, -60, 11.58, 0.408, 10.75);
    block(slate, x, y + 0.625, -60, 11.34, 0.855, 9.81);
    for (const level of [3.47, 5.11, y - 1.12]) block(stone, x, level, -54.76, 11.33, 0.38, 0.58);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 3.45;
      block(dark, u, 7.855, -54.77, 2.15, 4.6, 0.421);
      block(rng() > 0.25 ? warm : dark, u, 7.796, -54.51, 1.83, 4.18, 0.149);
      block(iron, u, 7.82, -54.37, 0.134, 4.38, 0.154);
      block(iron, u, 8.62, -54.37, 1.92, 0.135, 0.154);
      block(stone, u, 10.14, -54.44, 2.69, 0.345, 0.821);
      block(stone, u + 1.52, 7.87, -54.66, 0.44, 5.93, 0.93);
    }
  }
  const gallery = -9.73;
  portico(gallery, -49.2, 23.5, 2.76, 9.41, 8);
  block(ashlar, gallery, 14.294, -57, 5.69, 4.22, 5.69, 0, round);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    const x = gallery + 5.69 * Math.sin(a),
      z = -57 + 5.69 * Math.cos(a);
    block(i % 3 ? gold : dark, x, 14.74, z, 0.884, 2.64, 0.123, a);
    block(stone, x + 0.678 * Math.cos(a), 14.74, z - 0.678 * Math.sin(a), 0.147, 2.971, 0.149, 0, round);
  }
  block(stone, gallery, 16.293, -57, 6.04, 0.437, 6.04, 0, round);
  block(slate, gallery, 16.42, -57, 5.84, 5.178, 5.84, 0, dome);
  const rib = new THREE.TorusGeometry(1, 0.015, 6, 38, Math.PI);
  for (let j = 0; j < 12; j++) block(dark, gallery, 16.42, -57, 5.88, 5.23, 5.88, (j * Math.PI) / 12, rib);
  block(stone, gallery, 22.114, -57, 0.911, 1.51, 0.911, 0, round);
  block(slate, gallery, 22.819, -57, 1.113, 0.761, 1.113, 0, dome);
  block(gilt, gallery, 23.741, -57, 0.092, 1.123, 0.092, 0, round);
  // St Martin's spire stands clear of the gallery roofline.
  portico(30.6, -48.9, 15.45, 2.78, 9.22, 6);
  block(ashlar, 30.6, 15.924, -53, 6.19, 8.52, 6.19);
  for (const y of [16.74, 20.46, 23.36, 25.26])
    block(stone, 30.6, y, -53, y < 21 ? 6.84 : 4.52, 0.44, y < 21 ? 6.84 : 4.52);
  block(dark, 30.6, 18.573, -49.897, 2.297, 2.279, 0.186);
  block(gold, 30.6, 18.574, -49.747, 0.84, 0.84, 0.137, 0, ball);
  block(ashlar, 30.6, 22.87, -53, 2.12, 5.16, 2.12, 0, round);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    block(stone, 30.6 + 2.36 * Math.sin(a), 22.87, -53 + 2.36 * Math.cos(a), 0.207, 4.82, 0.207, 0, round);
  }
  block(slate, 30.6, 29.86, -53, 2.317, 9.42, 2.317, 0, spire);
  block(gilt, 30.6, 34.94, -53, 0.104, 1.578, 0.104, 0, round);
  block(gilt, 30.6, 35.283, -53, 1.084, 0.144, 0.154);

  const halos: number[] = [];
  const halo = lampHalo();
  for (const s of [-1, 1]) {
    for (const [offset, depth, height] of [
      [9.025, 10.53, 4.91],
      [20.36, 28.75, 5.43],
      [24.94, 28.75, 5.43],
      [3.16, 39.46, 5.08],
      [6.92, 39.46, 5.08],
    ]) {
      const x = offset * s,
        z = -depth;
      block(iron, x, height / 2, z, 0.089, height, 0.089, 0, round);
      block(iron, x, 0.64, z, 0.214, 1.223, 0.214, 0, round);
      for (const y of [0.23, 1.24, height - 0.45, height - 0.164]) {
        block(gilt, x, y, z, 0.162, 0.076, 0.162, 0, round);
        block(iron, x, y + 0.111, z, 0.166, 0.149, 0.166, 0, ball);
      }
      for (const a of [-1, 1]) {
        block(iron, x + 0.334 * a, height - 0.12, z, 0.796, 0.108, 0.112, 0, cube, a * 0.591);
        block(iron, x + 0.596 * a, height + 0.125, z, 0.197, 0.13, 0.197, 0, round);
        block(lamp, x + 0.596 * a, height + 0.518, z, 0.318, 0.395, 0.318, 0, ball);
        block(iron, x + 0.596 * a, height + 0.857, z, 0.24, 0.111, 0.24, 0, round);
        block(gilt, x + 0.596 * a, height + 1.013, z, 0.097, 0.153, 0.097, 0, ball);
        halos.push(x + a * 0.596, height + 0.519, z + 0.334);
      }
    }
    const wash = new THREE.PointLight(0xffce91, 15.1, 8.4, 1.71);
    wash.position.set(s * 4.97, 3.471, -13.87);
    group.add(wash);
  }
  const glows = new THREE.BufferGeometry();
  glows.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
  group.add(
    new THREE.Points(
      glows,
      new THREE.PointsMaterial({
        map: halo,
        size: 6.7,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  const uplight = new THREE.PointLight(0xffbe78, 24, 15.2, 1.54);
  uplight.position.set(0, 6.316, -21.28);
  group.add(uplight);

  const paving = new THREE.PlaneGeometry(128, 61);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 25, uv.getY(i) * 12);
  const square = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x605b76, roughness: 0.52 })
  );
  square.rotation.x = -Math.PI / 2;
  square.position.set(0, 0.066, -35.85);
  square.receiveShadow = true;
  group.add(square);
  addTo(group);

  const fly = pigeons(group, [
    [-2.68, 11.86],
    [-2.02, 12.33],
    [-1.61, 11.07],
    [1.88, 12.83],
    [2.451, 12.51],
    [3.03, 10.61],
  ]);
  const walk = streetCrowd(group, {
    seed: 87,
    count: 39,
    path: (_, lane) => ({ depth: 35.31 + lane * 1.11, slope: 0 }),
  });
  water.tick(0);
  fly(0);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      sky.value = t;
      water.tick(t);
      walk(t);
      fly(t);
    },
    dispose() {
      water.dispose();
      disposeLandmark(group, [halo]);
    },
  };
}
