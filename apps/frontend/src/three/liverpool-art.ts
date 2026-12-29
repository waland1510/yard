import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { UvRect } from './mesh-batch';
import { nameBoard } from './name-board';
import { noise, vertexShader } from './night-shaders';
import { CROWD, face, NECK, torso } from './painted-people';
import { cutLetters } from './raised-word';
import { makeRng } from './rng';
import { posterCells } from './station-posters';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
import { type Shop, shopfront } from './street-shops';
import { clockDial } from './wall-clock';

const SERIF = '700 {} Georgia, "Times New Roman", serif';

export const STANDS: readonly Shop[] = [
  { name: 'HATS & CAPS', goods: 'hats', paint: '#4a3322', letters: '#f0d9a4' },
  { name: 'FLOWERS', goods: 'flowers', paint: '#1f3f38', letters: '#f0d9a4' },
  { name: 'HOT PIES', goods: 'cakes', paint: '#5e2228', letters: '#f3deb0' },
  { name: 'COFFEE', goods: 'cafe', paint: '#26364a', letters: '#f0d9a4' },
  { name: 'BOOKS', goods: 'books', paint: '#1f3f38', letters: '#f3deb0' },
  { name: 'TEA & TOFFEE', goods: 'tea', paint: '#5e2228', letters: '#f0d9a4' },
];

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

export const platformNumber =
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

export const PANE = { share: 0.075, wide: 1.66, high: 1.2 };
const CASES = ['#6e4a2c', '#30455e', '#7d2f2a', '#40513a'];

function saloon(ctx: Ctx, rng: () => number, long: number) {
  const inside = ctx.createLinearGradient(0, PANE.high, 0, 0);
  inside.addColorStop(0, '#fff0c8');
  inside.addColorStop(0.25, '#eec78a');
  inside.addColorStop(1, '#a9743e');
  ctx.fillStyle = inside;
  ctx.fillRect(0, 0, long, PANE.high);
  const pitch = 0.92;
  for (let x = 0; x < long; x += pitch * 2) {
    const dusk = ctx.createLinearGradient(0, 1, 0, 0.4);
    dusk.addColorStop(0, '#33456f');
    dusk.addColorStop(1, '#b98a72');
    ctx.fillStyle = dusk;
    ctx.beginPath();
    ctx.roundRect(x + 0.26, 0.36, 1.26, 0.6, 0.07);
    ctx.fill();
    ctx.strokeStyle = '#7a5430';
    ctx.lineWidth = 0.03;
    ctx.stroke();
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x + 1.62, 0, 0.09, PANE.high);
  }
  ctx.fillStyle = '#8d6236';
  ctx.fillRect(0, 1, long, 0.03);
  for (let x = 0.3; x < long; x += 0.5 + rng() * 1.2) {
    ctx.fillStyle = CASES[Math.floor(rng() * CASES.length)];
    ctx.fillRect(x, 1.03, 0.3 + rng() * 0.2, 0.11 + rng() * 0.05);
  }
  for (let x = 0.12; x < long; x += pitch) {
    if (rng() > 0.34) {
      const look = CROWD[Math.floor(rng() * CROWD.length)];
      const [collar, turn] = [0.4 + rng() * 0.09, (rng() - 0.5) * 1.5];
      torso(ctx, [x + 0.45, collar], look, { turn });
      face(ctx, [x + 0.45 + turn * 0.008, collar + NECK], look, turn);
    }
    ctx.fillStyle = rng() > 0.5 ? '#2a4270' : '#32507e';
    ctx.beginPath();
    ctx.roundRect(x - 0.1, -0.1, 0.19, 0.72, 0.05);
    ctx.fill();
    ctx.fillStyle = '#e9dfc8';
    ctx.fillRect(x - 0.1, 0.47, 0.19, 0.12);
  }
}

export const carriage: Painter = (ctx, glow, w, h) => {
  const [across, up] = [(w * PANE.share) / PANE.wide, h / PANE.high];
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(0, h);
    layer.scale(across, -up);
    saloon(layer, makeRng(159), w / across);
    layer.restore();
  }
  glow.fillStyle = 'rgba(0, 0, 0, 0.3)';
  glow.fillRect(0, 0, w, h);
};

export interface LiverpoolArt {
  name: UvRect;
  board: UvRect;
  platforms: readonly [UvRect, UvRect];
  dial: UvRect;
  carriage: UvRect;
  fronts: readonly UvRect[];
  fascias: readonly UvRect[];
  posters: readonly UvRect[];
  waiting: UvRect;
}

export const enamel = (text: string, field: string, ink: string): Painter =>
  nameBoard({ text, field, ink, edge: ink, font: SERIF, glow: 0.45, size: 0.6 });

export function liverpoolArt(atlas: StreetAtlas): LiverpoolArt {
  const letters = { text: 'LIVERPOOL STREET', face: '#f1dcae', edge: '#5a431c', font: SERIF, glow: 0.5 };
  return {
    board: atlas.cell('board', 640, 330, flapBoard),
    dial: atlas.cell('dial', 260, 260, clockDial),
    fronts: ['cafe', 'flowers', 'books'].map((goods, i) => {
      const shop = STANDS.find((stand) => stand.goods === goods) ?? STANDS[i];
      return atlas.cell(`stand-${goods}`, 336, 330, shopfront(shop, true));
    }),
    name: atlas.cell('name', 1280, 140, cutLetters(letters)),
    platforms: [atlas.cell('six', 110, 110, platformNumber('6')), atlas.cell('four', 110, 110, platformNumber('4'))],
    waiting: atlas.cell('waiting', 440, 60, enamel('WAITING ROOM', '#15332f', '#f0d9a4')),
    carriage: atlas.cell('carriage', 1900, 180, carriage),
    posters: posterCells(atlas, 180),
    fascias: STANDS.map(({ name, paint, letters: ink }, i) =>
      atlas.cell(`stand-${i}`, 330, 48, enamel(name, paint, ink))
    ),
  };
}
