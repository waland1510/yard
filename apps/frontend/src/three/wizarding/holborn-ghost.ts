import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import type { StreetKit } from '../street-kit';

const WHITE = 0xffffff;

const GOWN = lathed(
  [
    [0.05, -0.35],
    [0.3, -0.1],
    [0.44, 0.12],
    [0.38, 0.45],
    [0.29, 0.85],
    [0.25, 1.12],
    [0.27, 1.32],
    [0.17, 1.46],
    [0.07, 1.52],
    [0.07, 1.6],
  ],
  18
);

/** A barrister who has not noticed. He faces +x, and his gown trails behind him. */
function barrister(kit: StreetKit) {
  kit.shape(GOWN, 'solid', WHITE, [0, 0, 0], [0.86, 1, 1]);
  kit.ball('solid', WHITE, [0.03, 1.73, 0], [0.12, 0.16, 0.12]);
  kit.ball('solid', WHITE, [0.15, 1.71, 0], [0.04, 0.03, 0.025]);
  kit.ball('solid', WHITE, [-0.03, 1.83, 0], [0.16, 0.1, 0.17]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 1.78 - i * 0.085;
      kit.ball('solid', WHITE, [-0.03, y, side * 0.15], [0.075, 0.045, 0.045]);
    }
    kit.rod('solid', WHITE, [0, 1.4, side * 0.24], [0.2, 1.1, side * 0.31], 0.075);
    kit.shape(CONE, 'solid', WHITE, [0.5, 1.14, side * 0.14], [0.15, 0.42, 0.13], [0, 0, 1.25]);
    kit.ball('solid', WHITE, [0.53, 1.15, side * 0.1], [0.06, 0.05, 0.05]);
  }
  for (let i = 0; i < 3; i++) kit.slab('solid', WHITE, [0.56, 1.2 + i * 0.05, 0], [0.28, 0.035, 0.4], [0, i * 0.2, 0]);
}

function hound(kit: StreetKit) {
  kit.ball('solid', WHITE, [0, 0.32, 0], [0.34, 0.13, 0.12]);
  kit.ball('solid', WHITE, [0.38, 0.5, 0], [0.13, 0.1, 0.09]);
  kit.ball('solid', WHITE, [0.51, 0.47, 0], [0.09, 0.05, 0.05]);
  kit.rod('solid', WHITE, [0.24, 0.36, 0], [0.34, 0.48, 0], 0.08);
  kit.rod('solid', WHITE, [-0.3, 0.38, 0], [-0.56, 0.62, 0], 0.03);
  for (const side of [-1, 1]) {
    kit.ball('solid', WHITE, [0.34, 0.45, side * 0.09], [0.05, 0.11, 0.025]);
    for (const x of [-0.22, 0.22]) kit.rod('solid', WHITE, [x, 0.3, side * 0.07], [x - 0.04, 0.06, side * 0.07], 0.03);
  }
}

/** Walks through both walls of the court, reading. Behind him comes a dog who is in no hurry either. */
export function ghost(group: THREE.Group, wall: number, z: number) {
  const time = { value: 0 };
  const pearl = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
    uniform float time;
    varying vec3 facing, seen;
    varying float up;
    void main(){
      vec3 p=position;
      float loose=clamp(1.-p.y,0.,1.4);
      p.x-=loose*loose*.42;
      p.x+=loose*.05*sin(time*2.6+p.z*7.+p.y*4.);
      p.z+=loose*.06*sin(time*2.1+p.x*5.);
      up=position.y;
      vec4 at=modelViewMatrix*vec4(p,1.);
      facing=normalize(normalMatrix*normal);
      seen=normalize(-at.xyz);
      gl_Position=projectionMatrix*at;
    }`,
    fragmentShader: `
    varying vec3 facing, seen;
    varying float up;
    void main(){
      float rim=pow(1.-abs(dot(normalize(facing),normalize(seen))),1.6);
      float low=smoothstep(-.35,.55,up);
      gl_FragColor=vec4(mix(vec3(.5,.66,.86),vec3(.92,.98,1.),rim),(.2+rim*.95)*low);
    }`,
  });
  const shape = modelled((kit) => {
    barrister(kit);
    kit.at(-2.1, 0.34, 0.35, 0, () => hound(kit));
  });
  const spirit = new THREE.Mesh(shape, pearl);
  spirit.name = 'court-ghost';
  spirit.scale.setScalar(1.3);
  spirit.frustumCulled = false;
  group.add(spirit);
  const beyond = wall + 4;
  const lap = beyond * 4;
  return (t: number) => {
    time.value = t;
    const run = (t * 1.35 + beyond * 0.62) % lap;
    const out = run < lap / 2;
    spirit.position.set(out ? run - beyond : beyond * 3 - run, 0.62 + Math.sin(t * 1.3) * 0.1, z);
    spirit.rotation.y = out ? 0 : Math.PI;
  };
}
