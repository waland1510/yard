import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { HEART, SWEETS } from '../confections';
import { DISC } from '../front-shapes';
import { nameBoard } from '../name-board';
import { noise } from '../night-shaders';
import type { Restyle } from '../world-set';
import { flamingoFloats } from './tower-hill-floats';
import { pennants } from './tower-hill-pennants';
import { flagAt, heartTower, lantern, pointedRoof, type Turret, tiles } from './tower-hill-roofs';
import { bouquet, roseArch } from './tower-hill-roses';

const [PINK, LILAC, MINT, BUTTER, SKY] = [0xff8fbf, 0xc7a8f0, 0x9fe3d3, 0xffe08a, 0xa6d8f5];
const BASTIONS: readonly Turret[] = [
  { at: [-7.67, 10.75, -21.7], radius: 3.75, tall: 9.4, colour: PINK },
  { at: [7.67, 10.75, -21.7], radius: 3.75, tall: 9.4, colour: LILAC },
  { at: [-21.2, 13.4, -27.7], radius: 4.4, tall: 10.6, colour: SKY },
  { at: [21.2, 16.05, -27.7], radius: 4.4, tall: 10.6, colour: MINT },
];
const PULL = new THREE.TorusGeometry(1, 0.15, 6, 18);
const KEEP_YAW = -0.38;
const inKeep = (u: number, v: number) =>
  [u * Math.cos(KEEP_YAW) + v * Math.sin(KEEP_YAW), -40 - u * Math.sin(KEEP_YAW) + v * Math.cos(KEEP_YAW)] as const;
const KEEP: readonly Turret[] = [
  [-8.63, 6.7, 20.8, BUTTER],
  [8.63, 6.7, 19.85, PINK],
  [-8.63, -6.7, 19.85, MINT],
  [8.63, -6.7, 19.85, LILAC],
].map(([u, v, top, colour]) => {
  const [x, z] = inKeep(u, v);
  return { at: [x, top, z], radius: 2.55, tall: 7.4, colour };
});
const PRINCESS: Turret = { at: [-1.4, 29.2, -44], radius: 3.5, tall: 10.4, colour: PINK };
const TORCHES = [-1, 1].flatMap((side) => [[side * 1.98, 2.53, -8] as const, [side * 3.5, 3.03, -19.79] as const]);

const LAGOON = `
  varying vec2 vUv;
  uniform float time;
  ${noise}
  void main(){
    vec2 p=(vUv-.5)*vec2(74.,16.);
    float swell=noiseAt(p*vec2(.6,1.7)+time*.22);
    float lace=noiseAt(p*vec2(1.5,3.9)-time*.31+swell);
    float web=1.-smoothstep(0.,.13,abs(lace-.5));
    vec3 c=mix(vec3(.02,.42,.5),vec3(.16,.72,.74),swell);
    c=mix(c,vec3(.72,.98,.95),web*.38);
    c+=vec3(.5,.42,.46)*smoothstep(.8,.98,noiseAt(p*vec2(2.4,9.)+time*.7));
    c=mix(c,vec3(.78,.93,.9),smoothstep(6.6,8.,p.y)*.35);
    gl_FragColor=vec4(c,1.);
  }`;

const banner = () =>
  paintTexture(256, 512, (ctx) => {
    ctx.fillStyle = '#ff78b5';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(x, 0, 32, 512);
    }
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 9;
    ctx.strokeRect(12, 0, 232, 498);
    const heart = (x: number, y: number, size: number, colour: string) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x, y + size * 0.55);
      ctx.bezierCurveTo(x - size, y - size * 0.1, x - size * 0.5, y - size * 0.85, x, y - size * 0.25);
      ctx.bezierCurveTo(x + size * 0.5, y - size * 0.85, x + size, y - size * 0.1, x, y + size * 0.55);
      ctx.fill();
    };
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(62, 132);
    for (const [x, y] of [
      [50, 58],
      [96, 98],
      [128, 40],
      [160, 98],
      [206, 58],
      [194, 132],
    ])
      ctx.lineTo(x, y);
    ctx.fill();
    heart(128, 250, 78, '#ffffff');
    heart(128, 250, 54, '#f0388c');
    for (const y of [370, 442]) heart(128, y, 26, '#ffe9a8');
  });

/** Phones have London's own grey ashlar, which has to be tinted here. */
function blush(london: THREE.Object3D) {
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial)) return;
    const { bumpMap, roughness, color } = part.material;
    if (bumpMap && roughness === 1) color.setRGB(1.75, 1.26, 1.3);
  });
}

export const towerHill: Restyle = {
  without: ['torch-flame', 'firelight', 'gate-name'],
  atlas: [1024, 1024],
  paint: (colour, { glows, name }) => {
    if (name === 'moat') colour.set(0x1fa9b8);
    if (glows && colour.b > colour.r) colour.set(0xb84a80);
  },
  add: ({ kit, atlas, group, london, fine, rng, keep, onTick }) => {
    const tiled = atlas.cell('castle-tiles', 512, 512, tiles);
    for (const roof of [...BASTIONS, ...KEEP]) pointedRoof(kit, tiled, roof);
    for (const roof of BASTIONS) lantern(kit, roof, 1.75);
    heartTower(kit, [PRINCESS.at[0], 15, PRINCESS.at[2]], 2.8, 14.3);
    pointedRoof(kit, tiled, PRINCESS);
    roseArch(kit, rng, 2.4, 2.5, -20.6);
    for (const torch of TORCHES) bouquet(kit, rng, torch);
    if (!fine) blush(london);

    const name = atlas.cell(
      'castle-name',
      1000,
      150,
      nameBoard({
        text: '♥ Tower of London ♥',
        field: '#d81b78',
        ink: '#ffffff',
        edge: '#ffd9ea',
        font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
        size: 0.76,
        glow: 0.45,
      })
    );
    kit.slab('trim', 0xf6c35c, [0, 5.86, -20.86], [6.6, 1.06, 0.08]);
    kit.pane(name, 0, 5.39, -20.8, 6.4, 0.94);
    for (const side of [-1, 1]) kit.shape(HEART, 'trim', 0xf0388c, [side * 3.45, 5.28, -20.75], [1.15, 1.15, 1]);

    for (const side of [-1, 1]) {
      kit.shape(DISC, 'trim', 0xf6c35c, [side * 0.31, 1.45, -23.205], [0.21, 0.21, 1]);
      kit.shape(HEART, 'trim', 0xf6c35c, [side * 0.31, 1.62, -23.215], [0.3, 0.3, 0.4]);
      kit.shape(PULL, 'trim', 0xf6c35c, [side * 0.31, 1.3, -23.035], [0.15, 0.17, 0.15], [0.1, 0, 0]);
    }

    const satin = keep(banner());
    london.traverse((part) => {
      if (part.name === 'moat' && part instanceof THREE.Mesh && part.material instanceof THREE.ShaderMaterial)
        part.material.fragmentShader = LAGOON;
      if (!(part instanceof THREE.InstancedMesh) || !(part.material instanceof THREE.MeshStandardMaterial)) return;
      if (part.material.emissiveMap) Object.assign(part.material, { map: satin, emissiveMap: satin });
    });
    for (const raven of london.getObjectsByProperty('name', 'raven'))
      raven.traverse((part) => {
        if (part instanceof THREE.Mesh) part.material.color.set(0xfff4f8);
      });

    const roofs = [...BASTIONS, ...KEEP, PRINCESS];
    const fly = pennants(
      group,
      roofs.map((roof, i) => ({
        at: flagAt(roof),
        long: roof.radius * 1.15,
        colours: [SWEETS[(i * 2) % 3], [0xf0388c, 0xffffff][i % 2]],
      }))
    );
    const drift = flamingoFloats(group, fine, [
      [-6.2, -11.2, 0.7],
      [7.4, -12.6, -0.9],
      [-12.8, -14.6, -0.5],
      [14.6, -15.4, 0.4],
      [5.6, -17.4, 2.2],
    ]);
    onTick((t) => {
      fly(t);
      drift(t);
    });
  },
};
