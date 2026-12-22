import * as THREE from 'three';
import { SKATE_BAR } from '../core/skating-waltz';
import { paintTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { CENTRE_POSE, ICE_LEVEL, iceSkaters } from './ice-skaters';
import { noise } from './night-shaders';
import { makeRng } from './rng';
import { somersetCourt } from './somerset-court';
import { winterTree } from './somerset-tree';

function rink(group: THREE.Group, textures: THREE.Texture[]) {
  const rng = makeRng(2014);
  const tracks = paintTexture(2048, 1024, (ctx) => {
    ctx.lineWidth = 1.29;
    for (let i = 0; i < 267; i++) {
      const x = rng() * 2048;
      const y = rng() * 1024;
      const radius = 68 + rng() * 367;
      const angle = rng() * Math.PI * 2;
      const end = angle + 0.47 + 1.72 * rng();
      ctx.strokeStyle = `rgba(255,255,255,${0.06 + 0.31 * rng()})`;
      for (const r of [radius, radius + 10]) {
        ctx.beginPath();
        ctx.arc(x, y, r, angle, end);
        ctx.stroke();
      }
    }
  });
  textures.push(tracks);
  const ice = new THREE.Mesh(
    new THREE.PlaneGeometry(35.2, 19.52),
    new THREE.ShaderMaterial({
      uniforms: { tracks: { value: tracks } },
      vertexShader: `
     varying vec2 vUv;
     varying vec2 p;
     varying vec3 eye;
     void main(){
       p=position.xy+vec2(0.,14.92);
       vUv=uv;
       eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
       eye.y+=14.92;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `
     varying vec2 vUv;
     varying vec2 p;
     varying vec3 eye;
     uniform sampler2D tracks;
     ${noise}
     void main(){
       float grain=noiseAt(p*vec2(7.1,34.));
       float cloud=noiseAt(p*.53);
       float scratch=texture2D(tracks,vUv).a;
       float path=max(1.,p.y-eye.y);
       float wobble=(grain-.5)*1.22+(cloud-.5)*.39+scratch*.37;
       float x=eye.x+(p.x-eye.x)*(28.42-eye.y)/path+wobble;
       float h=eye.z*(28.42-p.y)/path+wobble*.76;
       float tree=1.-smoothstep(.14,1.21,abs(x)/max(.83,4.81-h*.327));
       float window=exp(-abs(mod(x+1.71,3.42)-1.71)*1.09);
       float sparkle=pow(grain,3.);
       vec3 c=mix(vec3(.055,.127,.317),vec3(.23,.44,.78),.36*cloud+.28*grain+.28*(1.-vUv.y));
       c+=vec3(.58,.089,.26)*(.44+.56*window)*vUv.y;
       c+=vec3(.89,.58,.29)*window*(.228+.94*sparkle);
       c=mix(c,vec3(.036,.13,.24),tree*.46);
       c+=vec3(2.17,1.21,.34)*tree*(.08+sparkle);
       c+=vec3(.49,.64,.82)*scratch;
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
    })
  );
  ice.name = 'courtyard-ice';
  ice.rotation.x = -Math.PI / 2;
  ice.position.set(0, ICE_LEVEL, -14.92);
  group.add(ice);
}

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
  group.add(snow);
  return time;
}

export function buildSomersetHouse() {
  const group = new THREE.Group();
  group.name = 'somerset-house';
  group.rotation.y = Math.PI / 2;
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  somersetCourt(group, textures);
  const glow = winterTree(group, textures);
  rink(group, textures);
  const skate = iceSkaters(group);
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
    },
  };
}
