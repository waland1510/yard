import * as THREE from 'three';
import { CROSSING } from '../core/portobello-waltz';
import { bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { isTimeFor } from './foliage-season';
import { atOnce, type Steps } from './in-turns';
import { noise, vertexShader } from './night-shaders';
import { cherryTrees, fallingPetals } from './portobello-cherries';
import { portobelloCycle } from './portobello-cycle';
import { portobelloMarket } from './portobello-market';
import { portobelloRoad } from './portobello-road';
import { portobelloSigns } from './portobello-signs';
import { MARKET_PEOPLE, portobelloStalls } from './portobello-stalls';
import { portobelloTerrace } from './portobello-terrace';
import type { QualityTier } from './post-processing';
import { raiseSet } from './raise-set';
import { makeRng } from './rng';
import { sheltered } from './station-indoors';
import { streetCrowd } from './street-crowd';
import { groundMark } from './street-decals';
import { type Point, StreetKit } from './street-kit';

const PAVEMENT = 0.079;

function paving(group: THREE.Group) {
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
}

function dapples(group: THREE.Group) {
  const time = { value: 0 };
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

const FLAGS = [0xb5343c, 0x2f7f74, 0xd9a13a, 0xf0e8d6, 0x44698f, 0xd98a97] as const;

const PENNANT = new THREE.BufferGeometry()
  .setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0], 3))
  .setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  .setAttribute('uv', new THREE.Float32BufferAttribute([1, 1, 1, 0, 1, 1], 2));

function bunting(kit: StreetKit, from: Point, to: Point, sag: number) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const length = a.distanceTo(b);
  const count = Math.round(length / 0.36);
  const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
  const at = (t: number): Point => {
    const spot = a.clone().lerp(b, t);
    return [spot.x, spot.y - 4 * sag * t * (1 - t), spot.z];
  };
  for (let i = 0; i < count; i++) {
    const [start, middle, end] = [at(i / count), at((i + 0.5) / count), at((i + 1) / count)];
    kit.rod('iron', 0xd8cdb6, start, end, 0.006);
    const slope = Math.atan2(end[1] - start[1], length / count);
    const swing = (kit.extra() - 0.5) * 0.3;
    kit.shape(PENNANT, 'cloth', FLAGS[i % FLAGS.length], middle, [0.23, 0.3, 1], [swing, yaw, slope]);
  }
}

const FACE = -19.64;

function strings(kit: StreetKit) {
  const hooks = [-17.46, -12.26, -7.66, -2.6, 2.6, 7.66, 12.26, 17.46];
  const wall = FACE + 0.24;
  for (let i = 1; i < hooks.length; i++) bunting(kit, [hooks[i - 1], 6.72, wall], [hooks[i], 6.72, wall], 0.46);
  for (const side of [-1, 1]) {
    bunting(kit, [side * 2.6, 6.72, wall], [side * 7.2, 3.5, -9.95], 0.7);
    bunting(kit, [side * 12.26, 6.72, wall], [side * 7.5, 3.5, -9.95], 0.6);
  }
}

function scuffs(kit: StreetKit) {
  const rng = kit.extra;
  for (let i = 0; i < 16; i++) {
    const size = 0.9 + rng() * 0.8;
    const at = [(rng() - 0.5) * 38, 0.004, -6 - rng() * 12.4] as const;
    groundMark(kit, i % 4 ? 'stain' : 'litter', at, [size, size * 0.7], rng() * 6);
  }
}

export const buildNottingHill = (quality?: QualityTier) => atOnce(raiseNottingHill(quality));

export function* raiseNottingHill(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'notting-hill';
  group.rotation.y = -Math.PI / 2;
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const breeze = { value: 0 };
  const kit = new StreetKit(fine, makeRng(5903));
  const under = new StreetKit(fine, makeRng(5904));
  paving(group);
  let shade = { value: 0 };
  let signs: THREE.Texture | undefined;
  function* pavement(): Steps<void> {
    yield* cherryTrees(kit);
    strings(kit);
    if (!fine) return;
    const painted = portobelloSigns();
    signs = painted.texture;
    textures.push(signs);
    yield* kit.atInTurns(0, 0, FACE, 0, portobelloTerrace(kit, painted.boards, makeRng(59)));
    kit.at(0, 0, FACE, 0, () => kit.pane(painted.street, 0, 4.06, 0.05, 1.12, 0.28));
    under.at(0, PAVEMENT, 0, 0, () => portobelloStalls(kit, under, painted.bits));
    yield;
    scuffs(kit);
  }
  yield* kit.atInTurns(0, PAVEMENT, 0, 0, pavement());
  if (!fine) {
    shade = dapples(group);
    portobelloRoad(group, textures);
    portobelloMarket(group, textures);
  }
  const finish = { recipe: { kind: 'stucco', seed: 59 }, shine: 0.35, breeze, signs } as const;
  raiseSet(kit, finish, group);
  if (fine) {
    const dry = new THREE.Group();
    raiseSet(under, finish, dry);
    sheltered(dry);
    group.add(dry);
  }
  const flutter = isTimeFor('spring') ? fallingPetals(group, quality) : null;
  yield;
  const pedal = portobelloCycle(group, quality);
  yield;
  const walk = streetCrowd(group, {
    quality,
    seed: 59,
    count: 23,
    shopping: true,
    path: (x, lane) => 14.671 + lane * 1.249 + 0.426 * Math.sin(x * 0.414),
  });
  yield;
  const wait = fine
    ? bystanders(group, {
        seed: 5914,
        quality,
        wardrobe: 'kensington',
        distant: true,
        ground: PAVEMENT,
        people: MARKET_PEOPLE,
      })
    : undefined;
  function pose(t: number) {
    shade.value = t;
    breeze.value = t;
    pedal(t);
    flutter?.(t);
    walk(t * 0.857);
    wait?.(t);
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
