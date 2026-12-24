import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { UvRect } from './mesh-batch';
import { noise, vertexShader } from './night-shaders';
import { cutLetters } from './raised-word';
import { makeRng } from './rng';
import type { Painter, StreetAtlas } from './street-atlas';
import { clockDial } from './wall-clock';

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
        gl_FragColor=vec4(.62,.54,.5,(.12+.6*pressure)*fade*smoothstep(.28,1.49,n));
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
  clouds.name = 'set-sky';
  clouds.position.set(0, 48.5, -78);
  return clouds;
}

const TRAINS = [
  ['18:44', 'Cambridge', '4', 'On time'],
  ['18:48', 'Stansted', '6', 'Boarding'],
  ['18:51', 'Norwich', '10', 'On time'],
  ['18:53', 'Shenfield', '15', 'Exp 18:58'],
  ['18:57', 'Ipswich', '12', 'On time'],
  ['19:02', 'Chelmsford', '9', 'On time'],
  ['19:05', 'Southend', '17', 'Delayed'],
] as const;

const flapBoard: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0c1013';
  ctx.fillRect(0, 0, w, h);
  const row = h / (TRAINS.length + 1.2);
  const print = (text: string, x: number, y: number, size: number, colour: string) => {
    for (const layer of [ctx, glow]) {
      layer.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`;
      layer.textBaseline = 'middle';
      layer.fillStyle = colour;
      layer.fillText(text, x, y);
    }
  };
  print('Departures', w * 0.03, row * 0.62, row * 0.62, '#e9dcc0');
  print('Platform', w * 0.6, row * 0.66, row * 0.36, '#c9bc9f');
  TRAINS.forEach(([time, place, platform, state], i) => {
    const y = row * (1.12 + i);
    for (let k = 0; k < 26; k++) {
      ctx.fillStyle = (k + i) % 9 ? '#171d21' : '#1f262b';
      ctx.fillRect(w * 0.02 + k * w * 0.0372, y, w * 0.034, row * 0.86);
    }
    const middle = y + row * 0.45;
    print(time, w * 0.03, middle, row * 0.6, '#f2b04a');
    print(place, w * 0.22, middle, row * 0.6, '#f2dfb4');
    print(platform, w * 0.64, middle, row * 0.6, '#f2b04a');
    print(state, w * 0.75, middle, row * 0.42, state === 'Delayed' ? '#e2583c' : '#d8c9a4');
    ctx.fillStyle = '#05080a';
    ctx.fillRect(0, middle - 1, w, 2);
  });
};

const platformNumber =
  (text: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#123a36';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9a35c';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#f3e2b4' : '#a08a5c';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.7}px Georgia, serif`;
      layer.fillText(text, w / 2, h * 0.54);
    }
  };

const carriage: Painter = (ctx, glow, w, h) => {
  const rng = makeRng(159);
  for (const layer of [ctx, glow]) {
    const inside = layer.createLinearGradient(0, 0, 0, h);
    inside.addColorStop(0, '#fff0c8');
    inside.addColorStop(0.2, '#e8bf80');
    inside.addColorStop(1, '#a9743e');
    layer.fillStyle = inside;
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = '#7a5430';
    layer.fillRect(0, h * 0.24, w, h * 0.035);
  }
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * w;
    const seat = rng() > 0.5 ? '#27385c' : '#30456e';
    const head = rng();
    const [tall, coat] = [
      h * (0.3 + rng() * 0.08),
      ['#2b2320', '#4a2a2a', '#23303a', '#5a4a3a'][Math.floor(rng() * 4)],
    ];
    for (const layer of [ctx, glow]) {
      if (head > 0.42) {
        layer.fillStyle = coat;
        layer.fillRect(x + 6, h * 0.98 - tall, 21, tall);
        layer.fillStyle = head > 0.7 ? '#8a5a3c' : '#5a3a28';
        layer.beginPath();
        layer.arc(x + 16, h * 0.96 - tall, 7.5, 0, 7);
        layer.fill();
      }
      layer.fillStyle = layer === ctx ? seat : '#101828';
      layer.fillRect(x + 24, h * 0.56, 11, h * 0.44);
    }
  }
};

export interface LiverpoolArt {
  name: UvRect;
  board: UvRect;
  platforms: readonly [UvRect, UvRect];
  dial: UvRect;
  carriage: UvRect;
}

export function liverpoolArt(atlas: StreetAtlas): LiverpoolArt {
  const serif = '700 {} Georgia, "Times New Roman", serif';
  const letters = { text: 'LIVERPOOL STREET', face: '#f1dcae', edge: '#5a431c', font: serif, glow: 0.5 };
  return {
    board: atlas.cell('board', 640, 330, flapBoard),
    dial: atlas.cell('dial', 260, 260, clockDial),
    carriage: atlas.cell('carriage', 940, 96, carriage),
    name: atlas.cell('name', 1280, 140, cutLetters(letters)),
    platforms: [atlas.cell('six', 110, 110, platformNumber('6')), atlas.cell('four', 110, 110, platformNumber('4'))],
  };
}
