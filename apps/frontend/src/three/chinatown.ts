import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { chinatownArt } from './chinatown-art';
import { chinatownGate } from './chinatown-gate';
import { gerrardStreet } from './chinatown-street';
import { disposeLandmark } from './dispose-landmark';
import { lamplight } from './hall-light';
import { atOnce } from './in-turns';
import { lampAuras } from './lamp-auras';
import { markLamp } from './lamp-light';
import { lionDance } from './lion-dance';
import { noise, vertexShader } from './night-shaders';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { setKit } from './set-kit';
import { shyOfTheEye } from './shy-scraps';
import { indoors } from './station-indoors';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';
import { lit } from './street-kit';

function wetStreet(group: THREE.Group, quality: QualityTier) {
  const paving = new THREE.PlaneGeometry(108, 47);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 23, uv.getY(i) * 10);
  const street = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ color: 0x7d7674, map: makePavingTexture(), roughness: 0.412 })
  );
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  street.position.set(0, 0.072, -28.86);
  group.add(street);
  if (quality === 'high') return;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 29),
    new THREE.ShaderMaterial({
      vertexShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*50.,vUv.y*29.);
        float n=noiseAt(p*vec2(11.,69.));
        float pool=noiseAt(p*vec2(1.7,4.6));
        float x=abs(p.x+.41*(n-.5)+.38*(pool-.5))/max(1.,p.y);
        float red=exp(-abs(x-.203)*22.)+exp(-abs(x-.43)*18.)+.56*exp(-abs(x-.99)*9.);
        float sign=exp(-x*8.)+.72*exp(-abs(x-.72)*17.);
        vec3 light=vec3(1.73,.038,.074)*red+vec3(1.73,.62,.117)*sign;
        light+=vec3(.08,1.03,1.47)*exp(-abs(x-.86)*19.);
        float wet=smoothstep(.24,.862,n*.598+pool*.402);
        gl_FragColor=vec4(light,(.076+.694*wet)*smoothstep(1.2,3.7,p.y)*(1.-smoothstep(12.,21.,p.y)));
      }`,
    })
  );
  glow.name = 'painted-glow';
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.081, -14.5);
  group.add(glow);
}

// Two fans of paper burst on the gong, slowing into a flutter on the way down.
function festivalPaper(group: THREE.Group) {
  const rng = makeRng(710);
  const count = 168;
  const paper = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    shyOfTheEye(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
    count
  );
  paper.name = 'festival-paper';
  paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  paper.frustumCulled = false;
  group.add(paper);
  const palette = [
    new THREE.Color(1.86, 0.63, 0.046),
    new THREE.Color(1.79, 0.017, 0.041),
    new THREE.Color(2.24, 1.47, 0.34),
  ];
  const arcs = Array.from({ length: count }, (_, i) => {
    paper.setColorAt(i, palette[i % 3]);
    return {
      side: i % 2 ? 1 : -1,
      x: 2.14 + rng() * 1.75,
      z: -9.3 + 3.25 * rng(),
      drift: 5.7 * rng() - 2.03,
      height: 2.54 + 3.61 * rng(),
      spin: 5 + rng() * 7,
      duration: 2.32 + rng() * 1.51,
    };
  });
  const part = new THREE.Object3D();
  return (time: number) => {
    const t = time % 4;
    arcs.forEach(({ side, x, z, drift, height, spin, duration }, i) => {
      const u = Math.min(1, t / duration);
      const angle = spin * t + i;
      const arc = (1 - Math.exp(-13 * u)) * (1 - u);
      part.position.set(
        side * (x - drift * u) + 0.21 * Math.cos(angle),
        0.096 + height * arc,
        z + u * 0.51 * Math.sin(angle * 0.5)
      );
      part.rotation.set(angle * 0.46, angle, angle * 0.73);
      const size = Math.min(1, u * 28, (1 - u) * 12);
      part.scale.set(0.061 * size, 0.123 * size, 1);
      part.updateMatrix();
      paper.setMatrixAt(i, part.matrix);
    });
    paper.instanceMatrix.needsUpdate = true;
  };
}

export const buildChinatown = (quality?: QualityTier) => atOnce(raiseChinatown(quality));

export function* raiseChinatown(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'chinatown';
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  wetStreet(group, quality);
  const fine = quality === 'high';
  const wall = { kind: 'brick', seed: 70, mortar: '#57483f', wear: 1.3 } as const;
  const set = setKit({ seed: 70, quality, wall, shine: 1.3, rooms: 0.75 });
  const inside = fine ? indoors(set, wall) : null;
  const diners = lamplight();
  yield;
  const art = yield* chinatownArt(set.atlas, fine);
  yield;
  chinatownGate(set, art);
  yield;
  const lanterns = yield* gerrardStreet({ set, dry: inside ?? set, lamplight: diners, art });
  yield;
  const raised = set.raise(group);
  const { textures } = raised;
  inside?.settle(raised, group);
  diners.room.come(group);
  diners.people.come(group);
  if (quality === 'low') {
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, lanterns, 3.7, lit(0xff1a08, 0.78));
  }
  const dance = yield* lionDance(group, quality);
  const confetti = festivalPaper(group);
  yield;
  const crowd = streetCrowd(group, {
    quality,
    seed: 70,
    count: 57,
    path: (x, lane) => 10.12 + lane * 1.008 + 0.519 * Math.cos(x * 0.34),
  });
  yield;
  markLamp(group, { colour: 0xffcb81, intensity: 0.2, reach: 6 }, { x: -1.42, y: 3.48, z: -5.366 });
  function pose(t: number) {
    dance(t);
    confetti(t);
    crowd(t);
  }
  pose(0);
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
