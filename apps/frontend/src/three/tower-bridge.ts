import * as THREE from 'three';
import { disposeLandmark } from './dispose-landmark';
import { quayRailing, quaySeat, tripleLamp } from './embankment';
import type { Dusk, FloodSpec } from './flood-light';
import { atOnce } from './in-turns';
import { laidGround, type Patch } from './laid-ground';
import { lampAuras, tripleGlobes } from './lamp-auras';
import { markLamp } from './lamp-light';
import { markRestless } from './mesh-flags';
import { raiseMonument } from './monument';
import { noise, vertexShader } from './night-shaders';
import { pool, whiteTower } from './pool-of-london';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { lit, StreetKit } from './street-kit';
import { bridgeRiver } from './tower-bridge-river';
import { bridgeShip, liftAngle } from './tower-bridge-ships';
import { basculeLeaves, bridgeStructure } from './tower-bridge-structure';

export const BRIDGE_YAW = Math.PI / 2;

const NIGHT: Dusk = { sky: 0x7c9ad0, ground: 0x3f4660, strength: 2.4 };
const STONE_FLOOD: FloodSpec = {
  from: [-0.3, -1.2, 1],
  colour: 0xffdcb0,
  strength: 8.5,
  lampLevel: 5.6,
  halvesAfter: 8.5,
};
const STEEL_FLOOD: FloodSpec = {
  from: [0.25, -0.9, 1],
  colour: 0xdce9ff,
  strength: 4.6,
  lampLevel: 5.4,
  halvesAfter: 11,
};
const RAILING = { high: 72, low: 39.5 } as const;
const LAMPS = [9.9, 18.7, 27.5].flatMap((out) =>
  [-out, out].map((x) => ({ at: [x, 0.07, -13.12] as const, height: 6.9, warmth: 0xffdcae }))
);
const PROMENADE: Patch[] = [{ middle: [0, 0.065, -11], width: 150, depth: 6.57 }];

function moonlitCloud(time: THREE.IUniform<number>) {
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(245, 100),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time },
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
        float halo=exp(-.17*d);
        float disc=(1.-smoothstep(2.12,2.2,d))*smoothstep(1.96,2.04,length(moon-vec2(-.88,.7)));
        vec3 color=mix(vec3(.004,.009,.03),vec3(.07,.12,.22),halo)*cloud;
        color+=vec3(.62,.78,.95)*(halo*.22+disc*1.9)*(1.-cover*.86);
        float edge=smoothstep(0.,.139,min(vUv.x,1.-vUv.x))*smoothstep(.036,.19,vUv.y)*(1.-smoothstep(.7,.97,vUv.y));
        gl_FragColor=vec4(color,edge*max(cover*.87,min(1.,halo*1.7+disc)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  sky.name = 'set-sky';
  sky.position.set(0, 50, -95);
  return sky;
}

export const buildTowerBridge = (quality?: QualityTier) => atOnce(raiseTowerBridge(quality));

export function* raiseTowerBridge(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'tower-bridge';
  group.rotation.y = BRIDGE_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plain = { quality, dusk: NIGHT, shine: 1.7, roof: 'metal' } as const;
  const [stone, steel, town] = [118, 894, 1840].map((seed) => new StreetKit(quality === 'high', makeRng(seed)));

  bridgeStructure(stone, steel, town);
  yield;
  whiteTower(stone, 32, -74);
  pool(town);
  quayRailing(town, [-RAILING[quality], -7.65], -14);
  quayRailing(town, [1.84, RAILING[quality]], -14);
  for (const lamp of LAMPS) tripleLamp(town, lamp);
  for (const x of [-13.6, 14.2]) quaySeat(town, x, -12.4);
  yield;
  const free = [
    raiseMonument(stone, group, { ...plain, flood: STONE_FLOOD, shine: 3, roof: 'slate' }),
    raiseMonument(steel, group, { ...plain, flood: STEEL_FLOOD }),
    raiseMonument(town, group, plain),
  ];

  const leaves = basculeLeaves(plain);
  const steamer = bridgeShip(true, plain);
  const launch = bridgeShip(false, plain);
  const river = bridgeRiver(steamer.track, launch.track, quality);
  const { uniforms } = river.material;
  group.add(
    ...leaves,
    river,
    steamer.ship,
    launch.ship,
    moonlitCloud(uniforms.time as THREE.IUniform<number>),
    laidGround('paving', quality, PROMENADE, 0x9aa2b6)
  );
  for (const moving of [steamer.ship, launch.ship, ...leaves]) markRestless(moving);
  const textures: THREE.Texture[] = [];
  if (quality === 'high') {
    for (const side of [-1, 1])
      markLamp(group, { colour: 0xe4ecff, intensity: 2.2, reach: 20, size: 0.6 }, { x: side * 4.6, y: 3.4, z: -46.5 });
  } else {
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, LAMPS.flatMap(tripleGlobes), 7.5, lit(0xffffff, 0.53));
  }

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
    tick(_: number, visitSeconds = _) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
      for (const release of free) release();
    },
  };
}
