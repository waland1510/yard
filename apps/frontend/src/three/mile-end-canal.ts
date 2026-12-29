import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { markWater } from './mesh-flags';
import { noise, vertexShader } from './night-shaders';
import type { QualityTier } from './post-processing';
import { openWater } from './water-surface';

export const BANK = 6.3;
export const WATER = 0.075;

export function canalSurface(quality: QualityTier) {
  // ShapeGeometry leaves UVs in metres. Clip the near bank against both street pavements.
  const channel = new THREE.Shape();
  channel.moveTo(0, 10.95);
  channel.lineTo(BANK, 10.95 + BANK);
  channel.lineTo(BANK, 70);
  channel.lineTo(-BANK, 70);
  channel.lineTo(-BANK, 10.95 + BANK);
  const surface = new THREE.ShapeGeometry(channel).rotateX(-Math.PI / 2).translate(0, WATER, 0);
  return quality === 'low'
    ? paintedCanal(surface)
    : openWater('canal-water', surface, { body: 0x2b3322, bank: 34, chop: 0.045, flow: [0.03, 0.06] });
}

function paintedCanal(surface: THREE.BufferGeometry) {
  const water = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    ${noise}
    void main(){
      vec2 p=vUv;
      float drift=noiseAt(p*vec2(.73,3.6)+vec2(-time*.25,time*.32));
      float chop=noiseAt(p*vec2(1.6,13.)+vec2(time*.4,-time*.72));
      float grain=noiseAt(p*vec2(4.,31.)+time*.55);
      float wave=drift+.87*chop+.45*grain-1.16;
      float glint=smoothstep(.47,.83,.63*chop+.37*grain);
      float x=p.x+wave*(.36+.055*p.y);
      float distanceFromBow=p.y-abs(x)*1.25;
      float light=(.22+.99*glint)*(1.-smoothstep(28.,39.,p.y));
      vec3 color=vec3(.016,.034,.095)+vec3(.037,.088,.105)*(wave+.58);
      // The sky breaks into gold through the arch and cooler streaks beside the hulls.
      color+=vec3(.46,.084,.165)*exp(-abs(x)*.44)*light;
      color+=vec3(1.5,.59,.092)*exp(-abs(x+.038*p.y)*1.65)*light;
      color+=vec3(.0,.41,.38)*exp(-abs(x+3.6)*1.5)*light;
      color+=vec3(.89,.024,.16)*exp(-abs(x-3.6)*1.32)*light;
      color*=1.-.81*smoothstep(2.55,4.6,abs(x))*smoothstep(9.,13.,distanceFromBow);
      color+=vec3(2.1,.68,.13)*exp(-abs(abs(x)-.205*p.y)*3.2)*glint*light;
      color+=vec3(.18,.071,.1)*smoothstep(.76,.94,chop);
      gl_FragColor=vec4(max(color,vec3(0.)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    })
  );
  water.name = 'canal-water';
  markWater(water);
  return water;
}

export function narrowboat(side: number) {
  const boat = new THREE.Group();
  boat.name = 'narrowboat';
  const { block, round, cube, addTo } = landmarkDetails();
  const enamel = (color: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.38, roughness: 0.34 });
  const hull = enamel(0x111027);
  const paint = enamel(side < 0 ? 0x008d88 : 0xde1743);
  const trim = enamel(side < 0 ? 0xff6921 : 0x034283);
  const brass = enamel(0xffb32b);
  const ivory = enamel(0xffecc4);
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.33, 0.24) });
  const red = enamel(0xf53620);
  const leaf = enamel(0x417434);
  const bloom = enamel(0xff3686);

  // Sweep the gunwales into a pointed bow and a round stern.
  const outline = new THREE.Shape();
  outline.moveTo(-1.12, -5.15);
  outline.quadraticCurveTo(0, -6.54, 1.12, -5.15);
  outline.lineTo(1.12, 4);
  outline.quadraticCurveTo(1.12, 5.72, 0, 6.15);
  outline.quadraticCurveTo(-1.12, 5.72, -1.12, 4);
  outline.closePath();
  const shell = new THREE.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false });
  shell.rotateX(Math.PI / 2);
  block(hull, 0, 0.54, 0, 1, 0.71, 1, 0, shell);
  block(brass, 0, 0.61, 0, 1.01, 0.07, 1.01, 0, shell);
  block(trim, 0, 0.79, 0, 0.98, 0.18, 0.99, 0, shell);
  block(paint, 0, 1.42, -0.42, 2, 1.35, 8.9);
  block(ivory, 0, 2.11, -0.42, 2.16, 0.12, 9.1);
  block(trim, 0, 2.205, -0.42, 2.08, 0.085, 9.02);
  block(brass, 0, 1.02, -0.42, 2.035, 0.065, 8.97);
  const hoop = new THREE.TorusGeometry(0.32, 0.075, 8, 28);
  for (const edge of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -3.94 + 1.7 * i;
      block(brass, edge * 1.01, 1.56, z, 0.055, 0.79, 1.12);
      block(i === 1 ? hull : light, edge * 1.046, 1.56, z, 0.025, 0.64, 0.96);
      block(paint, edge * 1.065, 1.56, z, 0.026, 0.67, 0.048);
    }
    block(brass, edge * 0.665, 1.58, 4.054, 0.5, 0.78, 0.065);
    block(light, edge * 0.665, 1.58, 4.092, 0.405, 0.66, 0.024);
    block(ivory, edge * 0.89, 2.3, -0.44, 0.05, 0.06, 8.85);
    block(brass, edge * 0.87, 2.24, 3.8, 0.04, 0.12, 0.04);
    block(hull, edge * 0.79, 0.97, 4.86, 0.08, 0.4, 0.08, 0, round);
    block(hull, edge * 0.79, 1.15, 4.86, 0.14, 0.055, 0.14, 0, round);
    block(hull, edge * 1.09, 0.51, 3.6, 0.87, 0.87, 0.87, Math.PI / 2, hoop);
  }
  block(hull, 0, 1.38, 4.065, 0.71, 1.29, 0.063);
  block(red, 0, 1.51, 4.158, 1, 1, 1, 0, hoop);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    block(ivory, 0.32 * Math.cos(a), 1.51 + 0.32 * Math.sin(a), 4.163, 0.17, 0.16, 0.16, 0, cube, a);
  }
  block(hull, 0, 0.56, 6.1, 0.215, 0.57, 0.21, 0, round);
  block(hull, side * 0.6, 2.72, -2.83, 0.14, 1, 0.14, 0, round);
  block(brass, side * 0.6, 3.08, -2.83, 0.15, 0.094, 0.15, 0, round);
  block(hull, side * 0.6, 3.25, -2.83, 0.235, 0.078, 0.235, 0, round);
  block(light, 0, 2.25, 4.05, 0.13, 0.18, 0.13, 0, round);
  const bud = new THREE.IcosahedronGeometry(1, 0);
  for (const z of [-1.38, 2.15]) {
    block(paint, 0, 2.32, z, 1.41, 0.19, 0.55);
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 0.13;
      block(leaf, x, 2.5, z, 0.16, 0.23, 0.23, i, bud);
      block(i % 2 ? bloom : brass, x, 2.63 + 0.077 * Math.sin(i * 4), z + 0.15 * Math.cos(i), 0.094, 0.1, 0.11, 0, bud);
    }
  }
  addTo(boat);
  boat.position.set(side * 3.99, WATER, side < 0 ? -21.95 : -24.8);
  boat.rotation.y = side * 0.123;
  return boat;
}
