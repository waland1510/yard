import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

// Backlit panes behind the iron ribs. The lower glass catches the platform light.
export function fanlight() {
  const rng = makeRng(1874);
  return paintTexture(1536, 768, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 768);
    for (const [y, c] of [
      [0, '#24344f'],
      [0.38, '#37777e'],
      [0.66, '#6db0ac'],
      [0.82, '#f4aa57'],
      [1, '#ffdc86'],
    ] as const)
      sky.addColorStop(y, c);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1536, 768);
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle = rng() > 0.55 ? `rgba(255,250,224,${rng() * 0.28})` : `rgba(0,10,29,${rng() * 0.42})`;
        ctx.fillRect(i * 48, j * 64, 48, 64);
      }
      ctx.fillStyle = '#1a2d36';
      ctx.fillRect(i * 48, 0, 4, 768);
    }
    ctx.fillStyle = '#172932';
    for (let j = 0; j < 12; j++) ctx.fillRect(0, j * 64, 1536, 4);
  });
}

export function departureBoard() {
  return paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#091621';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#f8d899';
    ctx.font = 'bold 68px monospace';
    ctx.fillText('DEPARTURES', 38, 82);
    ctx.fillText('PLAT', 804, 82);
    ctx.font = 'bold 59px monospace';
    for (const [i, line] of [
      '18:44  CAMBRIDGE       4',
      '18:48  STANSTED        6',
      '18:51  NORWICH        10',
      '18:53  SHENFIELD      15',
      '18:57  IPSWICH        12',
    ].entries()) {
      ctx.fillStyle = '#19303a';
      ctx.fillRect(22, 108 + i * 79, 980, 72);
      ctx.fillStyle = '#ffb339';
      ctx.fillText(line, 41, 163 + i * 79);
    }
  });
}

// A thin veil of brake vapour stays below the windscreens.
export function platformMist(puff: THREE.Vector2) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(19, 2.67),
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, puff: { value: puff } },
      depthWrite: false,
      transparent: true,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      uniform vec2 puff;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(7.,2.)-vec2(time*.29,time*.16);
        float n=noiseAt(p)+.5*noiseAt(p*2.3)+.32*noiseAt(p*4.2);
        float fade=smoothstep(.0,.12,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.06,1.,vUv.y));
        vec2 d=(vUv.x-vec2(.364,.636))*7.;
        float pressure=dot(puff,exp(-d*d));
        gl_FragColor=vec4(.78,.67,.63,(.31+.66*pressure)*fade*smoothstep(.28,1.49,n));
      }`,
    })
  );
  mesh.position.set(0, 2.29, -24.17);
  return mesh;
}

export function eveningClouds() {
  const clouds = new THREE.Mesh(
    new THREE.PlaneGeometry(230, 97),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(6.,19.)+vec2(time*.039,0.);
        p.y+=.8*noiseAt(p*.48);
        float n=noiseAt(p)*.6+noiseAt(p*2.13)*.27+noiseAt(p*4.37)*.13;
        float layer=smoothstep(.4,.71,n);
        float edge=smoothstep(0.,.14,min(vUv.x,1.-vUv.x))*smoothstep(.1,.34,vUv.y)*(1.-smoothstep(.73,.94,vUv.y));
        vec3 c=mix(vec3(1.,.41,.19),vec3(.086,.076,.22),smoothstep(.21,.7,vUv.y+.1*n));
        gl_FragColor=vec4(c,edge*layer*.64);
      }`,
    })
  );
  clouds.position.set(0, 48.5, -78);
  return clouds;
}
