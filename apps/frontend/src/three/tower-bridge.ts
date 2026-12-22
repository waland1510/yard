import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { bridgeRiver } from './tower-bridge-river';
import { BRIDGE_DEPTH, bridgeShip, liftAngle } from './tower-bridge-ships';
import { bridgeStructure, TOWER_CENTER } from './tower-bridge-structure';

export const BRIDGE_YAW = Math.PI / 2;

export function buildTowerBridge() {
  const group = new THREE.Group();
  group.name = 'tower-bridge';
  group.rotation.y = BRIDGE_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { bridge, map, leaves } = bridgeStructure();
  const steamer = bridgeShip(true);
  const launch = bridgeShip(false);
  const river = bridgeRiver(steamer.track, launch.track);
  const uniforms = river.material.uniforms;
  group.add(bridge, river, steamer.ship, launch.ship);
  const rng = makeRng(118);
  const { block, round, addTo } = landmarkDetails();
  const lamp = lampHalo();
  const halo = new THREE.MeshBasicMaterial({
    map: lamp,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.53,
  });
  const ice = halo.clone();
  ice.opacity = 0.71;
  ice.color.setRGB(0.06, 0.47, 2.6);
  const iron = new THREE.MeshStandardMaterial({ color: 0x141e35, metalness: 0.61, roughness: 0.34 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xeba964, emissive: 0x68300a, metalness: 0.6 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x050b23 });
  const glass = new THREE.MeshBasicMaterial({ color: 0x17244d });
  const pale = new THREE.MeshBasicMaterial({ color: 0x9bdaff });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.81, 1.03, 0.32) });
  const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.38, 2.48, 1.57) });
  const ruby = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.9, 0.013, 0.028) });
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const plane = new THREE.PlaneGeometry();
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(245, 100),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: uniforms.time },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(245.,100.);
        vec2 q=p*vec2(.054,.22)+vec2(-time*.041,0.);
        q.y+=.75*noiseAt(q*.41);
        float cloud=noiseAt(q)+.47*noiseAt(q*2.27)+.23*noiseAt(q*5.)+.11*noiseAt(q*10.);
        float cover=smoothstep(.6,1.38,cloud);
        vec2 moon=p-vec2(119.,45.4);
        float d=length(moon);
        float halo=exp(-.139*d);
        float disc=(1.-smoothstep(3.36,3.45,d))*smoothstep(3.12,3.21,length(moon-vec2(-1.39,1.1)));
        vec2 star=p*1.52;
        float spark=step(.962,hash(floor(star)))*(1.-smoothstep(.011,.096,length(fract(star)-.5)));
        vec3 color=mix(vec3(.004,.009,.044),vec3(.076,.18,.41),halo)*cloud;
        color+=vec3(.53,.79,1.)*(halo*.33+disc*2.37+spark)* (1.-cover*.86);
        float edge=smoothstep(0.,.139,min(vUv.x,1.-vUv.x))*smoothstep(.036,.19,vUv.y)*(1.-smoothstep(.7,.97,vUv.y));
        gl_FragColor=vec4(color,edge*max(cover*.87,min(1.,halo*2.+spark)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  sky.position.set(0, 50, -95);
  group.add(sky);

  // Distant offices and a tapering glass spire behind the suspension chains.
  for (const depth of [81, 64]) {
    for (let x = -69; x < 70; ) {
      const width = 2.7 + 3.3 * rng();
      // Keep the centre channel open all the way to the horizon.
      if (Math.abs(x) < width * 0.5 + 3.2) {
        x += width + 0.26;
        continue;
      }
      const h = 3 + rng() * (Math.abs(x) < 13 ? 6 : depth === 81 ? 21 : 12);
      const material = rng() < 0.6 ? dark : glass;
      block(material, x, h / 2, -depth, width, h, 3.3);
      block(material, x + 0.22, h + 0.34, -depth, width * 0.72, 0.76, 2.24);
      if (h > 13) {
        block(dark, x, h + 1.03, -depth, 0.114, 2, 0.12);
        block(ruby, x, h + 2.12, -depth, 0.128, 0.124, 0.128, 0, ball);
      }
      for (let y = 1; y < h - 0.32; y += 1.07) {
        for (let j = 0.35; j < width - 0.22; j += 0.73) {
          if (rng() < 0.57) continue;
          block(rng() < 0.52 ? pale : amber, x - width * 0.5 + j, y, -depth + 1.68, 0.44, 0.55, 0.08);
        }
      }
      x += width + 0.26;
    }
  }
  const shard = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  block(glass, -34, 17, -69, 6.73, 34, 6.73, 0, shard);
  block(pale, -34, 33.94, -69, 0.09, 2.71, 0.1);
  for (let i = 0; i < 26; i++) {
    const y = 7 + i;
    const w = (9.1 * (34 - y)) / 34;
    block(i % 4 ? pale : amber, -34, y, -68.84 + w * 0.5, w, 0.097, 0.111);
  }
  for (const side of [-1, 1]) {
    for (const y of [3.55, 7, 18.62, 23.94])
      block(ice, side * TOWER_CENTER, y, -BRIDGE_DEPTH + 7.27, 13, 8, 1, 0, plane);
    for (const x of [8.42, 14.58]) block(ice, side * x, 6.41, -BRIDGE_DEPTH + 3.2, 6, 3.42, 1, 0, plane);
  }

  const paving = new THREE.PlaneGeometry(148, 6.54);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 32, uv.getY(i) * 1.59);
  const promenade = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x7084bf, roughness: 0.26 })
  );
  promenade.position.set(0, 0.066, -11);
  promenade.rotation.x = -Math.PI / 2;
  promenade.receiveShadow = true;
  group.add(promenade);
  // Iron balustrades leave a landing for the playable Westminster ferry.
  const ring = new THREE.TorusGeometry(0.19, 0.024, 6, 16);
  for (const side of [-1, 1]) {
    const first = side < 0 ? 7.65 : 1.84;
    for (let i = 0; i < 64; i++) {
      const x = side * (first + i * 0.54);
      block(iron, x, 0.69, -14, 0.055, 1.26, 0.055);
      block(iron, x + side * 0.27, 0.93, -14, 1, 1, 1, 0, ring);
      if (i % 5 === 0) {
        block(iron, x, 0.75, -14, 0.135, 1.39, 0.135);
        block(brass, x, 1.48, -14, 0.091, 0.11, 0.091, 0, ball);
      }
    }
    for (const y of [0.21, 1.29]) block(iron, side * (first + 17), y, -14, 34, 0.086, 0.092);
    for (const distance of [9.9, 18.7, 27.5]) {
      const x = side * distance;
      const z = -13.12;
      block(iron, x, 3.42, z, 0.086, 6.84, 0.086, 0, round);
      block(iron, x, 0.89, z, 0.193, 1.69, 0.193, 0, round);
      for (const y of [0.24, 1.55, 1.8, 5.85, 6.78]) block(brass, x, y, z, 0.169, 0.106, 0.169, 0, round);
      block(iron, x, 5.74, z, 1.84, 0.123, 0.15);
      for (const dx of [-0.82, 0, 0.82]) {
        const y = dx === 0 ? 7.3 : 6.24;
        block(iron, x + dx, y - 0.39, z, 0.308, 0.116, 0.308, 0, round);
        block(white, x + dx, y, z, 0.29, 0.42, 0.29, 0, ball);
        block(iron, x + dx, y + 0.39, z, 0.28, 0.11, 0.28, 0, round);
        block(brass, x + dx, y + 0.51, z, 0.076, 0.15, 0.076, 0, ball);
        block(halo, x + dx, y, z + 0.32, 4.85, 4.85, 1, 0, plane);
      }
    }
  }
  addTo(group);
  function pose(t: number) {
    const angle = liftAngle(t);
    leaves[0].rotation.z = angle;
    leaves[1].rotation.z = -angle;
    uniforms.angle.value = angle;
    uniforms.time.value = t;
    steamer.move(t);
    launch.move(t);
  }
  pose(reduced ? 8 : 0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, [map, lamp]);
    },
  };
}
