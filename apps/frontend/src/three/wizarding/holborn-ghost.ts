import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { BREEDS, beastBody } from '../figure-beasts';
import type { Grain } from '../figure-sculpt';
import { modelled } from '../modelled';
import { limb, posed } from '../stagecraft/bank-limb';
import type { StillLook, StillPose } from '../still-figure';
import type { StreetKit } from '../street-kit';
import { SHAPES } from '../street-puppet-shapes';
import { openPages } from '../wizard-books';

const WHITE = 0xffffff;

const wig = (grain: Grain) =>
  modelled((kit) => {
    const near = grain === 'near';
    const cap = SHAPES.long(grain);
    kit.shape(cap, 'solid', WHITE, [0, 0.004, 0], [1.05, 1.02, 1.05]);
    const roll = (long: number, thick: number) =>
      limb(
        [
          [0, 0, -long, 0.003],
          [0, 0, -long * 0.9, thick],
          [0, 0, long * 0.9, thick],
          [0, 0, long, 0.003],
        ],
        { sides: near ? 9 : 5, steps: near ? 7 : 4 }
      );
    const [curl, front] = [roll(0.05, 0.021), roll(0.075, 0.02)];
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        kit.shape(curl, 'solid', WHITE, [side * (0.102 + i * 0.005), 0.098 - i * 0.043, -0.012 - i * 0.006], WHOLE);
    for (const [up, ahead] of [
      [0.172, 0.082],
      [0.204, 0.048],
    ])
      kit.shape(front, 'solid', WHITE, [0, up, ahead], WHOLE, [0, Math.PI / 2, 0]);
    for (const made of [cap, curl, front]) made.dispose();
  });

const BARRISTER: StillLook = {
  skin: WHITE,
  hair: WHITE,
  hairstyle: 'none',
  wig,
  cut: 'robe',
  coat: WHITE,
  legs: WHITE,
  shoes: WHITE,
  shirt: WHITE,
};
const READING: StillPose = {
  hips: 0.92,
  nod: 0.42,
  feet: [
    [0.1, 0.09, 0.12],
    [-0.1, 0.09, -0.14],
  ],
  hands: [
    [0.12, 1.12, 0.33],
    [-0.12, 1.12, 0.33],
  ],
  curl: 1,
};

function barrister(kit: StreetKit, grain: Grain) {
  posed(kit, BARRISTER, READING, { at: [0, 0.02, 0], yaw: Math.PI / 2, size: 1.08, grain });
  const book = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0, Math.PI / 2, 0.62, 'ZYX'))
    .scale(new THREE.Vector3(0.42, 0.42, 0.42));
  kit.within(book.setPosition(0.4, 1.24, 0), () => openPages(kit));
}

function hound(kit: StreetKit, grain: Grain) {
  const body = beastBody(BREEDS.labrador, grain);
  kit.shape(body, 'solid', WHITE, [0, 0, 0], WHOLE, [0, Math.PI / 2, 0]);
  body.dispose();
}

/** Walks through both walls of the court, reading. Behind him comes a dog who is in no hurry either. */
export function ghost(group: THREE.Group, wall: number, z: number, fine: boolean) {
  const time = { value: 0 };
  const vertexShader = `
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
    }`;
  const pearl = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader,
    fragmentShader: `
    varying vec3 facing, seen;
    varying float up;
    void main(){
      float rim=pow(1.-abs(dot(normalize(facing),normalize(seen))),1.6);
      float low=smoothstep(-.1,.5,up);
      gl_FragColor=vec4(mix(vec3(.5,.66,.86),vec3(.92,.98,1.),rim),(.2+rim*.95)*low);
    }`,
  });
  /** Only what is nearest may shine, or one would see the teeth through the cheek. */
  const hollow = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    colorWrite: false,
    vertexShader,
    fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }',
  });
  const grain = fine ? 'near' : 'far';
  const shape = modelled((kit) => {
    barrister(kit, grain);
    kit.at(-2.1, 0.1, 0.35, 0, () => hound(kit, grain));
  });
  const spirit = new THREE.Group();
  spirit.name = 'court-ghost';
  for (const [order, paint] of [hollow, pearl].entries()) {
    const part = new THREE.Mesh(shape, paint);
    part.renderOrder = order + 1;
    part.frustumCulled = false;
    spirit.add(part);
  }
  spirit.scale.setScalar(1.12);
  group.add(spirit);
  const beyond = wall + 4;
  const lap = beyond * 4;
  return (t: number) => {
    time.value = t;
    const run = (t * 1.35 + beyond * 0.62) % lap;
    const out = run < lap / 2;
    spirit.position.set(out ? run - beyond : beyond * 3 - run, 0.34 + Math.sin(t * 1.3) * 0.08, z);
    spirit.rotation.y = out ? 0 : Math.PI;
  };
}
