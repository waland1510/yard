import * as THREE from 'three';
import { SKATE_BAR } from '../core/skating-waltz';
import { disposeLandmark } from './dispose-landmark';
import { CENTRE_POSE, iceSkaters } from './ice-skaters';
import { atOnce } from './in-turns';
import { markRestless } from './mesh-flags';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { somersetCourt } from './somerset-court';
import { rinkIce } from './somerset-ice';
import { winterTree } from './somerset-tree';

function snowfall(group: THREE.Group) {
  const rng = makeRng(1224);
  const positions = new Float32Array(3400 * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = rng() * 58 - 29;
    positions[i + 1] = rng() * 24;
    positions[i + 2] = -3.5 - rng() * 33;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const time = { value: 0 };
  const snow = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `
     uniform float time;
     varying float intensity;
     void main(){
       vec3 p=position;
       float seed=fract(position.x*17.68);
       p.y=mod(p.y-time*(.557+.721*seed),24.);
       p.x+=.59*sin(.84*time+p.y*.49+seed*15.);
       p.z+=.21*cos(.7*time+position.x);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*mv;
       gl_PointSize=clamp((22.+32.*seed)/max(.5,-mv.z),1.2,8.);
       intensity=smoothstep(.17,1.,p.y)*(.4+.54*seed);
     }`,
      fragmentShader: `
     varying float intensity;
     void main(){
       float alpha=1.-smoothstep(.14,.5,length(gl_PointCoord-.5));
       gl_FragColor=vec4(.94,.968,1.,alpha*intensity);
     }`,
    })
  );
  snow.name = 'somerset-snow';
  snow.frustumCulled = false;
  markRestless(snow);
  group.add(snow);
  return time;
}

export const buildSomersetHouse = (quality?: QualityTier) => atOnce(raiseSomersetHouse(quality));

export function* raiseSomersetHouse(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'somerset-house';
  group.rotation.y = Math.PI / 2;
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const free = yield* somersetCourt(group, textures, quality);
  const glow = yield* winterTree(group, textures, quality);
  const { ice, tracks } = rinkIce(quality);
  yield;
  textures.push(tracks);
  group.add(ice);
  const skate = yield* iceSkaters(group, quality);
  const time = snowfall(group);
  function pose(t: number) {
    time.value = t;
    glow.opacity = 0.65 + 0.25 * Math.cos(((t - CENTRE_POSE) * Math.PI * 2) / SKATE_BAR);
    skate(t);
  }
  pose(reduced ? CENTRE_POSE : 0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
      for (const release of free) release();
    },
  };
}
